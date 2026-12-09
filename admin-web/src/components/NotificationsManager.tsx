import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Bell,
  Send,
  Calendar,
  Clock,
  Users,
  Smartphone,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  RefreshCw,
  Loader2,
  Search,
  Copy,
  Trash2,
  Edit2,
  Play,
  X,
  ShieldAlert,
  Wrench,
  Check,
  Eye,
  Compass,
  FileWarning,
  Layers,
  Filter
} from 'lucide-react';
import { supabase, isUsingServiceRole } from '../supabase';
import './notifications.css';

type NotificationType = 'info' | 'success' | 'warning' | 'system';
type AudienceType =
  | 'all'
  | 'free'
  | 'premium'
  | 'inactive_days'
  | 'exam_soon'
  | 'license_type'
  | 'specific_users';
type DeliveryChannel = 'both' | 'push_only' | 'in_app_only';
type CampaignStatus =
  | 'draft'
  | 'scheduled'
  | 'processing'
  | 'sent'
  | 'partial'
  | 'failed'
  | 'cancelled';

interface ExamOption {
  id: string;
  title: string;
  is_active: boolean;
}

interface AdminUserRow {
  id: string;
  full_name: string;
  email: string;
  expo_push_token: string | null;
  notification_enabled: boolean;
  premium_status: string | null;
  is_premium: boolean;
  premium_until: string | null;
  last_active_at: string | null;
  exam_date: string | null;
  license_type: string | null;
}

interface NotificationCampaign {
  id: string;
  title: string;
  body: string;
  notification_type: NotificationType;
  target_route: string | null;
  extra_data: Record<string, any> | null;
  audience_type: AudienceType;
  audience_filter: Record<string, any> | null;
  delivery_channel: DeliveryChannel;
  status: CampaignStatus;
  scheduled_at: string | null;
  started_at: string | null;
  sent_at: string | null;
  target_user_count: number;
  push_target_count: number;
  push_sent_count: number;
  push_failed_count: number;
  in_app_created_count: number;
  invalid_tokens_cleaned: number;
  error_summary: string | null;
  is_test: boolean;
  created_at: string;
}

interface DeliveryLogRow {
  id: string;
  campaign_id: string;
  user_id: string | null;
  expo_push_token: string | null;
  status: 'ok' | 'error';
  ticket_id: string | null;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
}

interface ReadCountStat {
  campaign_id: string;
  total_in_app: number;
  read_count: number;
}

export interface NotificationPresetDraft {
  userId?: string;
  title?: string;
  body?: string;
  type?: NotificationType;
  route?: string;
}

interface NotificationsManagerProps {
  exams: ExamOption[];
  triggerAlert: (type: 'success' | 'error', message: string) => void;
  onGoToSettings: () => void;
  presetDraft?: NotificationPresetDraft | null;
  onConsumePreset?: () => void;
}

const EXPO_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

const isValidExpoToken = (token: string | null | undefined): boolean =>
  typeof token === 'string' && EXPO_TOKEN_REGEX.test(token.trim());

const isUserPremium = (user: AdminUserRow, nowMs: number): boolean => {
  if (user.premium_status === 'premium') return true;
  if (user.is_premium) {
    if (!user.premium_until) return true;
    const untilMs = Date.parse(user.premium_until);
    return Number.isFinite(untilMs) && untilMs > nowMs;
  }
  return false;
};

const QUICK_TEMPLATES: Array<{
  label: string;
  title: string;
  body: string;
  type: NotificationType;
  route: string;
  audience: AudienceType;
}> = [
  {
    label: 'Yeni Deneme Sınavı',
    title: 'Yeni e-Sınav Denemesi Yayında! 🚗',
    body: 'En güncel MEB sorularıyla hazırlanan yeni deneme sınavı eklendi. Hemen çöz, sınav provası yap!',
    type: 'success',
    route: '/(tabs)/quizzes',
    audience: 'all',
  },
  {
    label: 'Geri Kazanım (3+ Gün)',
    title: 'Direksiyon seni bekliyor! 🔥',
    body: 'Birkaç gündür yoktun. Bugün sadece 2 dakikanı ayırıp 5 soruluk mini görevi tamamla, ritmini yakala.',
    type: 'warning',
    route: '/quiz/daily',
    audience: 'inactive_days',
  },
  {
    label: 'Premium Kampanya',
    title: 'Sınavı İlk Seferde Geçmek İsteyenlere 👑',
    body: 'Sınırsız deneme, reklamsız çalışma ve AI Öğretmen ile eksiklerini anında kapat. Özel fırsatı incele!',
    type: 'system',
    route: '/paywall',
    audience: 'free',
  },
  {
    label: 'Sınav Yaklaşıyor',
    title: 'Sınavına Az Kaldı! Son Tekrar Zamanı 🎯',
    body: 'En çok karıştırılan trafik ve motor sorularını hızlı pratikle tekrar et, eksiksiz sınava gir.',
    type: 'info',
    route: '/quiz/quick',
    audience: 'exam_soon',
  },
  {
    label: 'Duyuru / Güncelleme',
    title: 'Ehliyet Hocam Güncellendi ✨',
    body: 'Yeni görsel sorular ve gelişmiş AI çözüm açıklamaları yayında. Uygulamayı keşfetmeye hemen başla!',
    type: 'system',
    route: '',
    audience: 'all',
  },
];

const ROUTE_PRESETS = [
  { value: '', label: 'Yönlendirme Yok (Ana Sayfa)' },
  { value: '/quiz/daily', label: 'Günlük 5 Soruluk Görev (/quiz/daily)' },
  { value: '/quiz/quick', label: 'Hızlı Pratik (/quiz/quick)' },
  { value: '/(tabs)/quizzes', label: 'Deneme Sınavları Listesi (/(tabs)/quizzes)' },
  { value: '__specific_exam__', label: 'Belirli Bir Deneme Sınavı Seç...' },
  { value: '/(tabs)/ai-tutor', label: 'AI Öğretmen (/(tabs)/ai-tutor)' },
  { value: '/paywall', label: 'Premium / Paywall (/paywall)' },
  { value: '/notes', label: 'Ders Notları (/notes)' },
  { value: '/(tabs)/leaderboard', label: 'Liderlik Tablosu (/(tabs)/leaderboard)' },
  { value: '/(tabs)/statistics', label: 'İstatistikler (/(tabs)/statistics)' },
  { value: '__custom__', label: 'Özel Rota Gir...' },
];

const CHANNEL_LABELS: Record<DeliveryChannel, string> = {
  both: 'Push + Uygulama İçi',
  push_only: 'Sadece Push',
  in_app_only: 'Sadece Uygulama İçi',
};

const TYPE_META: Record<
  NotificationType,
  { label: string; color: string; bg: string; icon: React.ComponentType<{ size?: number; color?: string }> }
> = {
  info: { label: 'Bilgi', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.16)', icon: Info },
  success: { label: 'Müjde / Başarı', color: '#10b981', bg: 'rgba(16, 185, 129, 0.16)', icon: CheckCircle2 },
  warning: { label: 'Uyarı / Hatırlatma', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.16)', icon: AlertTriangle },
  system: { label: 'Sistem / Kampanya', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.16)', icon: Sparkles },
};

const STATUS_META: Record<CampaignStatus, { label: string; badgeClass: string }> = {
  draft: { label: 'Taslak', badgeClass: 'badge-violet' },
  scheduled: { label: 'Zamanlandı', badgeClass: 'badge-cyan' },
  processing: { label: 'Gönderiliyor', badgeClass: 'badge-warning' },
  sent: { label: 'Gönderildi', badgeClass: 'badge-success' },
  partial: { label: 'Kısmi Başarı', badgeClass: 'badge-warning' },
  failed: { label: 'Başarısız', badgeClass: 'badge-danger' },
  cancelled: { label: 'İptal Edildi', badgeClass: 'badge-danger' },
};

const toLocalDatetimeInput = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatDateTimeTR = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatCountdown = (iso: string | null): { text: string; isDue: boolean } => {
  if (!iso) return { text: '—', isDue: false };
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return { text: 'Zamanı geldi (işlem bekliyor)', isDue: true };
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return { text: `${days} gün ${hours % 24} sa kaldı`, isDue: false };
  if (hours > 0) return { text: `${hours} sa ${mins % 60} dk kaldı`, isDue: false };
  return { text: `${Math.max(1, mins)} dk kaldı`, isDue: false };
};

const describeAudience = (type: AudienceType, filter: Record<string, any> | null): string => {
  const f = filter || {};
  switch (type) {
    case 'all':
      return 'Tüm Kullanıcılar';
    case 'free':
      return 'Ücretsiz Kullanıcılar';
    case 'premium':
      return 'Premium Kullanıcılar';
    case 'inactive_days':
      return `Son ${f.inactive_days || 3}+ gündür aktif olmayanlar`;
    case 'exam_soon':
      return `Sınavı ${f.exam_within_days || 30} gün içinde olanlar`;
    case 'license_type':
      return `${f.license_type || 'B'} Sınıfı Ehliyet`;
    case 'specific_users': {
      const count = Array.isArray(f.user_ids) ? f.user_ids.length : 0;
      return `Seçili Kullanıcılar (${count})`;
    }
    default:
      return type;
  }
};

