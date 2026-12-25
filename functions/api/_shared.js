import QRCode from "qrcode";

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function readJson(request) {
  try { return await request.json(); } catch { return {}; }
}

export function cleanText(value, max = 300) {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

export function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function certificatePayload(row, origin) {
  const verificationUrl = `${origin}/?certificate=${encodeURIComponent(row.certificate_id)}`;
  let qrSvg = "";
  try {
    qrSvg = await QRCode.toString(verificationUrl, { type: "svg", margin: 1, width: 180, color: { dark: "#071d3d", light: "#ffffff" } });
  } catch { qrSvg = ""; }
  return {
    certificateId: row.certificate_id,
    studentName: row.student_name,
    courseName: row.course_name,
    courseCode: row.course_code || "",
    issueDate: row.issue_date,
    status: row.status,
    grade: row.grade || "",
    verificationUrl,
    qrSvg,
    qrDataUrl: qrSvg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}` : "",
  };
}

export const CERTIFICATE_SELECT = `
  SELECT c.certificate_id, c.issue_date, c.status, c.grade,
         s.full_name AS student_name,
         co.course_name, co.course_code
  FROM certificates c
  JOIN students s ON s.id = c.student_id
  JOIN courses co ON co.id = c.course_id`;
