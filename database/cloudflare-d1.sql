-- CyberWren certificate database — Cloudflare D1 (SQLite) schema + seed.
-- Adapted from cyberwren-certificate-database-postgres.sql.
-- students.cnic is nullable here only so the existing test certificate
-- (issued without a recorded CNIC) can be seeded; the issue function
-- still requires a 13-digit CNIC for new certificates.

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  cnic TEXT UNIQUE,
  email TEXT,
  phone TEXT,  photo_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_code TEXT UNIQUE,
  course_name TEXT NOT NULL UNIQUE
);

INSERT OR IGNORE INTO courses (course_name) VALUES
  ('RHCSA Linux Administrator'),
  ('Cloud Computing — AWS'),
  ('CCNA Networking'),
  ('Microsoft Active Directory'),
  ('CEH — Ethical Hacking'),
  ('DevOps'),
  ('MCSE'),
  ('Web Development'),
  ('Graphic Designing');

CREATE TABLE IF NOT EXISTS certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  duration TEXT, certificate_number TEXT NOT NULL UNIQUE, lab_certificate_number TEXT UNIQUE, lab_issue_date TEXT,
  student_id INTEGER NOT NULL REFERENCES students(id),
  course_id INTEGER NOT NULL REFERENCES courses(id),
  issue_date TEXT NOT NULL,
  institute_name TEXT NOT NULL DEFAULT 'CyberWren • Cybersecurity & IT Training Institute',
  issuer_name TEXT NOT NULL DEFAULT 'Mutahhir Ul Hassan',
  issuer_title TEXT NOT NULL DEFAULT 'Founder & CEO, CyberWren',
  verify_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'revoked')), lab_status TEXT DEFAULT 'Passed', course_status TEXT DEFAULT 'Passed',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_certificates_student ON certificates (student_id);
CREATE INDEX IF NOT EXISTS idx_certificates_course ON certificates (course_id);

CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  course_name TEXT,
  message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Existing test certificate (active / valid).
INSERT OR IGNORE INTO students (full_name) VALUES ('Mutahhir Ul Hassan');

INSERT OR IGNORE INTO certificates
  (certificate_number, student_id, course_id, issue_date, status, verify_url)
SELECT 'CW-2026-0001', s.id, co.id, '2026-12-24', 'valid',
       '/#/verify?cert=CW-2026-0001'
FROM students s, courses co
WHERE s.full_name = 'Mutahhir Ul Hassan'
  AND co.course_name = 'RHCSA Linux Administrator';
