// POST /.netlify/functions/verify-certificate   { "query": "CW-2026-0001" }
//   or { "query": "12345-1234567-1" }  (student CNIC)
// GET  /.netlify/functions/verify-certificate?cert=CW-2026-0001
//
// Checks the certificate number or CNIC against the PostgreSQL database
// (DATABASE_URL env var) and returns only the matching certificate,
// with every field printed on it plus a QR code encoding its verify URL.
// The CNIC itself is never returned to the browser.
import { getPool, json, notConfigured, certificatePayload } from '../lib/shared.mjs';

export async function handler(event) {
  let query = '';
  if (event.httpMethod === 'POST') {
    try {
      query = String(JSON.parse(event.body || '{}').query || '').trim();
    } catch {
      return json(400, { found: false, error: 'bad_request', message: 'Send JSON like {"query":"CW-2026-0001"}.' });
    }
  } else if (event.httpMethod === 'GET') {
    const p = event.queryStringParameters || {};
    query = String(p.cert || p.query || '').trim();
  } else {
    return json(405, { found: false, error: 'method_not_allowed' });
  }

  if (!query || query.length > 40) {
    return json(400, { found: false, error: 'bad_request', message: 'Enter a certificate number or CNIC.' });
  }

  const pool = getPool();
  if (!pool) return notConfigured();

  const digits = query.replace(/\D/g, '');
  const isCnic = digits.length === 13;

  try {
    const { rows } = await pool.query(
      `SELECT c.certificate_number, c.issue_date, c.institute_name,
              c.issuer_name, c.issuer_title, c.verify_url, c.status,
              s.full_name AS student, co.course_name AS course
         FROM certificates c
         JOIN students s  ON s.id  = c.student_id
         JOIN courses  co ON co.id = c.course_id
        WHERE ($1::boolean AND replace(s.cnic, '-', '') = $2)
           OR (NOT $1::boolean AND upper(c.certificate_number) = upper($3))
        ORDER BY c.issue_date DESC
        LIMIT 1`,
      [isCnic, digits, query]
    );

    if (!rows.length) return json(404, { found: false });
    return json(200, { found: true, certificate: await certificatePayload(rows[0]) });
  } catch (err) {
    console.error('verify-certificate error:', err);
    return json(500, { found: false, error: 'server_error', message: 'Verification failed. Please try again.' });
  }
}
