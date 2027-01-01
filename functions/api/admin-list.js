import { json, ensureDurationColumn } from './_shared.js';
const COURSE_LETTERS = ['R', 'A', 'N', 'M', 'C', 'D', 'S', 'W', 'G', 'E', 'T'];
function authorised(request, env) {
  const key = request.headers.get('x-admin-key') || '';
  return Boolean(env.ADMIN_KEY) && key.trim() === String(env.ADMIN_KEY).trim();
}
function nextCertificateDetails(certificates) {
  const details = {};
  for (const letter of COURSE_LETTERS) details[letter] = { batch: 101, serial: 1 };
  for (const certificate of certificates) {
    const match = String(certificate.certificate_number || '').match(/^CW-\d{2}-([A-Z])(\d+)-(\d+)$/i);
    if (!match) continue;
    const letter = match[1].toUpperCase();
    const batch = Number(match[2]);
    const serial = Number(match[3]);
    if (!details[letter]) details[letter] = { batch: 101, serial: 1 };
    if (batch > details[letter].batch || (batch === details[letter].batch && serial >= details[letter].serial)) {
      details[letter] = { batch, serial: serial + 1 };
    }
  }
  return details;
}
export async function onRequestGet({ request, env }) {
  if (!authorised(request, env)) return json({ ok: false, error: 'Unauthorised' }, 401);
  try {
    if (!env.DB) throw new Error('DB binding is not configured');
    await ensureDurationColumn(env.DB);
    const rows = await env.DB.prepare(`SELECT c.id, c.student_id, c.certificate_number, c.lab_certificate_number, c.issue_date, c.lab_issue_date, c.status, c.lab_status, c.course_status, c.duration, s.full_name AS student, s.cnic AS cnic, co.course_name AS course FROM certificates c JOIN students s ON s.id = c.student_id JOIN courses co ON co.id = c.course_id ORDER BY c.id DESC`).all();
    const certificates = rows.results || [];
    const details = nextCertificateDetails(certificates);
    const year = String(new Date().getUTCFullYear()).slice(2);
    const nextCertificateNumbers = {};
    for (const [letter, detail] of Object.entries(details)) {
      nextCertificateNumbers[letter] = `CW-${year}-${letter}${detail.batch}-${String(detail.serial).padStart(3, '0')}`;
    }
    return json({ ok: true, certificates, next_certificate_details: details, next_certificate_numbers: nextCertificateNumbers });
  } catch (error) {
    return json({ ok: false, error: 'Could not load certificates', detail: String((error && error.message) || error) }, 500);
  }
}
export async function onRequestPost({ request, env }) {
  if (!authorised(request, env)) return json({ ok: false, error: 'Unauthorised' }, 401);
  try {
    if (!env.DB) throw new Error('DB binding is not configured');
    let body = {};
    try { body = await request.json(); } catch {}
    const id = Number(body.id);
    const action = String(body.action || '');
    if (!id || !['revoke', 'restore', 'delete'].includes(action)) return json({ ok: false, error: 'Invalid request' }, 400);
    if (action === 'delete') {
      await env.DB.prepare('DELETE FROM certificates WHERE id = ?').bind(id).run();
    } else {
      await env.DB.prepare('UPDATE certificates SET status = ? WHERE id = ?').bind(action === 'revoke' ? 'revoked' : 'valid', id).run();
    }
    return json({ ok: true, action, id });
  } catch (error) {
    return json({ ok: false, error: 'Could not update certificate', detail: String((error && error.message) || error) }, 500);
  }
}
