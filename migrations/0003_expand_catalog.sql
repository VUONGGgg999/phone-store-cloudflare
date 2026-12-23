-- Migration 0003: Expand catalog to 25 products across 6 brands + badges/ratings/sold_count

ALTER TABLE products ADD COLUMN badge TEXT;
ALTER TABLE products ADD COLUMN rating REAL NOT NULL DEFAULT 4.8;
ALTER TABLE products ADD COLUMN sold_count INTEGER NOT NULL DEFAULT 0;

-- 1. Add 2 new brands (Vivo, Realme) -> total 6 brands
INSERT OR IGNORE INTO categories (id, name, slug, description) VALUES
('cat-vivo', 'Vivo', 'vivo', 'Vivo X series & V series camera ZEISS chính hãng'),
('cat-realme', 'Realme', 'realme', 'Realme GT & Number series hiệu năng cao chính hãng');

-- 2. Enrich existing 12 products with badges, ratings, sold_count
UPDATE products SET badge = 'Bán chạy', rating = 4.9, sold_count = 342 WHERE id = 'prod-ip16pm';
UPDATE products SET badge = 'Mới ra mắt', rating = 4.9, sold_count = 215 WHERE id = 'prod-ip16p';
UPDATE products SET badge = 'Trả góp 0%', rating = 4.8, sold_count = 189 WHERE id = 'prod-ip16';
UPDATE products SET badge = 'Giảm sốc', rating = 4.7, sold_count = 412 WHERE id = 'prod-ip15';
UPDATE products SET badge = 'Mới ra mắt', rating = 4.9, sold_count = 278 WHERE id = 'prod-s25u';
UPDATE products SET badge = 'Trả góp 0%', rating = 4.8, sold_count = 164 WHERE id = 'prod-s25';
UPDATE products SET badge = 'Giảm sốc', rating = 4.8, sold_count = 95 WHERE id = 'prod-zfold6';
UPDATE products SET badge = 'Bán chạy', rating = 4.7, sold_count = 520 WHERE id = 'prod-a55';
UPDATE products SET badge = 'Mới ra mắt', rating = 4.9, sold_count = 148 WHERE id = 'prod-mi15u';
UPDATE products SET badge = 'Giảm sốc', rating = 4.8, sold_count = 267 WHERE id = 'prod-mi14tp';
UPDATE products SET badge = 'Mới ra mắt', rating = 4.9, sold_count = 132 WHERE id = 'prod-findx8p';
UPDATE products SET badge = 'Trả góp 0%', rating = 4.8, sold_count = 175 WHERE id = 'prod-reno13p';

-- 3. Insert 13 new phone models (Total = 25 products across 6 brands)
INSERT OR IGNORE INTO products (id, category_id, name, slug, description, specs_json, image_url, badge, rating, sold_count, is_featured, is_active) VALUES
('prod-ip15pm', 'cat-apple', 'iPhone 15 Pro Max', 'iphone-15-pro-max', 'Khung viền Titan siêu nhẹ, chip A17 Pro mạnh mẽ, camera tiềm vọng zoom quang 5x sắc nét.', '{"Màn hình":"6.7 inch Super Retina XDR OLED 120Hz","Chipset":"Apple A17 Pro (3nm)","Camera sau":"48MP + 12MP + 12MP Tele 5x","Camera trước":"12MP TrueDepth","Pin & Sạc":"4.422 mAh, Sạc nhanh 27W / MagSafe","Hệ điều hành":"iOS 18"}', '/images/iphone-15-pro-max.svg', 'Giảm sốc', 4.9, 530, 1, 1),
('prod-ip14', 'cat-apple', 'iPhone 14', 'iphone-14', 'Thiết kế nhôm cao cấp bền bỉ, chip A15 Bionic 5 nhân GPU ổn định, quay phim Action Mode mượt mà.', '{"Màn hình":"6.1 inch Super Retina XDR OLED","Chipset":"Apple A15 Bionic","Camera sau":"12MP + 12MP Ultra Wide","Camera trước":"12MP TrueDepth","Pin & Sạc":"3.279 mAh, Sạc nhanh 20W","Hệ điều hành":"iOS 18"}', '/images/iphone-14.svg', 'Trả góp 0%', 4.7, 680, 0, 1),

