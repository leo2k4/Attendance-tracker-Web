import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { prisma } from '../src/config/db.js';

const teacher = { email: 'gvtest@ictu.edu.vn', fullName: 'Giảng viên Test', role: 'teacher' };
const students = [
  { email: 'dtc225200964@ictu.edu.vn', fullName: 'Phạm Thế Nhật', role: 'student' },
  ...Array.from({ length: 9 }, (_, i) => ({
    email: 'demoweb' + (i + 2) + '@ictu.edu.vn', fullName: 'Sinh viên Demo ' + (i + 2), role: 'student',
  })),
];
const classCode = 'ABC123';
const directory = new URL('../uploads/materials/', import.meta.url);
const fixtureId = (group, i) => 'dec00000-0000-4000-8000-' + String(group * 100 + i).padStart(12, '0');

try {
  await mkdir(directory, { recursive: true });
  await prisma.$transaction(async (tx) => {
    await tx.user.createMany({ data: [teacher, ...students], skipDuplicates: true });
    const { id: teacherId } = await tx.user.findUniqueOrThrow({ where: { email: teacher.email } });
    const classroom = await tx.class.upsert({
      where: { classCode }, update: {},
      create: { teacherId, classCode, name: 'CNTT K23', subject: 'Lập trình web', totalSessions: 9 },
    });
    if (classroom.teacherId !== teacherId) throw new Error('Mã ABC123 thuộc giảng viên khác');
    const classId = classroom.id;
    await tx.classMember.createMany({ data: students.map(({ email, fullName }) => ({
      classId, email, fullName, studentCode: email.split('@')[0],
    })), skipDuplicates: true });

    const today = Date.now();
    await tx.session.createMany({ data: Array.from({ length: 9 }, (_, i) => ({
      id: fixtureId(1, i), classId, title: 'Buổi ' + (i + 1),
      sessionDate: new Date(today + i * 86400000),
      startTime: new Date('1970-01-01T06:45:00Z'), endTime: new Date('1970-01-01T09:25:00Z'),
      latitude: 21.588, longitude: 105.807, qrSecret: randomBytes(32).toString('hex'), status: 'closed',
    })), skipDuplicates: true });

    const topics = ['HTML', 'CSS', 'JavaScript', 'React', 'REST API'];
    await tx.assignment.createMany({ data: topics.map((title, i) => ({
      id: fixtureId(2, i), classId, title: 'Bài tập ' + title, description: 'Thực hành ' + title,
      deadline: new Date(today + (i + 1) * 86400000), maxScore: 10,
    })), skipDuplicates: true });

    const materials = [];
    for (const [i, topic] of topics.entries()) {
      const id = fixtureId(3, i);
      const content = Buffer.from('Tài liệu thực hành ' + topic + '\n');
      await writeFile(new URL(id, directory), content, { flag: 'wx' }).catch((error) => {
        if (error.code !== 'EEXIST') throw error;
      });
      materials.push({ id, classId, uploadedBy: teacherId, title: topic, fileUrl: id,
        fileName: topic + '.txt', fileType: 'other', fileSizeBytes: BigInt(content.length) });
    }
    await tx.material.createMany({ data: materials, skipDuplicates: true });
  });
  console.log('Seed thành công · ABC123 · 1 giảng viên, 10 sinh viên, 9 buổi, 5 bài tập, 5 tài liệu mẫu');
  console.log(teacher.email + ' · ' + students[0].email);
} catch (error) {
  console.error('Seed thất bại:', error.code ?? error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
