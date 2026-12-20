import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { errorMessage } from '../services/api.js';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let googleReady;

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!googleReady) {
    googleReady = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => resolve(window.google.accounts.id);
      script.onerror = () => {
        script.remove();
        reject(new Error('Không tải được nút đăng nhập Google'));
      };
      document.head.append(script);
    }).catch((error) => {
      googleReady = null;
      throw error;
    });
  }
  return googleReady;
}

export default function Login() {
  const target = useRef(null);
  const { login } = useAuth();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = useEffectEvent(async ({ credential }) => {
    setBusy(true);
    setMessage('');
    try {
      await login(credential);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  });

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    loadGoogle().then((google) => {
      if (!active) return;
      google.initialize({ client_id: clientId, callback: (response) => { if (active) signIn(response); } });
      google.renderButton(target.current, { text: 'signin_with', theme: 'outline', size: 'large', locale: 'vi', width: 240 });
    }).catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, []);

  return (
    <main className="grid min-h-[calc(100dvh-5rem)] place-items-center p-4">
      <section className="w-full max-w-sm rounded-card border bg-surface p-6 shadow-sm">
        <h1 className="mb-2 text-2xl font-semibold text-primary">Hệ thống điểm danh ICTU</h1>
        <p className="mb-6 text-muted">Đăng nhập bằng tài khoản ICTU của bạn.</p>
        <div ref={target} hidden={busy} />
        {busy && <p role="status">Đang đăng nhập…</p>}
        {(!clientId || message) && <p role="alert" className="mt-4 text-red-700">{message || 'Cần cấu hình VITE_GOOGLE_CLIENT_ID.'}</p>}
      </section>
    </main>
  );
}
