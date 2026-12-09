// Supabase Edge Function: send-push-notification
// Handles audience previews, immediate campaign dispatch, test sends,
// scheduled campaign processing (pg_cron), and health checks.
//
// Deploy command:
//   supabase functions deploy send-push-notification --no-verify-jwt
//
// Recommended secrets:
//   supabase secrets set NOTIFICATION_CRON_SECRET="your-strong-secret"
//   supabase secrets set EXPO_ACCESS_TOKEN="optional-if-expo-push-security-enabled"

import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const EXPO_CHUNK_SIZE = 100;
const IN_APP_BATCH_SIZE = 500;
const PROFILE_PAGE_SIZE = 1000;
const EXPO_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type NotificationType = "info" | "success" | "warning" | "system";
type AudienceType =
  | "all"
  | "free"
  | "premium"
  | "inactive_days"
  | "exam_soon"
  | "license_type"
  | "specific_users";
type DeliveryChannel = "both" | "push_only" | "in_app_only";

interface AudienceFilter {
  inactive_days?: number;
  include_never_active?: boolean;
  exam_within_days?: number;
  license_type?: string;
  user_ids?: string[];
  respect_notification_pref?: boolean;
}

interface ProfileRow {
  id: string;
  full_name?: string | null;
  expo_push_token?: string | null;
  notification_enabled?: boolean | null;
  premium_status?: string | null;
  is_premium?: boolean | null;
  premium_until?: string | null;
  last_active_at?: string | null;
  exam_date?: string | null;
  license_type?: string | null;
}

interface CampaignRow {
  id: string;
  title: string;
  body: string;
  notification_type: NotificationType;
  target_route: string | null;
  extra_data: Record<string, unknown> | null;
  audience_type: AudienceType;
  audience_filter: AudienceFilter | null;
  delivery_channel: DeliveryChannel;
  status: string;
  scheduled_at: string | null;
  is_test: boolean;
}

interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  sound: "default";
  priority: "high";
  channelId: string;
  data: Record<string, unknown>;
}

interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: {
    error?: string;
    [key: string]: unknown;
  };
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function timingSafeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function isAuthorized(req: Request): { ok: boolean; via: "service_role" | "cron" | "none" } {
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const cronSecret = Deno.env.get("NOTIFICATION_CRON_SECRET") ?? "";

  const authHeader = req.headers.get("authorization") ?? "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const apiKeyHeader = (req.headers.get("apikey") ?? "").trim();
  const cronHeader = (req.headers.get("x-cron-secret") ?? "").trim();

  if (serviceRoleKey) {
    if (timingSafeEqual(bearerToken, serviceRoleKey) || timingSafeEqual(apiKeyHeader, serviceRoleKey)) {
      return { ok: true, via: "service_role" };
    }
  }

  if (cronSecret && cronHeader && timingSafeEqual(cronHeader, cronSecret)) {
    return { ok: true, via: "cron" };
  }

  return { ok: false, via: "none" };
}

function isValidExpoToken(token: string | null | undefined): token is string {
  return typeof token === "string" && EXPO_TOKEN_REGEX.test(token.trim());
}

function isUserPremium(profile: ProfileRow, nowMs: number): boolean {
  if (profile.premium_status === "premium") return true;
  if (profile.is_premium === true) {
    if (!profile.premium_until) return true;
    const untilMs = Date.parse(profile.premium_until);
    return Number.isFinite(untilMs) && untilMs > nowMs;
  }
  return false;
}

async function fetchAllProfiles(adminClient: SupabaseClient): Promise<ProfileRow[]> {
  const rows: ProfileRow[] = [];
  for (let page = 0; page < 100; page += 1) {
    const { data, error } = await adminClient
      .from("profiles")
      .select("*")
      .order("id", { ascending: true })
      .range(page * PROFILE_PAGE_SIZE, (page + 1) * PROFILE_PAGE_SIZE - 1);

    if (error) {
      throw new Error(`Profiller okunamadı: ${error.message}`);
    }

    const batch = (data ?? []) as ProfileRow[];
    rows.push(...batch);
    if (batch.length < PROFILE_PAGE_SIZE) break;
  }
  return rows;
}

