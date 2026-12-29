-- Theo yeu cau chu shop 29/12/2026: mua dan duoc tang bao dan, capo, phim gay.
-- Dat ngay sau dong bao hanh. Da co dong qua tang thi khong them nua.
UPDATE site_settings
   SET value = (SELECT jsonb_agg(x.v ORDER BY x.n)
                  FROM (SELECT t.v, t.n::numeric AS n
                          FROM jsonb_array_elements(value) WITH ORDINALITY AS t (v, n)
                        UNION ALL
                        SELECT '{"icon": "gift", "text": "**Tặng kèm khi mua đàn:** bao đàn, capo, phím gảy."}'::jsonb,
                               coalesce((SELECT min(s.n) + 0.5
                                           FROM jsonb_array_elements(value) WITH ORDINALITY AS s (v, n)
                                          WHERE s.v ->> 'icon' = 'shield'), 1000)) AS x),
       updated_at = now()
 WHERE key = 'buybox_promises'
   AND jsonb_typeof(value) = 'array'
   AND value::text NOT ILIKE '%tặng kèm%';
