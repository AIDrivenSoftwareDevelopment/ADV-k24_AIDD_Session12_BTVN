# Hướng dẫn triển khai ứng dụng (`docs/deploy.md`)

Ứng dụng `Đặt phòng họp` gồm giao diện React/Vite build tĩnh vào `dist/` và máy chủ HTTP Node.js (`server/index.js`) phục vụ đồng thời API `/api/*` và tệp tĩnh `dist/`, sử dụng SQLite tích hợp sẵn của Node.js (`node:sqlite`).

## 1. Yêu cầu môi trường

- **Node.js:** `>= 22.13.0` (đã khai báo trong `package.json` mục `engines` và tệp `.node-version` với giá trị `22`).
- **Biến môi trường:**
  - `PORT`: cổng lắng nghe HTTP (mặc định `5191`; các nền tảng PaaS như Railway tự cấp biến `PORT`).
  - `DB_PATH` (tùy chọn): đường dẫn tệp SQLite (mặc định `server/data.db`; nếu gắn volume bền vững thì trỏ vào thư mục volume, ví dụ `/data/booking.db`).
  - `NOW_ISO` (tùy chọn, chỉ dùng khi kiểm thử): cố định thời điểm hiện tại thay cho đồng hồ thật. Không đặt biến này trên môi trường chạy thật.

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

## 3. Đưa lên mạng bằng Railway

1. Đẩy mã nguồn (nhánh `main`, đã có `package.json`, `.node-version`, không có `node_modules/` hay `dist/`) lên kho GitHub công khai.
2. Tạo dự án mới trên Railway và nối service tới kho GitHub trên (nhánh `main`).
3. Railway (Railpack) tự nhận Node 22 từ `.node-version` và `package.json`, sau đó chạy:
   - **Install:** `npm ci`
   - **Build:** `npm run build`
   - **Start:** `npm start` (`node server/index.js`)
4. Bật tên miền công khai (`Generate Domain`) để lấy địa chỉ `https://<ten-service>.up.railway.app`.
5. Kiểm tra bản chạy thật:
   - Gọi `GET https://<ten-service>.up.railway.app/api/health` -> HTTP `200`, `{"ok":true}`.
   - Mở `https://<ten-service>.up.railway.app/` trên trình duyệt, kiểm tra dữ liệu bản `v0.1` (`Họp nhóm tuần`, `Demo cho khách`), thử hủy lịch đã bắt đầu (phải báo `Không thể hủy lịch đã bắt đầu`), và thử đặt + hủy một lịch tương lai.
6. Gắn tag phát hành trên đúng commit đã đưa lên mạng:
   ```bash
   git tag v0.2
   git push origin --tags
   ```
