// POST /.netlify/functions/issue-certificate
// Header:  x-admin-key: <ADMIN_KEY env var>
// Body: {
//   "full_name": "Student Name",          (required)
//   "cnic": "12345-1234567-1",            (required, lookup key)
//   "course_name": "RHCSA Linux Administrator", (required)
//   "email": "...", "phone": "...",       (optional)
//   "issue_date": "2026-12-25",           (optional, default today)
//   "institute_name": "...",              (optional, default CyberWren institute line)
//   "issuer_name": "Mutahhir Ul Hassan",  (optional)
//   "issuer_title": "Founder & CEO, CyberWren" (optional)
// }
// Inserts/updates the student, inserts the certificate with every field
// printed on it (including the stored verify_url the QR code encodes),
// and returns the certificate number + verify URL + QR code SVG.
import { timingSafeEqual } from 'node:crypto';
import { getPool, json, notConfigured, certificatePayload, verifyUrl } from '../lib/shared.mjs';

function adminOk(event) {
  const expected = process.env.ADMIN_KEY || '';
  const given = (event.headers && (event.headers['x-admin-key'] || event.headers['X-Admin-Key'])) || '';
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function formatCnic(digits) {
  return digits.slice(0, 5) + '-' + digits.slice(5, 12) + '-' + digits.slice(12);
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!process.env.ADMIN_KEY) {
    return json(503, { error: 'not_configured', message: 'ADMIN_KEY is not set on Netlify.' });
  }
  if (!adminOk(event)) return json(401, { error: 'unauthorized', message: 'Wrong or missing x-admin-key header.' });

  const pool = getPool();
  if (!pool) return notConfigured();

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return json(400, { error: 'bad_request', message: 'Body must be JSON.' });
  }

  const fullName = String(body.full_name || '').trim();
  const cnicDigits = String(body.cnic || '').replace(/\D/g, '');
  const courseName = String(body.course_name || '').trim();
  const email = body.email ? String(body.email).trim() : null;
  const phone = body.phone ? String(body.phone).trim() : null;
  const issueDate = body.issue_date ? String(body.issue_date).trim()
    : new Date().toISOString().slice(0, 10);
  const instituteName = String(body.institute_name ||
    'CyberWren • Cybersecurity & IT Training Institute').trim();
  const issuerName = String(body.issuer_name || 'Mutahhir Ul Hassan').trim();
  const issuerTitle = String(body.issuer_title || 'Founder & CEO, CyberWren').trim();

  if (!fullName || !courseName) {
    return json(400, { error: 'bad_request', message: 'full_name and course_name are required.' });
  }
  if (cnicDigits.length !== 13) {
    return json(400, { error: 'bad_request', message: 'cnic must be 13 digits, e.g. 12345-1234567-1.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) {
    return json(400, { error: 'bad_request', message: 'issue_date must be YYYY-MM-DD.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const student = await client.query(
      `INSERT INTO students (full_name, cnic, email, phone)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (cnic) DO UPDATE
         SET full_name = EXCLUDED.full_name,
             email = COALESCE(EXCLUDED.email, students.email),
             phone = COALESCE(EXCLUDED.phone, students.phone)
       RETURNING id`,
      [fullName, formatCnic(cnicDigits), email, phone]
    );

    const course = await client.query(
      `INSERT INTO courses (course_name) VALUES ($1)
       ON CONFLICT (course_name) DO UPDATE SET course_name = EXCLUDED.course_name
       RETURNING id`,
      [courseName]
    );

    const seq = await client.query("SELECT nextval('certificate_number_seq') AS n");
    const certificateNumber =
      'CW-' + issueDate.slice(0, 4) + '-' + String(seq.rows[0].n).padStart(4, '0');
    const url = verifyUrl(certificateNumber);

    const cert = await client.query(
      `INSERT INTO certificates
         (certificate_number, student_id, course_id, issue_date,
          institute_name, issuer_name, issuer_title, verify_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING certificate_number, issue_date, institute_name,
                 issuer_name, issuer_title, verify_url, status`,
      [certificateNumber, student.rows[0].id, course.rows[0].id, issueDate,
       instituteName, issuerName, issuerTitle, url]
    );

    await client.query('COMMIT');

    const payload = await certificatePayload({
      ...cert.rows[0], student: fullName, course: courseName,
    });
    return json(201, { issued: true, certificate: payload });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('issue-certificate error:', err);
    return json(500, { error: 'server_error', message: 'Could not issue certificate. Check the database schema is installed.' });
  } finally {
    client.release();
  }
}
