# Demo ICTU trong 5 phút

Chuẩn bị hai phiên trình duyệt với tài khoản Google ICTU thật, một giảng viên và một sinh viên. Có thể dùng tài khoản giảng viên thử nghiệm nếu backend đã cấu hình `TEST_TEACHER_EMAIL`. Seed tạo dữ liệu ứng dụng, còn đăng nhập dùng tài khoản Google. Chuẩn bị CSV gồm 10 dòng với các cột MSSV, Họ và tên, Email. MSSV của tài khoản sinh viên demo phải trùng phần trước @. Chuẩn bị một PDF ngắn và cấu hình Gemini để chạy cả tóm tắt lẫn chatbot.

| Thời gian | Thao tác |
|---|---|
| 0:00–0:45 | Đăng nhập giảng viên, tạo lớp và mở Thành viên. |
| 0:45–1:20 | Tải CSV 10 sinh viên, kiểm tra cột và xác nhận đủ 10 dòng. |
| 1:20–2:00 | Tạo buổi với tọa độ địa điểm demo, mở điểm danh và giữ QR trên màn hình. |
| 2:00–3:00 | Đăng nhập sinh viên ở phiên khác, tham gia bằng mã lớp, cấp quyền camera và GPS rồi quét QR. |
| 3:00–3:30 | Quay lại giảng viên, mở tab Điểm danh, đối chiếu trạng thái Có mặt và mở ảnh. |
| 3:30–4:20 | Tải PDF lên tab Tài liệu và bấm Tóm tắt AI để xem 5 ý chính. |
| 4:20–5:00 | Mở Chat dữ liệu lớp, chọn lớp vừa tạo và hỏi “Buổi gần nhất vắng ai?”. Đối chiếu với danh sách điểm danh. |

Khi dùng điện thoại, mở frontend qua HTTPS với backend HTTPS truy cập được từ điện thoại. Kiểm tra quyền camera và vị trí trước giờ demo.

Để có lớp dữ liệu mẫu, chạy `npm run seed` trong `server/`. Lớp `ABC123` thuộc `gvtest@ictu.edu.vn`. Các tệp TXT mẫu dùng để xem danh sách và tải xuống. Bước AI dùng PDF đã chuẩn bị.

