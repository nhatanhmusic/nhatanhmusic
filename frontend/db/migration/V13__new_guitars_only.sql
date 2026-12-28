-- Shop chi ban dan moi: bo loi nhac toi dan cu, muc tinh trang va khuyet diem.
-- Chi thay cau con nguyen ban goc. Cau nao chu shop da tu sua thi giu nguyen.
DO $$
DECLARE
  n RECORD;
BEGIN
  FOR n IN
    SELECT * FROM (VALUES
      ('home_hero', '{stats,1,label}', 'bảo hành cả đàn cũ', 'bảo hành'),
      ('placeholder_pages', '{bao-hanh,body}',
       'Bảo hành 3 năm của shop, áp dụng cả với đàn đã qua sử dụng.',
       'Đàn mua tại shop được bảo hành 3 năm.'),
      ('product_page', '{availableLine}',
       'Chỉ có một cây này · đang ở showroom, thử được ngay',
       'Đang có tại showroom, thử được ngay')
    ) AS v (setting, path, old_text, new_text)
  LOOP
    UPDATE site_settings
       SET value = jsonb_set(value, n.path::text[], to_jsonb(n.new_text)),
           updated_at = now()
     WHERE key = n.setting
       AND value #>> n.path::text[] = n.old_text;
  END LOOP;
END $$;

UPDATE site_settings
   SET value = (SELECT jsonb_agg(CASE WHEN t.v ->> 'text' = 'Bảo hành 3 năm của shop — áp dụng cả với đàn đã qua sử dụng.'
                                      THEN jsonb_set(t.v, '{text}', '"Bảo hành 3 năm."') ELSE t.v END ORDER BY t.n)
                  FROM jsonb_array_elements(value) WITH ORDINALITY AS t (v, n)),
       updated_at = now()
 WHERE key = 'buybox_promises' AND jsonb_typeof(value) = 'array' AND jsonb_array_length(value) > 0;

-- Hai khoi nay khong con tren web.
UPDATE site_settings SET value = value - 'grades' WHERE key = 'home_sections';
UPDATE site_settings
   SET value = value - ARRAY['flawsEyebrow', 'flawsTitle', 'flawsBody', 'flawsNone']
 WHERE key = 'product_page';