('prod-s24u', 'cat-samsung', 'Samsung Galaxy S24 Ultra', 'samsung-galaxy-s24-ultra', 'Flagship Titan tích hợp Galaxy AI thông minh, bút S-Pen tiện lợi và camera 200MP chuyên nghiệp.', '{"Màn hình":"6.8 inch Dynamic AMOLED 2X QHD+ 120Hz","Chipset":"Snapdragon 8 Gen 3 for Galaxy","Camera sau":"200MP + 50MP + 12MP + 10MP","Camera trước":"12MP","Pin & Sạc":"5.000 mAh, Sạc nhanh 45W","Hệ điều hành":"Android 14 / One UI 6.1"}', '/images/galaxy-s24-ultra.svg', 'Giảm sốc', 4.9, 495, 1, 1),
('prod-s24fe', 'cat-samsung', 'Samsung Galaxy S24 FE', 'samsung-galaxy-s24-fe', 'Trải nghiệm Galaxy AI toàn diện trong tầm giá dễ tiếp cận, màn hình lớn 6.7 inch rực rỡ.', '{"Màn hình":"6.7 inch Dynamic AMOLED 2X 120Hz","Chipset":"Exynos 2400e (4nm)","Camera sau":"50MP + 12MP + 8MP Tele 3x","Camera trước":"10MP","Pin & Sạc":"4.700 mAh, Sạc nhanh 25W","Hệ điều hành":"Android 14 / One UI 6.1"}', '/images/galaxy-s24-fe.svg', 'Trả góp 0%', 4.7, 230, 0, 1),
('prod-zflip6', 'cat-samsung', 'Samsung Galaxy Z Flip6', 'samsung-galaxy-z-flip6', 'Điện thoại gập vỏ sò thời trang nhỏ gọn, màn hình phụ FlexWindow 3.4 inch thông minh và camera 50MP.', '{"Màn hình":"6.7 inch Dynamic AMOLED 2X 120Hz","Chipset":"Snapdragon 8 Gen 3 for Galaxy","Camera sau":"50MP + 12MP Ultra Wide","Camera trước":"10MP","Pin & Sạc":"4.000 mAh, Sạc nhanh 25W","Hệ điều hành":"Android 14 / One UI 6.1"}', '/images/galaxy-z-flip6.svg', 'Bán chạy', 4.8, 184, 0, 1),

('prod-rn14pp', 'cat-xiaomi', 'Xiaomi Redmi Note 14 Pro+', 'redmi-note-14-pro-plus', 'Màn hình cong AMOLED 1.5K siêu sáng, camera 200MP OIS và khả năng kháng nước IP68 vượt trội phân khúc.', '{"Màn hình":"6.67 inch AMOLED 1.5K 120Hz","Chipset":"Snapdragon 7s Gen 3","Camera sau":"200MP OIS + 8MP + 2MP","Camera trước":"20MP","Pin & Sạc":"5.110 mAh, Sạc nhanh 120W","Hệ điều hành":"HyperOS"}', '/images/redmi-note-14-pro-plus.svg', 'Bán chạy', 4.8, 610, 1, 1),
('prod-pocox7p', 'cat-xiaomi', 'Xiaomi POCO X7 Pro', 'xiaomi-poco-x7-pro', 'Chiến thần gaming tầm trung với chip Dimensity 8400-Ultra, pin khủng 6.000 mAh và tản nhiệt LiquidCool 4.0.', '{"Màn hình":"6.67 inch CrystalRes AMOLED 120Hz","Chipset":"MediaTek Dimensity 8400-Ultra","Camera sau":"50MP OIS + 8MP","Camera trước":"20MP","Pin & Sạc":"6.000 mAh, Sạc nhanh 90W","Hệ điều hành":"HyperOS 2"}', '/images/poco-x7-pro.svg', 'Giảm sốc', 4.8, 390, 0, 1),

('prod-reno13f', 'cat-oppo', 'OPPO Reno13 F 5G', 'oppo-reno13-f-5g', 'Thiết kế mặt lưng cánh bướm thời trang, kháng nước IP69 và pin lớn 5.800 mAh bền bỉ cả ngày.', '{"Màn hình":"6.67 inch AMOLED FHD+ 120Hz","Chipset":"Snapdragon 6 Gen 1","Camera sau":"50MP OIS + 8MP + 2MP","Camera trước":"32MP","Pin & Sạc":"5.800 mAh, SuperVOOC 45W","Hệ điều hành":"ColorOS 15"}', '/images/oppo-reno13-f.svg', 'Trả góp 0%', 4.7, 295, 0, 1),
('prod-oppoa3x', 'cat-oppo', 'OPPO A3x', 'oppo-a3x', 'Độ bền chuẩn quân đội chống va đập, màn hình 1000 nits siêu sáng và sạc nhanh SuperVOOC 45W.', '{"Màn hình":"6.67 inch IPS LCD 90Hz","Chipset":"Snapdragon 6s 4G Gen 1","Camera sau":"8MP AI","Camera trước":"5MP","Pin & Sạc":"5.100 mAh, SuperVOOC 45W","Hệ điều hành":"ColorOS 14"}', '/images/oppo-a3x.svg', 'Bán chạy', 4.6, 840, 0, 1),

