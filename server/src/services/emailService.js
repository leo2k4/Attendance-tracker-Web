export async function sendEmail(to, subject, html) {
  const key = process.env.BREVO_API_KEY?.trim();
  const sender = process.env.EMAIL_USER?.trim();
  const maskedKey = key ? key.slice(0, 5) + '…' + key.slice(-4) : '(missing)';
  console.log('Brevo email config:', { apiKey: maskedKey, sender: sender || '(missing)' });
  if (!key || !sender) {
    console.error('Brevo email skipped: BREVO_API_KEY or EMAIL_USER is missing');
    return;
  }
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Hệ thống điểm danh ICTU', email: sender },
      to: [{ email: to }], subject, htmlContent: html,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const responseBody = await response.text();
  console.log('Brevo email response:', response.status, responseBody);
  if (!response.ok) {
    const detail = responseBody;
    throw Object.assign(new Error('Brevo không gửi được email'), { status: 502 });
  }
}
