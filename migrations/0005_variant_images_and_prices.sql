-- Migration 0005: Add color-specific image_url to product_variants and ensure original_price >= price per variant

ALTER TABLE product_variants ADD COLUMN image_url TEXT;

-- 1. Update image_url for all 53 variants
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip16pm-256-desert.jpg' WHERE id = 'var-ip16pm-256-desert';
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip16pm-256-black.jpg' WHERE id = 'var-ip16pm-256-black';
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip16pm-512-natural.jpg' WHERE id = 'var-ip16pm-512-natural';
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip16pm-1tb-white.jpg' WHERE id = 'var-ip16pm-1tb-white';

UPDATE product_variants SET image_url = '/images/phones/variants/var-ip16p-128-desert.jpg' WHERE id = 'var-ip16p-128-desert';
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip16p-256-black.jpg' WHERE id = 'var-ip16p-256-black';

UPDATE product_variants SET image_url = '/images/phones/variants/var-ip16-128-blue.jpg' WHERE id = 'var-ip16-128-blue';
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip16-256-pink.jpg' WHERE id = 'var-ip16-256-pink';

UPDATE product_variants SET image_url = '/images/phones/variants/var-ip15pm-256-nat.jpg' WHERE id = 'var-ip15pm-256-nat';
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip15pm-512-blue.jpg' WHERE id = 'var-ip15pm-512-blue';

UPDATE product_variants SET image_url = '/images/phones/variants/var-ip15-128-pink.jpg' WHERE id = 'var-ip15-128-pink';
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip15-256-black.jpg' WHERE id = 'var-ip15-256-black';

UPDATE product_variants SET image_url = '/images/phones/variants/var-ip14-128-purple.jpg' WHERE id = 'var-ip14-128-purple';
UPDATE product_variants SET image_url = '/images/phones/variants/var-ip14-256-midnight.jpg' WHERE id = 'var-ip14-256-midnight';

UPDATE product_variants SET image_url = '/images/phones/variants/var-s25u-256-gray.jpg' WHERE id = 'var-s25u-256-gray';
UPDATE product_variants SET image_url = '/images/phones/variants/var-s25u-512-blue.jpg' WHERE id = 'var-s25u-512-blue';
UPDATE product_variants SET image_url = '/images/phones/variants/var-s25u-1tb-black.jpg' WHERE id = 'var-s25u-1tb-black';

UPDATE product_variants SET image_url = '/images/phones/variants/var-s25-256-mint.jpg' WHERE id = 'var-s25-256-mint';
UPDATE product_variants SET image_url = '/images/phones/variants/var-s25-512-navy.jpg' WHERE id = 'var-s25-512-navy';

UPDATE product_variants SET image_url = '/images/phones/variants/var-s24u-256-gray.jpg' WHERE id = 'var-s24u-256-gray';
UPDATE product_variants SET image_url = '/images/phones/variants/var-s24u-512-black.jpg' WHERE id = 'var-s24u-512-black';

UPDATE product_variants SET image_url = '/images/phones/variants/var-s24fe-128-blue.jpg' WHERE id = 'var-s24fe-128-blue';
UPDATE product_variants SET image_url = '/images/phones/variants/var-s24fe-256-graphite.jpg' WHERE id = 'var-s24fe-256-graphite';

UPDATE product_variants SET image_url = '/images/phones/variants/var-zfold6-256-navy.jpg' WHERE id = 'var-zfold6-256-navy';
UPDATE product_variants SET image_url = '/images/phones/variants/var-zfold6-512-silver.jpg' WHERE id = 'var-zfold6-512-silver';

UPDATE product_variants SET image_url = '/images/phones/variants/var-zflip6-256-yellow.jpg' WHERE id = 'var-zflip6-256-yellow';
UPDATE product_variants SET image_url = '/images/phones/variants/var-zflip6-512-mint.jpg' WHERE id = 'var-zflip6-512-mint';

UPDATE product_variants SET image_url = '/images/phones/variants/var-a55-128-ice.jpg' WHERE id = 'var-a55-128-ice';
UPDATE product_variants SET image_url = '/images/phones/variants/var-a55-256-navy.jpg' WHERE id = 'var-a55-256-navy';

