import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api, errorMessage } from '../services/api.js';
import Button from '../components/Button.jsx';

const groups = [
  ['Nhận xét', {
    commentsOnPosts: 'Các nhận xét về bài đăng của bạn',
    mentions: 'Các nhận xét đề cập đến bạn',
    privateComments: 'Nhận xét riêng tư về bài tập',
  }],
  ['Các lớp bạn đã đăng ký', {
    classPosts: 'Bài tập và các bài đăng khác của giáo viên',
    returnedGrades: 'Giáo viên đã trả lại bài và điểm',
    invitations: 'Lời mời tham gia lớp học với tư cách là học viên',
    deadlineReminders: 'Nhắc nhở ngày đến hạn dành cho bài tập của bạn',
  }],
];
const defaults = Object.fromEntries(['email', ...groups.flatMap(([, labels]) => Object.keys(labels))].map((key) => [key, true]));
defaults.email = false;

function Toggle({ checked, onChange, children }) {
  return <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 border-b py-2 last:border-0">
    <span>{children}</span>
    <span className="relative shrink-0">
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={onChange} />
      <span aria-hidden="true" className="block h-6 w-11 rounded-full bg-slate-500 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2" />
    </span>
  </label>;
}

export default function NotificationSettings() {
  const { user } = useAuth();
  const student = user.role === 'student';
  const [settings, setSettings] = useState(null);
  const [classes, setClasses] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([api.get('/users/me/notifications', options), student ? api.get('/classes', options) : null])
      .then(([prefs, list]) => {
        const data = prefs.data.data ?? {};
        console.log('notification settings loaded:', data);
        setSettings({ ...defaults, ...data, classes: data.classes ?? {} });
        setClasses(list?.data.data ?? []);
      }).catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [student]);

  async function persist(next) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      console.log('notification settings payload:', next);
      const { data } = await api.put('/users/me/notifications', next);
      setSettings(data.data);
      setMessage('Đã lưu cài đặt thông báo.');
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  const toggle = (key) => setSettings((current) => {
    const payload = { ...current, [key]: !current[key] };
    console.log('toggle changed:', payload);
    void persist(payload);
    return payload;
  });
  const toggleClass = (id) => setSettings((current) => {
    const payload = { ...current, classes: { ...current.classes, [id]: !(current.classes[id] ?? true) } };
    console.log('toggle changed:', payload);
    void persist(payload);
    return payload;
  });

  return <section className="mx-auto max-w-2xl space-y-4">
    <h1 className="text-2xl font-semibold">Thông báo</h1>
    <p className="text-muted">Thông báo xuất hiện trong ứng dụng. Email được gửi qua Brevo khi máy chủ đã cấu hình.</p>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!settings && !error && <p role="status">Đang tải cài đặt…</p>}
    {settings && <form onSubmit={(event) => { event.preventDefault(); void persist(settings); }}>
      <fieldset disabled={busy} className="space-y-4">
        <section className="rounded-card border bg-surface p-5">
          <h2 className="font-semibold">Email</h2>
          <p className="text-sm text-muted">Áp dụng cho thông báo nhận qua email.</p>
          <Toggle checked={settings.email} onChange={() => toggle('email')}>Cho phép thông báo qua email</Toggle>
        </section>
        {groups.map(([title, labels]) => <section key={title} className="rounded-card border bg-surface p-5">
          <h2 className="font-semibold">{title}</h2>
          {Object.entries(labels).map(([key, label]) => <Toggle key={key} checked={settings[key]} onChange={() => toggle(key)}>{label}</Toggle>)}
        </section>)}
        {student && <section className="rounded-card border bg-surface p-5">
          <h2 className="font-semibold">Thông báo về lớp học</h2>
          <p className="text-sm text-muted">Áp dụng cho email và thông báo trong ứng dụng của từng lớp.</p>
          {!classes.length && <p className="mt-2 text-sm">Bạn chưa tham gia lớp nào.</p>}
          {classes.map((item) => <Toggle key={item.id} checked={settings.classes[item.id] ?? true}
            onChange={() => toggleClass(item.id)}>{item.name}</Toggle>)}
        </section>}
        <Button type="submit">{busy ? 'Đang lưu…' : 'Lưu cài đặt'}</Button>
      </fieldset>
    </form>}
    {message && <p role="status">{message}</p>}
  </section>;
}
