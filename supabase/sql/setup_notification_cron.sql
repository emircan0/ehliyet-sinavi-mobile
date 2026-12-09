-- Scheduled Push Notifications Cron Setup (pg_cron + pg_net)
-- ---------------------------------------------------------------------------
-- Run this ONCE in Supabase Dashboard -> SQL Editor AFTER:
--   1. Running supabase/migrations/20261207194500_create_notification_system.sql
--   2. Deploying the Edge Function: supabase functions deploy send-push-notification --no-verify-jwt
--   3. Setting the secret on Supabase Edge Functions:
--        supabase secrets set NOTIFICATION_CRON_SECRET="your-strong-random-secret"
--
-- Replace the two placeholders below before running:
--   - <YOUR_PROJECT_REF>       -> e.g. abcdefghijklmnop (from your Supabase URL)
--   - <YOUR_CRON_SECRET>       -> the exact same value set as NOTIFICATION_CRON_SECRET
-- ---------------------------------------------------------------------------

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Remove old schedule if re-running this script
do $$
declare
    v_job_id bigint;
begin
    select jobid into v_job_id
    from cron.job
    where jobname = 'process-scheduled-notifications';

    if v_job_id is not null then
        perform cron.unschedule(v_job_id);
    end if;
end $$;

-- Trigger Edge Function every minute to dispatch any due scheduled campaigns
select cron.schedule(
    'process-scheduled-notifications',
    '* * * * *',
    $$
    select net.http_post(
        url := 'https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/send-push-notification',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'x-cron-secret', '<YOUR_CRON_SECRET>'
        ),
        body := jsonb_build_object(
            'action', 'process_scheduled',
            'max_batch', 5
        )
    ) as request_id;
    $$
);

-- Verify the scheduled job is registered:
select jobid, jobname, schedule, active from cron.job where jobname = 'process-scheduled-notifications';
