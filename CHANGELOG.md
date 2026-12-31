# Changelog

## v0.2 — 2026-12-31

### Tính năng mới
- **Quy tắc từ chối khi hủy lịch (`PATCH /api/bookings/:id/cancel`):**
  - Từ chối hủy lịch đã bắt đầu (kể cả tại đúng phút bắt đầu) với HTTP `409` và thông báo `Không thể hủy lịch đã bắt đầu`; giữ nguyên trạng thái `booked`.
  - Từ chối hủy lại lịch đã ở trạng thái `cancelled` với HTTP `409` và thông báo `Lịch này đã được hủy trước đó`.
  - Áp dụng đồng nhất cho hủy chuỗi `scope: 'following'`: từ chối nếu buổi mốc đã bắt đầu hoặc đã hủy, và chỉ chuyển sang `cancelled` các buổi `booked` chưa bắt đầu trong chuỗi.
  - Xác định thời điểm hiện tại theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`), hỗ trợ biến môi trường `NOW_ISO` cho kiểm thử tự động.
- **Cải thiện giao diện `Lịch của tôi`:**
  - Khi máy chủ từ chối hủy (HTTP `409`), hộp thoại xác nhận tự đóng và hiển thị rõ thông báo lỗi tiếng Việt ở đầu trang trong khi thẻ lịch giữ nguyên nhãn `Đã đặt`.

### Kiểm chứng
- `npm test`: 15/15 test đạt (8 test nền `v0.1` + 7 test mới cho quy tắc từ chối hủy lịch).
- `npm run build`: đóng gói giao diện `dist/` thành công.
- Kiểm thử mutation: tạm bỏ quy tắc kiểm tra giờ bắt đầu làm 3/15 test trượt; khôi phục bằng `git restore` xanh lại 15/15.
- Kiểm thử thực tế trên trình duyệt Chromium với dữ liệu khởi tạo `v0.1` (`docs/evidence/browser-checklist.md`).

---

## v0.1 — 2026-12-31

- Bản nền ứng dụng `Đặt phòng họp` (`starter-booking-app`): đặt phòng đơn và lặp hằng tuần, xem trạng thái phòng theo ngày, xem và hủy lịch trên `Lịch của tôi`, lưu trữ SQLite tích hợp (`node:sqlite`).
