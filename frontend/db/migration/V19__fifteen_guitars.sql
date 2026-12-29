-- Trang chu ghi dung so dan dang ban. Shop da tu sua chu nay trong admin thi giu nguyen.
UPDATE site_settings
   SET value = jsonb_set(value, '{stats,2,value}', to_jsonb('15 mẫu đàn'::text)),
       updated_at = now()
 WHERE key = 'home_hero'
   AND value #>> '{stats,2,value}' = '50+ mẫu đàn';
