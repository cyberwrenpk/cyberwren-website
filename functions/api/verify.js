import { json, readJson, cleanText, certificatePayload, CERTIFICATE_SELECT, ensureDurationColumn } from "./_shared.js";
async function lookup(env, query, origin) {
  await ensureDurationColumn(env.DB).catch(()=>{}); if (!env.DB) return json({ found: false, error: "Certificate database is not configured yet." }, 503);
  const q = cleanText(query, 80);
  if (!q) return json({ found: false, error: "Please enter a Certificate Number or CNIC." }, 400);
  const digits = q.replace(/\D/g, "");
  const isCnic = /^\d{11,13}$/.test(digits) && !/[A-Za-z]/.test(q);
  try {
    if (isCnic) {
      const rows = await env.DB.prepare(`${CERTIFICATE_SELECT} WHERE s.cnic = ? AND COALESCE(c.status,'valid')='valid' ORDER BY c.issue_date DESC, c.id DESC`).bind(digits).all();
      const list = rows.results || [];
      if (!list.length) return json({ found: false }, 404);
      const certificates = await Promise.all(list.map((r) => certificatePayload(r, origin)));
      return json({ found: true, type: "profile", student: { name: list[0].student, photo_url: list[0].photo_url || null }, certificates, certificate: certificates[0] });
    }
    const row = await env.DB.prepare(`${CERTIFICATE_SELECT} WHERE (upper(c.certificate_number) = ? OR upper(c.lab_certificate_number) = ?) AND COALESCE(c.status,'valid')='valid' LIMIT 1`).bind(q.toUpperCase(), q.toUpperCase()).first();
    if (!row) return json({ found: false }, 404);
    const matched = row.lab_certificate_number && row.lab_certificate_number.toUpperCase() === q.toUpperCase() ? "lab" : "course";
    return json({ found: true, type: "certificate", matched, certificate: await certificatePayload(row, origin) });
  } catch (error) { console.error("verify failed", error); return json({ found: false, error: "Certificate verification is temporarily unavailable." }, 500); }
}
export async function onRequestGet({ request, env }) { const url = new URL(request.url); return lookup(env, url.searchParams.get("cert") || url.searchParams.get("query") || "", url.origin); }
export async function onRequestPost({ request, env }) { const body = await readJson(request); const url = new URL(request.url); return lookup(env, body.query || body.certificate_number || body.cert || "", url.origin); }
