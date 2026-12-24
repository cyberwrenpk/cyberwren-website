CREATE TABLE IF NOT EXISTS students (
  id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  cnic VARCHAR(15) NOT NULL UNIQUE,
  email VARCHAR(190),
  phone VARCHAR(30),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS certificates (
  id BIGSERIAL PRIMARY KEY,
  certificate_number VARCHAR(40) NOT NULL UNIQUE,
  student_id BIGINT NOT NULL REFERENCES students(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  course_name VARCHAR(160) NOT NULL,
  issue_date DATE NOT NULL,
  issuer_name VARCHAR(120) NOT NULL DEFAULT 'Mutahhir Ul Hassan',
  issuer_title VARCHAR(160) NOT NULL DEFAULT 'Founder & CEO, CyberWren',
  institute_name VARCHAR(220) NOT NULL DEFAULT 'CyberWren Institute of Cyber Security & Artificial Intelligence',
  verify_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_certificates_student_id ON certificates(student_id);
CREATE INDEX IF NOT EXISTS idx_certificates_issue_date ON certificates(issue_date);
CREATE INDEX IF NOT EXISTS idx_students_cnic ON students(cnic);
