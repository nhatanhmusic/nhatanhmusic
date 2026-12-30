-- So mau dan o trang chu tu dem theo kho: {count} la so mau dang ban.
-- Chi thay khi o do dang la mot con so go tay, vi du "15 mẫu đàn" hay "24 mẫu đàn".
UPDATE site_settings
   SET value = jsonb_set(value, '{stats,2,value}', to_jsonb('{count} mẫu đàn'::text)),
       updated_at = now()
 WHERE key = 'home_hero'
   AND value #>> '{stats,2,value}' ~ '^[0-9]+\+? mẫu đàn$';
