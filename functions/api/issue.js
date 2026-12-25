import { json, readJson, cleanText, certificatePayload, verifyUrl, CERTIFICATE_SELECT } from "./_shared.js";

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_KEY || (request.headers.get("x-admin-key") || "").trim() !== String(env.ADMIN_KEY).trim()) {
    return json({ error: "Unauthorised" }, 401);
  }
  if (!env.DB) return json({ error: "Certificate database is not configured yet." }, 503);
  const body = await readJson(request);
  const fullName = cleanText(body.full_name || body.studentName, 160);
  const cnic = String(body.cnic ?? "").replace(/\D/g, "");
  const courseName = cleanText(body.course_name || body.courseName, 200);
  const courseCode = cleanText(body.course_code || body.courseCode, 40).toUpperCase() || null;
  const issueDate = cleanText(body.issue_date || body.issueDate, 20) || new Date().toISOString().slice(0, 10);
  const instituteName = cleanText(body.institute_name, 160) || "CyberWren • Cybersecurity & IT Training Institute";
  const issuerName = cleanText(body.issuer_name, 160) || "Mutahhir Ul Hassan";
  const issuerTitle = cleanText(body.issuer_title, 160) || "Founder & CEO, CyberWren";
  if (!fullName || !courseName || !/^\d{13}$/.test(cnic) || !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) {
    return json({ error: "full_name, 13-digit cnic, course_name and issue_date (YYYY-MM-DD) are required." }, 400);
  }
  try {
    let course = courseCode
      ? await env.DB.prepare("SELECT id FROM courses WHERE course_code = ?").bind(courseCode).first()
      : await env.DB.prepare("SELECT id FROM courses WHERE lower(course_name) = lower(?)").bind(courseName).first();
    if (!course) {
      const r = await env.DB.prepare("INSERT INTO courses (course_code, course_name) VALUES (?, ?)").bind(courseCode, courseName).run();
      course = { id: r.meta.last_row_id };
    }
    let student = await env.DB.prepare("SELECT id FROM students WHERE cnic = ?").bind(cnic).first();
    if (!student) {
      const r = await env.DB.prepare("INSERT INTO students (full_name, cnic, email, phone, photo_url) VALUES (?, ?, ?, ?, ?)")
        .bind(fullName, cnic, cleanText(body.email, 200).toLowerCase() || null, cleanText(body.phone, 60) || null, cleanText(body.photo_url || body.photoUrl, 400000) || null).run();
      student = { id: r.meta.last_row_id };
    } else {
      await env.DB.prepare("UPDATE students SET full_name = ?, photo_url = COALESCE(?, photo_url) WHERE id = ?").bind(fullName, cleanText(body.photo_url || body.photoUrl, 400000) || null, student.id).run();
    }
    const maxRow = await env.DB.prepare("SELECT MAX(CAST(substr(certificate_number, 9) AS INTEGER)) AS n FROM certificates").first();
    const seq = Number(maxRow?.n || 0) + 1;
    const certificateNumber = `CW-${issueDate.slice(0, 4)}-${String(seq).padStart(4, "0")}`;
    const labStatus = cleanText(body.lab_status || body.labStatus, 60) || "Passed"; const labIssueDate = /passed/i.test(labStatus) ? (cleanText(body.lab_issue_date || body.labIssueDate, 20) || issueDate) : null; const labCertificateNumber = /passed/i.test(labStatus) ? `CW-LAB-${(labIssueDate || issueDate).slice(0, 4)}-${String(seq).padStart(4, "0")}` : null; const origin = new URL(request.url).origin;
    await env.DB.prepare(
      `INSERT INTO certificates (certificate_number, student_id, course_id, issue_date, institute_name, issuer_name, issuer_title, lab_certificate_number, lab_issue_date, status, lab_status, course_status, verify_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'valid', ?, ?, ?)`
    ).bind(certificateNumber, student.id, course.id, issueDate, instituteName, issuerName, issuerTitle, labCertificateNumber, labIssueDate, labStatus, cleanText(body.course_status || body.courseStatus, 60) || "Passed", verifyUrl(origin, certificateNumber)).run();
    const row = await env.DB.prepare(`${CERTIFICATE_SELECT} WHERE c.certificate_number = ?`).bind(certificateNumber).first();
    return json({ ok: true, certificate: await certificatePayload(row, origin) }, 201);
  } catch (error) {
    console.error("issue failed", error);
    return json({ error: "Could not issue the certificate: " + (error && error.message ? error.message : String(error)) }, 500);
  }
}
