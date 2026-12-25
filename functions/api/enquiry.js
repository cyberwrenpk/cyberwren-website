import { json, readJson, cleanText } from "./_shared.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "Database is not configured yet." }, 503);
  const body = await readJson(request);
  const fullName = cleanText(body.full_name || body.name, 160);
  const phone = cleanText(body.phone, 60);
  const courseName = cleanText(body.course_name || body.course, 200) || null;
  const message = cleanText(body.message, 2000) || null;
  if (!fullName || !phone) return json({ ok: false, error: "Name and phone are required." }, 400);
  try {
    const r = await env.DB.prepare("INSERT INTO enquiries (full_name, phone, course_name, message) VALUES (?, ?, ?, ?)")
      .bind(fullName, phone, courseName, message).run();
    return json({ ok: true, id: r.meta.last_row_id }, 201);
  } catch (error) {
    console.error("enquiry failed", error);
    return json({ ok: false, error: "Could not save the enquiry." }, 500);
  }
}