function filterProfilesByAudience(
  profiles: ProfileRow[],
  audienceType: AudienceType,
  rawFilter: AudienceFilter | null | undefined
): { matchedUsers: ProfileRow[]; pushEligibleUsers: ProfileRow[] } {
  const filter: AudienceFilter = rawFilter ?? {};
  const now = new Date();
  const nowMs = now.getTime();
  const respectPref = filter.respect_notification_pref !== false;

  const matchedUsers = profiles.filter((p) => {
    switch (audienceType) {
      case "all":
        return true;

      case "premium":
        return isUserPremium(p, nowMs);

      case "free":
        return !isUserPremium(p, nowMs);

      case "inactive_days": {
        const days = Math.max(1, Number(filter.inactive_days) || 3);
        const cutoffMs = nowMs - days * 24 * 60 * 60 * 1000;
        if (!p.last_active_at) {
          return filter.include_never_active !== false;
        }
        const lastActiveMs = Date.parse(p.last_active_at);
        return Number.isFinite(lastActiveMs) && lastActiveMs < cutoffMs;
      }

      case "exam_soon": {
        const withinDays = Math.max(1, Number(filter.exam_within_days) || 30);
        if (!p.exam_date) return false;
        const examMs = Date.parse(p.exam_date);
        if (!Number.isFinite(examMs)) return false;
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const limitMs = startOfToday + withinDays * 24 * 60 * 60 * 1000;
        return examMs >= startOfToday && examMs <= limitMs;
      }

      case "license_type": {
        const target = (filter.license_type ?? "").trim().toUpperCase();
        if (!target) return false;
        return (p.license_type ?? "").trim().toUpperCase() === target;
      }

      case "specific_users": {
        const ids = Array.isArray(filter.user_ids) ? filter.user_ids : [];
        return ids.includes(p.id);
      }

      default:
        return false;
    }
  });

  // Deduplicate push tokens so a shared device does not receive duplicates
  const seenTokens = new Set<string>();
  const pushEligibleUsers: ProfileRow[] = [];

  for (const user of matchedUsers) {
    if (respectPref && user.notification_enabled === false) continue;
    if (!isValidExpoToken(user.expo_push_token)) continue;
    const normalizedToken = user.expo_push_token.trim();
    if (seenTokens.has(normalizedToken)) continue;
    seenTokens.add(normalizedToken);
    pushEligibleUsers.push({ ...user, expo_push_token: normalizedToken });
  }

  return { matchedUsers, pushEligibleUsers };
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function sendExpoChunk(
  messages: ExpoPushMessage[],
  expoAccessToken: string
): Promise<{ ok: boolean; tickets: ExpoPushTicket[]; error?: string }> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Encoding": "gzip, deflate",
    "Content-Type": "application/json",
  };
  if (expoAccessToken) {
    headers.Authorization = `Bearer ${expoAccessToken}`;
  }

  try {
    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(messages),
    });

    const text = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      return {
        ok: false,
        tickets: [],
        error: `Expo HTTP ${response.status}: geçersiz JSON yanıtı`,
      };
    }

    if (!response.ok) {
      const apiMsg =
        parsed?.errors?.[0]?.message || parsed?.message || `HTTP ${response.status}`;
      return { ok: false, tickets: [], error: apiMsg };
    }

    const tickets: ExpoPushTicket[] = Array.isArray(parsed?.data) ? parsed.data : [];
    return { ok: true, tickets };
  } catch (err) {
    return {
      ok: false,
      tickets: [],
      error: err instanceof Error ? err.message : "Ağ hatası",
    };
  }
}