export const NotificationsManager: React.FC<NotificationsManagerProps> = ({
  exams,
  triggerAlert,
  onGoToSettings,
  presetDraft,
  onConsumePreset,
}) => {
  const [subTab, setSubTab] = useState<'composer' | 'scheduled' | 'history' | 'setup'>('composer');
  const [loadingData, setLoadingData] = useState(false);
  const [dbMissingError, setDbMissingError] = useState<string | null>(null);

  // Loaded Data
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>([]);
  const [readCountsMap, setReadCountsMap] = useState<Record<string, ReadCountStat>>({});

  // Health Check State
  const [healthStatus, setHealthStatus] = useState<{
    checked: boolean;
    loading: boolean;
    edgeOk: boolean;
    edgeMessage: string;
    hasCronSecret: boolean;
    hasExpoAccessToken: boolean;
  }>({
    checked: false,
    loading: false,
    edgeOk: false,
    edgeMessage: '',
    hasCronSecret: false,
    hasExpoAccessToken: false,
  });

  // Composer State
  const [editingScheduledId, setEditingScheduledId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [notificationType, setNotificationType] = useState<NotificationType>('info');
  const [routePreset, setRoutePreset] = useState<string>('');
  const [selectedExamRouteId, setSelectedExamRouteId] = useState<string>('');
  const [customRoute, setCustomRoute] = useState<string>('');
  const [deliveryChannel, setDeliveryChannel] = useState<DeliveryChannel>('both');

  // Audience State
  const [audienceType, setAudienceType] = useState<AudienceType>('all');
  const [inactiveDays, setInactiveDays] = useState<number>(3);
  const [includeNeverActive, setIncludeNeverActive] = useState<boolean>(true);
  const [examWithinDays, setExamWithinDays] = useState<number>(30);
  const [licenseType, setLicenseType] = useState<string>('B');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState<string>('');
  const [respectNotificationPref, setRespectNotificationPref] = useState<boolean>(true);

  // Schedule State
  const [sendMode, setSendMode] = useState<'now' | 'scheduled'>('now');
  const [scheduledDateTime, setScheduledDateTime] = useState<string>(() => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return toLocalDatetimeInput(d);
  });

  // Preview Mode
  const [previewMode, setPreviewMode] = useState<'ios' | 'android' | 'inapp'>('ios');

  // Modals & Action Loading
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingCampaignId, setProcessingCampaignId] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Test Send Modal
  const [showTestModal, setShowTestModal] = useState(false);
  const [testSearch, setTestSearch] = useState('');
  const [testUserId, setTestUserId] = useState<string>('');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [lastTestResult, setLastTestResult] = useState<NotificationCampaign | null>(null);

  // History Filters & Logs Modal
  const [historyFilterStatus, setHistoryFilterStatus] = useState<'all' | CampaignStatus>('all');
  const [showTestCampaigns, setShowTestCampaigns] = useState(false);
  const [logsModalCampaign, setLogsModalCampaign] = useState<NotificationCampaign | null>(null);
  const [deliveryLogs, setDeliveryLogs] = useState<DeliveryLogRow[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Helper: Invoke Edge Function with detailed error extraction
  const invokePushFunction = useCallback(async (payload: Record<string, any>) => {
    const { data, error } = await supabase.functions.invoke('send-push-notification', {
      body: payload,
    });

    if (error) {
      let detail = error.message || 'Edge Function hatası';
      try {
        const ctx: any = (error as any).context;
        if (ctx && typeof ctx.json === 'function') {
          const parsed = await ctx.json();
          if (parsed?.error) detail = parsed.error;
        }
      } catch {
        // fallback to default message
      }
      throw new Error(detail);
    }

    if (data && data.ok === false && data.error) {
      throw new Error(data.error);
    }

    return data;
  }, []);

  // Load Users + Campaigns + Read Counts
  const loadNotificationData = useCallback(async () => {
    setLoadingData(true);
    setDbMissingError(null);
    try {
      // 1) Fetch profiles (paginated)
      const allProfiles: any[] = [];
      for (let page = 0; page < 100; page += 1) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('id', { ascending: true })
          .range(page * 1000, (page + 1) * 1000 - 1);
        if (error) throw error;
        const rows = data || [];
        allProfiles.push(...rows);
        if (rows.length < 1000) break;
      }

      // Optional auth email lookup when Service Role Key is set
      const emailMap: Record<string, string> = {};
      if (isUsingServiceRole) {
        try {
          for (let page = 1; page <= 50; page += 1) {
            const { data: authRes, error: authErr } = await supabase.auth.admin.listUsers({
              page,
              perPage: 1000,
            });
            if (authErr) break;
            const list = authRes?.users || [];
            list.forEach((u: any) => {
              if (u.email) emailMap[u.id] = u.email;
            });
            if (list.length < 1000) break;
          }
        } catch {
          // ignore if auth admin unavailable
        }
      }

      const mappedUsers: AdminUserRow[] = allProfiles.map((p) => ({
        id: p.id,
        full_name: p.full_name || 'İsimsiz Sürücü',
        email: emailMap[p.id] || '',
        expo_push_token: p.expo_push_token || null,
        notification_enabled: p.notification_enabled !== false,
        premium_status: p.premium_status || null,
        is_premium: p.is_premium === true,
        premium_until: p.premium_until || null,
        last_active_at: p.last_active_at || null,
        exam_date: p.exam_date || null,
        license_type: p.license_type || null,
      }));
      setUsers(mappedUsers);

      // 2) Fetch campaigns
      const { data: campaignRows, error: campError } = await supabase
        .from('notification_campaigns')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (campError) {
        if (campError.code === 'PGRST205' || campError.message?.includes('notification_campaigns')) {
          setDbMissingError(
            'Bildirim tabloları henüz Supabase veritabanına kurulmamış. "Altyapı & Durum" sekmesindeki SQL migration dosyasını çalıştırın.'
          );
          setCampaigns([]);
          return;
        }
        throw campError;
      }

      const list = (campaignRows || []) as NotificationCampaign[];
      setCampaigns(list);

      // 3) Fetch in-app read counts for sent campaigns
      const sentIds = list
        .filter((c) => c.in_app_created_count > 0 && ['sent', 'partial'].includes(c.status))
        .map((c) => c.id);

      if (sentIds.length > 0) {
        const { data: readStats, error: readErr } = await supabase.rpc(
          'get_notification_campaign_read_counts',
          { p_campaign_ids: sentIds }
        );
        if (!readErr && Array.isArray(readStats)) {
          const map: Record<string, ReadCountStat> = {};
          readStats.forEach((row: any) => {
            map[row.campaign_id] = {
              campaign_id: row.campaign_id,
              total_in_app: Number(row.total_in_app) || 0,
              read_count: Number(row.read_count) || 0,
            };
          });
          setReadCountsMap(map);
        }
      } else {
        setReadCountsMap({});
      }
    } catch (err: any) {
      triggerAlert('error', `Bildirim verileri yüklenemedi: ${err.message}`);
    } finally {
      setLoadingData(false);
    }
  }, [triggerAlert]);

  const runHealthCheck = useCallback(async () => {
    setHealthStatus((prev) => ({ ...prev, loading: true }));
    try {
      const res = await invokePushFunction({ action: 'health' });
      setHealthStatus({
        checked: true,
        loading: false,
        edgeOk: Boolean(res?.ok),
        edgeMessage: 'Edge Function aktif ve yetkilendirme başarılı.',
        hasCronSecret: Boolean(res?.hasCronSecret),
        hasExpoAccessToken: Boolean(res?.hasExpoAccessToken),
      });
    } catch (err: any) {
      setHealthStatus({
        checked: true,
        loading: false,
        edgeOk: false,
        edgeMessage: err.message || 'Edge Function erişilemiyor.',
        hasCronSecret: false,
        hasExpoAccessToken: false,
      });
    }
  }, [invokePushFunction]);

  useEffect(() => {
    loadNotificationData();
    if (isUsingServiceRole) {
      runHealthCheck();
    }
  }, [loadNotificationData, runHealthCheck]);

  // Apply cross-tab preset draft (e.g., from Users tab or Reported Questions tab)
  useEffect(() => {
    if (!presetDraft) return;
    setEditingScheduledId(null);
    setSubTab('composer');
    if (presetDraft.userId) {
      setAudienceType('specific_users');
      setSelectedUserIds([presetDraft.userId]);
    }
    if (presetDraft.title) setTitle(presetDraft.title);
    if (presetDraft.body) setBody(presetDraft.body);
    if (presetDraft.type) setNotificationType(presetDraft.type);
    if (typeof presetDraft.route === 'string') setRoutePreset(presetDraft.route);
    onConsumePreset?.();
  }, [presetDraft, onConsumePreset]);

  // Compute resolved route
  const resolvedTargetRoute = useMemo(() => {
    if (routePreset === '__specific_exam__') {
      return selectedExamRouteId ? `/quiz/${selectedExamRouteId}` : '';
    }
    if (routePreset === '__custom__') {
      return customRoute.trim();
    }
    return routePreset;
  }, [routePreset, selectedExamRouteId, customRoute]);

  // Compute current audience filter JSON
  const currentAudienceFilter = useMemo(() => {
    const base: Record<string, any> = {
      respect_notification_pref: respectNotificationPref,
    };
    if (audienceType === 'inactive_days') {
      base.inactive_days = Math.max(1, Number(inactiveDays) || 3);
      base.include_never_active = includeNeverActive;
    } else if (audienceType === 'exam_soon') {
      base.exam_within_days = Math.max(1, Number(examWithinDays) || 30);
    } else if (audienceType === 'license_type') {
      base.license_type = licenseType;
    } else if (audienceType === 'specific_users') {
      base.user_ids = selectedUserIds;
    }
    return base;
  }, [
    audienceType,
    inactiveDays,
    includeNeverActive,
    examWithinDays,
    licenseType,
    selectedUserIds,
    respectNotificationPref,
  ]);

  // Live Audience Reach Estimation (client-side mirror of Edge Function filter)
  const audienceEstimate = useMemo(() => {
    const now = new Date();
    const nowMs = now.getTime();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const matched = users.filter((u) => {
      switch (audienceType) {
        case 'all':
          return true;
        case 'premium':
          return isUserPremium(u, nowMs);
        case 'free':
          return !isUserPremium(u, nowMs);
        case 'inactive_days': {
          const days = Math.max(1, Number(inactiveDays) || 3);
          const cutoffMs = nowMs - days * 24 * 60 * 60 * 1000;
          if (!u.last_active_at) return includeNeverActive;
          const t = Date.parse(u.last_active_at);
          return Number.isFinite(t) && t < cutoffMs;
        }
        case 'exam_soon': {
          const within = Math.max(1, Number(examWithinDays) || 30);
          if (!u.exam_date) return false;
          const examMs = Date.parse(u.exam_date);
          if (!Number.isFinite(examMs)) return false;
          return examMs >= startOfToday && examMs <= startOfToday + within * 86400000;
        }
        case 'license_type':
          return (u.license_type || '').trim().toUpperCase() === licenseType.trim().toUpperCase();
        case 'specific_users':
          return selectedUserIds.includes(u.id);
        default:
          return false;
      }
    });

    const seenTokens = new Set<string>();
    let pushCount = 0;
    matched.forEach((u) => {
      if (respectNotificationPref && !u.notification_enabled) return;
      if (!isValidExpoToken(u.expo_push_token)) return;
      const tok = u.expo_push_token!.trim();
      if (seenTokens.has(tok)) return;
      seenTokens.add(tok);
      pushCount += 1;
    });

    return {
      matchedCount: matched.length,
      pushCount: deliveryChannel === 'in_app_only' ? 0 : pushCount,
      inAppCount: deliveryChannel === 'push_only' ? 0 : matched.length,
    };
  }, [
    users,
    audienceType,
    inactiveDays,
    includeNeverActive,
    examWithinDays,
    licenseType,
    selectedUserIds,
    respectNotificationPref,
    deliveryChannel,
  ]);

  // Global KPI stats
  const kpis = useMemo(() => {
    const totalUsers = users.length;
    const validPushUsers = users.filter((u) => isValidExpoToken(u.expo_push_token) && u.notification_enabled).length;
    const pushCoveragePct = totalUsers > 0 ? Math.round((validPushUsers / totalUsers) * 100) : 0;

    const realCampaigns = campaigns.filter((c) => !c.is_test);
    const sentCampaigns = realCampaigns.filter((c) => ['sent', 'partial'].includes(c.status));
    const scheduledCampaigns = realCampaigns.filter((c) => c.status === 'scheduled');
    const totalPushDelivered = sentCampaigns.reduce((sum, c) => sum + (c.push_sent_count || 0), 0);

    let totalInApp = 0;
    let totalRead = 0;
    Object.values(readCountsMap).forEach((s) => {
      totalInApp += s.total_in_app;
      totalRead += s.read_count;
    });
    const avgReadRate = totalInApp > 0 ? Math.round((totalRead / totalInApp) * 100) : 0;

    return {
      totalUsers,
      validPushUsers,
      pushCoveragePct,
      sentCount: sentCampaigns.length,
      scheduledCount: scheduledCampaigns.length,
      totalPushDelivered,
      avgReadRate,
      totalRead,
      totalInApp,
    };
  }, [users, campaigns, readCountsMap]);

  const scheduledList = useMemo(
    () =>
      campaigns
        .filter((c) => c.status === 'scheduled' || c.status === 'processing')
        .sort((a, b) => {
          const ta = a.scheduled_at ? Date.parse(a.scheduled_at) : 0;
          const tb = b.scheduled_at ? Date.parse(b.scheduled_at) : 0;
          return ta - tb;
        }),
    [campaigns]
  );

  const historyList = useMemo(
    () =>
      campaigns.filter((c) => {
        if (!showTestCampaigns && c.is_test) return false;
        if (historyFilterStatus !== 'all' && c.status !== historyFilterStatus) return false;
        if (historyFilterStatus === 'all' && c.status === 'scheduled') return false;
        return true;
      }),
    [campaigns, showTestCampaigns, historyFilterStatus]
  );

  // Filtered user lists for Specific Users picker & Test Modal
  const filteredPickerUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    return users
      .filter((u) => {
        if (!q) return true;
        return (
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(isValidExpoToken(b.expo_push_token)) - Number(isValidExpoToken(a.expo_push_token)))
      .slice(0, 60);
  }, [users, userSearchQuery]);

  const filteredTestUsers = useMemo(() => {
    const q = testSearch.trim().toLowerCase();
    return users
      .filter((u) => {
        if (!q) return true;
        return (
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(isValidExpoToken(b.expo_push_token)) - Number(isValidExpoToken(a.expo_push_token)))
      .slice(0, 40);
  }, [users, testSearch]);

  // Apply quick template
  const applyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setBody(tpl.body);
    setNotificationType(tpl.type);
    setRoutePreset(tpl.route);
    setAudienceType(tpl.audience);
    if (tpl.audience === 'inactive_days') setInactiveDays(3);
    if (tpl.audience === 'exam_soon') setExamWithinDays(30);
    triggerAlert('success', `"${tpl.label}" şablonu yüklendi.`);
  };

  // Load a campaign into composer (for editing scheduled or cloning history)
  const loadCampaignIntoComposer = (camp: NotificationCampaign, asEdit: boolean) => {
    setEditingScheduledId(asEdit ? camp.id : null);
    setTitle(camp.title);
    setBody(camp.body);
    setNotificationType(camp.notification_type || 'info');
    setDeliveryChannel(camp.delivery_channel || 'both');
    setAudienceType(camp.audience_type || 'all');

    const f = camp.audience_filter || {};
    setRespectNotificationPref(f.respect_notification_pref !== false);
    if (f.inactive_days) setInactiveDays(Number(f.inactive_days));
    if (typeof f.include_never_active === 'boolean') setIncludeNeverActive(f.include_never_active);
    if (f.exam_within_days) setExamWithinDays(Number(f.exam_within_days));
    if (f.license_type) setLicenseType(String(f.license_type));
    if (Array.isArray(f.user_ids)) setSelectedUserIds(f.user_ids);

    const route = camp.target_route || '';
    const presetMatch = ROUTE_PRESETS.find((p) => p.value === route && !p.value.startsWith('__'));
    if (presetMatch) {
      setRoutePreset(route);
    } else if (route.startsWith('/quiz/') && exams.some((e) => `/quiz/${e.id}` === route)) {
      setRoutePreset('__specific_exam__');
      setSelectedExamRouteId(route.replace('/quiz/', ''));
    } else if (route) {
      setRoutePreset('__custom__');
      setCustomRoute(route);
    } else {
      setRoutePreset('');
    }

    if (asEdit && camp.scheduled_at) {
      setSendMode('scheduled');
      setScheduledDateTime(toLocalDatetimeInput(new Date(camp.scheduled_at)));
    } else {
      setSendMode('now');
    }

    setSubTab('composer');
  };

  const resetComposer = () => {
    setEditingScheduledId(null);
    setTitle('');
    setBody('');
    setNotificationType('info');
    setRoutePreset('');
    setSelectedExamRouteId('');
    setCustomRoute('');
    setDeliveryChannel('both');
    setAudienceType('all');
    setSelectedUserIds([]);
    setSendMode('now');
  };

  // Quick schedule helpers
  const setQuickSchedule = (preset: 'plus1h' | 'tonight20' | 'tomorrow10' | 'tomorrow20') => {
    const d = new Date();
    if (preset === 'plus1h') {
      d.setHours(d.getHours() + 1, d.getMinutes(), 0, 0);
    } else if (preset === 'tonight20') {
      d.setHours(20, 0, 0, 0);
      if (d.getTime() <= Date.now()) {
        d.setDate(d.getDate() + 1);
      }
    } else if (preset === 'tomorrow10') {
      d.setDate(d.getDate() + 1);
      d.setHours(10, 0, 0, 0);
    } else if (preset === 'tomorrow20') {
      d.setDate(d.getDate() + 1);
      d.setHours(20, 0, 0, 0);
    }
    setScheduledDateTime(toLocalDatetimeInput(d));
  };

  // Validate composer before submit
  const validateComposer = (): string | null => {
    if (!isUsingServiceRole) {
      return 'Bildirim göndermek için Ayarlar sekmesinden Service Role Key tanımlamalısınız.';
    }
    if (!title.trim()) return 'Bildirim başlığı boş bırakılamaz.';
    if (title.trim().length > 140) return 'Başlık en fazla 140 karakter olabilir.';
    if (!body.trim()) return 'Bildirim mesajı boş bırakılamaz.';
    if (body.trim().length > 600) return 'Mesaj en fazla 600 karakter olabilir.';
    if (audienceType === 'specific_users' && selectedUserIds.length === 0) {
      return 'En az bir kullanıcı seçmelisiniz.';
    }
    if (routePreset === '__specific_exam__' && !selectedExamRouteId) {
      return 'Lütfen yönlendirilecek deneme sınavını seçin.';
    }
    if (routePreset === '__custom__' && customRoute.trim() && !customRoute.trim().startsWith('/')) {
      return 'Özel rota "/" ile başlamalıdır (örn: /quiz/daily).';
    }
    if (sendMode === 'scheduled') {
      const parsed = new Date(scheduledDateTime);
      if (Number.isNaN(parsed.getTime())) {
        return 'Geçerli bir planlama tarihi ve saati seçin.';
      }
      if (parsed.getTime() < Date.now() + 30 * 1000) {
        return 'Zamanlanmış gönderim şu andan en az 1 dakika sonrası olmalıdır.';
      }
    }
    return null;
  };

  // Submit: Schedule or Immediate Send
  const handleConfirmSubmit = async () => {
    const errMsg = validateComposer();
    if (errMsg) {
      triggerAlert('error', errMsg);
      return;
    }

    setIsSubmitting(true);
    setShowConfirmModal(false);

    try {
      const baseRecord = {
        title: title.trim(),
        body: body.trim(),
        notification_type: notificationType,
        target_route: resolvedTargetRoute || null,
        audience_type: audienceType,
        audience_filter: currentAudienceFilter,
        delivery_channel: deliveryChannel,
        target_user_count: audienceEstimate.matchedCount,
        push_target_count: audienceEstimate.pushCount,
        is_test: false,
      };

      if (sendMode === 'scheduled') {
        const scheduledIso = new Date(scheduledDateTime).toISOString();

        if (editingScheduledId) {
          const { error } = await supabase
            .from('notification_campaigns')
            .update({
              ...baseRecord,
              status: 'scheduled',
              scheduled_at: scheduledIso,
            })
            .eq('id', editingScheduledId)
            .eq('status', 'scheduled');
          if (error) throw error;
          triggerAlert('success', `Zamanlanmış bildirim güncellendi (${formatDateTimeTR(scheduledIso)}).`);
        } else {
          const { error } = await supabase.from('notification_campaigns').insert({
            ...baseRecord,
            status: 'scheduled',
            scheduled_at: scheduledIso,
          });
          if (error) throw error;
          triggerAlert('success', `Bildirim ${formatDateTimeTR(scheduledIso)} tarihine planlandı.`);
        }

        resetComposer();
        await loadNotificationData();
        setSubTab('scheduled');
        return;
      }

      // Immediate Send: 1) Insert as draft -> 2) Dispatch via Edge Function
      const { data: created, error: insertError } = await supabase
        .from('notification_campaigns')
        .insert({
          ...baseRecord,
          status: 'draft',
          scheduled_at: null,
        })
        .select('id')
        .single();

      if (insertError || !created) {
        throw new Error(insertError?.message || 'Kampanya veritabanına kaydedilemedi.');
      }

      const dispatchRes = await invokePushFunction({
        action: 'send_campaign',
        campaign_id: created.id,
      });

      const resultCamp = dispatchRes?.campaign as NotificationCampaign | undefined;
      if (resultCamp) {
        triggerAlert(
          resultCamp.status === 'failed' ? 'error' : 'success',
          `Gönderim tamamlandı: ${resultCamp.push_sent_count} push, ${resultCamp.in_app_created_count} uygulama içi bildirim iletildi.${
            resultCamp.push_failed_count > 0 ? ` (${resultCamp.push_failed_count} hatalı)` : ''
          }`
        );
      } else {
        triggerAlert('success', 'Bildirim gönderildi.');
      }

      resetComposer();
      await loadNotificationData();
      setSubTab('history');
    } catch (err: any) {
      triggerAlert('error', `İşlem başarısız: ${err.message}`);
      await loadNotificationData();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Send Test Notification
  const handleSendTest = async () => {
    if (!testUserId) {
      triggerAlert('error', 'Lütfen test bildirimi gönderilecek bir kullanıcı seçin.');
      return;
    }
    if (!title.trim() || !body.trim()) {
      triggerAlert('error', 'Test göndermeden önce başlık ve mesajı doldurun.');
      return;
    }

    setIsSendingTest(true);
    setLastTestResult(null);
    try {
      const res = await invokePushFunction({
        action: 'send_test',
        user_id: testUserId,
        title: title.trim(),
        body: body.trim(),
        notification_type: notificationType,
        target_route: resolvedTargetRoute || null,
        delivery_channel: deliveryChannel,
      });
      const camp = res?.campaign as NotificationCampaign;
      setLastTestResult(camp || null);
      if (camp?.status === 'failed') {
        triggerAlert('error', camp.error_summary || 'Test bildirimi başarısız oldu.');
      } else {
        triggerAlert(
          'success',
          `Test bildirimi gönderildi! (Push: ${camp?.push_sent_count || 0}, Uygulama içi: ${camp?.in_app_created_count || 0})`
        );
      }
      loadNotificationData();
    } catch (err: any) {
      triggerAlert('error', `Test gönderimi hatası: ${err.message}`);
    } finally {
      setIsSendingTest(false);
    }
  };

  // Scheduled campaign actions
  const handleSendScheduledNow = async (camp: NotificationCampaign) => {
    if (!confirm(`"${camp.title}" bildirimini planlanan zamanı beklemeden ŞİMDİ göndermek istiyor musunuz?`)) {
      return;
    }
    setProcessingCampaignId(camp.id);
    try {
      const res = await invokePushFunction({
        action: 'send_campaign',
        campaign_id: camp.id,
      });
      const updated = res?.campaign as NotificationCampaign;
      triggerAlert(
        updated?.status === 'failed' ? 'error' : 'success',
        `Bildirim gönderildi: ${updated?.push_sent_count || 0} push, ${updated?.in_app_created_count || 0} uygulama içi.`
      );
      await loadNotificationData();
    } catch (err: any) {
      triggerAlert('error', `Gönderim hatası: ${err.message}`);
    } finally {
      setProcessingCampaignId(null);
    }
  };

  const handleCancelScheduled = async (camp: NotificationCampaign) => {
    if (!confirm(`"${camp.title}" planlanmış gönderimini iptal etmek istediğinize emin misiniz?`)) {
      return;
    }
    setProcessingCampaignId(camp.id);
    try {
      const { error } = await supabase
        .from('notification_campaigns')
        .update({ status: 'cancelled' })
        .eq('id', camp.id)
        .eq('status', 'scheduled');
      if (error) throw error;
      triggerAlert('success', 'Planlanmış bildirim iptal edildi.');
      await loadNotificationData();
    } catch (err: any) {
      triggerAlert('error', `İptal hatası: ${err.message}`);
    } finally {
      setProcessingCampaignId(null);
    }
  };

  const handleTriggerDueScheduled = async () => {
    setProcessingCampaignId('__cron__');
    try {
      const res = await invokePushFunction({ action: 'process_scheduled', max_batch: 10 });
      const count = res?.claimed_count || 0;
      if (count === 0) {
        triggerAlert('success', 'Zamanı gelmiş bekleyen kampanya bulunmuyor.');
      } else {
        triggerAlert('success', `${count} adet zamanı gelen kampanya işlendi ve gönderildi.`);
      }
      await loadNotificationData();
    } catch (err: any) {
      triggerAlert('error', `Zamanlı işleme hatası: ${err.message}`);
    } finally {
      setProcessingCampaignId(null);
    }
  };

  const handleDeleteCampaign = async (camp: NotificationCampaign) => {
    if (!confirm(`"${camp.title}" kampanya kaydını geçmişten silmek istiyor musunuz?`)) return;
    try {
      const { error } = await supabase.from('notification_campaigns').delete().eq('id', camp.id);
      if (error) throw error;
      triggerAlert('success', 'Kampanya kaydı silindi.');
      await loadNotificationData();
    } catch (err: any) {
      triggerAlert('error', `Silme hatası: ${err.message}`);
    }
  };

  const handleOpenLogsModal = async (camp: NotificationCampaign) => {
    setLogsModalCampaign(camp);
    setLoadingLogs(true);
    setDeliveryLogs([]);
    try {
      const { data, error } = await supabase
        .from('notification_delivery_logs')
        .select('*')
        .eq('campaign_id', camp.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      setDeliveryLogs((data || []) as DeliveryLogRow[]);
    } catch (err: any) {
      triggerAlert('error', `Teslimat logları okunamadı: ${err.message}`);
    } finally {
      setLoadingLogs(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    triggerAlert('success', `${label} panoya kopyalandı.`);
  };

  const TypeIcon = TYPE_META[notificationType].icon;

  return (
    <section className="notif-page">
      {/* Header */}
      <div className="notif-header">
        <div>
          <span className="dashboard-eyebrow">
            <Bell size={14} /> Bildirim & Kampanya Merkezi
          </span>
          <h2>Push & Uygulama İçi Bildirim Yönetimi</h2>
          <p>
            Segment bazlı anlık veya zamanlanmış push bildirimleri gönderin, uygulama içi zil
            merkezini senkronize edin ve okunma oranlarını canlı takip edin.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              loadNotificationData();
              if (isUsingServiceRole) runHealthCheck();
            }}
            className="btn btn-secondary"
            disabled={loadingData}
          >
            <RefreshCw size={15} className={loadingData ? 'spinner' : ''} style={loadingData ? { width: 15, height: 15, borderWidth: 2 } : undefined} />
            Yenile
          </button>
          <button
            type="button"
            onClick={() => setSubTab('setup')}
            className="btn btn-secondary"
          >
            <span
              className={`notif-status-dot ${
                !isUsingServiceRole || dbMissingError
                  ? 'err'
                  : healthStatus.checked
                    ? healthStatus.edgeOk
                      ? 'ok'
                      : 'err'
                    : 'warn'
              }`}
            />
            Sistem Durumu
          </button>
        </div>
      </div>

      {/* Service Role / DB Warnings */}
      {!isUsingServiceRole && (
        <div className="analytics-warning">
          <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>Admin Yetkisi (Service Role Key) Gerekli</strong>
            <p>
              Güvenlik gereği bildirim kampanyaları oluşturmak ve Edge Function üzerinden push
              göndermek için Ayarlar sekmesinden Supabase Service Role Key girmeniz gerekir.
            </p>
          </div>
          <button type="button" onClick={onGoToSettings} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
            Ayarlara Git
          </button>
        </div>
      )}

      {dbMissingError && (
        <div className="data-source-warning">
          <AlertCircle size={18} color="var(--color-danger)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong style={{ color: 'var(--color-danger)' }}>Veritabanı Kurulumu Bekleniyor</strong>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', marginTop: '0.2rem' }}>
              {dbMissingError}
            </p>
          </div>
          <button type="button" onClick={() => setSubTab('setup')} className="btn btn-secondary">
            Kurulum Rehberi
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="notif-kpi-grid">
        <article className="metric-card metric-cyan">
          <div className="metric-card-topline">
            <span className="metric-icon"><Smartphone size={19} /></span>
            <span className="badge badge-cyan">%{kpis.pushCoveragePct}</span>
          </div>
          <p className="metric-label">Aktif Push Cihazı</p>
          <p className="metric-value">{kpis.validPushUsers.toLocaleString('tr-TR')}</p>
          <p className="metric-detail">
            Toplam {kpis.totalUsers.toLocaleString('tr-TR')} kullanıcıdan bildirim açık & token'lı
          </p>
        </article>

        <article className="metric-card metric-violet">
          <div className="metric-card-topline">
            <span className="metric-icon"><Send size={19} /></span>
          </div>
          <p className="metric-label">Gönderilen Kampanya</p>
          <p className="metric-value">{kpis.sentCount.toLocaleString('tr-TR')}</p>
          <p className="metric-detail">
            Toplam {kpis.totalPushDelivered.toLocaleString('tr-TR')} push teslim edildi
          </p>
        </article>

        <article className="metric-card metric-amber">
          <div className="metric-card-topline">
            <span className="metric-icon"><Calendar size={19} /></span>
          </div>
          <p className="metric-label">Planlanan Gönderim</p>
          <p className="metric-value">{kpis.scheduledCount.toLocaleString('tr-TR')}</p>
          <p className="metric-detail">Zamanlanmış kuyrukta bekleyen kampanya</p>
        </article>

        <article className="metric-card metric-green">
          <div className="metric-card-topline">
            <span className="metric-icon"><Eye size={19} /></span>
          </div>
          <p className="metric-label">Uygulama İçi Okunma</p>
          <p className="metric-value">%{kpis.avgReadRate}</p>
          <p className="metric-detail">
            {kpis.totalRead.toLocaleString('tr-TR')} / {kpis.totalInApp.toLocaleString('tr-TR')} duyuru okundu
          </p>
        </article>
      </div>

      {/* Sub-Tabs */}
      <div className="notif-subtabs">
        <button
          type="button"
          className={`notif-subtab ${subTab === 'composer' ? 'notif-subtab-active' : ''}`}
          onClick={() => setSubTab('composer')}
        >
          <Send size={15} /> {editingScheduledId ? 'Planı Düzenle' : 'Yeni Bildirim Oluştur'}
        </button>
        <button
          type="button"
          className={`notif-subtab ${subTab === 'scheduled' ? 'notif-subtab-active' : ''}`}
          onClick={() => setSubTab('scheduled')}
        >
          <Clock size={15} /> Zamanlanmışlar
          <span className="notif-pill-count">{scheduledList.length}</span>
        </button>
        <button
          type="button"
          className={`notif-subtab ${subTab === 'history' ? 'notif-subtab-active' : ''}`}
          onClick={() => setSubTab('history')}
        >
          <Layers size={15} /> Geçmiş & Raporlar
          <span className="notif-pill-count">{historyList.length}</span>
        </button>
        <button
          type="button"
          className={`notif-subtab ${subTab === 'setup' ? 'notif-subtab-active' : ''}`}
          onClick={() => setSubTab('setup')}
        >
          <Wrench size={15} /> Altyapı & Durum
        </button>
      </div>

      {/* ────────────────── TAB 1: COMPOSER ────────────────── */}
      {subTab === 'composer' && (
        <div className="notif-composer-grid">
          {/* Left Column: Composer Form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {editingScheduledId && (
              <div className="analytics-warning" style={{ marginBottom: 0 }}>
                <Edit2 size={18} />
                <div style={{ flex: 1 }}>
                  <strong>Zamanlanmış Kampanyayı Düzenliyorsunuz</strong>
                  <p>Yaptığınız değişiklikler mevcut planlı gönderim kaydının üzerine yazılır.</p>
                </div>
                <button type="button" onClick={resetComposer} className="btn btn-secondary">
                  Düzenlemeyi İptal Et
                </button>
              </div>
            )}

            {/* 1. Content & Templates */}
            <div className="glass-panel notif-section-card">
              <div className="notif-section-title">
                <h3><Sparkles size={17} color="var(--color-primary-light)" /> 1. Bildirim İçeriği</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Hazır şablonla hızlı doldur
                </span>
              </div>

              <div className="notif-templates">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    className="notif-template-chip"
                    onClick={() => applyTemplate(tpl)}
                  >
                    <Sparkles size={12} /> {tpl.label}
                  </button>
                ))}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <div className="notif-field-header">
                  <label className="form-label">Bildirim Başlığı</label>
                  <span
                    className={`notif-char-count ${
                      title.length > 140 ? 'over' : title.length > 55 ? 'warn' : ''
                    }`}
                  >
                    {title.length} / 140 {title.length > 55 && title.length <= 140 ? '(kısa başlık önerilir)' : ''}
                  </span>
                </div>
                <input
                  type="text"
                  className="form-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={140}
                  placeholder="Örn: Yeni MEB Deneme Sınavı Yayında! 🚗"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <div className="notif-field-header">
                  <label className="form-label">Bildirim Mesajı</label>
                  <span
                    className={`notif-char-count ${
                      body.length > 600 ? 'over' : body.length > 160 ? 'warn' : ''
                    }`}
                  >
                    {body.length} / 600 {body.length > 160 && body.length <= 600 ? '(kilit ekranında kesilebilir)' : ''}
                  </span>
                </div>
                <textarea
                  className="form-textarea"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  maxLength={600}
                  placeholder="Kullanıcıya net, harekete geçirici ve kısa bir mesaj yazın..."
                  style={{ minHeight: '95px' }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Bildirim Tipi (Uygulama İçi İkon & Renk)</label>
                <div className="notif-type-grid">
                  {(Object.keys(TYPE_META) as NotificationType[]).map((t) => {
                    const meta = TYPE_META[t];
                    const IconComp = meta.icon;
                    return (
                      <button
                        key={t}
                        type="button"
                        className={`notif-choice-card ${notificationType === t ? 'active' : ''}`}
                        onClick={() => setNotificationType(t)}
                      >
                        <IconComp size={16} color={meta.color} />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Deep Link Routing */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Compass size={14} /> Tıklanınca Açılacak Ekran (Deep Link)
                </label>
                <select
                  className="form-select"
                  value={routePreset}
                  onChange={(e) => setRoutePreset(e.target.value)}
                >
                  {ROUTE_PRESETS.map((opt) => (
                    <option key={opt.value || 'none'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {routePreset === '__specific_exam__' && (
                  <select
                    className="form-select"
                    style={{ marginTop: '0.5rem' }}
                    value={selectedExamRouteId}
                    onChange={(e) => setSelectedExamRouteId(e.target.value)}
                  >
                    <option value="">-- Deneme sınavı seçin --</option>
                    {exams
                      .filter((e) => e.is_active)
                      .map((exam) => (
                        <option key={exam.id} value={exam.id}>
                          {exam.title}
                        </option>
                      ))}
                  </select>
                )}

                {routePreset === '__custom__' && (
                  <input
                    type="text"
                    className="form-input"
                    style={{ marginTop: '0.5rem' }}
                    value={customRoute}
                    onChange={(e) => setCustomRoute(e.target.value)}
                    placeholder="Örn: /quiz/trafik veya /study/trafik"
                  />
                )}
              </div>
            </div>

            {/* 2. Audience & Channel */}
            <div className="glass-panel notif-section-card">
              <div className="notif-section-title">
                <h3><Users size={17} color="var(--color-secondary)" /> 2. Hedef Kitle & Gönderim Kanalı</h3>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Gönderim Kanalı</label>
                <div className="notif-channel-grid">
                  <button
                    type="button"
                    className={`notif-channel-card ${deliveryChannel === 'both' ? 'active' : ''}`}
                    onClick={() => setDeliveryChannel('both')}
                  >
                    <strong><Bell size={14} /> Push + Uygulama İçi</strong>
                    <span>Hem telefona bildirim düşer hem de zil merkezinde kalıcı görünür (Önerilen).</span>
                  </button>
                  <button
                    type="button"
                    className={`notif-channel-card ${deliveryChannel === 'push_only' ? 'active' : ''}`}
                    onClick={() => setDeliveryChannel('push_only')}
                  >
                    <strong><Smartphone size={14} /> Sadece Push</strong>
                    <span>Yalnızca kilit ekranına push bildirimi gönderilir.</span>
                  </button>
                  <button
                    type="button"
                    className={`notif-channel-card ${deliveryChannel === 'in_app_only' ? 'active' : ''}`}
                    onClick={() => setDeliveryChannel('in_app_only')}
                  >
                    <strong><Info size={14} /> Sadece Uygulama İçi</strong>
                    <span>Telefonu titretmeden sadece uygulamadaki zil ikonuna eklenir.</span>
                  </button>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Hedef Segment</label>
                <select
                  className="form-select"
                  value={audienceType}
                  onChange={(e) => setAudienceType(e.target.value as AudienceType)}
                >
                  <option value="all">Tüm Kullanıcılar</option>
                  <option value="free">Sadece Ücretsiz (Free) Kullanıcılar</option>
                  <option value="premium">Sadece Premium Kullanıcılar</option>
                  <option value="inactive_days">Uzun Süredir Aktif Olmayanlar (Geri Kazanım)</option>
                  <option value="exam_soon">Sınav Tarihi Yaklaşanlar</option>
                  <option value="license_type">Belirli Ehliyet Sınıfı (A / B / C)</option>
                  <option value="specific_users">Seçili Kullanıcılar (Özel Liste)</option>
                </select>
              </div>

              {/* Dynamic Segment Filter Controls */}
              {audienceType === 'inactive_days' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem', borderRadius: '10px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-primary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span className="form-label">En az kaç gündür aktif değil?</span>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {[3, 7, 14, 30].map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={`notif-quick-time-btn ${inactiveDays === d ? 'range-button-active' : ''}`}
                          onClick={() => setInactiveDays(d)}
                        >
                          {d} Gün
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      className="form-input"
                      style={{ width: '88px', padding: '0.35rem 0.6rem' }}
                      value={inactiveDays}
                      onChange={(e) => setInactiveDays(Math.max(1, Number(e.target.value) || 1))}
                    />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={includeNeverActive}
                      onChange={(e) => setIncludeNeverActive(e.target.checked)}
                      style={{ width: 15, height: 15, accentColor: 'var(--color-primary)' }}
                    />
                    Hiç aktivite kaydı olmayan kullanıcıları da dahil et
                  </label>
                </div>
              )}

              {audienceType === 'exam_soon' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', padding: '1rem', borderRadius: '10px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-primary)' }}>
                  <span className="form-label">Sınavı önümüzdeki kaç gün içinde?</span>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    {[7, 15, 30, 60].map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`notif-quick-time-btn ${examWithinDays === d ? 'range-button-active' : ''}`}
                        onClick={() => setExamWithinDays(d)}
                      >
                        {d} Gün
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {audienceType === 'license_type' && (
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  {[
                    { code: 'B', label: 'B Sınıfı (Otomobil)' },
                    { code: 'A', label: 'A Sınıfı (Motosiklet)' },
                    { code: 'C', label: 'C/D Sınıfı (Ağır Vasıta)' },
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      className={`notif-choice-card ${licenseType === item.code ? 'active' : ''}`}
                      onClick={() => setLicenseType(item.code)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}

              {audienceType === 'specific_users' && (
                <div className="notif-user-picker">
                  <div style={{ padding: '0.7rem', display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                    <Search size={15} color="var(--text-muted)" />
                    <input
                      type="text"
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      placeholder="İsim, e-posta veya kullanıcı ID ara..."
                      style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontSize: '0.86rem' }}
                    />
                    {selectedUserIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedUserIds([])}
                        className="notif-quick-time-btn"
                      >
                        Temizle ({selectedUserIds.length})
                      </button>
                    )}
                  </div>
                  <div className="notif-user-picker-list">
                    {filteredPickerUsers.map((u) => {
                      const isSel = selectedUserIds.includes(u.id);
                      const hasTok = isValidExpoToken(u.expo_push_token);
                      return (
                        <label key={u.id} className={`notif-user-row ${isSel ? 'selected' : ''}`}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                            <input
                              type="checkbox"
                              checked={isSel}
                              onChange={() =>
                                setSelectedUserIds((prev) =>
                                  prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                                )
                              }
                              style={{ width: 15, height: 15, accentColor: 'var(--color-primary)' }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.full_name}</div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                {u.email || u.id.slice(0, 12) + '...'}
                              </div>
                            </div>
                          </div>
                          <span className={`badge ${hasTok ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.66rem' }}>
                            {hasTok ? 'Push Hazır' : 'Token Yok'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.85rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={respectNotificationPref}
                  onChange={(e) => setRespectNotificationPref(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: 'var(--color-primary)' }}
                />
                Ayarlardan bildirimleri kapatan kullanıcılara push gönderme (Önerilen)
              </label>

              {/* Live Reach Estimate Banner */}
              <div className="notif-reach-banner">
                <div className="notif-reach-stats">
                  <div className="notif-reach-stat">
                    <span>Eşleşen Kullanıcı</span>
                    <strong>{audienceEstimate.matchedCount.toLocaleString('tr-TR')}</strong>
                  </div>
                  <div className="notif-reach-stat">
                    <span>Push Ulaşacak Cihaz</span>
                    <strong style={{ color: 'var(--color-secondary)' }}>
                      {audienceEstimate.pushCount.toLocaleString('tr-TR')}
                    </strong>
                  </div>
                  <div className="notif-reach-stat">
                    <span>Uygulama İçi Zil</span>
                    <strong style={{ color: 'var(--color-primary-light)' }}>
                      {audienceEstimate.inAppCount.toLocaleString('tr-TR')}
                    </strong>
                  </div>
                </div>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  Ölü/geçersiz tokenlar gönderim sonrası otomatik temizlenir
                </span>
              </div>
            </div>

            {/* 3. Timing & Actions */}
            <div className="glass-panel notif-section-card">
              <div className="notif-section-title">
                <h3><Calendar size={17} color="var(--color-warning)" /> 3. Gönderim Zamanlaması</h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <button
                  type="button"
                  className={`notif-channel-card ${sendMode === 'now' ? 'active' : ''}`}
                  onClick={() => setSendMode('now')}
                  disabled={Boolean(editingScheduledId)}
                >
                  <strong><Send size={14} /> Hemen Gönder</strong>
                  <span>Onayladıktan hemen sonra Edge Function üzerinden anında iletilir.</span>
                </button>
                <button
                  type="button"
                  className={`notif-channel-card ${sendMode === 'scheduled' ? 'active' : ''}`}
                  onClick={() => setSendMode('scheduled')}
                >
                  <strong><Clock size={14} /> İleri Tarihe Planla</strong>
                  <span>Belirlediğiniz tarih ve saatte otomatik olarak gönderilir.</span>
                </button>
              </div>

              {sendMode === 'scheduled' && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">
                    Planlanan Tarih ve Saat (Yerel Saat: {Intl.DateTimeFormat().resolvedOptions().timeZone})
                  </label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={scheduledDateTime}
                    onChange={(e) => setScheduledDateTime(e.target.value)}
                    min={toLocalDatetimeInput(new Date())}
                  />
                  <div className="notif-quick-times">
                    <button type="button" className="notif-quick-time-btn" onClick={() => setQuickSchedule('plus1h')}>
                      +1 Saat Sonra
                    </button>
                    <button type="button" className="notif-quick-time-btn" onClick={() => setQuickSchedule('tonight20')}>
                      Bu Akşam 20:00
                    </button>
                    <button type="button" className="notif-quick-time-btn" onClick={() => setQuickSchedule('tomorrow10')}>
                      Yarın 10:00
                    </button>
                    <button type="button" className="notif-quick-time-btn" onClick={() => setQuickSchedule('tomorrow20')}>
                      Yarın 20:00
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.5rem', borderTop: '1px solid var(--border-primary)' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={isSubmitting || !isUsingServiceRole}
                  onClick={() => {
                    if (!title.trim() || !body.trim()) {
                      triggerAlert('error', 'Önce bildirim başlığı ve mesajını yazın.');
                      return;
                    }
                    setLastTestResult(null);
                    setShowTestModal(true);
                  }}
                >
                  <Smartphone size={16} /> Önce Test Gönder
                </button>

                <div style={{ display: 'flex', gap: '0.65rem' }}>
                  {(title || body) && (
                    <button type="button" className="btn btn-ghost" onClick={resetComposer}>
                      Temizle
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isSubmitting || !isUsingServiceRole || Boolean(dbMissingError)}
                    onClick={() => {
                      const err = validateComposer();
                      if (err) {
                        triggerAlert('error', err);
                        return;
                      }
                      setShowConfirmModal(true);
                    }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                        İşleniyor...
                      </>
                    ) : sendMode === 'scheduled' ? (
                      <>
                        <Calendar size={16} /> {editingScheduledId ? 'Planı Güncelle' : 'Gönderimi Planla'}
                      </>
                    ) : (
                      <>
                        <Send size={16} /> Bildirimi Gönder
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Mobile Preview */}
          <div className="notif-preview-sticky">
            <div className="glass-panel notif-section-card">
              <div className="notif-section-title">
                <h3><Smartphone size={17} color="var(--color-primary-light)" /> Canlı Önizleme</h3>
              </div>

              <div className="notif-preview-modes">
                <button
                  type="button"
                  className={`notif-preview-mode-btn ${previewMode === 'ios' ? 'active' : ''}`}
                  onClick={() => setPreviewMode('ios')}
                >
                  iOS Kilit Ekranı
                </button>
                <button
                  type="button"
                  className={`notif-preview-mode-btn ${previewMode === 'android' ? 'active' : ''}`}
                  onClick={() => setPreviewMode('android')}
                >
                  Android
                </button>
                <button
                  type="button"
                  className={`notif-preview-mode-btn ${previewMode === 'inapp' ? 'active' : ''}`}
                  onClick={() => setPreviewMode('inapp')}
                >
                  Uygulama İçi
                </button>
              </div>

              <div className="notif-phone-stage">
                <div className="notif-phone-statusbar">
                  <span>{new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
                  <span>5G • 100%</span>
                </div>

                {previewMode !== 'inapp' && (
                  <div className="notif-phone-clock">
                    <strong>{new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</strong>
                    <span>
                      {new Date().toLocaleDateString('tr-TR', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                      })}
                    </span>
                  </div>
                )}

                {previewMode === 'ios' && (
                  <div className="notif-ios-card">
                    <div className="notif-app-icon">EH</div>
                    <div className="notif-card-content">
                      <div className="notif-card-topline">
                        <span className="notif-card-title">{title.trim() || 'Bildirim Başlığı'}</span>
                        <span className="notif-card-time">şimdi</span>
                      </div>
                      <p className="notif-card-body">
                        {body.trim() || 'Bildirim mesajınız kilit ekranında bu şekilde görünecek.'}
                      </p>
                    </div>
                  </div>
                )}

                {previewMode === 'android' && (
                  <div className="notif-android-card">
                    <div className="notif-android-meta">
                      <Bell size={13} />
                      <span>Ehliyet Hocam</span>
                      <span style={{ color: 'var(--text-muted)' }}>• şimdi</span>
                    </div>
                    <div className="notif-card-title">{title.trim() || 'Bildirim Başlığı'}</div>
                    <p className="notif-card-body" style={{ color: '#cbd5e1' }}>
                      {body.trim() || 'Bildirim mesajınız Android bildirim çubuğunda bu şekilde görünecek.'}
                    </p>
                  </div>
                )}

                {previewMode === 'inapp' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.65)', fontWeight: 600 }}>
                      Uygulama İçi Bildirim Merkezi
                    </div>
                    <div className="notif-inapp-card">
                      <div
                        className="notif-inapp-icon"
                        style={{ background: TYPE_META[notificationType].bg }}
                      >
                        <TypeIcon size={19} color={TYPE_META[notificationType].color} />
                      </div>
                      <div className="notif-card-content">
                        <div className="notif-card-topline">
                          <span className="notif-card-title">{title.trim() || 'Bildirim Başlığı'}</span>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: '#3b82f6',
                              flexShrink: 0,
                            }}
                          />
                        </div>
                        <p className="notif-card-body" style={{ color: '#cbd5e1', marginBottom: '0.45rem' }}>
                          {body.trim() || 'Kullanıcı zil ikonuna bastığında bu kartı görecek.'}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                          <span>AZ ÖNCE</span>
                          {resolvedTargetRoute && (
                            <span style={{ color: '#60a5fa' }}>İncele →</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Summary */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Hedef Kitle:</span>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {describeAudience(audienceType, currentAudienceFilter)}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Kanal:</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{CHANNEL_LABELS[deliveryChannel]}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Yönlendirme:</span>
                  <strong style={{ color: 'var(--color-secondary)' }}>
                    {resolvedTargetRoute || 'Ana Sayfa'}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Zamanlama:</span>
                  <strong style={{ color: sendMode === 'scheduled' ? 'var(--color-warning)' : 'var(--color-success)' }}>
                    {sendMode === 'scheduled'
                      ? formatDateTimeTR(new Date(scheduledDateTime).toISOString())
                      : 'Anında Gönderim'}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────── TAB 2: SCHEDULED QUEUE ────────────────── */}
      {subTab === 'scheduled' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Zamanlanmış Gönderim Kuyruğu</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Planlanan bildirimler pg_cron tarafından dakikada bir otomatik kontrol edilip gönderilir.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!isUsingServiceRole || processingCampaignId === '__cron__'}
              onClick={handleTriggerDueScheduled}
            >
              {processingCampaignId === '__cron__' ? (
                <Loader2 size={15} className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />
              ) : (
                <Play size={15} />
              )}
              Zamanı Gelenleri Şimdi İşle
            </button>
          </div>

          {scheduledList.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Calendar size={42} style={{ margin: '0 auto 0.8rem', opacity: 0.5 }} />
              <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>
                Şu anda planlanmış bildirim bulunmuyor.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSendMode('scheduled');
                  setSubTab('composer');
                }}
              >
                <Clock size={15} /> Yeni Zamanlı Bildirim Planla
              </button>
            </div>
          ) : (
            <div className="notif-campaign-list">
              {scheduledList.map((camp) => {
                const cd = formatCountdown(camp.scheduled_at);
                const isBusy = processingCampaignId === camp.id;
                return (
                  <div key={camp.id} className="glass-panel notif-campaign-card">
                    <div className="notif-campaign-top">
                      <div style={{ flex: 1, minWidth: 240 }}>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                          <span className={`badge ${cd.isDue ? 'badge-warning' : 'badge-cyan'}`}>
                            <Clock size={11} style={{ marginRight: 4 }} />
                            {formatDateTimeTR(camp.scheduled_at)} ({cd.text})
                          </span>
                          <span className="badge badge-violet">
                            {describeAudience(camp.audience_type, camp.audience_filter)}
                          </span>
                          <span className="badge badge-success" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', borderColor: 'var(--border-primary)' }}>
                            {CHANNEL_LABELS[camp.delivery_channel]}
                          </span>
                        </div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.25rem' }}>{camp.title}</h4>
                        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{camp.body}</p>
                        {camp.target_route && (
                          <p style={{ fontSize: '0.78rem', color: 'var(--color-secondary)', marginTop: '0.35rem' }}>
                            Yönlendirme: <code>{camp.target_route}</code>
                          </p>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={isBusy || camp.status === 'processing'}
                          onClick={() => handleSendScheduledNow(camp)}
                        >
                          {isBusy ? (
                            <Loader2 size={14} className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                          ) : (
                            <Send size={14} />
                          )}
                          Şimdi Gönder
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={isBusy || camp.status === 'processing'}
                          onClick={() => loadCampaignIntoComposer(camp, true)}
                        >
                          <Edit2 size={14} /> Düzenle
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ color: 'var(--color-danger)' }}
                          disabled={isBusy || camp.status === 'processing'}
                          onClick={() => handleCancelScheduled(camp)}
                        >
                          <X size={14} /> İptal Et
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ────────────────── TAB 3: HISTORY & REPORTS ────────────────── */}
      {subTab === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Filter size={16} color="var(--text-muted)" />
              <select
                className="form-select"
                style={{ minWidth: '170px', padding: '0.45rem 0.75rem', fontSize: '0.85rem' }}
                value={historyFilterStatus}
                onChange={(e) => setHistoryFilterStatus(e.target.value as any)}
              >
                <option value="all">Tüm Durumlar</option>
                <option value="sent">Gönderildi</option>
                <option value="partial">Kısmi Başarı</option>
                <option value="failed">Başarısız</option>
                <option value="cancelled">İptal Edildi</option>
              </select>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={showTestCampaigns}
                  onChange={(e) => setShowTestCampaigns(e.target.checked)}
                  style={{ width: 15, height: 15, accentColor: 'var(--color-primary)' }}
                />
                Test gönderimlerini göster
              </label>
            </div>
          </div>

          {historyList.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Bell size={42} style={{ margin: '0 auto 0.8rem', opacity: 0.45 }} />
              <p>Seçili filtrelere uygun bildirim geçmişi bulunamadı.</p>
            </div>
          ) : (
            <div className="notif-campaign-list">
              {historyList.map((camp) => {
                const statusMeta = STATUS_META[camp.status] || STATUS_META.sent;
                const readStat = readCountsMap[camp.id];
                const readPct =
                  readStat && readStat.total_in_app > 0
                    ? Math.round((readStat.read_count / readStat.total_in_app) * 100)
                    : 0;
                const deliveryPct =
                  camp.push_target_count > 0
                    ? Math.round((camp.push_sent_count / camp.push_target_count) * 100)
                    : camp.in_app_created_count > 0
                      ? 100
                      : 0;

                return (
                  <div key={camp.id} className="glass-panel notif-campaign-card">
                    <div className="notif-campaign-top">
                      <div style={{ flex: 1, minWidth: 260 }}>
                        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                          <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
                          {camp.is_test && <span className="badge badge-warning">TEST</span>}
                          <span className="badge badge-violet">
                            {describeAudience(camp.audience_type, camp.audience_filter)}
                          </span>
                          <span className="badge badge-cyan">{CHANNEL_LABELS[camp.delivery_channel]}</span>
                        </div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.2rem' }}>{camp.title}</h4>
                        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{camp.body}</p>
                        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.45rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          <span>Gönderim: <strong style={{ color: 'var(--text-secondary)' }}>{formatDateTimeTR(camp.sent_at || camp.created_at)}</strong></span>
                          {camp.target_route && (
                            <span>Rota: <code style={{ color: 'var(--color-secondary)' }}>{camp.target_route}</code></span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                          onClick={() => handleOpenLogsModal(camp)}
                        >
                          <FileWarning size={14} /> Loglar
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                          onClick={() => loadCampaignIntoComposer(camp, false)}
                        >
                          <Copy size={14} /> Tekrar Kullan
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.45rem', color: 'var(--color-danger)' }}
                          title="Kaydı Sil"
                          onClick={() => handleDeleteCampaign(camp)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Metrics Strip */}
                    <div className="notif-campaign-metrics">
                      <div className="notif-mini-metric">
                        <span>Hedef Kullanıcı</span>
                        <strong>{camp.target_user_count.toLocaleString('tr-TR')}</strong>
                      </div>
                      <div className="notif-mini-metric">
                        <span>Push İletilen</span>
                        <strong style={{ color: 'var(--color-success)' }}>
                          {camp.push_sent_count.toLocaleString('tr-TR')} / {camp.push_target_count.toLocaleString('tr-TR')}
                        </strong>
                      </div>
                      <div className="notif-mini-metric">
                        <span>Push Hatalı / Temizlenen</span>
                        <strong style={{ color: camp.push_failed_count > 0 ? 'var(--color-danger)' : 'var(--text-secondary)' }}>
                          {camp.push_failed_count} {camp.invalid_tokens_cleaned > 0 ? `(${camp.invalid_tokens_cleaned} ölü token)` : ''}
                        </strong>
                      </div>
                      <div className="notif-mini-metric">
                        <span>Uygulama İçi</span>
                        <strong style={{ color: 'var(--color-primary-light)' }}>
                          {camp.in_app_created_count.toLocaleString('tr-TR')}
                        </strong>
                      </div>
                      <div className="notif-mini-metric">
                        <span>Okunma Oranı</span>
                        <strong style={{ color: 'var(--color-secondary)' }}>
                          {readStat ? `%${readPct} (${readStat.read_count})` : '—'}
                        </strong>
                      </div>
                    </div>

                    {camp.push_target_count > 0 && (
                      <div className="notif-progress-track">
                        <div className="notif-progress-fill" style={{ width: `${deliveryPct}%` }} />
                      </div>
                    )}

                    {camp.error_summary && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-danger)', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', padding: '0.6rem 0.85rem' }}>
                        <strong>Özet Hata:</strong> {camp.error_summary}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ────────────────── TAB 4: INFRASTRUCTURE & SETUP ────────────────── */}
      {subTab === 'setup' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
          <div className="glass-panel notif-section-card">
            <div className="notif-section-title">
              <h3><Wrench size={17} color="var(--color-secondary)" /> Canlı Altyapı Kontrolü</h3>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                onClick={runHealthCheck}
                disabled={healthStatus.loading || !isUsingServiceRole}
              >
                {healthStatus.loading ? 'Test Ediliyor...' : 'Tekrar Kontrol Et'}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>1. Admin Service Role Key</span>
                <span className={`badge ${isUsingServiceRole ? 'badge-success' : 'badge-danger'}`}>
                  {isUsingServiceRole ? 'Aktif' : 'Eksik'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>2. Bildirim Tabloları (SQL Migration)</span>
                <span className={`badge ${!dbMissingError ? 'badge-success' : 'badge-danger'}`}>
                  {!dbMissingError ? 'Kurulu' : 'Kurulmadı'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>3. Edge Function (send-push-notification)</span>
                <span className={`badge ${healthStatus.edgeOk ? 'badge-success' : 'badge-danger'}`}>
                  {healthStatus.checked ? (healthStatus.edgeOk ? 'Çalışıyor' : 'Erişilemiyor') : 'Bekliyor'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>4. Zamanlama Anahtarı (NOTIFICATION_CRON_SECRET)</span>
                <span className={`badge ${healthStatus.hasCronSecret ? 'badge-success' : 'badge-warning'}`}>
                  {healthStatus.checked ? (healthStatus.hasCronSecret ? 'Tanımlı' : 'Tanımlanmamış') : '—'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>5. Expo Enhanced Security (EXPO_ACCESS_TOKEN)</span>
                <span className={`badge ${healthStatus.hasExpoAccessToken ? 'badge-success' : 'badge-cyan'}`}>
                  {healthStatus.checked ? (healthStatus.hasExpoAccessToken ? 'Aktif' : 'Opsiyonel') : '—'}
                </span>
              </div>
            </div>

            {healthStatus.checked && (
              <div style={{ fontSize: '0.82rem', color: healthStatus.edgeOk ? 'var(--color-success)' : 'var(--color-danger)', background: 'rgba(0,0,0,0.22)', padding: '0.75rem', borderRadius: '8px' }}>
                {healthStatus.edgeMessage}
              </div>
            )}
          </div>

          <div className="glass-panel notif-section-card">
            <div className="notif-section-title">
              <h3><Check size={17} color="var(--color-success)" /> Tek Seferlik Kurulum Adımları</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '0.35rem' }}>
                  Adım 1: Veritabanı Migration'ı Çalıştır
                </strong>
                Supabase Dashboard → SQL Editor içinde şu dosyanın içeriğini çalıştırın:
                <div className="notif-code-block" style={{ marginTop: '0.4rem' }}>
                  supabase/migrations/20261207194500_create_notification_system.sql
                </div>
              </div>

              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '0.35rem' }}>
                  Adım 2: Edge Function'ı Deploy Et & Cron Secret Tanımla
                </strong>
                <div className="notif-code-block">
{`npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase secrets set NOTIFICATION_CRON_SECRET="<GUCLU_RASTGELE_ANAHTAR>"
npx supabase functions deploy send-push-notification --no-verify-jwt`}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ marginTop: '0.45rem', padding: '0.35rem 0.7rem', fontSize: '0.76rem' }}
                  onClick={() =>
                    copyToClipboard(
                      `npx supabase functions deploy send-push-notification --no-verify-jwt`,
                      'Deploy komutu'
                    )
                  }
                >
                  <Copy size={13} /> Deploy Komutunu Kopyala
                </button>
              </div>

              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '0.35rem' }}>
                  Adım 3: Zamanlı Gönderim (pg_cron) Aktifleştir
                </strong>
                Supabase SQL Editor'de şu dosyadaki iki placeholder'ı doldurup çalıştırın:
                <div className="notif-code-block" style={{ marginTop: '0.4rem' }}>
                  supabase/sql/setup_notification_cron.sql
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────── CONFIRM SEND MODAL ────────────────── */}
      {showConfirmModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {sendMode === 'scheduled' ? 'Zamanlı Gönderimi Onayla' : 'Bildirim Gönderimini Onayla'}
              </h3>
              <button type="button" onClick={() => setShowConfirmModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '1rem', borderRadius: '10px', background: 'rgba(0,0,0,0.25)', border: '1px solid var(--border-primary)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: '0.3rem' }}>{title}</div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{body}</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.86rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Hedef Segment:</span>
                  <strong>{describeAudience(audienceType, currentAudienceFilter)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Eşleşen Kullanıcı:</span>
                  <strong>{audienceEstimate.matchedCount.toLocaleString('tr-TR')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Push Gönderilecek Cihaz:</span>
                  <strong style={{ color: 'var(--color-secondary)' }}>
                    {audienceEstimate.pushCount.toLocaleString('tr-TR')}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Kanal:</span>
                  <strong>{CHANNEL_LABELS[deliveryChannel]}</strong>
                </div>
                {sendMode === 'scheduled' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Planlanan Zaman:</span>
                    <strong style={{ color: 'var(--color-warning)' }}>
                      {formatDateTimeTR(new Date(scheduledDateTime).toISOString())}
                    </strong>
                  </div>
                )}
              </div>

              {sendMode === 'now' && audienceEstimate.pushCount > 0 && (
                <div style={{ fontSize: '0.8rem', color: 'var(--color-warning)', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', padding: '0.7rem 0.9rem', borderRadius: '8px' }}>
                  Onayladığınızda bu bildirim geri alınamaz şekilde {audienceEstimate.pushCount} cihaza hemen gönderilecektir.
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowConfirmModal(false)}>
                Vazgeç
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmSubmit} disabled={isSubmitting}>
                {sendMode === 'scheduled' ? 'Evet, Planla' : 'Evet, Şimdi Gönder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────── TEST SEND MODAL ────────────────── */}
      {showTestModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '560px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Tek Cihaza Test Bildirimi Gönder</h3>
              <button type="button" onClick={() => setShowTestModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Tüm kullanıcılara göndermeden önce kendi hesabınızı veya bir test hesabını seçerek
                cihazınızda nasıl göründüğünü doğrulayın.
              </p>

              <div className="notif-user-picker">
                <div style={{ padding: '0.65rem 0.85rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <Search size={15} color="var(--text-muted)" />
                  <input
                    type="text"
                    value={testSearch}
                    onChange={(e) => setTestSearch(e.target.value)}
                    placeholder="Test kullanıcısı ara (isim / e-posta)..."
                    style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontSize: '0.86rem' }}
                  />
                </div>
                <div className="notif-user-picker-list">
                  {filteredTestUsers.map((u) => {
                    const hasTok = isValidExpoToken(u.expo_push_token);
                    const selected = testUserId === u.id;
                    return (
                      <div
                        key={u.id}
                        className={`notif-user-row ${selected ? 'selected' : ''}`}
                        onClick={() => setTestUserId(u.id)}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600 }}>{u.full_name}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {u.email || u.id.slice(0, 14) + '...'}
                          </div>
                        </div>
                        <span className={`badge ${hasTok ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.66rem' }}>
                          {hasTok ? 'Token Var' : 'Token Yok'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {lastTestResult && (
                <div
                  style={{
                    padding: '0.8rem 1rem',
                    borderRadius: '10px',
                    fontSize: '0.82rem',
                    background: lastTestResult.status === 'failed' ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                    border: `1px solid ${lastTestResult.status === 'failed' ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)'}`,
                  }}
                >
                  <strong>Sonuç ({STATUS_META[lastTestResult.status]?.label}):</strong> Push:{' '}
                  {lastTestResult.push_sent_count} başarılı / {lastTestResult.push_failed_count} hatalı •
                  Uygulama içi: {lastTestResult.in_app_created_count}
                  {lastTestResult.error_summary && (
                    <div style={{ marginTop: '0.35rem', color: 'var(--color-danger)' }}>
                      {lastTestResult.error_summary}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowTestModal(false)}>
                Kapat
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!testUserId || isSendingTest}
                onClick={handleSendTest}
              >
                {isSendingTest ? (
                  <>
                    <Loader2 size={15} className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />
                    Gönderiliyor...
                  </>
                ) : (
                  <>
                    <Send size={15} /> Test Gönder
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────── DELIVERY LOGS MODAL ────────────────── */}
      {logsModalCampaign && (
        <div className="modal-overlay">
          <div className="modal-content modal-content-large">
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Teslimat Logları</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{logsModalCampaign.title}</p>
              </div>
              <button type="button" onClick={() => setLogsModalCampaign(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {loadingLogs ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                  <Loader2 className="spinner" />
                </div>
              ) : deliveryLogs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                  <CheckCircle2 size={36} color="var(--color-success)" style={{ margin: '0 auto 0.5rem' }} />
                  <p>Bu kampanya için kayıtlı push teslimat hatası bulunmuyor.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '55vh', overflowY: 'auto' }}>
                  {deliveryLogs.map((log) => (
                    <div
                      key={log.id}
                      style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-primary)',
                        background: 'rgba(0,0,0,0.22)',
                        fontSize: '0.82rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                        <span className={`badge ${log.status === 'ok' ? 'badge-success' : 'badge-danger'}`}>
                          {log.status === 'ok' ? 'OK' : log.error_code || 'ERROR'}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {formatDateTimeTR(log.created_at)}
                        </span>
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        Kullanıcı: <code>{log.user_id || '—'}</code>
                      </div>
                      {log.error_message && (
                        <div style={{ color: 'var(--color-danger)', marginTop: '0.2rem' }}>{log.error_message}</div>
                      )}
                      {log.ticket_id && (
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem', marginTop: '0.2rem' }}>
                          Ticket: <code>{log.ticket_id}</code>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setLogsModalCampaign(null)}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
