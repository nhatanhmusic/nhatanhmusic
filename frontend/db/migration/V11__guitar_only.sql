-- Shop chi ban dan: bo dich vu setup, khoa hoc, thu mua va ky gui. Nut "Ban dan cho shop"
-- thanh "Cong tac vien", sua duoc trong /admin/noi-dung.
--
-- Noi dung cu (bang gia, khoa hoc, cac buoc ban dan) van con nguyen van trong V7 neu can lay lai.
DELETE FROM site_settings WHERE key IN ('service_tiers', 'sell_steps', 'courses');

-- Tieu de cu trong home_sections va placeholder_pages duoc de yen: admin khong hien nua, ma
-- ban web dang chay van can chung trong luc ban moi chua len xong.
UPDATE site_settings
   SET description = 'Thang tình trạng, bảo hành và bảo mật. Mỗi trang có sẵn nút nhắn Zalo. Viết dài được, để một dòng trống là sang đoạn mới.',
       updated_at = now()
 WHERE key = 'placeholder_pages';

INSERT INTO site_settings (key, value, label, description, sort_order)
SELECT 'collaborator', $json${
  "navLabel": "Cộng tác viên",
  "eyebrow": "Cộng tác viên",
  "title": "Làm cộng tác viên cùng shop",
  "body": "Bạn muốn giới thiệu đàn của shop tới người đang tìm mua? Nhắn Zalo để shop trao đổi cách hợp tác."
}$json$::jsonb,
       'Cộng tác viên', 'Nút viền ở menu và trang mở ra khi khách bấm vào nút đó.', sort_order
  FROM site_settings WHERE key = 'home_hero';

-- Chi thay cau con nguyen ban goc. Cau nao chu shop da tu sua thi giu nguyen.
DO $$
DECLARE
  n RECORD;
BEGIN
  FOR n IN
    SELECT * FROM (VALUES
      ('home_hero', '{eyebrow}', 'Mua · Bán · Trao đổi · Setup · Dạy đàn', 'Guitar điện · Acoustic · Classic · Bass'),
      ('home_hero', '{secondaryLabel}', 'Đặt lịch setup / sửa chữa', ''),
      ('home_hero', '{secondaryHref}', '/dich-vu', ''),
      ('home_hero', '{stats,0,label}', 'kinh nghiệm luthier', 'kinh nghiệm'),
      ('home_sections', '{newest,title}', 'Đàn & gear đang có sẵn', 'Đàn đang có sẵn'),
      ('catalog_page', '{title}', 'Đàn & gear đang có sẵn', 'Đàn đang có sẵn'),
      ('product_page', '{inspectionBoxTitle}', 'Đã qua kiểm tra 32 điểm của xưởng', 'Đã qua kiểm tra 32 điểm của shop'),
      ('product_page', '{inspectionBody}',
       'Áp dụng cho **mọi cây đàn**, không phân biệt giá. Kiểm tra khác với setup: kiểm tra là để chắc đàn không có lỗi, còn setup là chỉnh cho vừa tay người chơi.',
       'Áp dụng cho **mọi cây đàn**, không phân biệt giá.'),
      ('footer', '{tagline}', 'Cửa hàng nhạc cụ & xưởng setup guitar.', 'Cửa hàng chuyên bán guitar.'),
      ('reviews', '{0,meta}', 'Setup Stratocaster · [tháng/năm]', 'Mua Stratocaster · [tháng/năm]'),
      ('reviews', '{2,meta}', 'Lớp guitar cơ bản · [tháng/năm]', 'Mua guitar acoustic · [tháng/năm]'),
      ('reviews', '{2,name}', '[Tên học viên]', '[Tên khách]')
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
   SET value = jsonb_set(value, '{body}', to_jsonb(replace(value ->> 'body',
         'trong việc tư vấn, lựa chọn, setup và chăm sóc nhạc cụ, giúp', 'trong việc tư vấn và lựa chọn, giúp'))),
       updated_at = now()
 WHERE key = 'home_hero' AND value ->> 'body' LIKE '%setup và chăm sóc nhạc cụ%';

-- Chan trang: bo moi link toi trang da xoa, roi bo cot nao het link. Cot "Dich vu" thanh "Hop tac".
UPDATE site_settings
   SET value = jsonb_set(value, '{columns}', (
         SELECT coalesce(jsonb_agg(c.col ORDER BY c.ord), '[]'::jsonb)
           FROM (
             SELECT t.ord, jsonb_set(
                      CASE WHEN t.col ->> 'title' = 'Dịch vụ' THEN jsonb_set(t.col, '{title}', '"Hợp tác"') ELSE t.col END,
                      '{links}',
                      (SELECT coalesce(jsonb_agg(l.link ORDER BY l.n), '[]'::jsonb)
                         FROM jsonb_array_elements(t.col -> 'links') WITH ORDINALITY AS l (link, n)
                        WHERE l.link ->> 'href' NOT IN ('/dich-vu', '/khoa-hoc', '/ban-dan'))
                      || CASE WHEN t.col ->> 'title' = 'Dịch vụ'
                              THEN '[{"label": "Cộng tác viên", "href": "/cong-tac-vien"}]'::jsonb
                              ELSE '[]'::jsonb END) AS col
               FROM jsonb_array_elements(value -> 'columns') WITH ORDINALITY AS t (col, ord)
           ) AS c
          WHERE jsonb_array_length(c.col -> 'links') > 0)),
       updated_at = now()
 WHERE key = 'footer' AND jsonb_typeof(value -> 'columns') = 'array';

-- Mo ta trong /admin/noi-dung cho khop bo cuc dang dung.
UPDATE site_settings AS s
   SET description = v.description
  FROM (VALUES
    ('trust_points', 'Các dòng ngắn có dấu tích, hiện ngay dưới menu ở mọi trang khách.'),
    ('grade_meanings', 'Hiện ở khối màu xanh trên trang chủ và trang Thang tình trạng. Sáu mức là cố định, chỉ sửa được phần mô tả.')
  ) AS v (key, description)
 WHERE s.key = v.key;
