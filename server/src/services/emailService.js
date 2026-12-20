export async function sendEmail(to, subject, html) {
  if (!process.env.BREVO_API_KEY || !process.env.EMAIL_USER) return;
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Hệ thống điểm danh ICTU', email: process.env.EMAIL_USER },
      to: [{ email: to }], subject, htmlContent: html,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('Brevo email failed:', response.status, detail);
    throw Object.assign(new Error('Brevo không gửi được email'), { status: 502 });
  }
}
