-- Web khong co cho de lai so dien thoai, nen doi cau moi khach nhan Zalo.
UPDATE site_settings
   SET value = jsonb_set(value, '{emptyBody}', to_jsonb('Bỏ bớt một vài điều kiện, hoặc nhắn Zalo để shop tìm giúp bạn.'::text)),
       updated_at = now()
 WHERE key = 'catalog_page'
   AND value ->> 'emptyBody' = 'Thử bỏ bớt một vài điều kiện, hoặc để lại số điện thoại — shop báo bạn khi có cây hợp ý về.';

-- Trang chu da bay du moi hang, bo link "Tat ca N hang" vi no mo danh sach dan.
UPDATE site_settings SET value = value #- '{brands,linkLabel}', updated_at = now()
 WHERE key = 'home_sections' AND value #> '{brands,linkLabel}' IS NOT NULL;

-- Tra gop da bo tu V15, huong dan trong admin con nhac bien {monthly}.
UPDATE site_settings SET description = replace(description, ' {monthly}', '')
 WHERE key = 'product_page' AND description LIKE '%{monthly}%';
