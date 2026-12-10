# AGENT.md — Hệ thống điểm danh thông minh ICTU

## 1. Tổng quan dự án
Web app/PWA đa nền tảng (máy tính + điện thoại) cho phép giảng viên và sinh viên ICTU quản lý lớp học, điểm danh bằng QR động + GPS + ảnh xác thực, giao bài tập, chấm điểm, chia sẻ tài liệu, và sử dụng AI để tóm tắt tài liệu và truy vấn dữ liệu lớp học bằng ngôn ngữ tự nhiên.

## 2. Stack công nghệ
- **Frontend:** React + Vite + TailwindCSS + React Router
- **Thư viện FE:** `qrcode.react` (hiển thị QR), `html5-qrcode` (quét QR), `papaparse` (parse CSV), `xlsx` (parse Excel), `axios`, `dayjs`
- **Backend:** Node.js + Express + Prisma ORM
- **Database:** PostgreSQL (Neon free tier)
- **Auth:** Google OAuth 2.0 + JWT
- **AI:** Gemini API hoặc Groq API (function calling + document understanding)
- **Upload:** multer (lưu file local hoặc Cloudinary)
- **Deploy:** Vercel (FE) + Render (BE) + Neon (DB)

## 3. Quy tắc phân quyền
- Chỉ chấp nhận email domain `@ictu.edu.vn`.
- Phần trước `@` chứa chữ số → role `student` (MSSV).
- Phần trước `@` thuần chữ cái → role `teacher` (tên viết tắt).
- Role được gán ngay lần đăng nhập đầu tiên, lưu vào `users.role`. Không tra DB để quyết định role.
- Hàm `detectRole(email)` nằm ở `src/utils/detectRole.js`.

## 4. Cấu trúc thư mục
server/
├── prisma/schema.prisma
├── src/
│ ├── app.js
│ ├── server.js
│ ├── config/{db.js, env.js}
│ ├── middleware/{auth.js, errorHandler.js, upload.js}
│ ├── routes/{index.js, authRoutes.js, classRoutes.js, sessionRoutes.js, materialRoutes.js, chatRoutes.js}
│ ├── controllers/{authController.js, classController.js, attendanceController.js, materialController.js}
│ ├── services/{qrService.js, geoService.js, aiService.js, importService.js}
│ └── utils/{detectRole.js, schedule.js}
└── .env
client/
├── src/
│ ├── pages/{Login, TeacherDashboard, StudentDashboard, ClassDetail, SessionDetail, Materials, Assignments, Chat}
│ ├── components/{QRDisplay, QRScanner, AttendanceTable, MaterialList, ChatBox}
│ ├── services/api.js
│ └── contexts/AuthContext.jsx

text

## 5. Quy tắc nghiệp vụ quan trọng

### 5.1. Điểm danh
- QR token có hiệu lực **180 giây (3 phút)**, có đếm ngược trên UI giảng viên.
- Token = `HMAC-SHA256(qr_secret, floor(now / 180))`. Xác minh bằng cách tính lại giá trị hiện tại và giá trị trước đó, không lưu DB.
- Sinh viên bấm "Điểm danh" → camera mở → khi phát hiện QR, **tự động chụp 1 frame ảnh** cùng lúc giải mã QR.
- Gửi lên server: `qr_token`, `lat`, `lng`, `accuracy`, file ảnh (nén ~800px, JPEG 0.7).
- Server kiểm tra: token hợp lệ + còn hạn, khoảng cách GPS ≤ `radius_meters` (mặc định 80m), lưu ảnh làm bằng chứng (`photo_url`).
- Ảnh **không dùng nhận diện khuôn mặt**, chỉ là bằng chứng.
- Có điểm danh thủ công dự phòng (`status = 'manual'`).

### 5.2. Lớp học
- Mỗi lớp mặc định `total_sessions = 9`.
- Tạo lớp xong hiển thị `class_code` (6 ký tự alphanumeric) + QR join.
- Sinh viên join bằng mã/QR; hệ thống lấy MSSV từ email so khớp `class_members.student_code`.

