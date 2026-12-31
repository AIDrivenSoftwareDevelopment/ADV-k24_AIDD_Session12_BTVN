# Hướng dẫn triển khai ứng dụng (`docs/deploy.md`)

Ứng dụng `Đặt phòng họp` chạy cục bộ bằng máy chủ HTTP Node.js (`server/index.js` + SQLite `node:sqlite`) phục vụ đồng thời API `/api/*` và giao diện đã đóng gói trong `dist/`, đồng thời hỗ trợ triển khai lên mạng bằng **Netlify** (Frontend tĩnh từ `dist/` + Netlify Function `netlify/functions/api.mjs` dùng chung logic `server/cancel-policy.js` và lưu trạng thái trên `@netlify/blobs`).

## 1. Yêu cầu môi trường

- **Node.js:** `>= 22.13.0` (đã khai báo trong `package.json` mục `engines` và `.node-version`).
- **Biến môi trường cục bộ:**
  - `PORT`: cổng lắng nghe HTTP (mặc định `5191`).
  - `DB_PATH` (tùy chọn): đường dẫn tệp SQLite (mặc định `server/data.db`).
  - `NOW_ISO` (tùy chọn, chỉ dùng khi kiểm thử tự động): cố định thời điểm hiện tại thay cho đồng hồ thật. Không đặt biến này trên môi trường chạy thật.

## 2. Chạy thử bản phát hành trên máy cục bộ

```bash
npm ci
npm test
npm run build
npm start
```

Mở `http://localhost:5191` và kiểm tra:
- `GET http://localhost:5191/api/health` trả về `{"ok":true}`.
- Trang chủ hiển thị 3 mục điều hướng `Đặt phòng`, `Phòng họp`, `Lịch của tôi`.

## 3. Đưa lên mạng bằng Netlify (đang dùng cho `v0.2`)

1. Cấu hình triển khai nằm trong `netlify.toml` (build `npm run build`, xuất bản `dist`, chạy API `/api/*` qua `netlify/functions/api.mjs` với `@netlify/blobs`).
2. Đẩy mã nguồn (nhánh `main`, không gồm `node_modules/`, `dist/`, `.netlify/`, `*.db`) lên kho GitHub `AIDrivenSoftwareDevelopment/ADV-k24_AIDD_Session12_BTVN`.
3. Tạo project Netlify (`aidd-s12-booking-v02`) và triển khai bản production lên địa chỉ:
   - **Live URL:** https://aidd-s12-booking-v02.netlify.app
   - **Health check:** https://aidd-s12-booking-v02.netlify.app/api/health
4. Kiểm tra bản chạy thật trên mạng:
   - `GET https://aidd-s12-booking-v02.netlify.app/api/health` -> HTTP `200`, `{"ok":true}`.
   - Mở `https://aidd-s12-booking-v02.netlify.app/` trên trình duyệt, kiểm tra dữ liệu bản `v0.1` (`Họp nhóm tuần`, `Demo cho khách`), thử hủy lịch đã bắt đầu (báo `Không thể hủy lịch đã bắt đầu`), và thử đặt + hủy một lịch tương lai.
5. Gắn tag phát hành trên đúng commit đã đưa lên mạng:
   ```bash
   git tag v0.2
   git push origin --tags
   ```
