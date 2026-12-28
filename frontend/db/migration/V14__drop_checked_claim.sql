-- Trang danh sach khong con noi "tat ca deu da qua kiem tra 32 diem".
-- Chi thay khi cau con nguyen ban goc.
UPDATE site_settings
   SET value = jsonb_set(value, '{subtitle}', '"{count} cây đang có sẵn tại shop"'),
       updated_at = now()
 WHERE key = 'catalog_page'
   AND value ->> 'subtitle' = '{count} cây đang có sẵn tại shop · tất cả đều đã qua kiểm tra 32 điểm';
