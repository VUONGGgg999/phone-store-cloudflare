-- Migration 0002: Seed data (Users, Categories, 12 Phone Models, 32 Variants, Sample Orders)

-- 1. Seed Users (PBKDF2-SHA256, 100000 iterations)
-- Admin: admin@vuong-ty.id.vn / Admin@123456
-- Customer: khachhang@vuong-ty.id.vn / User@123456
INSERT OR IGNORE INTO users (id, email, password_hash, full_name, phone, address, role) VALUES
('usr-admin-01', 'admin@vuong-ty.id.vn', 'pbkdf2_sha256$100000$66f8c374774f3675e6c7f8212aaaa2c3$b49fea1b219bf0d1117b539a7c9b1244219836344ea34cdc5dbbdf7eb766a409', 'Quản Trị Viên VuongMobile', '0901234567', 'Quận 1, TP. Hồ Chí Minh', 'admin'),
('usr-cust-01', 'khachhang@vuong-ty.id.vn', 'pbkdf2_sha256$100000$b16ae7c4b3aeae305b62f9b25f19e510$cf77101ceef4009b19ebad3c88d948192b51bbff1abdf4999b0dea1b3908dc35', 'Nguyễn Văn Khách', '0987654321', '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh', 'customer');

-- 2. Categories (Brands)
INSERT OR IGNORE INTO categories (id, name, slug, description) VALUES
('cat-apple', 'Apple', 'apple', 'iPhone chính hãng VN/A bảo hành 12 tháng'),
('cat-samsung', 'Samsung', 'samsung', 'Galaxy S, Z Fold & Galaxy A chính hãng SSVN'),
('cat-xiaomi', 'Xiaomi', 'xiaomi', 'Xiaomi Flagship & Redmi chính hãng DGW'),
('cat-oppo', 'OPPO', 'oppo', 'OPPO Find X & Reno series chính hãng');

