-- Professional Push & In-App Notification System
-- Supports:
-- 1) Admin notification campaigns with audience segmentation & scheduling
-- 2) Synced in-app notification inbox (user_notifications) with read tracking
-- 3) Per-device delivery logs for troubleshooting failed Expo pushes
-- 4) Atomic scheduled campaign claiming for pg_cron

create extension if not exists pgcrypto;

-- ─── 1. Ensure notification columns exist on profiles ─────────────────────────
alter table public.profiles
    add column if not exists expo_push_token text,
    add column if not exists notification_enabled boolean default true;

create index if not exists profiles_expo_push_token_idx
    on public.profiles (id)
    where expo_push_token is not null and length(trim(expo_push_token)) > 0;

create index if not exists profiles_last_active_at_idx
    on public.profiles (last_active_at desc);

-- ─── 2. Notification Campaigns Table ──────────────────────────────────────────
create table if not exists public.notification_campaigns (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    body text not null,
    notification_type text not null default 'info',
    target_route text,
    extra_data jsonb not null default '{}'::jsonb,
    audience_type text not null default 'all',
    audience_filter jsonb not null default '{}'::jsonb,
    delivery_channel text not null default 'both',
    status text not null default 'draft',
    scheduled_at timestamptz,
    started_at timestamptz,
    sent_at timestamptz,
    target_user_count integer not null default 0,
    push_target_count integer not null default 0,
    push_sent_count integer not null default 0,
    push_failed_count integer not null default 0,
    in_app_created_count integer not null default 0,
    invalid_tokens_cleaned integer not null default 0,
    error_summary text,
    is_test boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint notification_campaigns_title_len
        check (length(trim(title)) between 1 and 140),
    constraint notification_campaigns_body_len
        check (length(trim(body)) between 1 and 600),
    constraint notification_campaigns_type_check
        check (notification_type in ('info', 'success', 'warning', 'system')),
    constraint notification_campaigns_audience_type_check
        check (audience_type in ('all', 'free', 'premium', 'inactive_days', 'exam_soon', 'license_type', 'specific_users')),
    constraint notification_campaigns_channel_check
        check (delivery_channel in ('both', 'push_only', 'in_app_only')),
    constraint notification_campaigns_status_check
        check (status in ('draft', 'scheduled', 'processing', 'sent', 'partial', 'failed', 'cancelled')),
    constraint notification_campaigns_extra_data_object
        check (jsonb_typeof(extra_data) = 'object'),
    constraint notification_campaigns_audience_filter_object
        check (jsonb_typeof(audience_filter) = 'object')
);

create index if not exists notification_campaigns_created_at_idx
    on public.notification_campaigns (created_at desc);

create index if not exists notification_campaigns_scheduled_due_idx
    on public.notification_campaigns (scheduled_at asc)
    where status = 'scheduled' and scheduled_at is not null;

create index if not exists notification_campaigns_status_idx
    on public.notification_campaigns (status, created_at desc);

-- Auto-update updated_at trigger
create or replace function public.set_notification_campaigns_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists trg_notification_campaigns_updated_at on public.notification_campaigns;
create trigger trg_notification_campaigns_updated_at
    before update on public.notification_campaigns
    for each row
    execute function public.set_notification_campaigns_updated_at();

-- ─── 3. User In-App Notifications Table ───────────────────────────────────────
create table if not exists public.user_notifications (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    campaign_id uuid references public.notification_campaigns (id) on delete set null,
    title text not null,
    message text not null,
    type text not null default 'info',
    data jsonb not null default '{}'::jsonb,
    is_read boolean not null default false,
    read_at timestamptz,
    created_at timestamptz not null default now(),

    constraint user_notifications_title_len
        check (length(trim(title)) between 1 and 140),
    constraint user_notifications_message_len
        check (length(trim(message)) between 1 and 600),
    constraint user_notifications_type_check
        check (type in ('info', 'success', 'warning', 'system')),
    constraint user_notifications_data_object
        check (jsonb_typeof(data) = 'object')
);

-- Non-partial unique constraint so PostgREST upsert (onConflict: "user_id,campaign_id") works natively.
-- In PostgreSQL, NULLs are distinct, so multiple non-campaign notifications per user are still allowed.
drop index if exists public.user_notifications_user_campaign_uidx;
do $$
begin
    if not exists (
        select 1
        from pg_constraint
        where conname = 'user_notifications_user_campaign_key'
    ) then
        alter table public.user_notifications
            add constraint user_notifications_user_campaign_key
            unique (user_id, campaign_id);
    end if;
end $$;

create index if not exists user_notifications_user_created_idx
    on public.user_notifications (user_id, created_at desc);

create index if not exists user_notifications_user_unread_idx
    on public.user_notifications (user_id)
    where is_read = false;

