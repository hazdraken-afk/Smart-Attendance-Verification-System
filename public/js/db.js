// Supabase DB Helper Module
// Migrated from Firestore to Supabase PostgreSQL
import { supabase } from './supabase-config.js';

export const SEMESTERS = ['SVM 1', 'SVM 2', 'SVM 3', 'SVM 4', 'DVM 1', 'DVM 2', 'DVM 3', 'DVM 4'];

// ──── CLASSES (Referred to as Courses in UI) ────
async function getClasses() {
  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .order('class_name', { ascending: true });
  if (error) throw error;
  // Map to camelCase for backward compat
  return (data || []).map(d => ({ id: d.id, className: d.class_name, createdAt: d.created_at }));
}

async function addClass(className) {
  const { data, error } = await supabase
    .from('classes')
    .insert({ class_name: className })
    .select()
    .single();
  if (error) throw error;
  return { id: data.id };
}

async function updateClass(id, className) {
  const { error } = await supabase
    .from('classes')
    .update({ class_name: className })
    .eq('id', id);
  if (error) throw error;
}

async function deleteClass(id) {
  const { error } = await supabase
    .from('classes')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

async function getClass(id) {
  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .eq('id', id)
    .single();
  if (error) return null;
  return data ? { id: data.id, className: data.class_name, createdAt: data.created_at } : null;
}

// ──── SUBJECTS ────
async function getSubjects() {
  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .order('subject_code', { ascending: true });
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id, subjectCode: d.subject_code, subjectName: d.subject_name,
    classIds: d.class_ids || [], semesters: d.semesters || [], createdAt: d.created_at
  }));
}

async function getSubjectsByCourseAndSemester(classId, semester) {
  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .contains('class_ids', [classId]);
  if (error) throw error;
  let subjects = (data || []).map(d => ({
    id: d.id, subjectCode: d.subject_code, subjectName: d.subject_name,
    classIds: d.class_ids || [], semesters: d.semesters || [], createdAt: d.created_at
  }));
  if (semester) {
    subjects = subjects.filter(s => s.semesters && s.semesters.includes(semester));
  }
  return subjects.sort((a, b) => (a.subjectCode || '').localeCompare(b.subjectCode || ''));
}

async function addSubject(data) {
  const { data: result, error } = await supabase
    .from('subjects')
    .insert({
      subject_code: data.subjectCode,
      subject_name: data.subjectName,
      class_ids: data.classIds || [],
      semesters: data.semesters || [],
    })
    .select()
    .single();
  if (error) throw error;
  return { id: result.id };
}

async function updateSubject(id, data) {
  const updateData = {};
  if (data.subjectCode !== undefined) updateData.subject_code = data.subjectCode;
  if (data.subjectName !== undefined) updateData.subject_name = data.subjectName;
  if (data.classIds !== undefined) updateData.class_ids = data.classIds;
  if (data.semesters !== undefined) updateData.semesters = data.semesters;
  const { error } = await supabase.from('subjects').update(updateData).eq('id', id);
  if (error) throw error;
}

async function deleteSubject(id) {
  const { error } = await supabase.from('subjects').delete().eq('id', id);
  if (error) throw error;
}

// ──── STUDENTS ────
async function getStudents() {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('is_archived', false)
    .order('full_name', { ascending: true });
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id, fullName: d.full_name, studentNo: d.student_no, icNumber: d.ic_number,
    email: d.email, phone: d.phone, classId: d.class_id, semester: d.semester,
    isArchived: d.is_archived, createdAt: d.created_at
  }));
}

async function getStudentsByCourseAndSemester(classId, semester) {
  let query = supabase.from('students').select('*').eq('class_id', classId).eq('is_archived', false);
  if (semester) {
    query = query.eq('semester', semester);
  }
  const { data, error } = await query.order('full_name', { ascending: true });
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id, fullName: d.full_name, studentNo: d.student_no, icNumber: d.ic_number,
    email: d.email, phone: d.phone, classId: d.class_id, semester: d.semester,
    isArchived: d.is_archived, createdAt: d.created_at
  }));
}

