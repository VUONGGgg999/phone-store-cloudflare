# Runbook Vận Hành — VuongMobile (Ubuntu VPS Docker + Nginx + Cloudflare)

## 1. Kiểm tra sức khỏe hệ thống (Health Check & Containers)
```bash
curl -fsS https://vuong-ty.id.vn/api/health
cd /opt/vuongmobile && docker compose ps
docker compose logs --tail=50 app nginx redis
```

## 2. Triển khai cập nhật & Rollback phiên bản
```bash
# Deploy bản mới
cd /opt/vuongmobile && git pull origin main && docker compose up -d --build

# Rollback về commit trước đó nếu phát hiện lỗi
cd /opt/vuongmobile
git log --oneline -n 5
git checkout <commit-hash-on-dinh>
docker compose up -d --build
```

## 3. Sao lưu & Khôi phục dữ liệu SQLite (WAL-safe)
### Sao lưu nóng (Online Backup):
```bash
cd /opt/vuongmobile
docker compose exec -T app node dist-server/backup.js /app/data/backup-manual.db
```

### Khôi phục dữ liệu:
```bash
cd /opt/vuongmobile
docker compose stop app
docker compose run --rm --no-deps --entrypoint sh app -c "cp /app/data/backup-manual.db /app/data/phonestore.db && rm -f /app/data/phonestore.db-wal /app/data/phonestore.db-shm"
docker compose start app
```

## 4. Quản lý Secrets & SSL trên VPS
- Bí mật (`JWT_SECRET`, `TURNSTILE_SECRET_KEY`, `K6_LOADTEST_BYPASS_KEY`) lưu trong `/opt/vuongmobile/.env` (không commit Git).
- Chứng chỉ SSL tự ký 10 năm cho Cloudflare SSL `Full` nằm tại `/opt/vuongmobile/nginx/ssl/`.

## 5. Kiểm thử tải k6 qua Cloudflare -> Nginx -> VPS
```bash
k6 run -e K6_LOADTEST_BYPASS_KEY="<your-secret-key>" k6/01-browse-cache.js
k6 run -e K6_LOADTEST_BYPASS_KEY="<your-secret-key>" k6/02-atomic-order.js
k6 run k6/03-auth-ratelimit.js
```
