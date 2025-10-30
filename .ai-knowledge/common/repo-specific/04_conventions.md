# Quy ước lập trình, chiến lược Git

## 1. Quy ước đặt tên
- **Thư mục:** chữ thường, gạch ngang (`partner-management/`, `deal-pipeline/`)
- **File:** name(tên file).type(loại file).ts (.ts/.js)
- **Class & Component:** PascalCase (`PartnerModule`, `CreatePartnerUseCase`)
- **Biến & phương thức:** camelCase
- **Interface:** I tiền tố (ts)
- **Model/Entity:** số ít (`Partner`, `Commission`)
- **Controller:** số nhiều (`partners.controller`, `deals.controller`)
- **DTO/response:** hậu tố `Dto`, `ResponseDto`, `RequestDto`

## 2. Format, lint, code style
- Dùng Prettier, ESLint cho JS/TS
- Tự động check lint khi commit hoặc push PR
- Luôn xử lý lỗi (try/catch – log – throw hoặc return error code chuẩn)
- Không push code hardcode hoặc secret vào git
- Luôn viết comment bằng tiếng Anh khi logic phức tạp

## 3. Nhánh Git (Branching strategy)
- `main`/`master`: production
- `develop`: tổng hợp các feature/staging
- `feature/ten-chuc-nang`, `bugfix/ten-loi`, `hotfix/ten-loi` — đặt tên tiếng Anh nếu codebase nhiều dev quốc tế
- PR luôn cần code review, không merge thẳng lên `main` nếu chưa kiểm thử
- Commit message: `type(scope): nội dung ngắn`, ví dụ: `feat(partner): add approve workflow`

## 4. Review checklist
- Đảm bảo pass lint/test trước khi tạo PR
- Tuân thủ clean architecture và nguyên tắc SOLID/DDD
- Không để biến chưa dùng, đoạn code comment thừa
- Module luôn inject qua interface/token, không import trực tiếp cross-domain
- Tách DTO cho input/output, luôn mapping rõ ràng sang entity

## 5. Quy trình code chuẩn
1. Fork/clone, tạo nhánh feature/...
2. Cập nhật, commit, push và tạo PR
3. Người khác review & suggest
4. Pass CI/CD (test, lint)
5. Được approved thì merge lên `develop` hoặc `main`

## 6. Commit Messages (Conventional Commits + Nx scopes)

- **Format:** `<type>[optional scope]: <description>` (một dòng, trừ khi breaking change)
- Giữ mô tả ngắn gọn nhưng có ý nghĩa. Breaking change dùng multi-line có body/footer.

**Types:**
- `feat` - Tính năng mới, bật cờ tính năng, GraphQL codegen
- `fix` - Sửa lỗi, chỉnh style
- `refactor` - Thay đổi code không ảnh hưởng tính năng, gỡ cờ tính năng
- `chore` - Thay đổi cấu hình, thiết lập test
- `test` - Thêm/sửa unit test, cập nhật snapshot
- `style` - Định dạng code (không phải CSS)
- `perf` - Tối ưu hiệu năng
- `docs` - Thay đổi tài liệu

**Scopes (ưu tiên bám theo domain/module):**
- `api` - API endpoints và controllers
- `auth` - Xác thực/ủy quyền
- `vendor` - Chức năng vendor
- `partner` - Chức năng đối tác
- `leads` - Quản lý lead
- `files` - Hệ thống tệp
- `chat` - Nhắn tin
- `training` - Đào tạo/đánh giá
- `db` - Migration và models
- `config` - Cấu hình
- `deps` - Cập nhật phụ thuộc
- `docker` - Container hóa
- `*` - Ảnh hưởng nhiều thành phần

**Scope guidelines:**
- ✅ Dùng scope mô tả đúng domain
- ✅ Không chắc thì có thể bỏ scope thay vì dùng sai
- ✅ Dùng `*` nếu ảnh hưởng nhiều module

**Ví dụ:**
```text
feat(auth): add OAuth login flow
fix(api): correct validation error handling
chore(deps): bump laravel to 10.x
test(leads): add unit tests for lead status transitions
feat(partner): implement partner dashboard
fix(vendor): resolve file upload issue
docs: update API documentation
```

**Công cụ commit tương tác:**
```bash
git add .
npm run commit
```


---
**Giải thích:**
- Naming convention/hệ thống branch/commit giúp project dễ đọc, dễ scale
- Chuẩn code tuân thủ guideline tiết kiệm chi phí bảo trì về sau, tăng chất lượng dự án!