create index if not exists user_notifications_campaign_idx
    on public.user_notifications (campaign_id, is_read)
    where campaign_id is not null;

-- ─── 4. Per-Device Push Delivery Logs Table ───────────────────────────────────
create table if not exists public.notification_delivery_logs (
    id uuid primary key default gen_random_uuid(),
    campaign_id uuid not null references public.notification_campaigns (id) on delete cascade,
    user_id uuid references auth.users (id) on delete set null,
    expo_push_token text,
    status text not null,
    ticket_id text,
    error_code text,
    error_message text,
    created_at timestamptz not null default now(),

    constraint notification_delivery_logs_status_check
        check (status in ('ok', 'error'))
);

create index if not exists notification_delivery_logs_campaign_status_idx
    on public.notification_delivery_logs (campaign_id, status, created_at desc);

-- ─── 5. Row Level Security & Grants ───────────────────────────────────────────
alter table public.notification_campaigns enable row level security;
alter table public.user_notifications enable row level security;
alter table public.notification_delivery_logs enable row level security;

-- Campaigns: service_role only
revoke all on table public.notification_campaigns from anon, authenticated;
grant select, insert, update, delete on table public.notification_campaigns to service_role;

-- Delivery logs: service_role only
revoke all on table public.notification_delivery_logs from anon, authenticated;
grant select, insert, update, delete on table public.notification_delivery_logs to service_role;

-- User notifications: users can read, mark read, and delete their own notifications
revoke all on table public.user_notifications from anon, authenticated;
grant select, delete on table public.user_notifications to authenticated;
grant update (is_read, read_at) on table public.user_notifications to authenticated;
grant select, insert, update, delete on table public.user_notifications to service_role;

drop policy if exists "user_notifications_select_own" on public.user_notifications;
create policy "user_notifications_select_own"
    on public.user_notifications
    for select
    to authenticated
    using (user_id = auth.uid());

drop policy if exists "user_notifications_update_own" on public.user_notifications;
create policy "user_notifications_update_own"
    on public.user_notifications
    for update
    to authenticated
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

drop policy if exists "user_notifications_delete_own" on public.user_notifications;
create policy "user_notifications_delete_own"
    on public.user_notifications
    for delete
    to authenticated
    using (user_id = auth.uid());

-- ─── 6. Helper RPC Functions ──────────────────────────────────────────────────

-- Atomically claim due scheduled campaigns so concurrent cron runs never double-send
create or replace function public.claim_due_notification_campaigns(max_batch integer default 5)
returns setof public.notification_campaigns
language plpgsql
security definer
set search_path = public
as $$
begin
    return query
    with due as (
        select id
        from public.notification_campaigns
        where status = 'scheduled'
          and scheduled_at is not null
          and scheduled_at <= now()
        order by scheduled_at asc
        limit greatest(1, least(coalesce(max_batch, 5), 25))
        for update skip locked
    )
    update public.notification_campaigns nc
    set
        status = 'processing',
        started_at = now(),
        error_summary = null
    from due
    where nc.id = due.id
    returning nc.*;
end;
$$;

revoke all on function public.claim_due_notification_campaigns(integer) from public, anon, authenticated;
grant execute on function public.claim_due_notification_campaigns(integer) to service_role;

-- Campaign in-app read stats for Admin Panel reporting
create or replace function public.get_notification_campaign_read_counts(p_campaign_ids uuid[])
returns table (
    campaign_id uuid,
    total_in_app bigint,
    read_count bigint
)
language sql
security definer
set search_path = public
as $$
    select
        un.campaign_id,
        count(*)::bigint as total_in_app,
        count(*) filter (where un.is_read = true)::bigint as read_count
    from public.user_notifications un
    where un.campaign_id = any(p_campaign_ids)
    group by un.campaign_id;
$$;

revoke all on function public.get_notification_campaign_read_counts(uuid[]) from public, anon, authenticated;
grant execute on function public.get_notification_campaign_read_counts(uuid[]) to service_role;

-- Enable Supabase Realtime on user_notifications so open apps receive in-app notifications immediately
do $$
begin
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
        if not exists (
            select 1
            from pg_publication_tables
            where pubname = 'supabase_realtime'
              and schemaname = 'public'
              and tablename = 'user_notifications'
        ) then
            alter publication supabase_realtime add table public.user_notifications;
        end if;
    end if;
end $$;

comment on table public.notification_campaigns is
    'Admin-authored push and in-app notification campaigns with segmentation and scheduling.';
comment on table public.user_notifications is
    'Per-user synced in-app notification inbox displayed inside the mobile app.';
comment on table public.notification_delivery_logs is
    'Per-device Expo Push API ticket/error log for campaign diagnostics.';

notify pgrst, 'reload schema';