async function addStudent(data) {
  // Check if studentNo already exists
  const { data: existing } = await supabase
    .from('students')
    .select('id')
    .eq('student_no', data.studentNo)
    .maybeSingle();
  if (existing) throw new Error(`Student with Student ID ${data.studentNo} already exists.`);
  
  const { data: result, error } = await supabase
    .from('students')
    .insert({
      full_name: data.fullName, student_no: data.studentNo, ic_number: data.icNumber,
      email: data.email, phone: data.phone, class_id: data.classId,
      semester: data.semester, is_archived: false,
    })
    .select()
    .single();
  if (error) throw error;
  return { id: result.id };
}

async function updateStudent(id, data) {
  const updateData = {};
  if (data.studentNo !== undefined) updateData.student_no = data.studentNo;
  if (data.fullName !== undefined) updateData.full_name = data.fullName;
  if (data.icNumber !== undefined) updateData.ic_number = data.icNumber;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.phone !== undefined) updateData.phone = data.phone;
  if (data.classId !== undefined) updateData.class_id = data.classId;
  if (data.semester !== undefined) updateData.semester = data.semester;
  const { error } = await supabase.from('students').update(updateData).eq('id', id);
  if (error) throw error;
}

async function archiveStudent(id) {
  const { error } = await supabase.from('students').update({ is_archived: true }).eq('id', id);
  if (error) throw error;
}

async function deleteStudent(id) {
  const { error } = await supabase.from('students').delete().eq('id', id);
  if (error) throw error;
}

async function getStudent(id) {
  const { data, error } = await supabase.from('students').select('*').eq('id', id).single();
  if (error) return null;
  return data ? {
    id: data.id, fullName: data.full_name, studentNo: data.student_no, icNumber: data.ic_number,
    email: data.email, phone: data.phone, classId: data.class_id, semester: data.semester,
    isArchived: data.is_archived, createdAt: data.created_at
  } : null;
}

// ──── FACE DESCRIPTORS ────
async function getFaceDescriptor(studentId) {
  const { data, error } = await supabase
    .from('face_descriptors')
    .select('*')
    .eq('student_id', studentId)
    .maybeSingle();
  if (error || !data) return null;
  return { studentId: data.student_id, descriptorJson: data.descriptor_json, capturedAt: data.captured_at };
}

async function saveFaceDescriptor(studentId, descriptorArray) {
  const { error } = await supabase
    .from('face_descriptors')
    .upsert({
      student_id: studentId,
      descriptor_json: descriptorArray,
      captured_at: new Date().toISOString(),
    }, { onConflict: 'student_id' });
  if (error) throw error;
}

// ──── USERS (lecturers) ────
async function getUsers(role = null) {
  let query = supabase.from('users').select('*');
  if (role) {
    query = query.eq('role', role);
  }
  const { data, error } = await query.order('name', { ascending: true });
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id, authId: d.auth_id, name: d.name, email: d.email, role: d.role,
    studentNo: d.student_no, studentDocId: d.student_doc_id, department: d.department,
    phone: d.phone, photoURL: d.photo_url, createdAt: d.created_at
  }));
}

async function getLecturers() {
  return getUsers('lecturer');
}

async function getUser(id) {
  const { data, error } = await supabase.from('users').select('*').eq('id', id).single();
  if (error) return null;
  return data ? {
    id: data.id, authId: data.auth_id, name: data.name, email: data.email, role: data.role,
    studentNo: data.student_no, studentDocId: data.student_doc_id, department: data.department,
    phone: data.phone, photoURL: data.photo_url, createdAt: data.created_at
  } : null;
}

