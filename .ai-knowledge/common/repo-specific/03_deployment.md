# Thông tin liên quan đến triển khai

## 1. Mô hình triển khai
- Các môi trường: `development`, `staging`, `production`
- Sử dụng container hoá Docker, cấu hình riêng biệt từng môi trường (`.env.dev`, `.env.staging`, `.env.production`)

## 2. CI/CD
- Tích hợp CI/CD qua GitHub Actions/GitLab CI/Jenkins:
  - Build, test, lint, scan bảo mật tự động khi push/pull request
  - Triển khai tự động lên staging/production sau khi pass kiểm thử
  - Ví dụ cấu trúc workflow cho GitHub Actions:
```yaml
name: CI/CD Pipeline
on:
  push:
    branches: [main, develop]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Build & Test
        run: |
          npm ci
          npm run test
```

## 3. Infrastructure
- Dùng Docker Compose quản lý các service: api, db (PostgreSQL), cache (Redis), message broker (RabbitMQ...)
- Hạ tầng production trên cloud (AWS, GCP, Azure) hoặc private VPS
- Đảm bảo scale theo microservice hoặc multi-container dễ dàng

## 4. Quản lý secrets & cấu hình
- Secrets luôn lưu trong vault (AWS Secrets Manager, Docker secrets, hoặc env file mã hóa)
- Không đẩy bất kỳ secret nào vào git
- Dùng biến môi trường để cấu hình db, cache, endpoint,...

## 5. Quy trình update/rollback
- Cập nhật code qua CI/CD, luôn kiểm thử trước trên `staging`
- Khi có lỗi, rollback bằng tag Docker hoặc backup trước lúc deploy
- Backup & restore thủ công hoặc tự động với script:
```bash
pg_dump -U $DB_USER $DB_NAME > backup.sql
psql -U $DB_USER $DB_NAME < backup.sql
```

## 6. Theo dõi, giám sát & bảo mật
- Log tập trung (ELK, Grafana, Prometheus...)
- Monitor health check, cảnh báo email/slack khi có sự cố
- Hạn chế quyền network, đóng port không dùng, chỉ expose API qua gateway
- Sử dụng HTTPS, JWT/OAuth2 cho xác thực, xoay secret định kỳ
