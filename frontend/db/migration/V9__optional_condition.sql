-- Form them dan gon: tinh trang khong bat buoc. De trong thi trang khach an han,
-- khong tu gan mot muc ma chua ai kiem.
ALTER TABLE items ALTER COLUMN condition_grade DROP NOT NULL;