('prod-vivox200p', 'cat-vivo', 'Vivo X200 Pro', 'vivo-x200-pro', 'Siêu phẩm nhiếp ảnh hợp tác ZEISS với ống kính tele APO 200MP, chip Dimensity 9400 và pin BlueVolt 6.000 mAh.', '{"Màn hình":"6.78 inch LTPO AMOLED 120Hz","Chipset":"MediaTek Dimensity 9400","Camera sau":"50MP + 200MP ZEISS APO + 50MP","Camera trước":"32MP","Pin & Sạc":"6.000 mAh, FlashCharge 90W","Hệ điều hành":"OriginOS / Funtouch OS 15"}', '/images/vivo-x200-pro.svg', 'Mới ra mắt', 4.9, 118, 1, 1),
('prod-vivov40', 'cat-vivo', 'Vivo V40 5G', 'vivo-v40-5g', 'Chuyên gia chân dung ZEISS cùng vòng sáng Aura Light thông minh, thân máy mỏng nhẹ 7.58mm.', '{"Màn hình":"6.78 inch AMOLED 1.5K 120Hz","Chipset":"Snapdragon 7 Gen 3","Camera sau":"50MP ZEISS OIS + 50MP Ultra Wide","Camera trước":"50MP ZEISS","Pin & Sạc":"5.500 mAh, FlashCharge 80W","Hệ điều hành":"Funtouch OS 14"}', '/images/vivo-v40.svg', 'Trả góp 0%', 4.8, 205, 0, 1),

('prod-rmgt7p', 'cat-realme', 'Realme GT 7 Pro', 'realme-gt-7-pro', 'Flagship Snapdragon 8 Elite đầu tiên trang bị pin Titan 6.500 mAh và sạc siêu tốc 120W.', '{"Màn hình":"6.78 inch Eco2 OLED Plus 120Hz","Chipset":"Snapdragon 8 Elite (3nm)","Camera sau":"50MP + 50MP Tele 3x + 8MP","Camera trước":"16MP","Pin & Sạc":"6.500 mAh, SuperVOOC 120W","Hệ điều hành":"Realme UI 6.0"}', '/images/realme-gt7-pro.svg', 'Mới ra mắt', 4.9, 156, 1, 1),
('prod-rm13p', 'cat-realme', 'Realme 13+ 5G', 'realme-13-plus-5g', 'Tối ưu chơi game 90fps mượt mà, hệ thống làm mát buồng hơi lớn và sạc nhanh 80W.', '{"Màn hình":"6.67 inch OLED Esports 120Hz","Chipset":"MediaTek Dimensity 7300 Energy","Camera sau":"50MP Sony LYT-600 OIS + 2MP","Camera trước":"16MP","Pin & Sạc":"5.000 mAh, SuperVOOC 80W","Hệ điều hành":"Realme UI 5.0"}', '/images/realme-13-plus.svg', 'Giảm sốc', 4.7, 310, 0, 1);

-- 4. Insert variants for the 13 new products
INSERT OR IGNORE INTO product_variants (id, product_id, sku, color, color_hex, ram, storage, price, original_price, stock) VALUES
('var-ip15pm-256-nat', 'prod-ip15pm', 'IP15PM-256-NAT', 'Titan Tự Nhiên', '#94a3b8', '8GB', '256GB', 27990000, 32990000, 18),
('var-ip15pm-512-blue', 'prod-ip15pm', 'IP15PM-512-BLU', 'Titan Xanh', '#1e3a8a', '8GB', '512GB', 33490000, 38990000, 9),

('var-ip14-128-purple', 'prod-ip14', 'IP14-128-PRP', 'Tím', '#a78bfa', '6GB', '128GB', 13990000, 17990000, 35),
('var-ip14-256-midnight', 'prod-ip14', 'IP14-256-MDN', 'Đen Midnight', '#1e293b', '6GB', '256GB', 16490000, 19990000, 14),

