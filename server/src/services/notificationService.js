import { prisma } from '../config/db.js';
import { sendEmail } from './gmailApiService.js';

const preferences = { assignment: 'classPosts', class: 'classPosts', grade: 'returnedGrades' };
const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

async function deliver(users, title, message, category, data) {
  const recipients = users.filter(({ notificationSettings: settings }) =>
    settings?.[preferences[category]] !== false && settings?.classes?.[data.class_id] !== false);
  if (!recipients.length) return;
  await prisma.notification.createMany({
    data: recipients.map(({ id }) => ({ userId: id, title, message, category, data })),
  });
  for (const user of recipients) {
    if (user.notificationSettings?.email !== true) continue;
    console.log('notification email enabled:', user.id, user.email);
    void sendEmail(user.email, title, '<p>' + escapeHtml(message) + '</p>').catch((err) => {
      console.error('Notification email failed:', err.code ?? err.name);
    });
  }
}

const recipientFields = { id: true, email: true, notificationSettings: true };

export async function sendNotification(userId, title, message, category, data) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: recipientFields });
  if (user) await deliver([user], title, message, category, data);
}

export async function notifyClassStudents(title, message, category, data) {
  const users = await prisma.user.findMany({
    where: { role: 'student', memberships: { some: { classId: data.class_id } } },
    select: recipientFields,
  });
  await deliver(users, title, message, category, data);
}

export function logNotificationError(error) {
  console.error('In-app notification failed:', error.code ?? error.message);
}