-- 3. Products (12 models)
INSERT OR IGNORE INTO products (id, category_id, name, slug, description, specs_json, image_url, is_featured, is_active) VALUES
('prod-ip16pm', 'cat-apple', 'iPhone 16 Pro Max', 'iphone-16-pro-max', 'Thiết kế Titan cấp 5 siêu bền, chip A18 Pro mạnh mẽ, nút Điều Khiển Camera hoàn toàn mới và thời lượng pin ấn tượng nhất từng có trên iPhone.', '{"Màn hình":"6.9 inch Super Retina XDR OLED 120Hz","Chip":"Apple A18 Pro (3nm)","Camera":"48MP Fusion + 48MP Ultra Wide + 12MP Tele 5x","Pin":"4.685 mAh, Sạc nhanh 30W / MagSafe 25W","Kết nối":"5G, Wi-Fi 7, USB-C 3.2"}', '/images/iphone-16-pro-max.svg', 1, 1),
('prod-ip16p', 'cat-apple', 'iPhone 16 Pro', 'iphone-16-pro', 'Hiệu năng Pro gọn gàng trong kích thước 6.3 inch, quay video 4K 120fps Dolby Vision chuyên nghiệp.', '{"Màn hình":"6.3 inch Super Retina XDR OLED 120Hz","Chip":"Apple A18 Pro (3nm)","Camera":"48MP + 48MP + 12MP Tele 5x","Pin":"3.582 mAh, MagSafe 25W","Kết nối":"5G, Wi-Fi 7, USB-C"}', '/images/iphone-16-pro.svg', 1, 1),
('prod-ip16', 'cat-apple', 'iPhone 16', 'iphone-16', 'Trang bị chip A18 mới, nút Action và Camera Control tiện lợi cùng bảng màu trẻ trung rực rỡ.', '{"Màn hình":"6.1 inch Super Retina XDR OLED 60Hz","Chip":"Apple A18","Camera":"48MP Fusion + 12MP Ultra Wide","Pin":"3.561 mAh, Sạc nhanh 25W","Kết nối":"5G, Wi-Fi 7, USB-C"}', '/images/iphone-16.svg', 0, 1),
('prod-ip15', 'cat-apple', 'iPhone 15', 'iphone-15', 'Dynamic Island thông minh, cổng USB-C tiện dụng và camera chính 48MP sắc nét.', '{"Màn hình":"6.1 inch Super Retina XDR OLED","Chip":"Apple A16 Bionic","Camera":"48MP + 12MP Ultra Wide","Pin":"3.349 mAh, USB-C","Kết nối":"5G, Wi-Fi 6"}', '/images/iphone-15.svg', 0, 1),
('prod-s25u', 'cat-samsung', 'Samsung Galaxy S25 Ultra', 'samsung-galaxy-s25-ultra', 'Tuyệt tác Galaxy AI tích hợp sâu, khung viền Titan, bút S-Pen đặc trưng và camera 200MP zoom quang học 5x.', '{"Màn hình":"6.9 inch Dynamic AMOLED 2X QHD+ 120Hz","Chip":"Snapdragon 8 Elite for Galaxy","Camera":"200MP + 50MP + 50MP + 10MP","Pin":"5.000 mAh, Sạc nhanh 45W","Kết nối":"5G, Wi-Fi 7, S-Pen"}', '/images/galaxy-s25-ultra.svg', 1, 1),
('prod-s25', 'cat-samsung', 'Samsung Galaxy S25', 'samsung-galaxy-s25', 'Flagship nhỏ gọn đỉnh cao với Snapdragon 8 Elite, màn hình 120Hz siêu mượt và Galaxy AI.', '{"Màn hình":"6.2 inch Dynamic AMOLED 2X FHD+ 120Hz","Chip":"Snapdragon 8 Elite for Galaxy","Camera":"50MP + 12MP + 10MP Tele 3x","Pin":"4.000 mAh, Sạc nhanh 25W","Kết nối":"5G, Wi-Fi 7"}', '/images/galaxy-s25.svg', 1, 1),
('prod-zfold6', 'cat-samsung', 'Samsung Galaxy Z Fold6', 'samsung-galaxy-z-fold6', 'Smartphone gập mỏng nhẹ nhất của Samsung với màn hình lớn 7.6 inch đa nhiệm tối ưu công việc.', '{"Màn hình":"7.6 inch & 6.3 inch Dynamic AMOLED 2X 120Hz","Chip":"Snapdragon 8 Gen 3 for Galaxy","Camera":"50MP + 12MP + 10MP","Pin":"4.400 mAh, Sạc nhanh 25W","Kết nối":"5G, Kháng nước IP48"}', '/images/galaxy-z-fold6.svg', 1, 1),
('prod-a55', 'cat-samsung', 'Samsung Galaxy A55 5G', 'samsung-galaxy-a55-5g', 'Khung kim loại cao cấp, mặt lưng kính Gorilla Glass Victus+, kháng nước IP67 bền bỉ.', '{"Màn hình":"6.6 inch Super AMOLED FHD+ 120Hz","Chip":"Exynos 1480","Camera":"50MP OIS + 12MP + 5MP","Pin":"5.000 mAh, Sạc nhanh 25W","Kết nối":"5G, IP67"}', '/images/galaxy-a55.svg', 0, 1),
('prod-mi15u', 'cat-xiaomi', 'Xiaomi 15 Ultra', 'xiaomi-15-ultra', 'Hệ thống ống kính Leica Summilux đỉnh cao, cảm biến 1 inch và tele 200MP cho nhiếp ảnh di động chuyên nghiệp.', '{"Màn hình":"6.73 inch LTPO AMOLED 2K 120Hz","Chip":"Snapdragon 8 Elite","Camera":"Leica 50MP 1-inch + 200MP Periscope","Pin":"5.410 mAh, Sạc nhanh 90W","Kết nối":"5G, Wi-Fi 7, IP68"}', '/images/xiaomi-15-ultra.svg', 1, 1),
('prod-mi14tp', 'cat-xiaomi', 'Xiaomi 14T Pro', 'xiaomi-14t-pro', 'Camera hợp tác Leica chụp đêm xuất sắc, sạc siêu nhanh HyperCharge 120W đầy pin trong 19 phút.', '{"Màn hình":"6.67 inch AMOLED 1.5K 144Hz","Chip":"MediaTek Dimensity 9300+","Camera":"Leica 50MP + 50MP + 12MP","Pin":"5.000 mAh, Sạc 120W","Kết nối":"5G, Wi-Fi 7, IP68"}', '/images/xiaomi-14t-pro.svg', 0, 1),
('prod-findx8p', 'cat-oppo', 'OPPO Find X8 Pro', 'oppo-find-x8-pro', 'Camera Hasselblad kép tiềm vọng, nút chụp nhanh Quick Button và pin Silicon-Carbon 5.910 mAh siêu trâu.', '{"Màn hình":"6.78 inch LTPO AMOLED 120Hz","Chip":"MediaTek Dimensity 9400","Camera":"4x 50MP Hasselblad Master","Pin":"5.910 mAh, SuperVOOC 80W","Kết nối":"5G, Wi-Fi 7, IP69"}', '/images/oppo-find-x8-pro.svg', 1, 1),
('prod-reno13p', 'cat-oppo', 'OPPO Reno13 Pro 5G', 'oppo-reno13-pro-5g', 'Thiết kế cánh bướm thời thượng, chân dung AI sắc nét và khả năng chụp ảnh dưới nước chuẩn IP69.', '{"Màn hình":"6.83 inch AMOLED 1.5K 120Hz","Chip":"MediaTek Dimensity 8350","Camera":"50MP OIS + 50MP Tele + 8MP","Pin":"5.800 mAh, SuperVOOC 80W","Kết nối":"5G, IP68/IP69"}', '/images/oppo-reno13-pro.svg', 1, 1);