### 5.3. Tài liệu
- Phân loại theo extension: `.doc/.docx` → word, `.ppt/.pptx` → powerpoint, `.xls/.xlsx` → excel, `.pdf` → pdf, còn lại → other.
- Sắp xếp theo thời gian hoặc tên.
- AI tóm tắt: PDF gửi trực tiếp Gemini; Word/PPT convert sang text (`mammoth`, `pptx`) rồi gửi. Kết quả ~300 từ + 5 ý chính.

### 5.4. Chatbot
- Dùng **Function Calling**, LLM không tự sinh số liệu.
- Định nghĩa 5–7 hàm: `getAbsentStudents`, `countStudentAbsences`, `getUpcomingAssignments`, `getClassStats`, `getStudentAttendance`.
- LLM chọn hàm + tham số → backend chạy Prisma query → gửi kết quả lại LLM để diễn đạt.
- Prompt phải ghi rõ: "Chỉ diễn đạt dựa trên dữ liệu được cung cấp, không có dữ liệu thì trả lời 'không tìm thấy thông tin'."

### 5.5. Lịch tiết học
- Sáng: 6:45 bắt đầu, mỗi tiết 50 phút, nghỉ 5' sau tiết 1–2, nghỉ 10' sau tiết 3.
- Chiều: 13:00–17:40, quy tắc nghỉ tương tự.
- Tối: 18:15–22:10, quy tắc nghỉ tương tự.
- Utility: `src/utils/schedule.js`.

## 6. Phong cách UI
- Màu chính: xanh dương đậm `#1E40AF`.
- Màu nhấn: xanh lá `#10B981`.
- Nền: trắng `#FFFFFF`, nền phụ `#F5F7FA`.
- Chữ: `#1F2937` (chính), `#6B7280` (phụ).
- Trạng thái điểm danh: có mặt `#10B981`, vắng `#EF4444`, đi trễ `#F59E0B`, chưa điểm danh `#9CA3AF`.
- Font: `Be Vietnam Pro` hoặc `Inter`.
- Bo góc: card 8px, nút 6px, input 4px.
- Thang khoảng cách: 4/8/12/16/24/32.

## 7. Quy ước code
- Dùng **ES Modules** (`import/export`), không dùng CommonJS.
- Mọi API trả về JSON dạng `{ success: boolean, data?: any, message?: string }`.
- Lỗi dùng `errorHandler` middleware, không `res.status().json()` rải rác.
- Mọi route cần đăng nhập phải qua `auth.js` middleware.
- Prisma là cách duy nhất thao tác DB, không viết SQL thô.
- Tên biến/hàm tiếng Anh, comment tiếng Việt ngắn gọn khi cần.
- Không commit file `.env`, không hardcode secret.

## 8. Biến môi trường (.env)
DATABASE_URL=
JWT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GEMINI_API_KEY=
GROQ_API_KEY=
PORT=3000
CLIENT_URL=http://localhost:5173

text

## 9. Lịch 10 tuần
| Tuần | Nội dung |
|---|---|
| 1 | Setup repo, Google OAuth, detectRole, CRUD lớp, mã lớp + QR |
| 2 | Thành viên lớp, join, upload CSV/Excel + ánh xạ cột |
| 3 | Buổi học CRUD, QR 3 phút + đếm ngược |
| 4 | Quét QR + chụp ảnh + GPS, API check-in |
| 5 | Danh sách điểm danh, thủ công, dashboard cơ bản |
| 6 | Bài tập CRUD, nộp file, nộp muộn |
| 7 | Chấm điểm + feedback |
| 8 | Tài liệu + AI tóm tắt |
| 9 | Chatbot Function Calling, test, deploy |
| 10 | Buffer, video demo, slide |

