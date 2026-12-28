-- Giao dien moi dat bang gia, khoa hoc va thang 6 muc ngay tren trang rieng cua chung,
-- nen thoi chi khach quay ve trang chu. Kem mot cau von viet cho chu shop ma khach lai thay.
--
-- Chi thay cau con nguyen ban goc. Cau nao chu shop da tu sua thi giu nguyen.
DO $$
DECLARE
  n RECORD;
BEGIN
  FOR n IN
    SELECT * FROM (VALUES
      ('home_sections', ARRAY['newest', 'emptyBody'],
       'Vào trang quản trị để thêm cây đàn đầu tiên.',
       'Nhắn Zalo để hỏi shop đang có cây nào.'),
      ('placeholder_pages', ARRAY['dich-vu', 'body'],
       'Bảng giá ba gói dịch vụ có trên trang chủ. Gọi hoặc nhắn Zalo, shop xếp lịch ngay trong ngày.',
       'Bảng giá ba gói dịch vụ ở ngay bên dưới. Gọi hoặc nhắn Zalo, shop xếp lịch ngay trong ngày.'),
      ('placeholder_pages', ARRAY['khoa-hoc', 'body'],
       'Ba khóa học và học phí có trên trang chủ. Nhắn Zalo để hỏi lớp gần nhất và giữ chỗ.',
       'Ba khóa học và học phí ở ngay bên dưới. Nhắn Zalo để hỏi lớp gần nhất và giữ chỗ.'),
      ('placeholder_pages', ARRAY['thang-tinh-trang', 'body'],
       'Sáu mức từ Mới 100% đến Cần sửa, giải thích từng mức đã có ở khối màu xanh trên trang chủ. Trang riêng với ảnh minh họa từng mức sẽ được bổ sung.',
       'Sáu mức từ Mới 100% đến Cần sửa, giải thích từng mức ở ngay bên dưới.')
    ) AS v (setting, path, old_text, new_text)
  LOOP
    UPDATE site_settings
       SET value = jsonb_set(value, n.path, to_jsonb(n.new_text)),
           updated_at = now()
     WHERE key = n.setting
       AND value #>> n.path = n.old_text;
  END LOOP;
END $$;

-- Ten va mo ta tung khoi trong /admin/noi-dung, noi dung theo bo cuc moi.
UPDATE site_settings AS s
   SET label = v.label, description = v.description
  FROM (VALUES
    ('shop_contact', 'Thông tin shop', 'Số điện thoại, Zalo, địa chỉ, giờ mở cửa. Hiện ở chân trang và mọi nút liên hệ.'),
    ('trust_points', 'Dải cam kết', 'Các dòng ngắn có dấu tích, hiện dưới phần mở đầu trang chủ và cuối các trang khác.'),
    ('home_hero', 'Phần mở đầu trang chủ', 'Tiêu đề lớn, đoạn giới thiệu, hai nút và ba con số.'),
    ('grade_meanings', 'Giải thích 6 mức tình trạng', 'Hiện ở khối sáu dây đàn. Sáu mức là cố định, chỉ sửa được phần mô tả.'),
    ('service_tiers', 'Bảng giá setup', 'Hiện ở trang chủ và trang Setup & sửa chữa.'),
    ('sell_steps', 'Các bước bán đàn cho shop', 'Hiện ở trang chủ và trang Bán đàn cho shop.'),
    ('courses', 'Khóa học', 'Hiện ở trang chủ và trang Khóa học.'),
    ('reviews', 'Đánh giá của khách', 'Chỉ đăng đánh giá thật và xin phép khách trước. Mục nào còn chữ trong [ngoặc vuông] thì khách không thấy.'),
    ('placeholder_pages', 'Các trang riêng', 'Dịch vụ, khóa học, bán đàn và 3 trang chính sách. Mỗi trang có sẵn nút nhắn Zalo. Viết dài được, để một dòng trống là sang đoạn mới.')
  ) AS v (key, label, description)
 WHERE s.key = v.key;
