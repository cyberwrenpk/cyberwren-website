-- Optional certificate duration (e.g. "3 Months"). Existing records keep NULL.
ALTER TABLE certificates ADD COLUMN duration TEXT;
