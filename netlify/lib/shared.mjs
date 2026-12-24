// Shared helpers for the CyberWren certificate Netlify Functions.
// Environment variables (set in Netlify > Site settings > Environment variables):
//   DATABASE_URL  PostgreSQL connection string (Netlify Database / Neon / Supabase)
//   ADMIN_KEY     long random secret for the issue-certificate function
//   SITE_URL      optional, defaults to https://www.cyberwren.com
import pg from 'pg';
import QRCode from 'qrcode';

const { Pool } = pg;

let pool = null;

export function getPool() {
  if (!(process.env.DATABASE_URL || process.env.NETLIFY_DB_URL)) return null;
  if (!pool) {
    const url = process.env.DATABASE_URL || process.env.NETLIFY_DB_URL;
    const needsSsl = /sslmode=(require|verify-ca|verify-full)/i.test(url) ||
      !/@(localhost|127\.0\.0\.1)/.test(url);
    pool = new Pool({
      connectionString: url,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
      max: 3,
    });
  }
  return pool;
}

export function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  };
}

export function notConfigured() {
  return json(503, {
    found: false,
    error: 'not_configured',
    message: 'Certificate verification backend is not configured yet (DATABASE_URL is not set on Netlify).',
  });
}

export function siteBase() {
  return (process.env.SITE_URL || 'https://www.cyberwren.com').replace(/\/+$/, '');
}

// The URL printed under "Scan to Verify" and encoded in the QR code.
// Opening it lands on the verification portal with the number filled in.
export function verifyUrl(certificateNumber) {
  return siteBase() + '/#/verify?cert=' + encodeURIComponent(certificateNumber);
}

// Real QR code (SVG markup) encoding the verify URL.
export async function qrSvg(url) {
  return QRCode.toString(url, {
    type: 'svg',
    margin: 1,
    color: { dark: '#06254f', light: '#ffffff' },
  });
}

// Date -> "25 December 2026" (as printed on the certificate)
export function formatIssueDate(value) {
  const d = value instanceof Date ? value : new Date(value);
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  return d.getUTCDate() + ' ' + months[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}

// Shape returned to the website: every field shown on the certificate.
// The student's CNIC is used for lookup only and is never returned.
export async function certificatePayload(row) {
  const url = row.verify_url || verifyUrl(row.certificate_number);
  return {
    student: row.student,
    course: row.course,
    certificate_number: row.certificate_number,
    issued: formatIssueDate(row.issue_date),
    institute_name: row.institute_name,
    issuer_name: row.issuer_name,
    issuer_title: row.issuer_title,
    verify_url: url,
    qr_svg: await qrSvg(url),
    status: row.status,
  };
}

try { const m = await import('@netlify/database'); const cs = m.getConnectionString(); if (cs && !process.env.DATABASE_URL) process.env.NETLIFY_DB_URL = cs; } catch {}

