# Đặt phòng họp — Bản phát hành `v0.2`

- **Bản chạy thật (Live URL):** https://aidd-s12-booking-v02.netlify.app
- **Kiểm tra sức khỏe API:** https://aidd-s12-booking-v02.netlify.app/api/health
- **Phiên bản:** `v0.2` (nâng cấp từ nền `v0.1` `starter-booking-app` theo quy trình Spec -> Plan -> TDD Red-Green -> Mutation Check -> Kiểm trình duyệt -> Phát hành).

## Tính năng bổ sung ở `v0.2`

Bổ sung hai quy tắc từ chối khi hủy lịch:
1. **Không hủy lịch đã bắt đầu** (HTTP `409`, `Không thể hủy lịch đã bắt đầu`).
2. **Không hủy lịch đã hủy** (HTTP `409`, `Lịch này đã được hủy trước đó`).
3. Áp dụng đồng nhất cho hủy chuỗi lặp hằng tuần (`scope: 'following'`) và hiển thị thông báo lỗi rõ ràng trên màn hình `Lịch của tôi`.

## Tài liệu và bằng chứng trong kho mã nguồn

- Đặc tả tính năng: `docs/specs/cancel-rules.md`
- Kế hoạch triển khai (3 task): `docs/plans/cancel-rules.md`
- Nhật ký giao việc và kiểm chứng: `docs/delegation-log.md`
- Bằng chứng TDD đỏ/xanh, thử mutation và kiểm trình duyệt: `docs/evidence/`
  - `docs/evidence/red-1.txt`, `docs/evidence/green-1.txt`
  - `docs/evidence/red-2.txt`, `docs/evidence/green-2.txt`
  - `docs/evidence/mutation-check.txt`
  - `docs/evidence/browser-checklist.md`, `docs/evidence/ui-reject-started.png`, `docs/evidence/ui-cancel-future.png`
- Ghi chú phát hành: `CHANGELOG.md`
- Hướng dẫn triển khai: `docs/deploy.md`

## Chạy cục bộ

Yêu cầu Node.js `>= 22.13.0`:

```bash
npm ci
npm test
npm run build
npm start
```