async function updateUser(uid, data) {
  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.phone !== undefined) updateData.phone = data.phone;
  if (data.department !== undefined) updateData.department = data.department;
  if (data.photoURL !== undefined) updateData.photo_url = data.photoURL;
  if (data.studentNo !== undefined) updateData.student_no = data.studentNo;
  if (data.studentDocId !== undefined) updateData.student_doc_id = data.studentDocId;
  if (data.role !== undefined) updateData.role = data.role;
  const { error } = await supabase.from('users').update(updateData).eq('id', uid);
  if (error) throw error;
}

// ──── LECTURER-CLASS ASSIGNMENTS ────
async function getLecturerClasses(lecturerId) {
  const { data, error } = await supabase
    .from('lecturer_classes')
    .select('*')
    .eq('lecturer_id', lecturerId);
  if (error) throw error;
  return (data || []).map(d => ({ id: d.id, lecturerId: d.lecturer_id, classId: d.class_id, semester: d.semester }));
}

async function getAllLecturerClasses() {
  const { data, error } = await supabase.from('lecturer_classes').select('*');
  if (error) throw error;
  return (data || []).map(d => ({ id: d.id, lecturerId: d.lecturer_id, classId: d.class_id, semester: d.semester }));
}

async function assignLecturerClass(lecturerId, classId, semester) {
  // Check duplicate via unique constraint — Supabase will throw if duplicate
  const { data, error } = await supabase
    .from('lecturer_classes')
    .insert({ lecturer_id: lecturerId, class_id: classId, semester: semester || '' })
    .select()
    .single();
  if (error) {
    if (error.code === '23505') throw new Error('Already assigned.');
    throw error;
  }
  return { id: data.id };
}

async function removeLecturerClass(id) {
  const { error } = await supabase.from('lecturer_classes').delete().eq('id', id);
  if (error) throw error;
}

// ──── SCHEDULES ────
async function getSchedules() {
  const { data, error } = await supabase.from('schedules').select('*');
  if (error) throw error;
  return (data || []).map(mapSchedule);
}

async function getSchedulesByLecturer(lecturerId) {
  const { data, error } = await supabase.from('schedules').select('*').eq('lecturer_id', lecturerId);
  if (error) throw error;
  return (data || []).map(mapSchedule);
}

async function getSchedulesByDay(day) {
  const { data, error } = await supabase.from('schedules').select('*').eq('day_of_week', day);
  if (error) throw error;
  return (data || []).map(mapSchedule);
}

async function addSchedule(data) {
  const { data: result, error } = await supabase
    .from('schedules')
    .insert({
      lecturer_id: data.lecturerId, class_id: data.classId, subject_id: data.subjectId,
      semester: data.semester, day_of_week: data.dayOfWeek,
      start_time: data.startTime, end_time: data.endTime, room: data.room,
    })
    .select()
    .single();
  if (error) throw error;
  return { id: result.id };
}

async function updateSchedule(id, data) {
  const updateData = {};
  if (data.lecturerId !== undefined) updateData.lecturer_id = data.lecturerId;
  if (data.classId !== undefined) updateData.class_id = data.classId;
  if (data.subjectId !== undefined) updateData.subject_id = data.subjectId;
  if (data.semester !== undefined) updateData.semester = data.semester;
  if (data.dayOfWeek !== undefined) updateData.day_of_week = data.dayOfWeek;
  if (data.startTime !== undefined) updateData.start_time = data.startTime;
  if (data.endTime !== undefined) updateData.end_time = data.endTime;
  if (data.room !== undefined) updateData.room = data.room;
  const { error } = await supabase.from('schedules').update(updateData).eq('id', id);
  if (error) throw error;
}

async function deleteSchedule(id) {
  const { error } = await supabase.from('schedules').delete().eq('id', id);
  if (error) throw error;
}

async function getSchedule(id) {
  const { data, error } = await supabase.from('schedules').select('*').eq('id', id).single();
  if (error) return null;
  return data ? mapSchedule(data) : null;
}

