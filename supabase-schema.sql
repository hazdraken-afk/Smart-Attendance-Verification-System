-- ============================================
-- Smart Facial Recognition Attendance System
-- Firebase → Supabase Migration
-- Run this SQL in Supabase Dashboard > SQL Editor
-- ============================================

-- 1. USERS (replaces Firestore 'users' collection)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'lecturer', 'student')),
  student_no TEXT,
  student_doc_id UUID,
  department TEXT,
  phone TEXT,
  photo_url TEXT,
  plain_password TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CLASSES (kursus/courses)
CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. SUBJECTS (subjek)
CREATE TABLE IF NOT EXISTS subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  class_ids UUID[] DEFAULT '{}',
  semesters TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. STUDENTS (pelajar)
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  student_no TEXT UNIQUE NOT NULL,
  ic_number TEXT,
  email TEXT,
  phone TEXT,
  class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  semester TEXT,
  is_archived BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. FACE DESCRIPTORS (data wajah)
CREATE TABLE IF NOT EXISTS face_descriptors (
  student_id UUID PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  descriptor_json JSONB NOT NULL,
  captured_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. LECTURER CLASSES (tugasan pensyarah-kursus)
CREATE TABLE IF NOT EXISTS lecturer_classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lecturer_id UUID REFERENCES users(id) ON DELETE CASCADE,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  semester TEXT NOT NULL DEFAULT '',
  UNIQUE(lecturer_id, class_id, semester)
);

-- 7. SCHEDULES (jadual)
CREATE TABLE IF NOT EXISTS schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lecturer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  semester TEXT,
  day_of_week TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  room TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. ENROLLMENTS (pendaftaran pelajar-subjek)
CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  semester TEXT,
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  UNIQUE(student_id, class_id, semester, subject_id)
);

-- 9. ATTENDANCE (kehadiran)
CREATE TABLE IF NOT EXISTS attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  student_name TEXT,
  student_no TEXT,
  schedule_id UUID REFERENCES schedules(id) ON DELETE SET NULL,
  attendance_date TEXT NOT NULL,
  time_in TEXT,
  status TEXT DEFAULT 'present',
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, schedule_id, attendance_date)
);

-- 10. MEDICAL LEAVES (cuti sakit)
CREATE TABLE IF NOT EXISTS medical_leaves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID,
  student_no TEXT,
  student_name TEXT,
  class_id UUID,
  reason TEXT,
  start_date TEXT,
  end_date TEXT,
  apply_date TEXT,
  status TEXT DEFAULT 'pending',
  lecturer_id UUID,
  attachment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. AUDIT LOG (log audit)
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  user_name TEXT,
  user_id UUID,
  details TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);


-- ============================================
-- INDEXES (untuk query yang kerap digunakan)
-- ============================================

CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users(auth_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_student_no ON users(student_no);
CREATE INDEX IF NOT EXISTS idx_students_class_semester ON students(class_id, semester);
CREATE INDEX IF NOT EXISTS idx_students_student_no ON students(student_no);
CREATE INDEX IF NOT EXISTS idx_attendance_schedule_date ON attendance(schedule_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_schedules_lecturer ON schedules(lecturer_id);
CREATE INDEX IF NOT EXISTS idx_schedules_day ON schedules(day_of_week);
CREATE INDEX IF NOT EXISTS idx_schedules_class ON schedules(class_id);
CREATE INDEX IF NOT EXISTS idx_lecturer_classes_lecturer ON lecturer_classes(lecturer_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_class_semester_subject ON enrollments(class_id, semester, subject_id);
CREATE INDEX IF NOT EXISTS idx_medical_leaves_student ON medical_leaves(student_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit_log(timestamp DESC);


-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE face_descriptors ENABLE ROW LEVEL SECURITY;
ALTER TABLE lecturer_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_leaves ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Helper function: get current user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM users WHERE auth_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function: get current user id
CREATE OR REPLACE FUNCTION get_user_id()
RETURNS UUID AS $$
  SELECT id FROM users WHERE auth_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- USERS
CREATE POLICY "users_select" ON users FOR SELECT TO authenticated USING (true);
CREATE POLICY "users_insert" ON users FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "users_update" ON users FOR UPDATE TO authenticated USING (auth_id = auth.uid() OR get_user_role() = 'admin');
CREATE POLICY "users_delete" ON users FOR DELETE TO authenticated USING (get_user_role() = 'admin');

-- CLASSES
CREATE POLICY "classes_select" ON classes FOR SELECT TO authenticated USING (true);
CREATE POLICY "classes_insert" ON classes FOR INSERT TO authenticated WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "classes_update" ON classes FOR UPDATE TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "classes_delete" ON classes FOR DELETE TO authenticated USING (get_user_role() = 'admin');

-- SUBJECTS
CREATE POLICY "subjects_select" ON subjects FOR SELECT TO authenticated USING (true);
CREATE POLICY "subjects_insert" ON subjects FOR INSERT TO authenticated WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "subjects_update" ON subjects FOR UPDATE TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "subjects_delete" ON subjects FOR DELETE TO authenticated USING (get_user_role() = 'admin');

-- STUDENTS
CREATE POLICY "students_select" ON students FOR SELECT TO authenticated USING (true);
CREATE POLICY "students_insert" ON students FOR INSERT TO authenticated WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "students_update" ON students FOR UPDATE TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "students_delete" ON students FOR DELETE TO authenticated USING (get_user_role() = 'admin');

-- FACE DESCRIPTORS
CREATE POLICY "face_descriptors_select" ON face_descriptors FOR SELECT TO authenticated USING (true);
CREATE POLICY "face_descriptors_insert" ON face_descriptors FOR INSERT TO authenticated WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "face_descriptors_update" ON face_descriptors FOR UPDATE TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "face_descriptors_delete" ON face_descriptors FOR DELETE TO authenticated USING (get_user_role() = 'admin');

-- LECTURER CLASSES
CREATE POLICY "lecturer_classes_select" ON lecturer_classes FOR SELECT TO authenticated USING (true);
CREATE POLICY "lecturer_classes_insert" ON lecturer_classes FOR INSERT TO authenticated WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "lecturer_classes_delete" ON lecturer_classes FOR DELETE TO authenticated USING (get_user_role() = 'admin');

-- SCHEDULES
CREATE POLICY "schedules_select" ON schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY "schedules_insert" ON schedules FOR INSERT TO authenticated WITH CHECK (get_user_role() IN ('admin', 'lecturer'));
CREATE POLICY "schedules_update" ON schedules FOR UPDATE TO authenticated USING (get_user_role() IN ('admin', 'lecturer'));
CREATE POLICY "schedules_delete" ON schedules FOR DELETE TO authenticated USING (get_user_role() IN ('admin', 'lecturer'));

-- ENROLLMENTS
CREATE POLICY "enrollments_select" ON enrollments FOR SELECT TO authenticated USING (true);
CREATE POLICY "enrollments_insert" ON enrollments FOR INSERT TO authenticated WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "enrollments_delete" ON enrollments FOR DELETE TO authenticated USING (get_user_role() = 'admin');

-- ATTENDANCE
CREATE POLICY "attendance_select" ON attendance FOR SELECT TO authenticated USING (true);
CREATE POLICY "attendance_insert" ON attendance FOR INSERT TO authenticated WITH CHECK (get_user_role() IN ('admin', 'lecturer'));
CREATE POLICY "attendance_update" ON attendance FOR UPDATE TO authenticated USING (get_user_role() IN ('admin', 'lecturer'));
CREATE POLICY "attendance_delete" ON attendance FOR DELETE TO authenticated USING (get_user_role() IN ('admin', 'lecturer'));

-- MEDICAL LEAVES
CREATE POLICY "medical_leaves_select" ON medical_leaves FOR SELECT TO authenticated USING (true);
CREATE POLICY "medical_leaves_insert" ON medical_leaves FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "medical_leaves_update" ON medical_leaves FOR UPDATE TO authenticated
  USING (get_user_role() IN ('admin', 'lecturer') OR 
         (get_user_role() = 'student' AND student_id IN (
           SELECT student_doc_id FROM users WHERE auth_id = auth.uid()
         ) AND status = 'pending'));
CREATE POLICY "medical_leaves_delete" ON medical_leaves FOR DELETE TO authenticated
  USING (get_user_role() = 'admin' OR 
         (get_user_role() = 'student' AND student_id IN (
           SELECT student_doc_id FROM users WHERE auth_id = auth.uid()
         ) AND status = 'pending'));

-- AUDIT LOG
CREATE POLICY "audit_log_select" ON audit_log FOR SELECT TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "audit_log_insert" ON audit_log FOR INSERT TO authenticated WITH CHECK (true);
