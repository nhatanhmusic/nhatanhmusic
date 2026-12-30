-- So luong con lai cua moi mat hang. Dan da dang truoc do tinh la 1 cay.
-- Het hang thi dung trang thai SOLD, khong ghi so 0.
ALTER TABLE items ADD COLUMN quantity INT NOT NULL DEFAULT 1 CHECK (quantity >= 1);

-- Mot mat hang gio co the gom nhieu cay, nen con so nay la so mau.
UPDATE site_settings
   SET value = jsonb_set(value, '{subtitle}', to_jsonb('{count} mẫu đang có sẵn tại shop'::text)),
       updated_at = now()
 WHERE key = 'catalog_page'
   AND value ->> 'subtitle' = '{count} cây đang có sẵn tại shop';
