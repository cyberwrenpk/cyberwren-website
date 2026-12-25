import { json, readJson, cleanText, certificatePayload, CERTIFICATE_SELECT } from "./_shared.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ verified: false, message: "Certificate database is not configured yet." }, 503);
  const body = await readJson(request);
  const certificateId = cleanText(body.certificateId || body.certificate_id, 80).toUpperCase();
  const studentName = cleanText(body.studentName || body.student_name, 160);
  if (!certificateId || !studentName) {
    return json({ verified: false, message: "Please enter both Certificate ID and Student Name." }, 400);
  }
  try {
    const row = await env.DB.prepare(
      `${CERTIFICATE_SELECT} WHERE c.certificate_id = ? AND lower(trim(s.full_name)) = lower(?) LIMIT 1`
    ).bind(certificateId, studentName).first();
    if (!row) {
      return json({ verified: false, message: "No matching certificate was found. Please check the Certificate ID and Student Name." }, 404);
    }
    const origin = new URL(request.url).origin;
    return json({ verified: true, certificate: await certificatePayload(row, origin) });
  } catch (error) {
    console.error("verify failed", error);
    return json({ verified: false, message: "Certificate verification is temporarily unavailable." }, 500);
  }
}
