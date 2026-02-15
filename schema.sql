
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Comprehensive Exams Table Schema Update
DO $$ 
BEGIN
    -- Rename columns if they exist with old names
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exams' AND column_name='name') THEN
        ALTER TABLE exams RENAME COLUMN name TO title;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exams' AND column_name='out_of') THEN
        ALTER TABLE exams RENAME COLUMN out_of TO total_marks;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exams' AND column_name='pass_percent') THEN
        ALTER TABLE exams RENAME COLUMN pass_percent TO passing_percent;
    END IF;

    -- Add missing columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exams' AND column_name='passing_percent') THEN
        ALTER TABLE exams ADD COLUMN passing_percent INT DEFAULT 35;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exams' AND column_name='status') THEN
        ALTER TABLE exams ADD COLUMN status TEXT DEFAULT 'ACTIVE';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exams' AND column_name='teacher_id') THEN
        ALTER TABLE exams ADD COLUMN teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exams' AND column_name='total_marks') THEN
        ALTER TABLE exams ADD COLUMN total_marks INT DEFAULT 100;
    END IF;
END $$;

-- 2. Update Students Table for Custom Parent Login
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='parent_email') THEN
        ALTER TABLE students ADD COLUMN parent_email TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='parent_password') THEN
        ALTER TABLE students ADD COLUMN parent_password TEXT;
    END IF;
END $$;

-- 3. Align Results Table
CREATE TABLE IF NOT EXISTS exam_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    batch_id UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    scored INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'PASS', -- PASS, FAIL
    auto_generated BOOLEAN DEFAULT TRUE,
    answer_sheet_url TEXT,
    checked_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(exam_id, student_id)
);

-- 4. Disable RLS for all tables to avoid permission issues with custom login
ALTER TABLE institutes DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE teachers DISABLE ROW LEVEL SECURITY;
ALTER TABLE students DISABLE ROW LEVEL SECURITY;
ALTER TABLE batches DISABLE ROW LEVEL SECURITY;
ALTER TABLE batch_students DISABLE ROW LEVEL SECURITY;
ALTER TABLE batch_teachers DISABLE ROW LEVEL SECURITY;
ALTER TABLE attendance DISABLE ROW LEVEL SECURITY;
ALTER TABLE exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results DISABLE ROW LEVEL SECURITY;

-- 5. Attendance Unique Constraint for UPSERT
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'attendance_student_batch_date_unique') THEN
        ALTER TABLE attendance ADD CONSTRAINT attendance_student_batch_date_unique UNIQUE (student_id, batch_id, date);
    END IF;
END $$;
