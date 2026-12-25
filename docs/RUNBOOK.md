# Runbook Vận Hành — Phone Store Serverless (Cloudflare)

## 1. Kiểm tra sức khỏe hệ thống (Health Check)
```bash
curl -s https://vuong-ty.id.vn/api/health | jq
```

## 2. Rollback phiên bản Worker
Khi phát hiện lỗi sau khi deploy, hoàn tác ngay về phiên bản trước đó:
```bash
npx wrangler deployments list
npx wrangler rollback
```

## 3. Sao lưu & Khôi phục dữ liệu Cloudflare D1
### Sao lưu thủ công (Export SQL):
```bash
npx wrangler d1 export phonestore-db --remote --output=backup-$(date +%F-%H%M).sql
```

### Khôi phục dữ liệu (Restore từ file SQL):
> Lưu ý: Kiểm tra kỹ file `.sql` trước khi chạy lên `--remote`. Nếu khôi phục toàn bộ, nên tạo database mới hoặc drop bảng cũ theo thứ tự phụ thuộc trước khi execute.
```bash
npx wrangler d1 execute phonestore-db --remote --file=backup-2026-12-23.sql
```

## 4. Quản lý Secrets (Production)
Tuyệt đối không lưu secret trong `wrangler.toml` hoặc Git. Cập nhật secret bằng:
```bash
npx wrangler secret put JWT_SECRET
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put K6_LOADTEST_BYPASS_KEY
```

## 5. Chạy kiểm thử tải k6
```bash
k6 run -e K6_LOADTEST_BYPASS_KEY="<your-secret-key>" k6/01-browse-cache.js
k6 run -e K6_LOADTEST_BYPASS_KEY="<your-secret-key>" k6/02-atomic-order.js
k6 run k6/03-rate-limit.js
```