('var-s24u-256-gray', 'prod-s24u', 'S24U-256-GRY', 'Titan Xám', '#78716c', '12GB', '256GB', 23990000, 33990000, 22),
('var-s24u-512-black', 'prod-s24u', 'S24U-512-BLK', 'Titan Đen', '#1c1917', '12GB', '512GB', 27490000, 37490000, 11),

('var-s24fe-128-blue', 'prod-s24fe', 'S24FE-128-BLU', 'Xanh Dương', '#38bdf8', '8GB', '128GB', 12990000, 16990000, 28),
('var-s24fe-256-graphite', 'prod-s24fe', 'S24FE-256-GRP', 'Xám Graphite', '#334155', '8GB', '256GB', 14490000, 18490000, 16),

('var-zflip6-256-yellow', 'prod-zflip6', 'ZF6L-256-YLW', 'Vàng Solar', '#facc15', '12GB', '256GB', 21990000, 28990000, 14),
('var-zflip6-512-mint', 'prod-zflip6', 'ZF6L-512-MNT', 'Xanh Bạc Hà', '#34d399', '12GB', '512GB', 24990000, 32990000, 7),

('var-rn14pp-256-purple', 'prod-rn14pp', 'RN14PP-256-PRP', 'Tím Oải Hương', '#c084fc', '8GB', '256GB', 9490000, 10990000, 42),
('var-rn14pp-512-black', 'prod-rn14pp', 'RN14PP-512-BLK', 'Đen Bán Dạ', '#18181b', '12GB', '512GB', 10990000, 12490000, 24),

('var-pocox7p-256-yellow', 'prod-pocox7p', 'PX7P-256-YLW', 'Vàng Đen POCO', '#eab308', '8GB', '256GB', 7990000, 8990000, 36),
('var-pocox7p-512-green', 'prod-pocox7p', 'PX7P-512-GRN', 'Xanh Lục', '#10b981', '12GB', '512GB', 9290000, 9990000, 19),

('var-reno13f-256-green', 'prod-reno13f', 'R13F-256-GRN', 'Xanh Lưu Ly', '#34d399', '8GB', '256GB', 8990000, 9990000, 30),
('var-reno13f-256-purple', 'prod-reno13f', 'R13F-256-PRP', 'Tím Thời Thượng', '#a855f7', '12GB', '256GB', 9990000, 10990000, 20),

('var-oppoa3x-128-red', 'prod-oppoa3x', 'OA3X-128-RED', 'Đỏ Tinh Vân', '#fb7185', '4GB', '128GB', 3490000, 3990000, 65),
('var-oppoa3x-128-blue', 'prod-oppoa3x', 'OA3X-128-BLU', 'Xanh Đại Dương', '#38bdf8', '6GB', '128GB', 4190000, 4690000, 45),

('var-vx200p-512-blue', 'prod-vivox200p', 'VX200P-512-BLU', 'Xanh Titanium', '#38bdf8', '16GB', '512GB', 26990000, 29990000, 12),
('var-vx200p-512-black', 'prod-vivox200p', 'VX200P-512-BLK', 'Đen Carbon', '#18181b', '16GB', '512GB', 26990000, 29990000, 8),

('var-vv40-256-purple', 'prod-vivov40', 'VV40-256-PRP', 'Tím Tinh Vân', '#a855f7', '12GB', '256GB', 11990000, 12990000, 26),
('var-vv40-512-silver', 'prod-vivov40', 'VV40-512-SLV', 'Bạc Ánh Sao', '#cbd5e1', '12GB', '512GB', 13490000, 14990000, 15),

('var-rmgt7p-256-orange', 'prod-rmgt7p', 'RMGT7P-256-ORG', 'Cam Sao Hỏa', '#f97316', '12GB', '256GB', 18990000, 20990000, 18),
('var-rmgt7p-512-gray', 'prod-rmgt7p', 'RMGT7P-512-GRY', 'Xám Thiên Hà', '#475569', '16GB', '512GB', 21490000, 23490000, 10),

('var-rm13p-256-teal', 'prod-rm13p', 'RM13P-256-TEL', 'Xanh Chiến Thắng', '#14b8a6', '8GB', '256GB', 7490000, 8490000, 34),
('var-rm13p-256-purple', 'prod-rm13p', 'RM13P-256-PRP', 'Tím Tốc Độ', '#7c3aed', '12GB', '256GB', 8490000, 9490000, 21);

-- 5. Reset k6 atomic order test variant stock back to 5
UPDATE product_variants SET stock = 5 WHERE id = 'var-ip16pm-256-desert';
