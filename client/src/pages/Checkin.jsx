import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '../components/Button.jsx';
import QRScanner from '../components/QRScanner.jsx';
import { api, errorMessage } from '../services/api.js';

const cameraErrors = {
  NotAllowedError: 'Quyền camera bị từ chối. Hãy cho phép camera trong cài đặt trang rồi thử lại.',
  NotFoundError: 'Không tìm thấy camera trên thiết bị.',
  NotReadableError: 'Không đọc được camera. Hãy đóng ứng dụng hoặc tab đang dùng camera rồi thử lại.',
  SecurityError: 'Camera bị chặn bởi chính sách của trình duyệt hoặc thiết bị.',
};

export default function Checkin({ compact = false, onJoined }) {
  const [phase, setPhase] = useState('idle');
  const [notice, setNotice] = useState(null);
  const [stream, setStream] = useState(null);
  const currentStream = useRef(null);
  const attempt = useRef(0);
  const stopCamera = useCallback(() => {
    attempt.current += 1;
    currentStream.current?.getTracks().forEach((track) => track.stop());
    currentStream.current = null;
  }, []);

  useEffect(() => {
    function leave() {
      stopCamera();
      setStream(null);
      setPhase('idle');
    }
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      stopCamera();
    };
  }, [stopCamera]);

  function fail(message) {
    stopCamera();
    setStream(null);
    setPhase('idle');
    setNotice({ message, error: true });
  }

  async function start() {
    if (!window.isSecureContext) return fail('Camera và GPS cần HTTPS hoặc localhost.');
    if (!navigator.mediaDevices?.getUserMedia) return fail('Trình duyệt này không hỗ trợ mở camera.');
    const policy = document.permissionsPolicy ?? document.featurePolicy;
    if (policy?.allowsFeature('camera') === false) return fail(cameraErrors.SecurityError);
    const request = ++attempt.current;
    setNotice(null);
    setPhase('camera');
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }, audio: false,
      });
      if (request !== attempt.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      currentStream.current = media;
      setStream(media);
    } catch (error) {
      if (request === attempt.current) fail(cameraErrors[error.name] ?? 'Không mở được camera. Hãy thử lại.');
      return;
    }
    setPhase('scan');
  }

  async function scan(text, photo) {
    const raw = text.trim();
    let classCode = raw;
    let payload;
    if (raw.startsWith('{')) {
      try { payload = JSON.parse(raw); } catch { return fail('Mã QR không hợp lệ.'); }
      classCode = payload?.class_code;
    } else if (/^https?:\/\//i.test(raw)) {
      try { classCode = new URL(raw).searchParams.get('join'); } catch { classCode = null; }
    }
    stopCamera();
    setStream(null);
    if (typeof classCode === 'string' && /^[a-z\d]{6}$/i.test(classCode)) {
      setPhase('sending');
      try {
        const { data } = await api.post('/classes/join', { class_code: classCode.toUpperCase() });
        onJoined?.(data.data);
        setNotice({ message: 'Đã tham gia lớp ' + data.data.name });
        setPhase('idle');
      } catch (error) { fail(errorMessage(error)); }
      return;
    }
    if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(payload?.session_id)
        || !/^[a-f\d]{64}$/.test(payload?.qr_token)) return fail('Mã QR điểm danh không hợp lệ.');
    if (!navigator.geolocation) return fail('Thiết bị không hỗ trợ GPS.');
    setPhase('gps');
    const request = attempt.current;
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (request === attempt.current) sendCheckin(payload, photo, coords);
    }, (error) => {
      const messages = {
        1: 'Trình duyệt chưa được cấp quyền vị trí',
        2: 'Không thể xác định vị trí, vui lòng thử lại',
        3: 'Lấy vị trí quá thời gian, vui lòng thử lại',
      };
      if (request === attempt.current) fail(messages[error.code] ?? messages[2]);
    }, { enableHighAccuracy: true, timeout: 20000 });
  }

  async function sendCheckin(payload, photo, coords) {
    setPhase('sending');
    const form = new FormData();
    form.append('qr_token', payload.qr_token);
    form.append('lat', coords.latitude);
    form.append('lng', coords.longitude);
    form.append('accuracy', coords.accuracy);
    form.append('photo', photo, 'checkin.jpg');
    try {
      await api.post('/sessions/' + payload.session_id + '/checkin', form);
      setNotice({ message: 'Điểm danh thành công' });
      setPhase('idle');
    } catch (error) { fail(errorMessage(error)); }
  }

  return <section className="mx-auto max-w-lg space-y-4">
    {!compact && <h1 className="text-2xl font-semibold">Quét QR</h1>}
    {phase === 'idle' && <Button onClick={start}>Quét QR</Button>}
    {phase === 'camera' && <p role="status">Đang mở camera…</p>}
    {phase === 'gps' && <p role="status">Đang lấy vị trí…</p>}
    {phase === 'sending' && <p role="status">Đang xử lý mã QR…</p>}
    {phase === 'scan' && <>
      <p>Đưa mã QR của giảng viên vào khung hình.</p>
      <QRScanner stream={stream} onScan={scan} onError={fail} />
    </>}
    {['camera', 'gps', 'scan'].includes(phase) && <Button onClick={() => {
      stopCamera();
      setStream(null);
      setPhase('idle');
    }}>Dừng quét</Button>}
    {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-red-700' : 'text-green-700'}>{notice.message}</p>}
  </section>;
}