function mapSchedule(d) {
  return {
    id: d.id, lecturerId: d.lecturer_id, classId: d.class_id, subjectId: d.subject_id,
    semester: d.semester, dayOfWeek: d.day_of_week, startTime: d.start_time,
    endTime: d.end_time, room: d.room, createdAt: d.created_at
  };
}

// ──── ENROLLMENTS ────
async function getEnrollments() {
  const { data, error } = await supabase.from('enrollments').select('*');
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id, studentId: d.student_id, classId: d.class_id, semester: d.semester, subjectId: d.subject_id
  }));
}

async function getEnrollmentsByCourseSemesterSubject(classId, semester, subjectId) {
  const { data, error } = await supabase
    .from('enrollments')
    .select('*')
    .eq('class_id', classId)
    .eq('semester', semester)
    .eq('subject_id', subjectId);
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id, studentId: d.student_id, classId: d.class_id, semester: d.semester, subjectId: d.subject_id
  }));
}

async function addEnrollment(data) {
  const { data: result, error } = await supabase
    .from('enrollments')
    .insert({
      student_id: data.studentId, class_id: data.classId,
      semester: data.semester, subject_id: data.subjectId,
    })
    .select()
    .single();
  if (error) {
    if (error.code === '23505') throw new Error('Student already enrolled.');
    throw error;
  }
  return { id: result.id };
}

async function deleteEnrollment(id) {
  const { error } = await supabase.from('enrollments').delete().eq('id', id);
  if (error) throw error;
}

// ──── ATTENDANCE ────
async function markAttendance(data) {
  // Check duplicate (student + schedule + date) via unique constraint
  const { data: existing } = await supabase
    .from('attendance')
    .select('id')
    .eq('student_id', data.studentId)
    .eq('schedule_id', data.scheduleId)
    .eq('attendance_date', data.attendanceDate)
    .maybeSingle();

  if (existing) {
    return { success: false, duplicate: true, message: 'Student already attended.' };
  }

  const { data: result, error } = await supabase
    .from('attendance')
    .insert({
      student_id: data.studentId, student_name: data.studentName, student_no: data.studentNo,
      schedule_id: data.scheduleId, attendance_date: data.attendanceDate,
      time_in: data.timeIn, status: data.status || 'present', remarks: data.remarks,
    })
    .select()
    .single();
  
  if (error) {
    if (error.code === '23505') return { success: false, duplicate: true, message: 'Student already attended.' };
    throw error;
  }
  return { success: true, id: result.id };
}

async function getAttendanceByScheduleDate(scheduleId, date) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('schedule_id', scheduleId)
    .eq('attendance_date', date)
    .order('time_in', { ascending: true });
  if (error) throw error;
  return (data || []).map(mapAttendance);
}

async function getAttendanceByDate(date) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('attendance_date', date)
    .order('time_in', { ascending: true });
  if (error) throw error;
  return (data || []).map(mapAttendance);
}

async function getAttendanceInRange(startDate, endDate) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .gte('attendance_date', startDate)
    .lte('attendance_date', endDate);
  if (error) throw error;
  return (data || []).map(mapAttendance);
}

async function getAllAttendance() {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .order('attendance_date', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapAttendance);
}

async function getAttendanceByStudent(studentId) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('student_id', studentId)
    .order('attendance_date', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapAttendance);
}

async function getDescriptorsForSchedule(scheduleId) {
  const schedule = await getSchedule(scheduleId);
  if (!schedule) return [];

  // Auto-enrol: get all students in the schedule's class directly
  const students = await getStudentsByCourseAndSemester(schedule.classId, schedule.semester);
  
  const results = await Promise.all(students.map(async (student) => {
    const fd = await getFaceDescriptor(student.id);
    return {
      studentId: student.id,
      fullName: student.fullName,
      studentNo: student.studentNo,
      classId: student.classId || null,
      descriptor: fd ? fd.descriptorJson : null,
    };
  }));
  
  return results.filter(r => r !== null);
}

