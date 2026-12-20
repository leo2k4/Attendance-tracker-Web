# Triển khai ICTU Attendance

## 1. Neon

1. Tạo project PostgreSQL và lấy connection string có SSL từ mục Connect. Chuẩn bị hai URL nếu dùng kết nối pooled cho ứng dụng và direct cho thao tác schema.
2. Từ thư mục `server`, chạy `npm ci`, đặt `DATABASE_URL` bằng URL direct rồi chạy `npx prisma db push --skip-generate`. Sao lưu trước khi cập nhật database đã có dữ liệu. Repo hiện dùng schema Prisma để khởi tạo database, vì thư mục migrations chưa có migration nền.
3. Với database đã triển khai, áp dụng `server/prisma/migrations/20261220000000_user_notification_settings/migration.sql` trước khi chạy backend có trang cài đặt thông báo.
4. Đặt URL ứng dụng vào `DATABASE_URL` trên Render.

## 2. Render

1. Tạo Web Service từ repo, chọn Root Directory `server` và Node.js 22.
2. Đặt Build Command là `npm ci --include=dev && npm run prisma:generate`, Start Command là `npm start`, Health Check Path là `/api/health`.
3. Đặt `DATABASE_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GEMINI_API_KEY` và `CLIENT_URL`. Có thể đặt `GEMINI_CHAT_MODEL` để chọn model hỗ trợ Function Calling. Giữ khóa Gemini và JWT trong môi trường backend.
4. Sau khi có URL Vercel, đặt `CLIENT_URL=https://ten-du-an.vercel.app`. Có thể khai báo nhiều origin chính xác, phân tách bằng dấu phẩy và bỏ dấu gạch chéo cuối.
5. Đặt `CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@dzs47uxmv` trong Environment trên Render. Nếu đã đặt `STORAGE_PROVIDER=local`, xóa biến đó hoặc đổi thành `cloudinary`. Các tệp tải lên mới được lưu trên Cloudinary.

## 3. Vercel và Google OAuth

1. Import repo vào Vercel, chọn Root Directory `client`, framework Vite, Build Command `npm run build` và Output Directory `dist`. File `client/vercel.json` cho phép mở trực tiếp các đường dẫn React Router.
2. Đặt `VITE_API_URL=https://ten-api.onrender.com/api` và `VITE_GOOGLE_CLIENT_ID` trùng với `GOOGLE_CLIENT_ID` trên Render rồi deploy.
3. Thêm origin Vercel vào Authorized JavaScript origins trong Google OAuth Web Client. Cập nhật cấu hình consent nếu tài khoản thử nghiệm cần được cấp quyền.

## 4. Kiểm tra

1. Mở `https://ten-api.onrender.com/api/health` rồi đăng nhập ở Vercel.
2. Với giảng viên, chọn một lớp đã mở điểm danh và hỏi “Lớp CNTT buổi gần nhất vắng ai?”. Đối chiếu với tab Điểm danh của buổi tương ứng.
3. Với sinh viên, hỏi số buổi vắng của mình rồi thử hỏi MSSV khác. API chỉ truy vấn điểm danh của tài khoản đang đăng nhập.