-- 4. Product Variants (30 variants, including var-ip16pm-256-desert with stock = 5 for atomic k6 test)
INSERT OR IGNORE INTO product_variants (id, product_id, sku, color, color_hex, ram, storage, price, original_price, stock) VALUES
-- iPhone 16 Pro Max (var-ip16pm-256-desert has exact stock = 5)
('var-ip16pm-256-desert', 'prod-ip16pm', 'IP16PM-256-DESERT', 'Titan Sa Mạc', '#c29b7a', '8GB', '256GB', 32990000, 34990000, 5),
('var-ip16pm-256-black', 'prod-ip16pm', 'IP16PM-256-BLACK', 'Titan Đen', '#1f2937', '8GB', '256GB', 32990000, 34990000, 25),
('var-ip16pm-512-natural', 'prod-ip16pm', 'IP16PM-512-NAT', 'Titan Tự Nhiên', '#9ca3af', '8GB', '512GB', 38990000, 40990000, 15),
('var-ip16pm-1tb-white', 'prod-ip16pm', 'IP16PM-1TB-WHT', 'Titan Trắng', '#f1f5f9', '8GB', '1TB', 44990000, 46990000, 8),

-- iPhone 16 Pro
('var-ip16p-128-desert', 'prod-ip16p', 'IP16P-128-DESERT', 'Titan Sa Mạc', '#c29b7a', '8GB', '128GB', 27990000, 28990000, 20),
('var-ip16p-256-black', 'prod-ip16p', 'IP16P-256-BLACK', 'Titan Đen', '#1f2937', '8GB', '256GB', 30990000, 31990000, 18),

-- iPhone 16
('var-ip16-128-blue', 'prod-ip16', 'IP16-128-BLUE', 'Xanh Lưu Ly', '#2563eb', '8GB', '128GB', 21490000, 22990000, 30),
('var-ip16-256-pink', 'prod-ip16', 'IP16-256-PINK', 'Hồng', '#ec4899', '8GB', '256GB', 24490000, 25990000, 14),

-- iPhone 15
('var-ip15-128-pink', 'prod-ip15', 'IP15-128-PINK', 'Hồng Nhạt', '#f472b6', '6GB', '128GB', 18490000, 19990000, 22),
('var-ip15-256-black', 'prod-ip15', 'IP15-256-BLACK', 'Đen', '#18181b', '6GB', '256GB', 21490000, 22990000, 12),

-- Galaxy S25 Ultra
('var-s25u-256-gray', 'prod-s25u', 'S25U-256-GRAY', 'Titan Xám', '#64748b', '12GB', '256GB', 29990000, 33990000, 20),
('var-s25u-512-blue', 'prod-s25u', 'S25U-512-BLUE', 'Titan Xanh Bạc', '#38bdf8', '12GB', '512GB', 33990000, 37490000, 12),
('var-s25u-1tb-black', 'prod-s25u', 'S25U-1TB-BLACK', 'Titan Đen', '#0f172a', '12GB', '1TB', 41990000, 44490000, 4),

