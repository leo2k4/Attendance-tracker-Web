import { prisma } from '../config/db.js';

const missing = 'Không tìm thấy thông tin liên quan';
const teacherTools = ['getAbsentStudents', 'getClassStats'];
const tools = {
  getAbsentStudents: ['Liệt kê sinh viên vắng buổi đã mở. Bỏ ngày nếu hỏi buổi gần nhất.', 'session_date'],
  countStudentAbsences: ['Đếm số buổi vắng của một sinh viên.', 'student_code'],
  getUpcomingAssignments: ['Liệt kê bài tập còn hạn.'],
  getClassStats: ['Thống kê điểm danh cả lớp.'],
  getStudentAttendance: ['Xem điểm danh từng buổi của một sinh viên.', 'student_code'],
};
const opened = { OR: [{ openedAt: { not: null } }, { status: 'open' }, { attendance: { some: {} } }] };
const present = { status: { in: ['present', 'manual', 'late', 'no_photo'] } };
const fail = (status, message) => Object.assign(new Error(message), { status });

async function runTool(name, args, cls, isTeacher, member) {
  const classId = cls.id;
  if (name === 'getUpcomingAssignments') {
    const assignments = await prisma.assignment.findMany({
      where: { classId, deadline: { gte: new Date() } },
      orderBy: { deadline: 'asc' }, select: { title: true, deadline: true },
    });
    return assignments.length ? { assignments } : null;
  }
  if (name === 'getAbsentStudents') {
    const date = args.session_date;
    const sessionDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(date + 'T00:00:00Z') : null;
    if (date !== undefined && (!sessionDate || !Number.isFinite(+sessionDate)
        || sessionDate.toISOString().slice(0, 10) !== date)) return null;
    const session = await prisma.session.findFirst({
      where: { classId, ...opened, ...(sessionDate && { sessionDate }) },
      orderBy: [{ sessionDate: 'desc' }, { startTime: 'desc' }, { id: 'desc' }],
      select: { title: true, sessionDate: true, attendance: { where: present, select: { studentId: true } } },
    });
    if (!session) return null;
    const attended = new Set(session.attendance.map((row) => row.studentId));
    return { title: session.title, date: session.sessionDate.toISOString().slice(0, 10),
      students: cls.members.filter((row) => !attended.has(row.studentId))
        .map(({ studentCode, fullName }) => ({ studentCode, fullName })) };
  }
  if (name === 'getClassStats') {
    const sessions = await prisma.session.findMany({ where: { classId, ...opened },
      select: { attendance: { where: present, select: { studentId: true } } } });
    const studentIds = new Set(cls.members.map((row) => row.studentId));
    const attended = sessions.reduce((sum, session) =>
      sum + session.attendance.filter((row) => studentIds.has(row.studentId)).length, 0);
    const slots = sessions.length * cls.members.length;
    return { total_sessions: cls.totalSessions, sessions_opened: sessions.length, students: cls.members.length,
      avg_attendance_rate: slots ? attended / slots : 0 };
  }
  const code = typeof args.student_code === 'string' ? args.student_code.trim().toLowerCase() : '';
  const target = isTeacher ? cls.members.find((row) => row.studentCode.toLowerCase() === code)
    : (!code || code === member.studentCode.toLowerCase() ? member : null);
  if (!target) return null;
  const sessions = await prisma.session.findMany({
    where: { classId, ...opened }, orderBy: [{ sessionDate: 'asc' }, { startTime: 'asc' }],
    select: { title: true, sessionDate: true, attendance: {
      where: { ...present, studentId: target.studentId ?? undefined }, select: { studentId: true },
    } },
  });
  const records = sessions.map((session) => ({ title: session.title, date: session.sessionDate.toISOString().slice(0, 10),
    attended: Boolean(target.studentId && session.attendance.length) }));
  return name === 'countStudentAbsences'
    ? { student_code: target.studentCode, absent: records.filter((row) => !row.attended).length, sessions_opened: records.length }
    : { student_code: target.studentCode, records };
}