async function getStudentsForSchedule(scheduleId) {
  const schedule = await getSchedule(scheduleId);
  if (!schedule) return [];
  return await getStudentsByCourseAndSemester(schedule.classId, schedule.semester);
}

function mapAttendance(d) {
  return {
    id: d.id, studentId: d.student_id, studentName: d.student_name, studentNo: d.student_no,
    scheduleId: d.schedule_id, attendanceDate: d.attendance_date, timeIn: d.time_in,
    status: d.status, remarks: d.remarks, createdAt: d.created_at
  };
}

// ──── MEDICAL LEAVES ────
async function addMedicalLeave(data) {
  const { data: result, error } = await supabase
    .from('medical_leaves')
    .insert({
      student_id: data.studentId, student_no: data.studentNo, student_name: data.studentName,
      class_id: data.classId, reason: data.reason, start_date: data.startDate,
      end_date: data.endDate, apply_date: data.applyDate, status: data.status || 'pending',
      lecturer_id: Array.isArray(data.lecturerIds) ? data.lecturerIds[0] : (data.lecturerId || data.lecturerIds), 
      attachment: data.files ? JSON.stringify(data.files) : data.attachment,
    })
    .select()
    .single();
  if (error) throw error;
  return { id: result.id };
}

async function updateMedicalLeave(id, data) {
  const updateData = {};
  if (data.reason !== undefined) updateData.reason = data.reason;
  if (data.startDate !== undefined) updateData.start_date = data.startDate;
  if (data.endDate !== undefined) updateData.end_date = data.endDate;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.lecturerId !== undefined) updateData.lecturer_id = data.lecturerId;
  if (data.attachment !== undefined) updateData.attachment = data.attachment;
  const { error } = await supabase.from('medical_leaves').update(updateData).eq('id', id);
  if (error) throw error;
}

async function deleteMedicalLeave(id) {
  const { error } = await supabase.from('medical_leaves').delete().eq('id', id);
  if (error) throw error;
}

async function getMedicalLeavesByStudent(studentId) {
  const { data, error } = await supabase
    .from('medical_leaves')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapLeave);
}

async function getAllMedicalLeaves() {
  const { data, error } = await supabase
    .from('medical_leaves')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapLeave);
}

async function updateMedicalLeaveStatus(id, status) {
  const { error } = await supabase.from('medical_leaves').update({ status }).eq('id', id);
  if (error) throw error;
  
  if (status === 'approved') {
    // Automatically mark attendance as excused for all schedules on that day
    const { data: leave } = await supabase.from('medical_leaves').select('*').eq('id', id).single();
    if (leave) {
      const startDateStr = leave.start_date || leave.apply_date;
      const endDateStr = leave.end_date || leave.apply_date;
      const studentId = leave.student_id;
      
      const student = await getStudent(studentId);
      if (student) {
        const { data: classSchedules } = await supabase
          .from('schedules')
          .select('*')
          .eq('class_id', student.classId);
        
        let currentDate = new Date(startDateStr);
        let endDate = new Date(endDateStr);
        
        while (currentDate <= endDate) {
          const dateStr = currentDate.toISOString().split('T')[0];
          const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
          const dayNameStr = days[currentDate.getDay()];
          
          for (const sDoc of (classSchedules || [])) {
            if (sDoc.day_of_week === dayNameStr) {
              await markAttendance({
                studentId,
                studentName: student.fullName,
                studentNo: student.studentNo,
                scheduleId: sDoc.id,
                attendanceDate: dateStr,
                status: 'excused',
                remarks: 'Approved Medical Leave: ' + leave.reason,
                timeIn: '--:--',
              });
            }
          }
          currentDate.setDate(currentDate.getDate() + 1);
        }
      }
    }
  }
}

