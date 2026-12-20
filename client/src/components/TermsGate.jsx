import { useState } from 'react';
import Button from './Button.jsx';

const termsKey = 'ictu.terms.accepted';

function TermsContent() {
  return <div className="space-y-4">
    <p>Điểm danh ICTU hỗ trợ quản lý lớp học, điểm danh, giao và nộp bài.</p>
    <section><h2 className="font-semibold">Dữ liệu và mục đích sử dụng</h2>
      <p>Email dùng để đăng nhập và xác định tài khoản. Vị trí GPS và ảnh được thu khi điểm danh để xác nhận lượt điểm danh. Tệp bài nộp được lưu để giảng viên xem và chấm điểm.</p></section>
    <section><h2 className="font-semibold">Lưu trữ</h2>
      <p>Ảnh điểm danh được dọn sau 7 ngày theo lịch của máy chủ. Bản ghi điểm danh được giữ lại. Người có liên kết Cloudinary công khai của tài liệu hoặc bài nộp có thể truy cập tệp.</p></section>
    <section><h2 className="font-semibold">Quyền và liên hệ</h2>
      <p>Để yêu cầu xem, chỉnh sửa hoặc xóa dữ liệu, hoặc rút lại sự đồng ý, hãy liên hệ giảng viên phụ trách hoặc quản trị viên hệ thống ICTU. Bạn có thể đặt lại lựa chọn trên thiết bị ngay tại trang này.</p></section>
  </div>;
}

export default function TermsGate({ children }) {
  const [accepted, setAccepted] = useState(() => localStorage.getItem(termsKey) === 'true');
  const [review, setReview] = useState(false);
  const [checked, setChecked] = useState(false);

  if (accepted && !review) return <>
    {children}
    <footer className="pb-6 text-center text-sm">
      <button className="min-h-11 text-primary underline" onClick={() => setReview(true)}>Điều khoản dịch vụ và Chính sách quyền riêng tư</button>
    </footer>
  </>;

  return <main className="mx-auto max-w-2xl p-4 sm:py-10">
    <div className="space-y-5 rounded-card border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Điều khoản dịch vụ và Chính sách quyền riêng tư</h1>
      <TermsContent />
      {accepted ? <div className="flex flex-wrap gap-3">
        <Button onClick={() => setReview(false)}>Quay lại</Button>
        <button className="min-h-11 text-primary underline" onClick={() => {
          localStorage.removeItem(termsKey); setAccepted(false); setChecked(false); setReview(false);
        }}>Rút đồng ý trên thiết bị này</button>
      </div> : <form className="space-y-4" onSubmit={(event) => {
        event.preventDefault();
        if (!checked) return;
        localStorage.setItem(termsKey, 'true');
        setAccepted(true);
      }}>
        <label className="flex items-start gap-3"><input type="checkbox" className="mt-1" checked={checked}
          onChange={(event) => setChecked(event.target.checked)} required />
          Tôi đã đọc và đồng ý với Điều khoản dịch vụ và Chính sách quyền riêng tư
        </label>
        <Button type="submit" disabled={!checked}>Tiếp tục</Button>
      </form>}
    </div>
  </main>;
}