async function generate(body, key) {
  const model = process.env.GEMINI_CHAT_MODEL || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    signal: AbortSignal.timeout(20000), body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('Gemini HTTP ' + response.status);
  return (await response.json()).candidates?.[0]?.content;
}

export async function chatQuery(message, classId, userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  const teacher = user?.role === 'teacher';
  if (!teacher && user?.role !== 'student') throw fail(403, 'Bạn không có quyền truy vấn');
  const membership = teacher ? { teacherId: userId } : { members: { some: { studentId: userId } } };
  const cls = await prisma.class.findFirst({
    where: { id: classId, ...membership },
    select: { id: true, name: true, totalSessions: true, members: {
      where: teacher ? undefined : { studentId: userId },
      orderBy: { studentCode: 'asc' }, select: { studentCode: true, fullName: true, studentId: true },
    } },
  });
  if (!cls) throw fail(404, 'Không tìm thấy lớp');
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw fail(503, 'Chatbot cần GEMINI_API_KEY trên máy chủ');
  const allowed = Object.keys(tools).filter((name) => teacher || !teacherTools.includes(name));
  const declarations = allowed.map((name) => {
    const [description, field] = tools[name];
    return { name, description, parameters: { type: 'OBJECT',
      properties: { class_id: { type: 'STRING' }, ...(field && { [field]: {
        type: 'STRING', description: field === 'session_date' ? 'YYYY-MM-DD' : 'Mã sinh viên',
      } }) },
      required: field === 'student_code' && teacher ? ['class_id', field] : ['class_id'],
    } };
  });
  const systemInstruction = { parts: [{ text: 'Chỉ diễn đạt dựa trên dữ liệu được cung cấp. Không có dữ liệu thì trả lời "Không tìm thấy thông tin liên quan". Dùng công cụ cho mọi câu hỏi về lớp đang chọn. Với yêu cầu về lớp khác, không gọi công cụ.' }] };
  const contents = [{ role: 'user', parts: [{ text: JSON.stringify({ class_id: classId, class_name: cls.name, question: message }) }] }];
  try {
    const config = { systemInstruction, tools: [{ functionDeclarations: declarations }] };
    const modelReply = await generate({ ...config, contents }, key);
    const calls = (modelReply?.parts ?? []).flatMap((part) => part.functionCall ? [part.functionCall] : []).slice(0, 5);
    const responses = [];
    const dataUsed = [];
    for (const call of calls) {
      const args = call.args ?? {};
      const result = allowed.includes(call.name) && args.class_id === classId
        ? await runTool(call.name, args, cls, teacher, cls.members[0]) : null;
      responses.push({ functionResponse: { name: call.name, ...(call.id && { id: call.id }), response: { result } } });
      if (result) dataUsed.push({ tool: call.name, data: result });
    }
    if (!dataUsed.length) return { answer: missing, data_used: [] };
    const reply = await generate({ ...config, toolConfig: { functionCallingConfig: { mode: 'NONE' } },
      contents: [...contents, modelReply, { role: 'user', parts: responses }] }, key);
    const absence = dataUsed.length === 1 && dataUsed[0].tool === 'getAbsentStudents' ? dataUsed[0].data : null;
    const answer = absence
      ? absence.title + ' (' + absence.date + ') — ' + (absence.students.length
        ? 'Sinh viên vắng: ' + absence.students.map((row) => row.fullName + ' (' + row.studentCode + ')').join(', ') + '.'
        : 'Không có sinh viên vắng.')
      : reply?.parts?.filter((part) => !part.thought).map((part) => part.text ?? '').join('').trim() || missing;
    return { answer, data_used: dataUsed };
  } catch (error) {
    console.error('Chat query:', error.message);
    throw fail(502, 'Chatbot chưa trả lời được. Vui lòng thử lại.');
  }
}
