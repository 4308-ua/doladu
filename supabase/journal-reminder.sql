-- Нагадування в Telegram про «Як ти?», якщо до обраного часу (settings.journalAt, хв) за сьогодні нічого не записано.
-- Планер кладе в data->'tg' лише дати, коли запис уже є (journaled), без змісту щоденника.
create or replace function public.send_journal_reminders()
returns void language plpgsql security definer set search_path = public as $$
declare
  tok text;
  r record;
  chat text;
  at_min int;
  today date := (now() at time zone 'Europe/Kyiv')::date;
  nowmin int := extract(hour from now() at time zone 'Europe/Kyiv')::int * 60 + extract(minute from now() at time zone 'Europe/Kyiv')::int;
  ds text := to_char((now() at time zone 'Europe/Kyiv')::date, 'YYYY-MM-DD');
begin
  select token into tok from bot_config where id = 1;
  if tok is null or tok like 'ВСТАВ%' then return; end if;
  for r in select user_id, data->'tg' as tg from planner where jsonb_typeof(data->'tg') = 'object' loop
    chat := nullif(trim(r.tg->'settings'->>'tgChat'), '');
    continue when chat is null;
    at_min := coalesce((r.tg->'settings'->>'journalAt')::int, -1);
    continue when at_min < 0;
    -- вікно 3 хв, якщо запуск трохи запізнився
    continue when not (nowmin >= at_min and nowmin < at_min + 3);
    continue when coalesce(r.tg->'journaled' ? ds, false);
    insert into reminders_sent (user_id, key) values (r.user_id, 'jr:' || ds) on conflict do nothing;
    continue when not found;
    perform lad_send(tok, chat,
      '<b>■ ЯК ТИ СЬОГОДНІ?</b>' || E'\n' ||
      'Запиши стан і оцінку дня, поки він ще свіжий. Вистачить хвилини.' || E'\n\n' ||
      '<a href="https://4308-ua.github.io/doladu/#journal">Відкрити «Як ти?» →</a>');
  end loop;
end $$;

-- щохвилини, як і решта нагадувань
select cron.schedule('lad-journal', '* * * * *', 'select public.send_journal_reminders()');
