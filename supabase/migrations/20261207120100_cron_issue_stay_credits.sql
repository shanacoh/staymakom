-- Tâche planifiée : rattrapage des crédits expérience des séjours hôtel, toutes les 10 minutes.
-- Même mécanique que reconcile-standalone-bookings (secret interne lu dans le coffre de la base).
select cron.unschedule('issue-stay-credits-10min')
where exists (select 1 from cron.job where jobname = 'issue-stay-credits-10min');

select cron.schedule(
  'issue-stay-credits-10min',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://uqeipzfdhyjkjzvqbkeu.supabase.co/functions/v1/issue-stay-credits',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'internal_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
