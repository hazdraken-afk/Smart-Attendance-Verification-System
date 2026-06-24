// Auth Module — login, logout, role checking, session management
// Migrated from Firebase Auth to Supabase Auth
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

// Convert No Matrik to email format for Supabase Auth
// e.g. "KV10001" → "kv10001@student.kv.edu.my"
function toAuthEmail(input) {
  input = input.trim();
  if (input.includes('@')) return input; // Already an email
  return input.toLowerCase() + '@student.kv.edu.my';
}

// Check if input looks like a student no matrik (not an email)
function isNoMatrik(input) {
  return !input.includes('@');
}

// Get current user's profile from 'users' table
async function getUserProfile(authId) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('auth_id', authId)
    .single();
  if (error || !data) return null;
  return { id: data.id, ...data };
}

// Wait for auth ready + load profile - WITH ROBUST CACHE
function onAuthReady(callback) {
  // 1. Instant Cache Hit (Zero Delay)
  const cachedProfileStr = sessionStorage.getItem('kv_user_profile');
  
  if (cachedProfileStr) {
    try {
      const cachedProfile = JSON.parse(cachedProfileStr);
      console.log('onAuthReady: Instant cache hit', cachedProfile.role);
      callback(cachedProfile);
      
      // Still listen in background to catch logouts
      supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          sessionStorage.removeItem('kv_user_profile');
          window.location.href = '/login.html';
        }
      });
      return; // Exit early, UI is already rendered!
    } catch(e) { /* ignore parse error */ }
  }

  // 2. Normal Flow (First load or cache miss)
  console.log('onAuthReady: Waiting for auth state (Cache Miss)...');
  
  supabase.auth.getSession().then(async ({ data: { session } }) => {
    try {
      if (session && session.user) {
        const authId = session.user.id;
        let profile = await getUserProfile(authId);
        
        // Auto-create student profile if missing
        if (!profile && session.user.email && session.user.email.endsWith('@student.kv.edu.my')) {
          const studentNo = session.user.email.split('@')[0].toUpperCase();
          let studentDocId = null;
          let fullName = session.user.user_metadata?.display_name || studentNo;
          try {
            const { data: studentData } = await supabase
              .from('students')
              .select('id, full_name')
              .eq('student_no', studentNo)
              .single();
            if (studentData) {
              studentDocId = studentData.id;
              fullName = studentData.full_name || fullName;
            }
          } catch(e) { console.warn('Student lookup error:', e); }

          await supabase.from('users').insert({
            auth_id: authId,
            name: fullName,
            email: session.user.email,
            role: 'student',
            student_no: studentNo,
            student_doc_id: studentDocId,
          });
          profile = await getUserProfile(authId);
        }
        
        if (profile) {
          // Save to instant cache
          sessionStorage.setItem('kv_user_profile', JSON.stringify(profile));
          callback(profile);
        } else {
          callback(null);
        }
      } else {
        sessionStorage.removeItem('kv_user_profile');
        callback(null);
      }
    } catch (err) {
      console.error('onAuthReady error:', err);
      callback(null);
    }
  });

  // Keep a background listener alive for future changes
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session) {
      sessionStorage.removeItem('kv_user_profile');
      window.location.href = '/login.html';
    }
  });
}

