# Bảng kiểm trên trình duyệt — Bản phát hành `v0.2`

- **Môi trường kiểm:** Bản build thật (`npm run build` -> `dist/`), chạy bằng `node server/index.js` trên CSDL SQLite tạm sạch (khởi tạo dữ liệu seed của `v0.1`), trình duyệt Chromium (`1280x800`).
- **Ngày kiểm:** 31/12/2026.

| STT | Tiêu chí | Thao tác thực hiện trên trình duyệt | Kết quả quan sát được | Trạng thái | Bằng chứng |
|---|---|---|---|---|---|
| 1 | Dữ liệu bản `v0.1` còn nguyên (TC6) | Mở trang chủ -> chuyển sang tab `Lịch của tôi` | Hiển thị đủ 2 lịch seed của `Nam`: `Họp nhóm tuần` (`14/12/2026 · 09:00–10:00`) và `Demo cho khách` (`15/12/2026 · 14:00–15:30`), trạng thái `Đã đặt` | Đạt | `ui-reject-started.png` |
| 2 | Từ chối hủy lịch đã bắt đầu (TC1, TC5) | Tại thẻ `Họp nhóm tuần` (`14/12/2026 · 09:00–10:00`), bấm `Hủy lịch` -> hộp thoại xác nhận hiện ra -> bấm `Xác nhận hủy` | Hộp thoại đóng lại, biểu ngữ lỗi hiển thị `Không thể hủy lịch đã bắt đầu`; thẻ `Họp nhóm tuần` giữ nguyên nhãn `Đã đặt` | Đạt | `ui-reject-started.png` |
| 3 | Đặt lịch tương lai và hủy thao tác xác nhận (TC2, AGENTS.md #8) | Sang tab `Đặt phòng`, nhập `Họp kiểm thử v0.2`, chọn `Phòng Sen`, ngày `15/01/2027`, `09:00–10:00`, bấm `Đặt phòng` -> sang `Lịch của tôi`, bấm `Hủy lịch` -> bấm `Quay lại` | Báo `Đã đặt phòng`; sau khi bấm `Quay lại`, thẻ `Họp kiểm thử v0.2` vẫn giữ trạng thái `Đã đặt` | Đạt | — |
| 4 | Cho phép hủy lịch chưa bắt đầu (TC2, TC5) | Tại thẻ `Họp kiểm thử v0.2`, bấm `Hủy lịch` -> bấm `Xác nhận hủy` | Thẻ chuyển sang nhãn `Đã hủy`, nút `Hủy lịch` biến mất (`0` nút) | Đạt | `ui-cancel-future.png` |
| 5 | Bền vững sau tải lại trang và từ chối hủy lại lịch đã hủy (TC3, TC6) | Tải lại trang (`F5`), mở `Lịch của tôi`; gọi trực tiếp `PATCH /api/bookings/:id/cancel` lần 2 trên `Họp kiểm thử v0.2` | Sau tải lại, `Họp kiểm thử v0.2` vẫn còn nhãn `Đã hủy`, `Họp nhóm tuần` vẫn `Đã đặt`; API hủy lần 2 trả HTTP `409` với `{"error":"Lịch này đã được hủy trước đó"}` | Đạt | `ui-cancel-future.png` |
| 6 | Khung giờ đã hủy mở lại và giao diện tuân thủ `AGENTS.md` (TC2, TC6) | Sang tab `Phòng họp`, lọc ngày `15/01/2027` | Đủ 3 phòng mẫu (`Phòng Sen`, `Phòng Trúc`, `Phòng Mai`) trình bày bằng thẻ (`0` phần tử `<table>`); `Phòng Sen` hiển thị `Sức chứa: 6 người`, `Còn trống cả ngày`, nút `Đặt phòng này` | Đạt | — |
