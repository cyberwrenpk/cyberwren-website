DROP TABLE IF EXISTS certificates CASCADE;
DROP TABLE IF EXISTS students CASCADE;
CREATE TABLE students (
  id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  cnic VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(160),
  phone VARCHAR(40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE courses (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO courses (code, name) VALUES
  ('RHCSA', 'RHCSA Linux Administrator'),
  ('CEH', 'Certified Ethical Hacker'),
  ('SOC', 'Security Operations Centre Analyst'),
  ('AI-ML', 'Artificial Intelligence and Machine Learning'),
  ('CLOUD', 'Cloud Security Fundamentals'),
  ('NET', 'Network Security Fundamentals'),
  ('PY-SEC', 'Python for Cyber Security')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, active = TRUE;
CREATE SEQUENCE IF NOT EXISTS certificate_number_seq START WITH 1 INCREMENT BY 1;
CREATE TABLE certificates (
  id BIGSERIAL PRIMARY KEY,
  certificate_number VARCHAR(40) NOT NULL UNIQUE,
  student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  issue_date DATE NOT NULL,
  expiry_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'expired')),
  grade VARCHAR(40),
  instructor_name VARCHAR(120) NOT NULL DEFAULT 'Mutahhir Ul Hassan',
  issuer_name VARCHAR(120) NOT NULL DEFAULT 'Mutahhir Ul Hassan',
  issuer_title VARCHAR(160) NOT NULL DEFAULT 'Founder & CEO, CyberWren',
  institute_name VARCHAR(220) NOT NULL DEFAULT 'CyberWren Institute of Cyber Security & Artificial Intelligence',
  verify_url TEXT,
  qr_code_data TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_certificates_number ON certificates(certificate_number);
CREATE INDEX idx_certificates_student ON certificates(student_id);
CREATE INDEX idx_certificates_course ON certificates(course_id);
CREATE INDEX idx_students_cnic ON students(cnic);
CREATE TABLE enquiries (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160),
  phone VARCHAR(40),
  course_interest VARCHAR(160),
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
