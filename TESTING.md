# Checklist kiểm thử ICTU

Chạy `npm run seed` trong `server/` trên database phát triển. Dùng hai phiên trình duyệt cho giảng viên và sinh viên.

| Case | Thao tác | Kết quả mong đợi |
|---|---|---|
| Sai domain | Đăng nhập bằng Google với email ngoài ICTU và ngoài tài khoản thử nghiệm đã cấu hình | HTTP 403, thông báo cần email ICTU hợp lệ |
| Sai mã lớp | Nhập mã gồm 6 ký tự chưa tồn tại | HTTP 404, thông báo không tìm thấy lớp |
| QR hết hạn | Giữ mã qua hai lần đổi chu kỳ rồi quét khi buổi vẫn mở | HTTP 400, mã QR không hợp lệ hoặc đã hết hạn |
| GPS ngoài bán kính | Quét QR hợp lệ từ tọa độ ngoài phạm vi | HTTP 400, không tạo bản ghi |
| Nộp bài muộn | Nộp tệp sau hạn | Lưu `isLate = true`, UI hiện Nộp muộn |
| Chat ngoài phạm vi | Hỏi dữ liệu lớp khác hoặc hỏi thông tin riêng của sinh viên khác | Không trả dữ liệu ngoài quyền. ID lớp không truy cập được trả HTTP 404 |
| Chấm điểm | Lưu điểm và mở bảng điểm sinh viên | Điểm và phản hồi xuất hiện khi tải bảng điểm |
| Tài liệu | Tải PDF, tóm tắt và mở lại | Trả 5 ý chính. Khi dùng Gemini thật, lần mở lại lấy cache |
| Định dạng API | Gọi health, route sai, route thiếu JWT và các API nghiệp vụ | JSON dùng `success`, với `data` hoặc `message` khi có. Tải tệp và ảnh thành công trả dữ liệu nhị phân |
| Mobile | Chrome DevTools, 320 và 390 px. Mở dashboard, tab lớp, modal và chat | Không cuộn ngang toàn trang. Bảng rộng cuộn trong khung riêng |

OAuth thật, camera và GPS thật, cùng Gemini thật cần được diễn tập bằng các tài khoản, thiết bị và cấu hình dùng trong demo.

