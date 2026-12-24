ALTER TABLE courses ADD COLUMN IF NOT EXISTS course_name VARCHAR(160);
UPDATE courses SET course_name = name WHERE course_name IS NULL;
ALTER TABLE courses ALTER COLUMN code DROP NOT NULL;
ALTER TABLE courses ALTER COLUMN name DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_courses_course_name ON courses(course_name);
