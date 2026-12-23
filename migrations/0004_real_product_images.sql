-- Migration 0004: Update all 25 products to use real local phone photos in /images/phones/

UPDATE products SET image_url = '/images/phones/iphone-16-pro-max.jpg' WHERE id = 'prod-ip16pm';
UPDATE products SET image_url = '/images/phones/iphone-16-pro.jpg' WHERE id = 'prod-ip16p';
UPDATE products SET image_url = '/images/phones/iphone-16.jpg' WHERE id = 'prod-ip16';
UPDATE products SET image_url = '/images/phones/iphone-15-pro-max.jpg' WHERE id = 'prod-ip15pm';
UPDATE products SET image_url = '/images/phones/iphone-15.jpg' WHERE id = 'prod-ip15';
UPDATE products SET image_url = '/images/phones/iphone-14.jpg' WHERE id = 'prod-ip14';

UPDATE products SET image_url = '/images/phones/galaxy-s25-ultra.jpg' WHERE id = 'prod-s25u';
UPDATE products SET image_url = '/images/phones/galaxy-s25.jpg' WHERE id = 'prod-s25';
UPDATE products SET image_url = '/images/phones/galaxy-s24-ultra.jpg' WHERE id = 'prod-s24u';
UPDATE products SET image_url = '/images/phones/galaxy-s24-fe.jpg' WHERE id = 'prod-s24fe';
UPDATE products SET image_url = '/images/phones/galaxy-z-fold6.jpg' WHERE id = 'prod-zfold6';
UPDATE products SET image_url = '/images/phones/galaxy-z-flip6.jpg' WHERE id = 'prod-zflip6';
UPDATE products SET image_url = '/images/phones/galaxy-a55.jpg' WHERE id = 'prod-a55';

UPDATE products SET image_url = '/images/phones/xiaomi-15-ultra.jpg' WHERE id = 'prod-mi15u';
UPDATE products SET image_url = '/images/phones/xiaomi-14t-pro.jpg' WHERE id = 'prod-mi14tp';
UPDATE products SET image_url = '/images/phones/redmi-note-14-pro-plus.jpg' WHERE id = 'prod-rn14pp';
UPDATE products SET image_url = '/images/phones/poco-x7-pro.jpg' WHERE id = 'prod-pocox7p';

UPDATE products SET image_url = '/images/phones/oppo-find-x8-pro.jpg' WHERE id = 'prod-findx8p';
UPDATE products SET image_url = '/images/phones/oppo-reno13-pro.jpg' WHERE id = 'prod-reno13p';
UPDATE products SET image_url = '/images/phones/oppo-reno13-f.jpg' WHERE id = 'prod-reno13f';
UPDATE products SET image_url = '/images/phones/oppo-a3x.jpg' WHERE id = 'prod-oppoa3x';

UPDATE products SET image_url = '/images/phones/vivo-x200-pro.jpg' WHERE id = 'prod-vivox200p';
UPDATE products SET image_url = '/images/phones/vivo-v40.jpg' WHERE id = 'prod-vivov40';

UPDATE products SET image_url = '/images/phones/realme-gt7-pro.jpg' WHERE id = 'prod-rmgt7p';
UPDATE products SET image_url = '/images/phones/realme-13-plus.jpg' WHERE id = 'prod-rm13p';
