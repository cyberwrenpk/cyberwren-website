-- CyberWren Certificate Verification Database — PostgreSQL schema
-- For Netlify Database / Neon / Supabase / any PostgreSQL host.
-- Run this whole file once in your database SQL editor (see README.md).
--
-- Every field printed on the certificate exists in this schema:
--   student name      -> students.full_name
--   student CNIC      -> students.cnic            (lookup only, never shown)
--   course name       -> courses.course_name
--   certificate no.   -> certificates.certificate_number
--   date of issue     -> certificates.issue_date
--   institute name    -> certificates.institute_name
--   issuer name       -> certificates.issuer_name  (Founder & CEO)
--   issuer title      -> certificates.issuer_title
--   verify URL / QR   -> certificates.verify_url   (QR code encodes this URL)

CREATE TABLE IF NOT EXISTS students (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name   VARCHAR(120) NOT NULL,
  cnic        VARCHAR(15)  NOT NULL UNIQUE,
  email       VARCHAR(160),
  phone       VARCHAR(20),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_name VARCHAR(120) NOT NULL UNIQUE
);

INSERT INTO courses (course_name) VALUES
  ('RHCSA Linux Administrator'),
  ('Cloud Computing — AWS'),
  ('CCNA Networking'),
  ('Microsoft Active Directory'),
  ('CEH — Ethical Hacking'),
  ('DevOps'),
  ('MCSE'),
  ('Web Development'),
  ('Graphic Designing')
ON CONFLICT (course_name) DO NOTHING;

-- Used by the issue-certificate function to build numbers like CW-2026-0001
CREATE SEQUENCE IF NOT EXISTS certificate_number_seq START WITH 1;

CREATE TABLE IF NOT EXISTS certificates (
  id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  certificate_number VARCHAR(40)  NOT NULL UNIQUE,
  student_id         BIGINT NOT NULL REFERENCES students(id),
  course_id          BIGINT NOT NULL REFERENCES courses(id),
  issue_date         DATE NOT NULL,
  institute_name     VARCHAR(160) NOT NULL
                     DEFAULT 'CyberWren • Cybersecurity & IT Training Institute',
  issuer_name        VARCHAR(120) NOT NULL DEFAULT 'Mutahhir Ul Hassan',
  issuer_title       VARCHAR(120) NOT NULL DEFAULT 'Founder & CEO, CyberWren',
  verify_url         TEXT NOT NULL,
  status             VARCHAR(10) NOT NULL DEFAULT 'valid'
                     CHECK (status IN ('valid', 'revoked')),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_certificates_student ON certificates (student_id);
CREATE INDEX IF NOT EXISTS idx_certificates_course  ON certificates (course_id);

CREATE TABLE IF NOT EXISTS enquiries (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name   VARCHAR(120) NOT NULL,
  phone       VARCHAR(20)  NOT NULL,
  course_name VARCHAR(120),
  message     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Verification query used by netlify/functions/verify-certificate.mjs
-- (search by certificate number, or by the student's CNIC):
-- SELECT c.certificate_number, c.issue_date, c.institute_name,
--        c.issuer_name, c.issuer_title, c.verify_url, c.status,
--        s.full_name AS student, co.course_name AS course
-- FROM certificates c
-- JOIN students s  ON s.id  = c.student_id
-- JOIN courses  co ON co.id = c.course_id
-- WHERE upper(c.certificate_number) = upper($1)          -- certificate number
--    OR replace(s.cnic, '-', '') = $2;      -- CNIC digits only