UPDATE product_variants SET image_url = '/images/phones/variants/var-mi15u-512-black.jpg' WHERE id = 'var-mi15u-512-black';
UPDATE product_variants SET image_url = '/images/phones/variants/var-mi15u-1tb-silver.jpg' WHERE id = 'var-mi15u-1tb-silver';

UPDATE product_variants SET image_url = '/images/phones/variants/var-mi14tp-256-titan.jpg' WHERE id = 'var-mi14tp-256-titan';
UPDATE product_variants SET image_url = '/images/phones/variants/var-mi14tp-512-blue.jpg' WHERE id = 'var-mi14tp-512-blue';

UPDATE product_variants SET image_url = '/images/phones/variants/var-rn14pp-256-purple.jpg' WHERE id = 'var-rn14pp-256-purple';
UPDATE product_variants SET image_url = '/images/phones/variants/var-rn14pp-512-black.jpg' WHERE id = 'var-rn14pp-512-black';

UPDATE product_variants SET image_url = '/images/phones/variants/var-pocox7p-256-yellow.jpg' WHERE id = 'var-pocox7p-256-yellow';
UPDATE product_variants SET image_url = '/images/phones/variants/var-pocox7p-512-green.jpg' WHERE id = 'var-pocox7p-512-green';

UPDATE product_variants SET image_url = '/images/phones/variants/var-fx8p-512-black.jpg' WHERE id = 'var-fx8p-512-black';
UPDATE product_variants SET image_url = '/images/phones/variants/var-fx8p-512-white.jpg' WHERE id = 'var-fx8p-512-white';

UPDATE product_variants SET image_url = '/images/phones/variants/var-r13p-256-purple.jpg' WHERE id = 'var-r13p-256-purple';
UPDATE product_variants SET image_url = '/images/phones/variants/var-r13p-512-gray.jpg' WHERE id = 'var-r13p-512-gray';

UPDATE product_variants SET image_url = '/images/phones/variants/var-reno13f-256-green.jpg' WHERE id = 'var-reno13f-256-green';
UPDATE product_variants SET image_url = '/images/phones/variants/var-reno13f-256-purple.png' WHERE id = 'var-reno13f-256-purple';

UPDATE product_variants SET image_url = '/images/phones/variants/var-oppoa3x-128-red.jpg' WHERE id = 'var-oppoa3x-128-red';
UPDATE product_variants SET image_url = '/images/phones/variants/var-oppoa3x-128-blue.jpg' WHERE id = 'var-oppoa3x-128-blue';

UPDATE product_variants SET image_url = '/images/phones/variants/var-vx200p-512-blue.jpg' WHERE id = 'var-vx200p-512-blue';
UPDATE product_variants SET image_url = '/images/phones/variants/var-vx200p-512-black.jpg' WHERE id = 'var-vx200p-512-black';

UPDATE product_variants SET image_url = '/images/phones/variants/var-vv40-256-purple.jpg' WHERE id = 'var-vv40-256-purple';
UPDATE product_variants SET image_url = '/images/phones/variants/var-vv40-512-silver.jpg' WHERE id = 'var-vv40-512-silver';

UPDATE product_variants SET image_url = '/images/phones/variants/var-rmgt7p-256-orange.jpg' WHERE id = 'var-rmgt7p-256-orange';
UPDATE product_variants SET image_url = '/images/phones/variants/var-rmgt7p-512-gray.jpg' WHERE id = 'var-rmgt7p-512-gray';

UPDATE product_variants SET image_url = '/images/phones/variants/var-rm13p-256-teal.jpg' WHERE id = 'var-rm13p-256-teal';
UPDATE product_variants SET image_url = '/images/phones/variants/var-rm13p-256-purple.jpg' WHERE id = 'var-rm13p-256-purple';

-- 2. Guarantee original_price is always > price for every variant (8%-15% higher)
UPDATE product_variants
SET original_price = CAST(ROUND((price * 1.12) / 100000.0) * 100000 - 10000 AS INTEGER)
WHERE original_price IS NULL OR original_price <= price;
