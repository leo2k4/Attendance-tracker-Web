# Hệ thống điểm danh thông minh ICTU

Dùng Node.js 22.12 trở lên và một database PostgreSQL. Mở hai terminal tại thư mục gốc.

**Server**

Sao chép `server/.env.example` thành `server/.env`. Điền `DATABASE_URL`, `JWT_SECRET` và `GOOGLE_CLIENT_ID`. Với database phát triển mới, chạy:

```sh
cd server
npm install
npm run prisma:generate
npx prisma db push
npm run dev
```

Nếu đã dùng schema khởi tạo với ID số trên database có dữ liệu, cần chuyển đổi dữ liệu sang UUID trước khi áp dụng schema mới.

**Client**

Sao chép `client/.env.example` thành `client/.env`. Đặt `VITE_GOOGLE_CLIENT_ID` bằng cùng Client ID loại Web application ở server. Thêm `http://localhost:5173` vào Authorized JavaScript origins của Google OAuth client.

```sh
cd client
npm install
npm run dev
```

Mở `http://localhost:5173`. Kiểm tra Express tại `http://localhost:3000/api/health`.

Sinh viên tham gia lớp bằng mã hoặc liên kết QR khi danh sách lớp đã có bản ghi `class_members` với `student_code` tương ứng. Có thể thêm bản ghi mẫu bằng `npx prisma studio` trong `server/`.

"# Attendance-tracker-Web" 
