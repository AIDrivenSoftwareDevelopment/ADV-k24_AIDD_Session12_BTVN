# Kế hoạch triển khai: Quy tắc từ chối khi hủy lịch (`cancel-rules`)

**Spec:** `docs/specs/cancel-rules.md`
**Mục tiêu:** Bổ sung hai quy tắc từ chối khi hủy lịch (không hủy lịch đã bắt đầu, không hủy lịch đã hủy) vào API và giao diện ứng dụng `Đặt phòng họp`, giữ nguyên toàn bộ hành vi và dữ liệu của bản `v0.1`.
**Quy trình TDD:** Với Task 1 và Task 2, viết test đỏ trước, lưu `docs/evidence/red-<n>.txt`, commit `test: ...`; sau đó mới viết code để test xanh (không sửa tệp test), kiểm tra `git diff -- tests/` trống, lưu `docs/evidence/green-<n>.txt`, commit `feat: ...`.

## Các ràng buộc chung

- Không sửa `tests/booking-basics.test.js` hay làm hỏng 8 test có sẵn của bản `v0.1`.
- Giữ nguyên cấu trúc cơ sở dữ liệu SQLite (`rooms`, `bookings`) và dữ liệu seed bản `v0.1`.
- Tên tệp, hàm, biến viết bằng tiếng Anh có nghĩa; thông báo người dùng và giao diện bằng tiếng Việt theo `AGENTS.md`.
- Không cài thêm gói npm ngoài các gói có sẵn trong `package.json`.

---

### Task 1: Chặn hủy lịch đã bắt đầu

**Files:**
- Test (viết trước): `tests/cancel-started.test.js`
- Create: `server/cancel-policy.js`
- Modify: `server/index.js`

**Nội dung:**
- Tạo module `server/cancel-policy.js` với các hàm `getCurrentDateTime(nowIso)` (ưu tiên `process.env.NOW_ISO`, mặc định theo múi giờ `Asia/Ho_Chi_Minh`) và `hasBookingStarted(booking, now)`.
- Trong `PATCH /api/bookings/:id/cancel` của `server/index.js`, lấy thêm cột `start_time AS startTime` và từ chối HTTP `409` với `{ error: 'Không thể hủy lịch đã bắt đầu' }` nếu lịch đã bắt đầu (`bookingDateTime <= currentDateTime`).

**Test cần viết trước (`tests/cancel-started.test.js`):**
1. Từ chối hủy (HTTP `409`, giữ `status = 'booked'`) khi lịch đã bắt đầu trong quá khứ (`2026-12-14` `09:00`, `NOW_ISO=2026-12-14T09:30`).
2. Từ chối hủy (HTTP `409`, giữ `status = 'booked'`) tại đúng phút bắt đầu (`2026-12-14` `09:00`, `NOW_ISO=2026-12-14T09:00`).
3. Cho phép hủy (HTTP `200`, `status = 'cancelled'`) khi còn 1 phút trước giờ bắt đầu (`2026-12-14` `10:00`, `NOW_ISO=2026-12-14T09:59`) và mở lại khung giờ để đặt mới.

**Cách kiểm:**
- Run (đỏ): `npm test` -> 2 test mới từ chối hủy lịch đã bắt đầu trượt vì máy chủ đang trả `200` thay vì `409` (lưu `docs/evidence/red-1.txt`).
- Run (xanh): `npm test` -> toàn bộ `tests/booking-basics.test.js` và `tests/cancel-started.test.js` qua 100%, `fail 0` (lưu `docs/evidence/green-1.txt`).
- Run (khóa test): `git diff -- tests/` -> trống hoàn toàn trước khi commit `feat: ...`.

---

### Task 2: Chặn hủy lịch đã hủy và áp dụng quy tắc cho hủy chuỗi `following`

**Files:**
- Test (viết trước): `tests/cancel-already-cancelled.test.js`
- Modify: `server/cancel-policy.js`
- Modify: `server/index.js`

**Nội dung:**
- Bổ sung hàm `validateCancellation(booking, now)` trong `server/cancel-policy.js`: kiểm tra `booking.status === 'cancelled'` trả lỗi `{ status: 409, error: 'Lịch này đã được hủy trước đó' }`, sau đó kiểm tra `hasBookingStarted(booking, now)` trả `{ status: 409, error: 'Không thể hủy lịch đã bắt đầu' }`.
- Với `scope === 'following'`, sau khi buổi mốc đạt kiểm tra hợp lệ, chỉ hủy các buổi trong cùng chuỗi có `date >= existing.date`, `status = 'booked'`, và chưa bắt đầu.

**Test cần viết trước (`tests/cancel-already-cancelled.test.js`):**
1. Hủy một lịch tương lai lần 1 trả `200`; hủy lại lần 2 trả HTTP `409` với `{ error: 'Lịch này đã được hủy trước đó' }`.
2. Gọi `scope: 'following'` trên buổi đã hủy trước đó trả HTTP `409` và không hủy các buổi `booked` phía sau.
3. Gọi `scope: 'following'` trên buổi đầu chuỗi đã bắt đầu trả HTTP `409` và giữ nguyên trạng thái `booked` của các buổi sau.
4. Gọi `scope: 'following'` trên buổi tương lai đang `booked` trả HTTP `200`, hủy buổi đó cùng các buổi chưa bắt đầu phía sau, giữ nguyên buổi trước đó.

**Cách kiểm:**
- Run (đỏ): `npm test` -> các test mới trượt vì máy chủ đang trả `200` khi hủy lại lịch đã hủy và khi hủy chuỗi từ buổi đã bắt đầu/đã hủy (lưu `docs/evidence/red-2.txt`).
- Run (xanh): `npm test` -> toàn bộ 3 tệp test qua 100%, `fail 0` (lưu `docs/evidence/green-2.txt`).
- Run (khóa test): `git diff -- tests/` -> trống hoàn toàn trước khi commit `feat: ...`.

---

### Task 3: Hiển thị lỗi từ chối hủy lịch trên giao diện `Lịch của tôi` và kiểm chứng trình duyệt

**Files:**
- Modify: `src/MyBookingsView.jsx`

**Nội dung:**
- Trong `handleConfirmCancel`, khi API trả lỗi (`!response.ok`), đóng hộp thoại xác nhận (`setConfirmTarget(null)`) sau khi gán `setError(err.message)` để người dùng thấy ngay thông báo lỗi tiếng Việt (ví dụ `Không thể hủy lịch đã bắt đầu`) và thẻ lịch giữ nguyên nhãn `Đã đặt`.

**Cách kiểm:**
- Run: `npm test` và `npm run build` -> cả hai mã thoát `0`, `fail 0`.
- Run (kiểm chứng trình duyệt): khởi động máy chủ bằng bản build `dist/`, mở trình duyệt kiểm tra từng tiêu chí TC1–TC6 (từ chối hủy `Họp nhóm tuần` `14/12/2026`, hủy thành công lịch tương lai mới, tải lại trang kiểm tra dữ liệu bền vững và dữ liệu bản `v0.1`), lưu ảnh chụp và bảng kiểm vào `docs/evidence/`.