-- Galaxy S25
('var-s25-256-mint', 'prod-s25', 'S25-256-MINT', 'Xanh Bạc Hà', '#10b981', '12GB', '256GB', 20990000, 22990000, 25),
('var-s25-512-navy', 'prod-s25', 'S25-512-NAVY', 'Xanh Navy', '#1e3a8a', '12GB', '512GB', 23990000, 26490000, 10),

-- Galaxy Z Fold6
('var-zfold6-256-navy', 'prod-zfold6', 'ZF6-256-NAVY', 'Xanh Navy', '#1e1b4b', '12GB', '256GB', 37990000, 43990000, 9),
('var-zfold6-512-silver', 'prod-zfold6', 'ZF6-512-SLV', 'Xám Bạc', '#94a3b8', '12GB', '512GB', 41990000, 47990000, 3),

-- Galaxy A55 5G
('var-a55-128-ice', 'prod-a55', 'A55-128-ICE', 'Xanh Băng', '#22d3ee', '8GB', '128GB', 8990000, 9990000, 40),
('var-a55-256-navy', 'prod-a55', 'A55-256-NAVY', 'Xanh Đen', '#0f172a', '8GB', '256GB', 9990000, 10990000, 28),

-- Xiaomi 15 Ultra
('var-mi15u-512-black', 'prod-mi15u', 'MI15U-512-BLK', 'Đen Leica', '#18181b', '16GB', '512GB', 31990000, 34990000, 15),
('var-mi15u-1tb-silver', 'prod-mi15u', 'MI15U-1TB-SLV', 'Bạc Chrome', '#d4d4d8', '16GB', '1TB', 35990000, 38990000, 6),

-- Xiaomi 14T Pro
('var-mi14tp-256-titan', 'prod-mi14tp', 'MI14TP-256-TT', 'Xám Titan', '#52525b', '12GB', '256GB', 14990000, 16990000, 30),
('var-mi14tp-512-blue', 'prod-mi14tp', 'MI14TP-512-BLU', 'Xanh Titan', '#4f46e5', '12GB', '512GB', 16490000, 17990000, 18),

-- OPPO Find X8 Pro
('var-fx8p-512-black', 'prod-findx8p', 'FX8P-512-BLK', 'Đen Vũ Trụ', '#0f172a', '16GB', '512GB', 27990000, 29990000, 14),
('var-fx8p-512-white', 'prod-findx8p', 'FX8P-512-WHT', 'Trắng Ngọc Trai', '#e2e8f0', '16GB', '512GB', 27990000, 29990000, 11),

-- OPPO Reno13 Pro 5G
('var-r13p-256-purple', 'prod-reno13p', 'R13P-256-PRP', 'Tím Thời Thượng', '#7c3aed', '12GB', '256GB', 16990000, 18990000, 22),
('var-r13p-512-gray', 'prod-reno13p', 'R13P-512-GRY', 'Xám Khói', '#475569', '12GB', '512GB', 18490000, 19990000, 16);

-- 5. Sample Orders for Admin Dashboard visibility
INSERT OR IGNORE INTO orders (id, user_id, status, total_amount, shipping_name, shipping_phone, shipping_address, note, idempotency_key) VALUES
('ORD-SEED-001', 'usr-cust-01', 'COMPLETED', 32990000, 'Nguyễn Văn Khách', '0987654321', '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh', 'Giao giờ hành chính', 'seed-idem-001'),
('ORD-SEED-002', 'usr-cust-01', 'CONFIRMED', 29990000, 'Nguyễn Văn Khách', '0987654321', '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh', 'Gọi trước khi giao', 'seed-idem-002');

INSERT OR IGNORE INTO order_items (id, order_id, variant_id, product_name, variant_label, unit_price, quantity) VALUES
('oi-seed-001', 'ORD-SEED-001', 'var-ip16pm-256-black', 'iPhone 16 Pro Max', 'Titan Đen • 8GB/256GB', 32990000, 1),
('oi-seed-002', 'ORD-SEED-002', 'var-s25u-256-gray', 'Samsung Galaxy S25 Ultra', 'Titan Xám • 12GB/256GB', 29990000, 1);
