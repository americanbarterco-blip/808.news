-- Claudia Green Hawaii desk: files credited headlines and NWS alerts into 808_news_reports.
-- Pause: select cron.unschedule('808-claudia-desk');
create or replace function public.news808_claudia_desk() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  -- retire alerts the weather service has withdrawn
  update "808_news_reports" r set published = false
   where r.id like 'nws-%' and r.published and exists (
     select 1 from "808_news_feed_items" i
      where i.source_key = 'nws-hawaii' and i.status <> 'published' and r.id = 'nws-' || md5(i.article_url));

  with pick as (
    select i.*, regexp_replace(i.source_name, '\s+—\s+Latest News$', '') as outlet,
           (i.source_key = 'nws-hawaii') as is_nws
      from "808_news_feed_items" i
      join "808_news_feed_sources" s on s.source_key = i.source_key
     where i.status = 'published'
       and i.category in ('news','government','weather')
       and i.published_at between now() - interval '12 hours' and now()
       and (s.default_area <> 'Statewide' and i.source_key <> 'star-advertiser'
            or (i.category <> 'news' and i.source_key <> 'usgs-volcano')
            or (i.title || ' ' || i.summary) ~* '\m(hawai|o[ʻ‘'']?ahu|honolulu|waik|maui|kaua|moloka|l[aā]na[ʻ‘'']?i|hilo|kona|kapolei|k[aā]ne[ʻ‘''’]?ohe|big island|k[iī]lauea)')
       and not exists (select 1 from "808_news_reports" r
            where r.id in ('auto-' || md5(i.article_url), 'nws-' || md5(i.article_url))
               or r.headline = left(i.title, 180))
     order by (i.source_key = 'nws-hawaii') desc, i.published_at desc
     limit 10)
  insert into "808_news_reports" (id, ts, kind, dateline, confidence, headline, summary, tags, sources, uncertain)
  select case when is_nws then 'nws-' else 'auto-' end || md5(article_url),
         published_at,
         case when is_nws then 'VERIFIED' else 'FIELD' end,
         island_area,
         case when is_nws then 'confirmed' else 'developing' end,
         left(title, 180),
         case when is_nws then left('The National Weather Service reports: ' || summary, 4000)
              else outlet || ' reports this story. Claudia has not independently confirmed it; open the original report for the full details.' end,
         case when is_nws then array['weather','nws'] else array['reported'] end,
         jsonb_build_array(jsonb_build_object('label', outlet, 'url', article_url)),
         case when is_nws then '[]'::jsonb
              else jsonb_build_array('Details come from the linked outlet and have not been independently verified by HI808.news') end
    from pick
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.news808_claudia_desk() from public, anon, authenticated;
select cron.schedule('808-claudia-desk', '*/10 * * * *', 'select public.news808_claudia_desk()');
