import { json, readJson, cleanText, certificatePayload, verifyUrl, CERTIFICATE_SELECT, ensureDurationColumn } from "./_shared.js";

function courseLetter(courseName) {
  const name = courseName.toLowerCase();
  if (name.includes("rhcsa")) return "R";
  if (name.includes("aws") || name.includes("cloud")) return "A";
  if (name.includes("ccna")) return "N";
  if (name.includes("active directory")) return "M";
  if (name.includes("ceh") || name.includes("ethical hacking")) return "C";
  if (name.includes("devops")) return "D";
  if (name.includes("mcse")) return "S";
  if (name.includes("web")) return "W";
  if (name.includes("graphic")) return "G";
  if (name.includes("english")) return "E";
  if (name.includes("cit") || name.includes("information technology")) return "T";
  const first = courseName.match(/[A-Za-z]/);
  return first ? first[0].toUpperCase() : "X";
}

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_KEY || (request.headers.get("x-admin-key") || "").trim() !== String(env.ADMIN_KEY).trim()) {
    return json({ error: "Unauthorised" }, 401);
  }
  if (!env.DB) return json({ error: "Certificate database is not configured yet." }, 503);
  const body = await readJson(request); await ensureDurationColumn(env.DB);
  const fullName = cleanText(body.full_name || body.studentName, 160);
  const cnic = String(body.cnic ?? "").replace(/\D/g, "");
  const courseName = cleanText(body.course_name || body.courseName, 200);
  const courseCode = cleanText(body.course_code || body.courseCode, 40).toUpperCase() || null;
  const issueDate = cleanText(body.issue_date || body.issueDate, 20) || new Date().toISOString().slice(0, 10);
  const instituteName = cleanText(body.institute_name, 160) || "CyberWren • Cybersecurity & IT Training Institute";
  const issuerName = cleanText(body.issuer_name, 160) || "Mutahhir Ul Hassan";
  const issuerTitle = cleanText(body.issuer_title, 160) || "Founder & CEO, CyberWren";
  const requestedCertificateNumber = String(body.certificate_number ?? body.certificateNumber ?? "").trim();
  if (!fullName || !courseName || !/^\d{13}$/.test(cnic) || !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) {
    return json({ error: "full_name, 13-digit cnic, course_name and issue_date (YYYY-MM-DD) are required." }, 400);
  }
  if (requestedCertificateNumber && (requestedCertificateNumber.length > 60 || /\s/.test(requestedCertificateNumber))) {
    return json({ error: "Certificate number must be 60 characters or fewer and must not contain spaces. Leave it empty to generate one automatically." }, 400);
  }
  try {
    if (requestedCertificateNumber) {
      const existing = await env.DB.prepare("SELECT certificate_number FROM certificates WHERE lower(certificate_number) = lower(?) OR lower(COALESCE(lab_certificate_number, '')) = lower(?)").bind(requestedCertificateNumber, requestedCertificateNumber).first();
      if (existing) {
        return json({ error: `Certificate number ${requestedCertificateNumber} already exists. Please choose a different certificate number.` }, 409);
      }
    }
    let course = courseCode
      ? await env.DB.prepare("SELECT id FROM courses WHERE course_code = ?").bind(courseCode).first()
      : await env.DB.prepare("SELECT id FROM courses WHERE lower(course_name) = lower(?)").bind(courseName).first();
    if (!course) {
      const r = await env.DB.prepare("INSERT INTO courses (course_code, course_name) VALUES (?, ?, ?)").bind(courseCode, courseName).run();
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
    const letter = courseLetter(courseName);
    const existingNumbers = await env.DB.prepare("SELECT certificate_number FROM certificates").all();
    let batch = 101;
    let serial = 1;
    for (const row of existingNumbers.results || []) {
      const match = String(row.certificate_number || "").match(/^CW-\d{2}-([A-Z])(\d+)-(\d+)$/i);
      if (!match || match[1].toUpperCase() !== letter) continue;
      const existingBatch = Number(match[2]);
      const existingSerial = Number(match[3]);
      if (existingBatch > batch || (existingBatch === batch && existingSerial >= serial)) {
        batch = existingBatch;
        serial = existingSerial + 1;
      }
    }
    const certificateNumber = requestedCertificateNumber || `CW-${issueDate.slice(2, 4)}-${letter}${batch}-${String(serial).padStart(3, "0")}`;
    const labStatus = cleanText(body.lab_status || body.labStatus, 60) || "Passed";
    const labIssueDate = /passed/i.test(labStatus) ? (cleanText(body.lab_issue_date || body.labIssueDate, 20) || issueDate) : null;
    const certificateMatch = certificateNumber.match(/^CW-(\d{2})-([A-Za-z]\d+)-(\d+)$/);
    const labCertificateNumber = /passed/i.test(labStatus)
      ? (certificateMatch
        ? `CW-${certificateMatch[1]}-${certificateMatch[2].toUpperCase()}-L${certificateMatch[3].padStart(3, "0")}`
        : `CW-${(labIssueDate || issueDate).slice(2, 4)}-${letter}${batch}-L${String(serial).padStart(3, "0")}`)
      : null;
    const origin = new URL(request.url).origin;
    if (labCertificateNumber) {
      const existingLab = labCertificateNumber.toLowerCase() === certificateNumber.toLowerCase()
        ? { certificate_number: certificateNumber }
        : await env.DB.prepare("SELECT certificate_number FROM certificates WHERE lower(certificate_number) = lower(?) OR lower(COALESCE(lab_certificate_number, '')) = lower(?)").bind(labCertificateNumber, labCertificateNumber).first();
      if (existingLab) {
        return json({ error: `Lab certificate number ${labCertificateNumber} already exists. Please choose a different certificate number.` }, 409);
      }
    }
    await env.DB.prepare(
      `INSERT INTO certificates (duration, certificate_number, student_id, course_id, issue_date, institute_name, issuer_name, issuer_title, lab_certificate_number, lab_issue_date, status, lab_status, course_status, verify_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'valid', ?, ?, ?)`
    ).bind(cleanText(body.duration, 60) || null, certificateNumber, student.id, course.id, issueDate, instituteName, issuerName, issuerTitle, labCertificateNumber, labIssueDate, labStatus, cleanText(body.course_status || body.courseStatus, 60) || "Passed", verifyUrl(origin, certificateNumber)).run();
    const row = await env.DB.prepare(`${CERTIFICATE_SELECT} WHERE c.certificate_number = ?`).bind(certificateNumber).first();
    return json({ ok: true, certificate: await certificatePayload(row, origin) }, 201);
  } catch (error) {
    console.error("issue failed", error);
    if (requestedCertificateNumber && /unique|constraint/i.test(error && error.message ? error.message : String(error))) {
      return json({ error: `Certificate number ${requestedCertificateNumber} already exists. Please choose a different certificate number.` }, 409);
    }
    return json({ error: "Could not issue the certificate: " + (error && error.message ? error.message : String(error)) }, 500);
  }
}