function mapLeave(d) {
  return {
    id: d.id, studentId: d.student_id, studentNo: d.student_no, studentName: d.student_name,
    classId: d.class_id, reason: d.reason, startDate: d.start_date, endDate: d.end_date,
    applyDate: d.apply_date, status: d.status, lecturerId: d.lecturer_id,
    lecturerIds: d.lecturer_id ? [d.lecturer_id] : [],
    files: parseFiles(d.attachment), attachment: d.attachment, createdAt: d.created_at
  };
}

function parseFiles(attachment) {
  if (!attachment) return [];
  try {
    const parsed = JSON.parse(attachment);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {}
  return [attachment];
}

// ───── OPTIMIZATIONS ─────
async function getCollectionCount(tableName) {
  const { count, error } = await supabase
    .from(tableName)
    .select('*', { count: 'exact', head: true });
  if (error) throw error;
  return count || 0;
}

async function getFaceStatuses() {
  const { data, error } = await supabase.from('face_descriptors').select('student_id');
  if (error) throw error;
  const set = new Set();
  (data || []).forEach(d => set.add(d.student_id));
  return set;
}

async function getAttendanceBySchedules(scheduleIds) {
  if (!scheduleIds.length) return [];
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .in('schedule_id', scheduleIds);
  if (error) throw error;
  return (data || []).map(mapAttendance)
    .sort((a, b) => (b.attendanceDate + b.timeIn).localeCompare(a.attendanceDate + a.timeIn));
}

// ──── AUDIT LOG ────
async function addAuditLog(data) {
  const { data: result, error } = await supabase
    .from('audit_log')
    .insert({
      action: data.action, user_name: data.userName,
      user_id: data.userId, details: data.details,
    })
    .select()
    .single();
  if (error) throw error;
  return { id: result.id };
}

async function getAuditLogs(limitN = 100) {
  const { data, error } = await supabase
    .from('audit_log')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(limitN);
  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id, action: d.action, userName: d.user_name, userId: d.user_id,
    details: d.details, timestamp: d.timestamp
  }));
}

// ──── HELPERS ────
function isWithinSession(startTime, endTime, graceMinutes = 10) {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const start = new Date(today + 'T' + startTime);
  const end = new Date(today + 'T' + endTime);
  end.setMinutes(end.getMinutes() + graceMinutes);
  return now >= start && now <= end;
}

function dayName() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}

function timeStr() {
  const d = new Date();
  return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0') + ':' + String(d.getSeconds()).padStart(2,'0');
}

export {
  // Classes
  getClasses, addClass, updateClass, deleteClass, getClass,
  // Subjects
  getSubjects, getSubjectsByCourseAndSemester, addSubject, updateSubject, deleteSubject,
  // Students
  getStudents, getStudentsByCourseAndSemester, addStudent, updateStudent, archiveStudent, deleteStudent, getStudent,
  // Face
  getFaceDescriptor, saveFaceDescriptor, getDescriptorsForSchedule, getStudentsForSchedule,
  // Users
  getUsers, getLecturers, getUser, updateUser,
  // Lecturer-Class
  getLecturerClasses, getAllLecturerClasses, assignLecturerClass, removeLecturerClass,
  // Schedules
  getSchedules, getSchedulesByLecturer, getSchedulesByDay, addSchedule, updateSchedule, deleteSchedule, getSchedule,
  // Enrollments
  getEnrollments, getEnrollmentsByCourseSemesterSubject, addEnrollment, deleteEnrollment,
  // Attendance
  markAttendance, getAttendanceByScheduleDate, getAttendanceByDate, getAttendanceInRange, getAllAttendance, getAttendanceByStudent, getAttendanceBySchedules,
  // Medical Leaves
  addMedicalLeave, updateMedicalLeave, deleteMedicalLeave, getMedicalLeavesByStudent, getAllMedicalLeaves, updateMedicalLeaveStatus,
  // Audit Log
  addAuditLog, getAuditLogs,
  // Optimizations
  getCollectionCount, getFaceStatuses,
  // Helpers
  isWithinSession, dayName, todayStr, timeStr,
  // Re-export supabase client for direct use
  supabase,
};
