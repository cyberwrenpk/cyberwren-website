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

export async function ensureDurationColumn(db){try{await db.prepare('ALTER TABLE certificates ADD COLUMN duration TEXT').run();}catch(e){/* column already exists */}}
export function cleanText(value, max = 300) {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

export function verifyUrl(origin, certificateNumber) {
  return `${origin}/#/verify?cert=${encodeURIComponent(certificateNumber)}`;
}

export async function certificatePayload(row, origin) {
  const url = verifyUrl(origin, row.certificate_number);
  let qrSvg = "";
  try {
    qrSvg = await QRCode.toString(url, { type: "svg", margin: 1, width: 180, color: { dark: "#071d3d", light: "#ffffff" } });
  } catch { qrSvg = ""; } let labQrSvg = ""; const labUrl = row.lab_certificate_number ? verifyUrl(origin, row.lab_certificate_number) : null; if (labUrl) { try { labQrSvg = await QRCode.toString(labUrl, { type: "svg", margin: 1, width: 180, color: { dark: "#071d3d", light: "#ffffff" } }); } catch { labQrSvg = ""; } }
  return {
    certificate_number: row.certificate_number, duration: row.duration || null,
    student: row.student, photo_url: row.photo_url || null,
    course: row.course,
    issue_date: row.issue_date, issued: new Date(row.issue_date + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
    institute_name: row.institute_name,
    issuer_name: row.issuer_name,
    issuer_title: row.issuer_title,
    status: row.status, lab_status: row.lab_status || "Status Not Available", course_status: row.course_status || "Status Not Available", masked_cnic: row.cnic ? String(row.cnic).slice(0,5) + "*******" + String(row.cnic).slice(-1) : null,
    verify_url: url,
    qr_svg: qrSvg, lab_certificate_number: row.lab_certificate_number || null, lab_issue_date: row.lab_issue_date || null, lab_issued: row.lab_issue_date ? new Date(row.lab_issue_date + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null, lab_verify_url: labUrl, lab_qr_svg: labQrSvg,
  };
}

export const CERTIFICATE_SELECT = `
  SELECT c.certificate_number, c.duration, c.lab_certificate_number, c.lab_issue_date, c.issue_date, c.institute_name,
         c.issuer_name, c.issuer_title, c.status, c.lab_status, c.course_status, c.verify_url, s.cnic AS cnic,
         s.full_name AS student, s.photo_url AS photo_url, co.course_name AS course
  FROM certificates c
  JOIN students s ON s.id = c.student_id
  JOIN courses co ON co.id = c.course_id`;