## 10. Giới hạn phạm vi
- Không nhận diện khuôn mặt.
- Không xuất CSV, không push notification, không chấm tự động.
- Chatbot chỉ trả lời trong phạm vi dữ liệu lớp học.
- AI tóm tắt chỉ tóm tắt 1 lần, không chat đa lượt với tài liệu.

## Database: 

@startuml
skinparam linetype ortho
skinparam classAttributeIconSize 0

entity "users" {
  * id : UUID <<PK>>
  --
  email : VARCHAR <<UNIQUE>>
  full_name : VARCHAR
  role : VARCHAR [teacher, student]
  created_at : TIMESTAMP
}

entity "classes" {
  * id : UUID <<PK>>
  --
  teacher_id : UUID <<FK users.id>>
  name : VARCHAR
  subject : VARCHAR
  class_code : VARCHAR <<UNIQUE>>
  total_sessions : INT = 9
  created_at : TIMESTAMP
}

entity "class_members" {
  * id : UUID <<PK>>
  --
  class_id : UUID <<FK classes.id>>
  student_id : UUID <<FK users.id, NULL>>
  student_code : VARCHAR
  full_name : VARCHAR
  email : VARCHAR
  joined_at : TIMESTAMP <<NULL>>
  --
  UNIQUE(class_id, student_code)
}

entity "sessions" {
  * id : UUID <<PK>>
  --
  class_id : UUID <<FK classes.id>>
  title : VARCHAR
  session_date : DATE
  start_time : TIME
  end_time : TIME
  latitude : DECIMAL(10,7)
  longitude : DECIMAL(10,7)
  radius_meters : INT = 80
  qr_secret : VARCHAR
  status : VARCHAR [open, closed]
  created_at : TIMESTAMP
}

entity "attendance" {
  * id : UUID <<PK>>
  --
  session_id : UUID <<FK sessions.id>>
  student_id : UUID <<FK users.id>>
  checked_at : TIMESTAMP
  latitude : DECIMAL(10,7)
  longitude : DECIMAL(10,7)
  accuracy_meters : DECIMAL
  distance_meters : DECIMAL
  ip_address : VARCHAR
  photo_url : VARCHAR
  status : VARCHAR [present, late, absent, manual, no_photo]
  note : TEXT
  --
  UNIQUE(session_id, student_id)
}

entity "assignments" {
  * id : UUID <<PK>>
  --
  class_id : UUID <<FK classes.id>>
  title : VARCHAR
  description : TEXT
  deadline : TIMESTAMP
  max_score : DECIMAL = 10
  created_at : TIMESTAMP
}

entity "submissions" {
  * id : UUID <<PK>>
  --
  assignment_id : UUID <<FK assignments.id>>
  student_id : UUID <<FK users.id>>
  file_url : VARCHAR
  file_name : VARCHAR
  submitted_at : TIMESTAMP
  is_late : BOOLEAN = false
  score : DECIMAL <<NULL>>
  feedback : TEXT <<NULL>>
  graded_at : TIMESTAMP <<NULL>>
  --
  UNIQUE(assignment_id, student_id)
}

entity "materials" {
  * id : UUID <<PK>>
  --
  class_id : UUID <<FK classes.id>>
  uploaded_by : UUID <<FK users.id>>
  title : VARCHAR
  file_url : VARCHAR
  file_name : VARCHAR
  file_type : VARCHAR [word, powerpoint, excel, pdf, other]
  file_size_bytes : BIGINT
  uploaded_at : TIMESTAMP
}

' Quan hệ
users ||--o{ classes : "teacher_id"
users ||--o{ class_members : "student_id"
users ||--o{ attendance : "student_id"
users ||--o{ submissions : "student_id"
users ||--o{ materials : "uploaded_by"

classes ||--o{ class_members : "class_id"
classes ||--o{ sessions : "class_id"
classes ||--o{ assignments : "class_id"
classes ||--o{ materials : "class_id"

sessions ||--o{ attendance : "session_id"
assignments ||--o{ submissions : "assignment_id"

@enduml