// Login — accepts email or No Matrik
async function login(identifier, password) {
  const email = toAuthEmail(identifier);
  
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email,
    password: password,
  });
  
  if (error) {
    // Admin password silent migration
    if (email === 'admin@kv.edu.my' && password === 'Adminkvkrha002' && error.message.includes('Invalid login credentials')) {
      try {
        const { data: migrateData, error: migrateErr } = await supabase.auth.signInWithPassword({
          email: email,
          password: 'admin123',
        });
        if (migrateErr) throw error; // throw original error
        // Update password
        await supabase.auth.updateUser({ password: 'Adminkvkrha002' });
        console.log("Admin password migrated successfully.");
        
        let profile = await getUserProfile(migrateData.user.id);
        return profile;
      } catch (migrateErr) {
        throw { code: 'auth/invalid-credential', message: error.message };
      }
    }
    throw { code: 'auth/invalid-credential', message: error.message };
  }
  
  let profile = await getUserProfile(data.user.id);
  
  // Auto-create student profile if missing
  if (!profile && isNoMatrik(identifier)) {
    const studentNo = identifier.trim().toUpperCase();
    let studentDocId = null;
    let fullName = data.user.user_metadata?.display_name || studentNo;
    try {
      const { data: studentData } = await supabase
        .from('students')
        .select('id, full_name')
        .eq('student_no', studentNo)
        .single();
      if (studentData) {
        studentDocId = studentData.id;
        fullName = studentData.full_name || fullName;
      }
    } catch(e) { console.warn('Student lookup error:', e); }
    
    await supabase.from('users').insert({
      auth_id: data.user.id,
      name: fullName,
      email: email,
      role: 'student',
      student_no: studentNo,
      student_doc_id: studentDocId,
    });
    profile = await getUserProfile(data.user.id);
  }
  
  // Audit log: record login
  if (profile) {
    try {
      await supabase.from('audit_log').insert({
        action: 'login',
        user_name: profile.name,
        user_id: profile.id,
        details: `${profile.role} logged in`,
      });
    } catch(e) { /* silent */ }
  }
  return profile;
}

// Logout
async function logout() {
  await supabase.auth.signOut();
  sessionStorage.removeItem('kv_user_profile');
  window.location.href = '/login.html';
}

// Require login — redirect if not logged in
function requireLogin(callback) {
  onAuthReady((profile) => {
    if (!profile) {
      window.location.href = '/login.html';
      return;
    }
    callback(profile);
  });
}

// Require specific role
function requireRole(role, callback) {
  requireLogin((profile) => {
    if (profile.role !== role) {
      document.body.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#050c14;color:#ff4d6a;font-family:'Syne',sans-serif;">
          <div style="text-align:center">
            <h1 style="font-size:4rem;margin-bottom:1rem">403</h1>
            <p style="color:#cce8ff;font-size:1.1rem">Access Denied</p>
            <a href="/" style="color:#00eeff;margin-top:1rem;display:inline-block">← Go Back</a>
          </div>
        </div>`;
      return;
    }
    callback(profile);
  });
}

// Require any of roles
function requireAnyRole(roles, callback) {
  requireLogin((profile) => {
    if (!roles.includes(profile.role)) {
      document.body.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#050c14;color:#ff4d6a;font-family:'Syne',sans-serif;">
          <div style="text-align:center">
            <h1 style="font-size:4rem;margin-bottom:1rem">403</h1>
            <p style="color:#cce8ff;font-size:1.1rem">Access Denied</p>
            <a href="/" style="color:#00eeff;margin-top:1rem;display:inline-block">← Go Back</a>
          </div>
        </div>`;
      return;
    }
    callback(profile);
  });
}

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Safely create a user without logging out the current admin
// Uses a secondary Supabase client with persistSession: false
async function createSecondaryUser(email, password, displayName) {
  const secondarySupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });

  const { data, error } = await secondarySupabase.auth.signUp({
    email: email,
    password: password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: undefined,
    }
  });
  
  if (error) {
    if (error.message.includes('already registered') || error.message.includes('already been registered')) {
      // User exists in Auth. Fallback to login on secondary client to get UID
      const { data: signData, error: signErr } = await secondarySupabase.auth.signInWithPassword({
        email: email,
        password: password
      });
      if (signErr) {
        throw new Error(`User ${email} already exists, but unable to verify password: ${signErr.message}`);
      }
      return { uid: signData.user.id, email: signData.user.email };
    }
    throw error;
  }
  
  if (!data.user) throw new Error('Failed to create user.');
  
  return { uid: data.user.id, email: data.user.email };
}

// Reset user password (replaces Firebase Cloud Function)
async function resetUserPassword({ uid, newPassword }) {
  // For now, this requires the admin to use Supabase Dashboard
  // TODO: Replace with Edge Function using service_role key
  throw new Error('Password reset requires Supabase Edge Function. Please use Supabase Dashboard > Authentication to reset passwords manually for now.');
}

export { login, logout, requireLogin, requireRole, requireAnyRole, getUserProfile, onAuthReady, toAuthEmail, createSecondaryUser, resetUserPassword };
