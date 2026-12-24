-- CyberWren Certificate Verification Database — MySQL / MariaDB schema
-- NOTE: Netlify does not run PHP/MySQL. For the live Netlify site use the
-- PostgreSQL file next to this one (cyberwren-certificate-database-postgres.sql)
-- with the Netlify Functions in netlify/functions/. This MySQL version is
-- kept for reference / other hosting and has exactly the same fields.
--
-- Every field printed on the certificate exists in this schema:
--   student name -> students.full_name | CNIC -> students.cnic (lookup only)
--   course name  -> courses.course_name
--   certificate no. / issue date / institute name / issuer name+title /
--   verify URL (QR data) -> certificates table

CREATE DATABASE IF NOT EXISTS cyberwren
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cyberwren;

CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  cnic VARCHAR(15) NOT NULL UNIQUE,
  email VARCHAR(160) NULL,
  phone VARCHAR(20) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS courses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_name VARCHAR(120) NOT NULL UNIQUE
);

INSERT IGNORE INTO courses (course_name) VALUES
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
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  certificate_number VARCHAR(40) NOT NULL UNIQUE,
  student_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  issue_date DATE NOT NULL,
  institute_name VARCHAR(160) NOT NULL
    DEFAULT 'CyberWren • Cybersecurity & IT Training Institute',
  issuer_name VARCHAR(120) NOT NULL DEFAULT 'Mutahhir Ul Hassan',
  issuer_title VARCHAR(120) NOT NULL DEFAULT 'Founder & CEO, CyberWren',
  verify_url VARCHAR(255) NOT NULL,
  status ENUM('valid','revoked') NOT NULL DEFAULT 'valid',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cert_student FOREIGN KEY (student_id) REFERENCES students(id),
  CONSTRAINT fk_cert_course FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE TABLE IF NOT EXISTS enquiries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  course_name VARCHAR(120) NULL,
  message TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
