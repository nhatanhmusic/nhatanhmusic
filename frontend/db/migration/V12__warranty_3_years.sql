-- Theo yeu cau chu shop 28/12/2026: bao hanh 3 nam; bo thang danh gia tinh trang, doi tra
-- va chinh sach bao mat. Noi dung cu van con nguyen van trong V7 neu can lay lai.
DELETE FROM site_settings WHERE key = 'grade_meanings';

-- Danh sach: bo muc doi tra, sua muc bao hanh, giu nguyen thu tu.
UPDATE site_settings
   SET value = (SELECT coalesce(jsonb_agg(CASE WHEN t.v = '"Bảo hành 12 tháng"' THEN '"Bảo hành 3 năm"'::jsonb ELSE t.v END ORDER BY t.n), '[]'::jsonb)
                  FROM jsonb_array_elements(value) WITH ORDINALITY AS t (v, n)
                 WHERE t.v <> '"Đổi trả trong 7 ngày"'),
       updated_at = now()
 WHERE key = 'trust_points' AND jsonb_typeof(value) = 'array';

UPDATE site_settings
   SET value = (SELECT coalesce(jsonb_agg(
                         CASE WHEN t.v ->> 'text' = 'Bảo hành 12 tháng của shop — áp dụng cả với đàn đã qua sử dụng.'
                              THEN jsonb_set(t.v, '{text}', '"Bảo hành 3 năm của shop — áp dụng cả với đàn đã qua sử dụng."')
                              ELSE t.v END ORDER BY t.n), '[]'::jsonb)
                  FROM jsonb_array_elements(value) WITH ORDINALITY AS t (v, n)
                 WHERE t.v ->> 'text' IS DISTINCT FROM 'Đổi trả trong 7 ngày nếu đàn không đúng như mô tả — shop chịu phí ship chiều về.'),
       updated_at = now()
 WHERE key = 'buybox_promises' AND jsonb_typeof(value) = 'array';

-- Chi thay cau con nguyen ban goc. Cau nao chu shop da tu sua thi giu nguyen.
DO $$
DECLARE
  n RECORD;
BEGIN
  FOR n IN
    SELECT * FROM (VALUES
      ('home_hero', '{stats,1,value}', '12 tháng', '3 năm'),
      ('placeholder_pages', '{bao-hanh,title}', 'Bảo hành & đổi trả', 'Bảo hành'),
      ('placeholder_pages', '{bao-hanh,body}',
       E'Bảo hành 12 tháng của shop áp dụng cả với đàn đã qua sử dụng.\n\nĐổi trả trong 7 ngày nếu đàn không đúng mô tả, shop chịu phí ship chiều về.\n\nVăn bản đầy đủ đang được soạn.',
       'Bảo hành 3 năm của shop, áp dụng cả với đàn đã qua sử dụng.'),
      ('product_page', '{flawsBody}',
       'Mọi vết trên đàn đều được ghi ra đây và chụp cận. Nếu bạn nhận đàn và thấy một vết không có trong danh sách này, shop nhận lại và hoàn tiền.',
       'Mọi vết trên đàn đều được ghi ra đây và chụp cận.'),
      ('footer', '{privacyNote}',
       'Shop chỉ dùng thông tin của bạn để xử lý đơn và liên hệ về đàn — không bán, không chia sẻ cho bên thứ ba.', '')
    ) AS v (setting, path, old_text, new_text)
  LOOP
    UPDATE site_settings
       SET value = jsonb_set(value, n.path::text[], to_jsonb(n.new_text)),
           updated_at = now()
     WHERE key = n.setting
       AND value #>> n.path::text[] = n.old_text;
  END LOOP;
END $$;

-- Chan trang: bo link toi hai trang da xoa, doi ten link bao hanh, bo cot nao het link.
UPDATE site_settings
   SET value = jsonb_set(value, '{columns}', (
         SELECT coalesce(jsonb_agg(c.col ORDER BY c.ord), '[]'::jsonb)
           FROM (
             SELECT t.ord, jsonb_set(t.col, '{links}',
                      (SELECT coalesce(jsonb_agg(
                                CASE WHEN l.link ->> 'label' = 'Bảo hành & đổi trả'
                                     THEN jsonb_set(l.link, '{label}', '"Bảo hành"') ELSE l.link END ORDER BY l.n), '[]'::jsonb)
                         FROM jsonb_array_elements(t.col -> 'links') WITH ORDINALITY AS l (link, n)
                        WHERE coalesce(l.link ->> 'href', '') NOT IN ('/thang-tinh-trang', '/chinh-sach-bao-mat'))) AS col
               FROM jsonb_array_elements(value -> 'columns') WITH ORDINALITY AS t (col, ord)
           ) AS c
          WHERE jsonb_array_length(c.col -> 'links') > 0)),
       updated_at = now()
 WHERE key = 'footer' AND jsonb_typeof(value -> 'columns') = 'array';

-- Hai cot con lai moi cot dung mot link thi gop lam mot.
UPDATE site_settings
   SET value = jsonb_set(value, '{columns}', jsonb_build_array(
         value #> '{columns,0}',
         jsonb_build_object('title', 'Thông tin', 'links', (value #> '{columns,2,links}') || (value #> '{columns,1,links}')))),
       updated_at = now()
 WHERE key = 'footer'
   AND jsonb_array_length(value -> 'columns') = 3
   AND value #>> '{columns,1,title}' = 'Hợp tác' AND jsonb_array_length(value #> '{columns,1,links}') = 1
   AND value #>> '{columns,2,title}' = 'Chính sách' AND jsonb_array_length(value #> '{columns,2,links}') = 1;

UPDATE site_settings
   SET label = 'Trang bảo hành',
       description = 'Nội dung trang Bảo hành, và hai chữ dùng chung với trang Cộng tác viên. Viết dài được, để một dòng trống là sang đoạn mới.'
 WHERE key = 'placeholder_pages';
