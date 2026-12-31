# Nhật ký giao việc và kiểm chứng (`v0.2`)

- **Dự án:** `Đặt phòng họp` (từ nền `starter-booking-app`, tag `v0.1` tại commit `5cb2526`)
- **Tính năng bản `v0.2`:** Thêm quy tắc từ chối khi hủy lịch — không hủy lịch đã bắt đầu, không hủy lịch đã hủy (`docs/specs/cancel-rules.md`, `docs/plans/cancel-rules.md`).

## 1. Bảng theo dõi các vòng TDD và giao việc

| Bước / Task | Commit | Trạng thái test | Kiểm diff `tests/` | Ghi chú & phản biện |
|---|---|---|---|---|
| Khởi tạo bản `v0.1` | `5cb2526` (`v0.1`) | `npm test`: 8/8 pass; `npm run build` đạt | — | Dữ liệu seed và toàn bộ 8 test cơ bản chạy xanh ngay từ đầu |
| Spec & Plan trước code | `d1cdba7` | Chưa có code mới | — | Đọc duyệt đủ 6 tiêu chí nghiệm thu (4 trường hợp từ chối, 2 cho phép/tương thích), chia 3 task nhỏ rõ ràng |
| Task 1 — Đỏ (`tests/cancel-started.test.js`) | `b72a24d` | `npm test`: 11 tests, 9 pass, **2 fail** (`docs/evidence/red-1.txt`) | Chỉ thêm `tests/cancel-started.test.js` | 2 test từ chối lịch đã bắt đầu và đúng phút bắt đầu đỏ đúng lý do (`200 !== 409`). Test thứ 3 (`cho phép hủy lịch chưa bắt đầu`) xanh sẵn vì `v0.1` vốn cho phép hủy lịch tương lai; giữ lại để khóa không làm hỏng luồng hợp lệ (TC2) |
| Task 1 — Xanh (`server/cancel-policy.js`, `server/index.js`) | `2ef41bf` | `npm test`: **11/11 pass**, 0 fail (`docs/evidence/green-1.txt`) | `git diff -- tests/` trống hoàn toàn | Dùng `NOW_ISO` khi test và múi giờ `Asia/Ho_Chi_Minh` khi chạy thật để tránh lệch giờ UTC trên máy chủ cloud |
| Task 2 — Đỏ (`tests/cancel-already-cancelled.test.js`) | `1384c5f` | `npm test`: 15 tests, 13 pass, **2 fail** (`docs/evidence/red-2.txt`) | Chỉ thêm `tests/cancel-already-cancelled.test.js` | 2 test hủy lại lịch đã hủy (`single` và `following`) đỏ đúng lý do (`200 !== 409`). Hai test còn lại của `following` (buổi đã bắt đầu và buổi tương lai) xanh sẵn nhờ Task 1 và nền `v0.1`; giữ lại để chặn hồi quy khi gộp kiểm tra vào `validateCancellation` |
| Task 2 — Xanh (`server/cancel-policy.js`, `server/index.js`) | `6d83531` | `npm test`: **15/15 pass**, 0 fail (`docs/evidence/green-2.txt`) | `git diff -- tests/` trống hoàn toàn | Tách `validateCancellation` kiểm tra `cancelled` trước rồi đến `hasBookingStarted`; nhánh `following` lọc `!hasBookingStarted` trong transaction SQLite |
| Thử test có bắt được lỗi (Mutation check) | Không commit (lưu `docs/evidence/mutation-check.txt`) | Khi bỏ tạm `hasBookingStarted`: **12 pass, 3 fail**; sau `git restore`: **15/15 pass** | `tests/` giữ nguyên | Chứng minh bộ test bắt thật lỗi bỏ sót quy tắc từ chối ở cả hủy đơn lẫn hủy chuỗi |
| Task 3 — Giao diện `Lịch của tôi` & trình duyệt | `49a2358` | `npm test`: 15/15 pass; `npm run build` đạt; kiểm 6/6 mục trên trình duyệt (`docs/evidence/browser-checklist.md`) | `tests/` giữ nguyên | Đóng modal xác nhận khi API trả 409 để biểu ngữ lỗi tiếng Việt hiển thị rõ ràng, không bị nền mờ che |

## 2. Lưu ý kiểm tra test xanh sớm

- Trong vòng Đỏ 1, test `cho phép hủy lịch chưa bắt đầu và mở lại khung giờ (TC2)` xanh trước khi viết code mới vì `v0.1` vốn cho phép hủy mọi lịch. Test này đóng vai trò kiểm hồi quy biên cho trường hợp hợp lệ, còn bằng chứng hành vi mới nằm ở 2 test đỏ (`200 !== 409`).
- Trong vòng Đỏ 2, test `từ chối hủy chuỗi following từ buổi đã bắt đầu` và `cho phép hủy chuỗi following từ buổi tương lai` xanh sẵn nhờ Task 1 và hành vi `v0.1`. Bằng chứng hành vi mới của Task 2 nằm ở 2 test đỏ cho quy tắc không hủy lịch đã hủy (`200 !== 409`).
