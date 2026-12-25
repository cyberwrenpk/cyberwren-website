import { json, readJson, cleanText, certificatePayload, CERTIFICATE_SELECT } from "./_shared.js";

async function lookup(env, query, origin) {
  if (!env.DB) return json({ found: false, error: "Certificate database is not configured yet." }, 503);
  const q = cleanText(query, 80);
  if (!q) return json({ found: false, error: "Please enter a Certificate Number or CNIC." }, 400);
  const digits = q.replace(/\D/g, "");
  const isCnic = /^\d{13}$/.test(digits) && !/[A-Za-z]/.test(q);
  try {
    const row = isCnic
      ? await env.DB.prepare(`${CERTIFICATE_SELECT} WHERE s.cnic = ? ORDER BY c.created_at DESC LIMIT 1`).bind(digits).first()
      : await env.DB.prepare(`${CERTIFICATE_SELECT} WHERE upper(c.certificate_number) = ? LIMIT 1`).bind(q.toUpperCase()).first();
    if (!row) return json({ found: false }, 404);
    return json({ found: true, certificate: await certificatePayload(row, origin) });
  } catch (error) {
    console.error("verify failed", error);
    return json({ found: false, error: "Certificate verification is temporarily unavailable." }, 500);
  }
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  return lookup(env, url.searchParams.get("cert") || url.searchParams.get("query") || "", url.origin);
}

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  return lookup(env, body.query || body.certificate_number || body.certificateId || "", new URL(request.url).origin);
}