async function executeCampaignDispatch(
  adminClient: SupabaseClient,
  campaign: CampaignRow
) {
  const expoAccessToken = (Deno.env.get("EXPO_ACCESS_TOKEN") ?? "").trim();
  const channel: DeliveryChannel = campaign.delivery_channel || "both";
  const shouldSendPush = channel === "both" || channel === "push_only";
  const shouldCreateInApp = channel === "both" || channel === "in_app_only";

  const profiles = await fetchAllProfiles(adminClient);
  const { matchedUsers, pushEligibleUsers } = filterProfilesByAudience(
    profiles,
    campaign.audience_type,
    campaign.audience_filter
  );

  const payloadData: Record<string, unknown> = {
    ...(campaign.extra_data && typeof campaign.extra_data === "object"
      ? campaign.extra_data
      : {}),
    type: campaign.notification_type || "info",
    campaign_id: campaign.id,
  };
  if (campaign.target_route && campaign.target_route.trim().length > 0) {
    payloadData.route = campaign.target_route.trim();
  }

  // 1) In-App Notification Inbox Insert
  let inAppCreatedCount = 0;
  const errors: string[] = [];

  if (shouldCreateInApp && matchedUsers.length > 0) {
    const inAppBatches = chunkArray(matchedUsers, IN_APP_BATCH_SIZE);
    for (const batch of inAppBatches) {
      const rows = batch.map((u) => ({
        user_id: u.id,
        campaign_id: campaign.id,
        title: campaign.title.trim(),
        message: campaign.body.trim(),
        type: campaign.notification_type || "info",
        data: payloadData,
        is_read: false,
      }));

      const { error: upsertError } = await adminClient
        .from("user_notifications")
        .upsert(rows, {
          onConflict: "user_id,campaign_id",
          ignoreDuplicates: true,
        });

      if (upsertError) {
        errors.push(`Uygulama içi kayıt hatası: ${upsertError.message}`);
      } else {
        inAppCreatedCount += rows.length;
      }
    }
  }

  // 2) Expo Push Notification Dispatch (chunked in 100s)
  let pushSentCount = 0;
  let pushFailedCount = 0;
  const deadTokenUserIds = new Set<string>();
  const deliveryLogs: Array<{
    campaign_id: string;
    user_id: string;
    expo_push_token: string;
    status: "ok" | "error";
    ticket_id: string | null;
    error_code: string | null;
    error_message: string | null;
  }> = [];

  if (shouldSendPush && pushEligibleUsers.length > 0) {
    const userChunks = chunkArray(pushEligibleUsers, EXPO_CHUNK_SIZE);

    for (const userChunk of userChunks) {
      const messages: ExpoPushMessage[] = userChunk.map((u) => ({
        to: u.expo_push_token as string,
        title: campaign.title.trim(),
        body: campaign.body.trim(),
        sound: "default",
        priority: "high",
        channelId: "default",
        data: payloadData,
      }));

      const chunkResult = await sendExpoChunk(messages, expoAccessToken);

      if (!chunkResult.ok) {
        pushFailedCount += userChunk.length;
        const msg = chunkResult.error || "Expo gönderim hatası";
        errors.push(msg);
        for (const u of userChunk) {
          deliveryLogs.push({
            campaign_id: campaign.id,
            user_id: u.id,
            expo_push_token: u.expo_push_token as string,
            status: "error",
            ticket_id: null,
            error_code: "CHUNK_FAILED",
            error_message: msg,
          });
        }
        continue;
      }

      for (let i = 0; i < userChunk.length; i += 1) {
        const u = userChunk[i];
        const ticket = chunkResult.tickets[i];

        if (ticket && ticket.status === "ok") {
          pushSentCount += 1;
          if (campaign.is_test) {
            deliveryLogs.push({
              campaign_id: campaign.id,
              user_id: u.id,
              expo_push_token: u.expo_push_token as string,
              status: "ok",
              ticket_id: ticket.id ?? null,
              error_code: null,
              error_message: null,
            });
          }
        } else {
          pushFailedCount += 1;
          const errCode = ticket?.details?.error ?? "UNKNOWN_ERROR";
          const errMsg = ticket?.message ?? "Expo ticket hatası";
          if (errCode === "DeviceNotRegistered") {
            deadTokenUserIds.add(u.id);
          }
          deliveryLogs.push({
            campaign_id: campaign.id,
            user_id: u.id,
            expo_push_token: u.expo_push_token as string,
            status: "error",
            ticket_id: ticket?.id ?? null,
            error_code: errCode,
            error_message: errMsg,
          });
        }
      }
    }
  }

  // 3) Clean up invalid/uninstalled device tokens automatically
  let invalidTokensCleaned = 0;
  if (deadTokenUserIds.size > 0) {
    const deadIdBatches = chunkArray(Array.from(deadTokenUserIds), 200);
    for (const idBatch of deadIdBatches) {
      const { error: cleanError } = await adminClient
        .from("profiles")
        .update({ expo_push_token: null })
        .in("id", idBatch);

      if (!cleanError) {
        invalidTokensCleaned += idBatch.length;
      }
    }
  }

  // 4) Persist delivery error logs (and test ok logs)
  if (deliveryLogs.length > 0) {
    const logBatches = chunkArray(deliveryLogs, 500);
    for (const logBatch of logBatches) {
      await adminClient.from("notification_delivery_logs").insert(logBatch);
    }
  }

  // 5) Compute final campaign status
  let finalStatus: "sent" | "partial" | "failed" = "sent";
  const anySuccess = pushSentCount > 0 || inAppCreatedCount > 0;
  const anyPushAttempt = shouldSendPush && pushEligibleUsers.length > 0;

  if (matchedUsers.length === 0) {
    finalStatus = "sent";
  } else if (shouldSendPush && !shouldCreateInApp && pushEligibleUsers.length === 0) {
    finalStatus = "failed";
    errors.push("Hedef kitlede geçerli push token'ına sahip kullanıcı bulunamadı.");
  } else if (anyPushAttempt && pushFailedCount > 0 && anySuccess) {
    finalStatus = "partial";
  } else if (!anySuccess && (pushFailedCount > 0 || errors.length > 0)) {
    finalStatus = "failed";
  }

  const errorSummary =
    errors.length > 0 ? Array.from(new Set(errors)).slice(0, 5).join(" | ") : null;

  const { data: updatedCampaign, error: updateError } = await adminClient
    .from("notification_campaigns")
    .update({
      status: finalStatus,
      sent_at: new Date().toISOString(),
      target_user_count: matchedUsers.length,
      push_target_count: shouldSendPush ? pushEligibleUsers.length : 0,
      push_sent_count: pushSentCount,
      push_failed_count: pushFailedCount,
      in_app_created_count: inAppCreatedCount,
      invalid_tokens_cleaned: invalidTokensCleaned,
      error_summary: errorSummary,
    })
    .eq("id", campaign.id)
    .select("*")
    .single();

  if (updateError) {
    throw new Error(`Kampanya durumu güncellenemedi: ${updateError.message}`);
  }

  return updatedCampaign;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Sadece POST istekleri desteklenir." }, 405);
  }

  const auth = isAuthorized(req);
  if (!auth.ok) {
    return jsonResponse(
      {
        error:
          "Yetkisiz erişim. Admin panelde Service Role Key tanımlı olduğundan veya cron secret'ın doğru olduğundan emin olun.",
      },
      401
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Supabase ortam değişkenleri eksik." }, 500);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Geçersiz JSON gövdesi." }, 400);
  }

  const action = String(body.action || "");

  try {
    // ── 1. Health Check ───────────────────────────────────────────────────────
    if (action === "health") {
      return jsonResponse({
        ok: true,
        via: auth.via,
        timestamp: new Date().toISOString(),
        hasCronSecret: Boolean(Deno.env.get("NOTIFICATION_CRON_SECRET")),
        hasExpoAccessToken: Boolean(Deno.env.get("EXPO_ACCESS_TOKEN")),
      });
    }

    // ── 2. Preview Audience Count ─────────────────────────────────────────────
    if (action === "preview_audience") {
      const audienceType = (body.audience_type || "all") as AudienceType;
      const audienceFilter = (body.audience_filter || {}) as AudienceFilter;
      const profiles = await fetchAllProfiles(adminClient);
      const { matchedUsers, pushEligibleUsers } = filterProfilesByAudience(
        profiles,
        audienceType,
        audienceFilter
      );

      return jsonResponse({
        ok: true,
        total_profiles: profiles.length,
        target_user_count: matchedUsers.length,
        push_target_count: pushEligibleUsers.length,
        sample_users: matchedUsers.slice(0, 8).map((u) => ({
          id: u.id,
          full_name: u.full_name || "İsimsiz Sürücü",
          has_push_token: isValidExpoToken(u.expo_push_token),
          notification_enabled: u.notification_enabled !== false,
        })),
      });
    }

    // ── 3. Send Existing or Immediate Campaign ────────────────────────────────
    if (action === "send_campaign") {
      const campaignId = String(body.campaign_id || "").trim();
      if (!campaignId) {
        return jsonResponse({ error: "campaign_id zorunludur." }, 400);
      }

      // Atomically claim campaign to prevent duplicate dispatches
      const { data: claimed, error: claimError } = await adminClient
        .from("notification_campaigns")
        .update({
          status: "processing",
          started_at: new Date().toISOString(),
          error_summary: null,
        })
        .eq("id", campaignId)
        .in("status", ["draft", "scheduled"])
        .select("*")
        .maybeSingle();

      if (claimError) {
        throw new Error(`Kampanya kilitlenemedi: ${claimError.message}`);
      }

      if (!claimed) {
        return jsonResponse(
          { error: "Kampanya bulunamadı veya zaten işleniyor / gönderildi." },
          409
        );
      }

      try {
        const result = await executeCampaignDispatch(adminClient, claimed as CampaignRow);
        return jsonResponse({ ok: true, campaign: result });
      } catch (dispatchErr) {
        const errMessage =
          dispatchErr instanceof Error ? dispatchErr.message : "Gönderim hatası";
        await adminClient
          .from("notification_campaigns")
          .update({
            status: "failed",
            sent_at: new Date().toISOString(),
            error_summary: errMessage,
          })
          .eq("id", campaignId);
        return jsonResponse({ ok: false, error: errMessage }, 500);
      }
    }

    // ── 4. Send Test Notification to a Single User ────────────────────────────
    if (action === "send_test") {
      const targetUserId = String(body.user_id || "").trim();
      const title = String(body.title || "").trim();
      const messageBody = String(body.body || "").trim();
      const notificationType = (body.notification_type || "info") as NotificationType;
      const targetRoute = body.target_route ? String(body.target_route).trim() : null;
      const deliveryChannel = (body.delivery_channel || "both") as DeliveryChannel;

      if (!targetUserId || !title || !messageBody) {
        return jsonResponse(
          { error: "Test gönderimi için user_id, title ve body zorunludur." },
          400
        );
      }

      const { data: campaign, error: createError } = await adminClient
        .from("notification_campaigns")
        .insert({
          title,
          body: messageBody,
          notification_type: notificationType,
          target_route: targetRoute,
          audience_type: "specific_users",
          audience_filter: {
            user_ids: [targetUserId],
            respect_notification_pref: false,
          },
          delivery_channel: deliveryChannel,
          status: "processing",
          started_at: new Date().toISOString(),
          is_test: true,
        })
        .select("*")
        .single();

      if (createError || !campaign) {
        throw new Error(createError?.message || "Test kampanyası oluşturulamadı.");
      }

      const result = await executeCampaignDispatch(adminClient, campaign as CampaignRow);
      return jsonResponse({ ok: true, campaign: result });
    }

    // ── 5. Process Due Scheduled Campaigns (called by pg_cron or Admin button) ─
    if (action === "process_scheduled") {
      const maxBatch = Math.max(1, Math.min(Number(body.max_batch) || 5, 25));
      const { data: dueCampaigns, error: rpcError } = await adminClient.rpc(
        "claim_due_notification_campaigns",
        { max_batch: maxBatch }
      );

      if (rpcError) {
        throw new Error(`Zamanlanmış kampanyalar alınamadı: ${rpcError.message}`);
      }

      const list = (dueCampaigns ?? []) as CampaignRow[];
      const processed: Array<{ id: string; status: string; push_sent_count?: number; error?: string }> = [];

      for (const camp of list) {
        try {
          const result = await executeCampaignDispatch(adminClient, camp);
          processed.push({
            id: result.id,
            status: result.status,
            push_sent_count: result.push_sent_count,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Bilinmeyen hata";
          await adminClient
            .from("notification_campaigns")
            .update({
              status: "failed",
              sent_at: new Date().toISOString(),
              error_summary: msg,
            })
            .eq("id", camp.id);
          processed.push({ id: camp.id, status: "failed", error: msg });
        }
      }

      return jsonResponse({
        ok: true,
        claimed_count: list.length,
        processed,
      });
    }

    return jsonResponse({ error: `Bilinmeyen action: ${action}` }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Beklenmeyen sunucu hatası";
    console.error("[send-push-notification] error:", err);
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
