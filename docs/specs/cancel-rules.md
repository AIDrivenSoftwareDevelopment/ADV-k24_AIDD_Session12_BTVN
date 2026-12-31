# Đặc tả tính năng: Quy tắc từ chối khi hủy lịch (`cancel-rules`)

Phiên bản mục tiêu: `v0.2` · Dựa trên bản nền `v0.1` (`starter-booking-app`).

## 1. Bối cảnh và mục tiêu

Ở bản `v0.1`, API `PATCH /api/bookings/:id/cancel` cho phép hủy mọi lịch đang có trong cơ sở dữ liệu mà không kiểm tra thời điểm bắt đầu cuộc họp, và trả về HTTP `200` kể cả khi lịch đã ở trạng thái `cancelled` từ trước.

Bản `v0.2` bổ sung hai quy tắc từ chối bắt buộc khi hủy lịch để bảo vệ dữ liệu lịch sử cuộc họp và đảm bảo trạng thái nhất quán:
1. **Không hủy lịch đã bắt đầu** (thời điểm hiện tại lớn hơn hoặc bằng ngày và giờ bắt đầu của lịch).
2. **Không hủy lịch đã hủy** (lịch đã có `status = 'cancelled'`).

## 2. Quy tắc nghiệp vụ

- **Xác định thời điểm hiện tại (`now`):**
  - Khi chạy bình thường, máy chủ lấy ngày (`YYYY-MM-DD`) và giờ (`HH:MM`) hiện tại theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`).
  - Hỗ trợ biến môi trường tùy chọn `NOW_ISO` (dạng `YYYY-MM-DDTHH:MM` hoặc ISO-8601) để kiểm thử tự động xác định thời điểm mà không phụ thuộc đồng hồ máy.
- **Điều kiện lịch đã bắt đầu:** Một lịch `(date, startTime)` được coi là đã bắt đầu khi chuỗi `${date}T${startTime}` nhỏ hơn hoặc bằng thời điểm hiện tại `${nowDate}T${nowTime}`.
- **Thứ tự kiểm tra tại `PATCH /api/bookings/:id/cancel` (và `POST /api/bookings/:id/cancel`):**
  1. Không tìm thấy bản ghi theo `:id` -> HTTP `404`, `{ error: 'Không tìm thấy lịch đặt' }`.
  2. Bản ghi đã có `status === 'cancelled'` -> HTTP `409`, `{ error: 'Lịch này đã được hủy trước đó' }`.
  3. Bản ghi đã bắt đầu so với thời điểm hiện tại -> HTTP `409`, `{ error: 'Không thể hủy lịch đã bắt đầu' }`.
  4. Nếu `scope === 'following'` và bản ghi có `series_id`: chỉ cập nhật các buổi trong cùng chuỗi có `date >= existing.date`, `status = 'booked'`, và chưa bắt đầu.
  5. Nếu `scope === 'single'` (mặc định): đổi `status` của bản ghi thành `'cancelled'`, trả HTTP `200`, `{ ok: true, id, status: 'cancelled', cancelledIds }`.
- **Giao diện `Lịch của tôi` (`src/MyBookingsView.jsx`):**
  - Giữ nguyên xác nhận tiếng Việt trước khi hủy (`AGENTS.md` mục 8).
  - Nếu máy chủ từ chối (HTTP `409`), đóng hộp thoại xác nhận và hiển thị thông báo lỗi tiếng Việt rõ ràng ở đầu trang `Lịch của tôi`; thẻ lịch giữ nguyên trạng thái `Đã đặt`.

## 3. Tiêu chí nghiệm thu

1. **TC1 (Từ chối — lịch đã bắt đầu hoặc đúng phút bắt đầu):**
   - **Làm gì:** Đặt (hoặc dùng) lịch ngày `2026-12-14` khung giờ `09:00–10:00`. Tại thời điểm `NOW_ISO=2026-12-14T09:00` (đúng giờ bắt đầu) hoặc `2026-12-14T09:30` (đang diễn ra), gọi `PATCH /api/bookings/:id/cancel` với `{ scope: 'single' }`.
   - **Thấy gì:** API trả HTTP `409` với `{ error: 'Không thể hủy lịch đã bắt đầu' }`; kiểm tra lại `GET /api/bookings` thì bản ghi vẫn giữ `status: 'booked'`.
2. **TC2 (Cho phép — lịch chưa bắt đầu):**
   - **Làm gì:** Với lịch ngày `2026-12-14` khung giờ `10:00–11:00`, tại thời điểm `NOW_ISO=2026-12-14T09:59`, gọi `PATCH /api/bookings/:id/cancel` với `{ scope: 'single' }`.
   - **Thấy gì:** API trả HTTP `200`, `cancelledIds` chứa `id` của lịch; `GET /api/bookings` thấy `status: 'cancelled'`; gọi `POST /api/bookings` đặt lại đúng phòng, ngày `2026-12-14`, giờ `10:00–11:00` trả HTTP `201`.
3. **TC3 (Từ chối — hủy lại lịch đã hủy):**
   - **Làm gì:** Hủy thành công một lịch tương lai (`2027-01-20`, `09:00–10:00`) ở lần gọi thứ nhất (`200`), sau đó gọi lại `PATCH /api/bookings/:id/cancel` lần thứ hai trên đúng `id` đó.
   - **Thấy gì:** Lần gọi thứ hai trả HTTP `409` với `{ error: 'Lịch này đã được hủy trước đó' }`; bản ghi vẫn tồn tại với `status: 'cancelled'`.
4. **TC4 (Từ chối — hủy chuỗi `following` tại buổi đã bắt đầu hoặc đã hủy):**
   - **Làm gì:** Tạo chuỗi lặp 3 tuần (`2026-12-14`, `2026-12-21`, `2026-12-28`, `09:00–10:00`). Tại `NOW_ISO=2026-12-14T09:15`, gọi `PATCH /api/bookings/<id tuần 1>/cancel` với `{ scope: 'following' }`. Tương tự, hủy lẻ tuần 2 rồi gọi `PATCH /api/bookings/<id tuần 2>/cancel` với `{ scope: 'following' }`.
   - **Thấy gì:** Cả hai trường hợp đều trả HTTP `409` (lần lượt báo `'Không thể hủy lịch đã bắt đầu'` và `'Lịch này đã được hủy trước đó'`), các buổi chưa hủy khác trong chuỗi vẫn giữ `status: 'booked'`.
5. **TC5 (Trải nghiệm trên trình duyệt — từ chối và cho phép):**
   - **Làm gì:** Mở màn `Lịch của tôi`, bấm `Hủy lịch` -> `Xác nhận hủy` trên lịch seed của bản 0.1 đã qua giờ bắt đầu (`Họp nhóm tuần`, `14/12/2026 · 09:00–10:00`). Sau đó tạo lịch tương lai mới (`15/01/2027 · 09:00–10:00`) rồi hủy.
   - **Thấy gì:** Với `Họp nhóm tuần`, giao diện hiện thông báo lỗi `Không thể hủy lịch đã bắt đầu` và thẻ vẫn giữ nhãn `Đã đặt`. Với lịch tương lai, hộp thoại cho phép xác nhận và chuyển thẻ sang `Đã hủy` (mất nút `Hủy lịch`), tải lại trang vẫn còn thẻ `Đã hủy`.
6. **TC6 (Không hỏng tính năng và dữ liệu bản 0.1):**
   - **Làm gì:** Chạy toàn bộ test bản 0.1 (`tests/booking-basics.test.js`) và mở ứng dụng trên trình duyệt.
   - **Thấy gì:** Toàn bộ 8 test bản 0.1 qua hết; 3 phòng mẫu (`Phòng Sen`, `Phòng Trúc`, `Phòng Mai`) và các lịch mẫu bản 0.1 (`Họp nhóm tuần`, `Demo cho khách`) vẫn hiển thị đầy đủ với định dạng `DD/MM/YYYY` và màu chủ đạo `#b3121b`.

## 4. Ngoài phạm vi

- Không tự động ẩn nút `Hủy lịch` của lịch quá khứ bằng đồng hồ trình duyệt phía client (máy chủ là nguồn kiểm tra chính thức, đảm bảo người dùng thấy rõ thông báo từ chối khi thử hủy).
- Không thêm tính năng đăng nhập, phân quyền hay chỉnh sửa giờ lịch đã đặt.
