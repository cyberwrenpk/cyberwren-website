import { json, readJson, cleanText, validEmail, certificatePayload, CERTIFICATE_SELECT } from "./_shared.js";

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_KEY || request.headers.get("x-admin-key") !== env.ADMIN_KEY) {
    return json({ ok: false, message: "Unauthorized." }, 401);
  }
  if (!env.DB) return json({ ok: false, message: "Certificate database is not configured yet." }, 503);
  const body = await readJson(request);
  const studentName = cleanText(body.studentName || body.student_name, 160);
  const email = cleanText(body.email, 200).toLowerCase();
  const phone = cleanText(body.phone, 60) || null;
  const courseName = cleanText(body.courseName || body.course_name, 200);
  const courseCode = cleanText(body.courseCode || body.course_code, 40).toUpperCase() || null;
  const grade = cleanText(body.grade, 40) || null;
  const issueDate = cleanText(body.issueDate || body.issue_date, 20) || new Date().toISOString().slice(0, 10);
  if (!studentName || !courseName || !validEmail(email) || !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) {
    return json({ ok: false, message: "studentName, valid email, courseName and issueDate (YYYY-MM-DD) are required." }, 400);
  }
  try {
    let course = courseCode
      ? await env.DB.prepare("SELECT id FROM courses WHERE course_code = ?").bind(courseCode).first()
      : await env.DB.prepare("SELECT id FROM courses WHERE lower(course_name) = lower(?)").bind(courseName).first();
    if (!course) {
      const r = await env.DB.prepare("INSERT INTO courses (course_code, course_name) VALUES (?, ?)").bind(courseCode, courseName).run();
      course = { id: r.meta.last_row_id };
    }
    let student = await env.DB.prepare("SELECT id FROM students WHERE lower(email) = ?").bind(email).first();
    if (!student) {
      const r = await env.DB.prepare("INSERT INTO students (full_name, email, phone) VALUES (?, ?, ?)").bind(studentName, email, phone).run();
      student = { id: r.meta.last_row_id };
    } else {
      await env.DB.prepare("UPDATE students SET full_name = ?, phone = COALESCE(?, phone) WHERE id = ?").bind(studentName, phone, student.id).run();
    }
    const year = issueDate.slice(0, 4);
    const countRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM certificates WHERE certificate_id LIKE ?").bind(`CW-${year}-%`).first();
    let seq = Number(countRow?.n || 0) + 1;
    let certificateId = "";
    for (;;) {
      certificateId = `CW-${year}-${String(seq).padStart(4, "0")}`;
      const exists = await env.DB.prepare("SELECT 1 AS x FROM certificates WHERE certificate_id = ?").bind(certificateId).first();
      if (!exists) break;
      seq += 1;
    }
    await env.DB.prepare(
      "INSERT INTO certificates (certificate_id, student_id, course_id, issue_date, grade, status) VALUES (?, ?, ?, ?, ?, 'valid')"
    ).bind(certificateId, student.id, course.id, issueDate, grade).run();
    const row = await env.DB.prepare(`${CERTIFICATE_SELECT} WHERE c.certificate_id = ?`).bind(certificateId).first();
    const origin = new URL(request.url).origin;
    return json({ ok: true, certificate: await certificatePayload(row, origin) }, 201);
  } catch (error) {
    console.error("issue failed", error);
    return json({ ok: false, message: "Could not issue the certificate." }, 500);
  }
}
