import { json } from './_shared.js';
function authorised(request, env) {
  const key = request.headers.get('x-admin-key') || '';
  return Boolean(env.ADMIN_KEY) && key.trim() === String(env.ADMIN_KEY).trim();
}
export async function onRequestGet({ request, env }) {
  if (!authorised(request, env)) return json({ ok: false, error: 'Unauthorised' }, 401);
  const rows = await env.DB.prepare(`SELECT c.id, c.student_id, c.certificate_number, c.lab_certificate_number, c.issue_date, c.lab_issue_date, c.status, c.lab_status, c.course_status, s.full_name AS student, s.cnic, co.name AS course FROM certificates c JOIN students s ON s.id=c.student_id JOIN courses co ON co.id=c.course_id ORDER BY c.id DESC`).all();
  const maxRow = await env.DB.prepare(`SELECT MAX(CAST(substr(certificate_number, 9) AS INTEGER)) AS n FROM certificates`).first();
  const nextSequence = Number(maxRow?.n || 0) + 1;
  const nextCertificateNumber = `CW-${new Date().getUTCFullYear()}-${String(nextSequence).padStart(4, '0')}`;
  return json({ ok: true, certificates: rows.results || [], next_certificate_sequence: nextSequence, next_certificate_number: nextCertificateNumber });
}
export async function onRequestPost({ request, env }) {
  if (!authorised(request, env)) return json({ ok: false, error: 'Unauthorised' }, 401);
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
}
