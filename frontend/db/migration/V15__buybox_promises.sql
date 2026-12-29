-- Theo yeu cau chu shop 29/12/2026: bo "dong thung go", bo tra gop, viet them vao hop
-- cam ket duoi nut mua. Chi dung nhung dieu shop da cong bo san tren web.
UPDATE site_settings
   SET value = replace(value::text, ', đóng thùng gỗ', '')::jsonb,
       updated_at = now()
 WHERE key = 'buybox_promises' AND value::text LIKE '%, đóng thùng gỗ%';

UPDATE site_settings SET value = value - 'installmentLine', updated_at = now() WHERE key = 'product_page';

-- Chi thay ca danh sach khi hai dong cu con nguyen. Da tu sua thi giu nguyen.
UPDATE site_settings
   SET value = '[
     {"icon": "truck",  "text": "**Giao hàng:** nội thành {city} trong 24h, miễn phí. Tỉnh khác 2–4 ngày."},
     {"icon": "shield", "text": "**Bảo hành 3 năm** cho đàn mua tại shop."},
     {"icon": "wrench", "text": "**Setup miễn phí 3 lần** từ lúc mua đàn."},
     {"icon": "camera", "text": "**Ảnh thật:** chụp đúng cây đàn bạn nhận."},
     {"icon": "chat",   "text": "**Tư vấn chọn đàn** qua Zalo hoặc hotline {phone}, {hours}."},
     {"icon": "pin",    "text": "**Xem và thử đàn tại shop:** {address}."}
   ]'::jsonb,
       updated_at = now()
 WHERE key = 'buybox_promises'
   AND value = '[
     {"icon": "truck",  "text": "Giao nội thành {city} trong 24h · miễn phí. Tỉnh khác 2–4 ngày."},
     {"icon": "shield", "text": "Bảo hành 3 năm."}
   ]'::jsonb;
