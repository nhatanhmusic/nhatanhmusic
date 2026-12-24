-- Web chi trung bay, mua hang chot qua Zalo: bo hai trang gio hang va theo doi,
-- va thoi noi "dang duoc xay" o ba trang ma nhan Zalo la cach lam chinh thuc.

UPDATE site_settings
   SET value = value - 'gio-hang' - 'theo-doi',
       description = 'Nội dung 6 trang: dịch vụ, khóa học, bán đàn và 3 trang chính sách. Mỗi trang có sẵn nút nhắn Zalo. Viết dài được, xuống dòng hai lần là đoạn mới.',
       updated_at = now()
 WHERE key = 'placeholder_pages';

-- Chi thay cau con nguyen ban goc. Cau nao chu shop da tu sua thi giu nguyen.
DO $$
DECLARE
  n RECORD;
BEGIN
  FOR n IN
    SELECT * FROM (VALUES
      ('dich-vu', 'title',
       'Đặt lịch setup đang được xây',
       'Đặt lịch setup & sửa chữa'),
      ('dich-vu', 'body',
       'Bảng giá ba gói dịch vụ đã có trên trang chủ. Đặt lịch online chưa mở — gọi hoặc nhắn Zalo, shop xếp lịch ngay trong ngày.',
       'Bảng giá ba gói dịch vụ có trên trang chủ. Gọi hoặc nhắn Zalo, shop xếp lịch ngay trong ngày.'),
      ('khoa-hoc', 'title',
       'Lịch khai giảng đang được cập nhật',
       'Đăng ký khóa học'),
      ('khoa-hoc', 'body',
       'Ba khóa học và học phí đã có trên trang chủ. Đăng ký giữ chỗ online chưa mở — nhắn Zalo để hỏi lớp gần nhất.',
       'Ba khóa học và học phí có trên trang chủ. Nhắn Zalo để hỏi lớp gần nhất và giữ chỗ.'),
      ('ban-dan', 'title',
       'Form gửi thông tin đàn đang được xây',
       'Bán hoặc ký gửi đàn cho shop')
    ) AS v (page, field, old_text, new_text)
  LOOP
    UPDATE site_settings
       SET value = jsonb_set(value, ARRAY[n.page, n.field], to_jsonb(n.new_text)),
           updated_at = now()
     WHERE key = 'placeholder_pages'
       AND value #>> ARRAY[n.page, n.field] = n.old_text;
  END LOOP;
END $$;
