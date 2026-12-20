import { useState } from 'react';
import Button from './Button.jsx';

const termsKey = 'ictu.terms.accepted';

function TermsContent() {
  return (
    <div className="space-y-6 text-sm leading-relaxed">
      <p className="text-muted">Cập nhật lần cuối: 20/12/2026</p>
      <p>
        Chào mừng bạn đến với <strong>Điểm danh ICTU</strong>. Bằng việc truy cập hoặc sử dụng hệ thống,
        bạn xác nhận đã đọc, hiểu và đồng ý với các điều khoản và chính sách bảo mật dữ liệu dưới đây.
      </p>

      {/* PHẦN 1 */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold border-b pb-1">
          Phần 1: Điều khoản dịch vụ (Terms of Service)
        </h2>

        <section className="space-y-1">
          <h3 className="font-semibold">1. Mục đích và phạm vi dịch vụ</h3>
          <p>
            <strong>Điểm danh ICTU</strong> là nền tảng hỗ trợ giảng viên và sinh viên quản lý lớp học,
            thực hiện điểm danh, giao bài tập và nộp bài trực tuyến phục vụ mục đích học tập và giảng dạy
            tại Trường Đại học Công nghệ Thông tin và Truyền thông (ICTU).
          </p>
        </section>

        <section className="space-y-1">
          <h3 className="font-semibold">2. Trách nhiệm của người dùng</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Bảo mật tài khoản:</strong> Bạn chịu trách nhiệm bảo vệ thông tin đăng nhập (email)
              và mọi hoạt động phát sinh từ tài khoản của mình.
            </li>
            <li>
              <strong>Tính trung thực:</strong> Người dùng cam kết không gian lận điểm danh (giả mạo vị trí GPS,
              sử dụng ảnh không phải chính chủ hoặc điểm danh hộ) và không nộp bài tập chứa mã độc,
              nội dung vi phạm pháp luật hoặc thuần phong mỹ tục.
            </li>
            <li>
              <strong>Quyền sử dụng:</strong> Chỉ sử dụng hệ thống đúng mục đích đào tạo; nghiêm cấm hành vi
              sao chép trái phép, phá hoại hoặc can thiệp vào hạ tầng kỹ thuật của hệ thống.
            </li>
          </ul>
        </section>

        <section className="space-y-1">
          <h3 className="font-semibold">3. Giới hạn trách nhiệm</h3>
          <p>
            Hệ thống được cung cấp trên cơ sở &quot;nguyên trạng&quot; nhằm hỗ trợ công tác học vụ. Chúng tôi
            không chịu trách nhiệm đối với các gián đoạn dịch vụ tạm thời do lỗi kết nối internet từ phía
            người dùng, bảo trì máy chủ hoặc sự cố từ các nhà cung cấp dịch vụ bên thứ ba (như dịch vụ lưu trữ đám mây).
          </p>
        </section>
      </div>

      {/* PHẦN 2 */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold border-b pb-1">
          Phần 2: Chính sách quyền riêng tư (Privacy Policy)
        </h2>
        <p>
          Chúng tôi cam kết bảo vệ dữ liệu cá nhân của bạn tuân thủ các quy định pháp luật hiện hành
          (bao gồm Nghị định 13/2023/NĐ-CP của Việt Nam và các chuẩn mực bảo mật quốc tế).
        </p>

        <section className="space-y-2">
          <h3 className="font-semibold">1. Dữ liệu thu thập và mục đích sử dụng</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-surface">
                  <th className="border p-2 font-semibold">Loại dữ liệu</th>
                  <th className="border p-2 font-semibold">Mục đích sử dụng</th>
                  <th className="border p-2 font-semibold">Căn cứ xử lý</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border p-2 font-medium">Địa chỉ Email</td>
                  <td className="border p-2">Đăng nhập, xác thực danh tính và phân quyền tài khoản (giảng viên/sinh viên).</td>
                  <td className="border p-2">Thực hiện dịch vụ &amp; quản lý tài khoản</td>
                </tr>
                <tr>
                  <td className="border p-2 font-medium">Vị trí GPS &amp; Ảnh điểm danh</td>
                  <td className="border p-2">Thu thập tại thời điểm điểm danh nhằm xác minh sự hiện diện thực tế và chống gian lận.</td>
                  <td className="border p-2">Sự đồng ý của người dùng khi cấp quyền thiết bị</td>
                </tr>
                <tr>
                  <td className="border p-2 font-medium">Tệp bài nộp &amp; Tài liệu</td>
                  <td className="border p-2">Lưu trữ để giảng viên xem xét, đánh giá, chấm điểm và phản hồi học tập.</td>
                  <td className="border p-2">Phục vụ mục đích giáo dục và đào tạo</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs italic">
            Lưu ý: Hệ thống không theo dõi vị trí GPS của bạn ở chế độ nền ngoài thời điểm bạn chủ động nhấn điểm danh.
          </p>
        </section>

        <section className="space-y-1">
          <h3 className="font-semibold">2. Thời gian lưu trữ và chia sẻ với bên thứ ba</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Ảnh điểm danh:</strong> Được lưu trữ tạm thời và tự động xóa vĩnh viễn sau <strong>7 ngày</strong> theo lịch trình dọn dẹp của máy chủ.
            </li>
            <li>
              <strong>Bản ghi điểm danh (dữ liệu văn bản):</strong> Được lưu giữ để phục vụ thống kê, theo dõi chuyên cần và xét điều kiện dự thi theo quy chế đào tạo.
            </li>
            <li>
              <strong>Lưu trữ đám mây (Cloudinary):</strong> Các tệp tài liệu và bài nộp được lưu trữ thông qua hạ tầng của <strong>Cloudinary</strong> (bên xử lý dữ liệu thứ ba). Bất kỳ ai sở hữu đường dẫn (URL) công khai của tệp đều có thể truy cập tệp đó. Người dùng không nên chia sẻ liên kết ra ngoài phạm vi lớp học và không đính kèm thông tin nhạy cảm (như số CCCD, mật khẩu, thông tin tài chính) vào tệp bài nộp.
            </li>
          </ul>
        </section>

        <section className="space-y-1">
          <h3 className="font-semibold">3. Quyền của chủ thể dữ liệu</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Quyền được biết và truy cập:</strong> Yêu cầu xem lại các thông tin cá nhân hệ thống đang lưu trữ.</li>
            <li><strong>Quyền chỉnh sửa:</strong> Yêu cầu cập nhật hoặc sửa đổi dữ liệu nếu có sai sót.</li>
            <li><strong>Quyền xóa dữ liệu:</strong> Yêu cầu xóa dữ liệu cá nhân (trừ các bản ghi bắt buộc phải lưu trữ theo quy chế đào tạo của nhà trường).</li>
            <li>
              <strong>Quyền rút lại sự đồng ý:</strong> Bạn có thể từ chối hoặc rút lại sự đồng ý bằng cách đặt lại lựa chọn quyền trên thiết bị ngay tại trang này hoặc trong phần Cài đặt của trình duyệt/ứng dụng. (Lưu ý: Việc rút lại quyền có thể khiến bạn không thể sử dụng tính năng điểm danh trực tuyến.)
            </li>
          </ul>
        </section>

        <section className="space-y-1">
          <h3 className="font-semibold">4. Thông tin liên hệ và giải quyết yêu cầu</h3>
          <p>
            Để yêu cầu xem, chỉnh sửa hoặc xóa dữ liệu, hoặc khi có thắc mắc về chính sách này, vui lòng liên hệ trực tiếp với{'DTC225200964@ictu.edu.vn'}
            <strong>giảng viên phụ trách lớp học</strong> hoặc <strong>quản trị viên hệ thống Điểm danh ICTU</strong>.
          </p>
        </section>
      </div>
    </div>
  );
}

export default function TermsGate({ children }) {
  const [accepted, setAccepted] = useState(() => localStorage.getItem(termsKey) === 'true');
  const [review, setReview] = useState(false);
  const [checked, setChecked] = useState(false);

  if (accepted && !review) {
    return (
      <>
        {children}
        <footer className="pb-6 text-center text-sm">
          <button
            className="min-h-11 text-primary underline"
            onClick={() => setReview(true)}
          >
            Điều khoản dịch vụ và Chính sách quyền riêng tư
          </button>
        </footer>
      </>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-4 sm:py-10">
      <div className="space-y-5 rounded-card border bg-surface p-5">
        <h1 className="text-2xl font-semibold">
          Điều khoản dịch vụ và Chính sách quyền riêng tư
        </h1>
        <TermsContent />
        {accepted ? (
          <div className="flex flex-wrap gap-3 border-t pt-4">
            <Button onClick={() => setReview(false)}>Quay lại</Button>
            <button
              className="min-h-11 text-primary underline"
              onClick={() => {
                localStorage.removeItem(termsKey);
                setAccepted(false);
                setChecked(false);
                setReview(false);
              }}
            >
              Rút đồng ý trên thiết bị này
            </button>
          </div>
        ) : (
          <form
            className="space-y-4 border-t pt-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!checked) return;
              localStorage.setItem(termsKey, 'true');
              setAccepted(true);
            }}
          >
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1"
                checked={checked}
                onChange={(event) => setChecked(event.target.checked)}
                required
              />
              <span>
                Tôi đã đọc và đồng ý với Điều khoản dịch vụ và Chính sách quyền riêng tư
              </span>
            </label>
            <Button type="submit" disabled={!checked}>
              Tiếp tục
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}