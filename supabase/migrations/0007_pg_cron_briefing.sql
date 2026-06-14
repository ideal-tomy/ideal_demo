-- Morning briefing cron (JST 6:00 = UTC 21:00 previous day)
-- Requires pg_cron and pg_net extensions enabled in Supabase dashboard.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Document recurrence cron (JST 7:00 = UTC 22:00 previous day)
-- select cron.schedule(
--   'document-recurrence-drafts',
--   '0 22 * * *',
--   $$
--   select net.http_post(
--     url := 'https://YOUR_APP_URL/api/documents/recurrence',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer YOUR_CRON_SECRET'
--     ),
--     body := '{}'::jsonb
--   );
--   $$
-- );

-- select cron.schedule(
--   'morning-briefing',
--   '0 21 * * *',
--   $$
--   select net.http_post(
--     url := 'https://YOUR_APP_URL/api/briefing',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer YOUR_CRON_SECRET'
--     ),
--     body := '{}'::jsonb
--   );
--   $$
-- );
