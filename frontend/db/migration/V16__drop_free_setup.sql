-- Theo yeu cau chu shop 29/12/2026: khong con hua setup mien phi 3 lan.
UPDATE site_settings
   SET value = (SELECT coalesce(jsonb_agg(t.v ORDER BY t.n), '[]'::jsonb)
                  FROM jsonb_array_elements(value) WITH ORDINALITY AS t (v, n)
                 WHERE t.v <> '"Setup 3 lần miễn phí từ lúc mua đàn"'),
       updated_at = now()
 WHERE key = 'trust_points' AND jsonb_typeof(value) = 'array';

UPDATE site_settings
   SET value = (SELECT coalesce(jsonb_agg(t.v ORDER BY t.n), '[]'::jsonb)
                  FROM jsonb_array_elements(value) WITH ORDINALITY AS t (v, n)
                 WHERE t.v ->> 'text' IS DISTINCT FROM '**Setup miễn phí 3 lần** từ lúc mua đàn.'),
       updated_at = now()
 WHERE key = 'buybox_promises' AND jsonb_typeof(value) = 'array';
