import { OAuth2Client } from 'google-auth-library';

const oauth2Client = new OAuth2Client(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET,
);
oauth2Client.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN });

function encodeBase64Url(value) {
  return Buffer.from(value, 'utf8').toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sendEmail(to, subject, html) {
  const sender = process.env.GMAIL_SENDER_EMAIL?.trim();
  if (!process.env.GMAIL_CLIENT_ID || !process.env.GMAIL_CLIENT_SECRET
      || !process.env.GMAIL_REFRESH_TOKEN || !sender) {
    throw Object.assign(new Error('Thiếu cấu hình Gmail API'), { status: 503 });
  }
  const mime = [
    `From: ${sender}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    '',
    html,
  ].join('\r\n');
  const token = await oauth2Client.getAccessToken();
  if (!token.token) throw Object.assign(new Error('Không lấy được Gmail access token'), { status: 502 });
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token.token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: encodeBase64Url(mime) }),
    signal: AbortSignal.timeout(15000),
  });
  const responseBody = await response.text();
  if (!response.ok) {
    console.error('Gmail API email failed:', response.status, responseBody);
    throw Object.assign(new Error('Gmail API không gửi được email'), { status: 502 });
  }
  return responseBody ? JSON.parse(responseBody) : {};
}
