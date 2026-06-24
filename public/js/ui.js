// Shared UI Module — Sidebar, Header, Layout, Flash Messages
import { logout } from './auth.js';

const GRACE_MINUTES = 10;

function h(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderLayout(user, pageTitle, contentHtml) {
  // CRITICAL: Force Bootstrap dark mode
  document.documentElement.setAttribute('data-bs-theme', 'light');
  document.documentElement.lang = 'en';

  const isAdmin = user.role === 'admin';
  const isLecturer = user.role === 'lecturer';
  const isStudent = user.role === 'student';
  const currentPage = window.location.pathname.split('/').pop();

  document.title = `${pageTitle} | Smart Attendance Verification System`;

  let subTitle = '';
  if (isAdmin) subTitle = 'System Administrator';
  else if (isLecturer) subTitle = h(user.department || 'Lecturer');
  else subTitle = h(user.className || 'Student');

  let navItems = '';
  if (isAdmin) {
    navItems = `
      <div class="nav-sec">MAIN</div>
      <a href="/admin/dashboard.html" class="nav-link-item ${currentPage==='dashboard.html'?'active':''}"><i class="bi bi-speedometer2"></i><span>Dashboard</span></a>
      <a href="/profile.html" class="nav-link-item ${currentPage==='profile.html'?'active':''}"><i class="bi bi-person-circle"></i><span>Profile</span></a>
      <div class="nav-sec">MANAGEMENT</div>
      <a href="/admin/classes.html" class="nav-link-item ${currentPage==='classes.html'?'active':''}"><i class="bi bi-building"></i><span>Courses</span></a>
      <a href="/admin/subjects.html" class="nav-link-item ${currentPage==='subjects.html'?'active':''}"><i class="bi bi-book"></i><span>Subjects</span></a>
      <a href="/admin/lecturers.html" class="nav-link-item ${currentPage==='lecturers.html'?'active':''}"><i class="bi bi-person-badge"></i><span>Lecturers</span></a>
      <a href="/admin/students.html" class="nav-link-item ${currentPage==='students.html'?'active':''}"><i class="bi bi-people"></i><span>Students</span></a>
      <div class="nav-sec">SYSTEM</div>
      <a href="/admin/assign-class.html" class="nav-link-item ${currentPage==='assign-class.html'?'active':''}"><i class="bi bi-diagram-3"></i><span>Course Assignments</span></a>
      <a href="/admin/schedules.html" class="nav-link-item ${currentPage==='schedules.html'?'active':''}"><i class="bi bi-calendar3"></i><span>Schedules</span></a>
      <div class="nav-sec">ANALYTICS</div>
      <a href="/admin/reports.html" class="nav-link-item ${currentPage==='reports.html'?'active':''}"><i class="bi bi-bar-chart-line"></i><span>Reports</span></a>
      <a href="/admin/attendance.html" class="nav-link-item ${currentPage==='attendance.html'?'active':''}"><i class="bi bi-calendar-check"></i><span>Attendance History</span></a>
      <a href="/admin/leaves.html" class="nav-link-item ${currentPage==='leaves.html'?'active':''}"><i class="bi bi-file-medical"></i><span>Medical Leaves</span></a>
      <div class="nav-sec">TOOLS</div>
      <a href="/admin/audit-log.html" class="nav-link-item ${currentPage==='audit-log.html'?'active':''}"><i class="bi bi-journal-text"></i><span>Audit Log</span></a>
      <a href="/admin/bulk-import.html" class="nav-link-item ${currentPage==='bulk-import.html'?'active':''}"><i class="bi bi-upload"></i><span>Bulk Import (CSV)</span></a>`;
  } else if (isLecturer) {
    navItems = `
      <div class="nav-sec">MAIN</div>
      <a href="/lecturer/dashboard.html" class="nav-link-item ${currentPage==='dashboard.html'?'active':''}"><i class="bi bi-house-fill"></i><span>Dashboard</span></a>
      <a href="/profile.html" class="nav-link-item ${currentPage==='profile.html'?'active':''}"><i class="bi bi-person-circle"></i><span>Profile</span></a>
      <div class="nav-sec">ATTENDANCE</div>
      <a href="/lecturer/classes.html" class="nav-link-item ${currentPage==='classes.html'?'active':''}"><i class="bi bi-journal-bookmark"></i><span>Courses & Sessions</span></a>
      <a href="/lecturer/students.html" class="nav-link-item ${currentPage==='students.html'?'active':''}"><i class="bi bi-people"></i><span>My Students</span></a>
      <div class="nav-sec">ANALYTICS</div>
      <a href="/lecturer/analytics.html" class="nav-link-item ${currentPage==='analytics.html'?'active':''}"><i class="bi bi-graph-up"></i><span>Analytics Dashboard</span></a>
      <a href="/lecturer/reports.html" class="nav-link-item ${currentPage==='reports.html'?'active':''}"><i class="bi bi-bar-chart-line"></i><span>Reports</span></a>
      <a href="/lecturer/attendance-history.html" class="nav-link-item ${currentPage==='attendance-history.html'?'active':''}"><i class="bi bi-clock-history"></i><span>Attendance History</span></a>
      <a href="/lecturer/leaves.html" class="nav-link-item ${currentPage==='leaves.html'?'active':''}"><i class="bi bi-file-medical"></i><span>Medical Leaves</span></a>`;
  } else {
    navItems = `
      <div class="nav-sec">MAIN</div>
      <a href="/student/dashboard.html" class="nav-link-item ${currentPage==='dashboard.html'?'active':''}"><i class="bi bi-house-fill"></i><span>Dashboard</span></a>
      <a href="/profile.html" class="nav-link-item ${currentPage==='profile.html'?'active':''}"><i class="bi bi-person-circle"></i><span>Profile</span></a>
      <div class="nav-sec">ACADEMICS</div>
      <a href="/student/classes.html" class="nav-link-item ${currentPage==='classes.html'?'active':''}"><i class="bi bi-journal-bookmark"></i><span>My Subjects</span></a>
      <div class="nav-sec">RECORDS</div>
      <a href="/student/attendance.html" class="nav-link-item ${currentPage==='attendance.html'?'active':''}"><i class="bi bi-clipboard-check"></i><span>Attendance History</span></a>
      <a href="/student/leaves.html" class="nav-link-item ${currentPage==='leaves.html'?'active':''}"><i class="bi bi-file-medical"></i><span>Medical Leaves</span></a>`;
  }

  document.body.innerHTML = `
<div class="kv-layout">
  <!-- SIDEBAR -->
  <aside class="kv-sidebar" id="kvSidebar">
    <div class="sidebar-header">
      <a href="/index.html" class="sidebar-logo">
        <div class="logo-icon"><img src="/assets/kv-logo.png" alt="KV Logo"></div>
        <div>
          <span class="logo-name">KV Kangar</span>
          <span class="logo-sub">Smart Attendance Verification System</span>
        </div>
      </a>
      <button class="sidebar-close d-lg-none" id="sidebarClose"><i class="bi bi-x-lg"></i></button>
    </div>

    <div class="sidebar-user">
      ${user.photoURL ? `<img src="${h(user.photoURL)}" class="s-avatar img-avatar" alt="${h(user.name).charAt(0).toUpperCase()}" onerror="this.outerHTML='<div class=\\'s-avatar text-avatar\\'>'+this.alt+'</div>'">` : `<div class="s-avatar text-avatar">${h(user.name).charAt(0).toUpperCase()}</div>`}
      <div style="min-width:0">
        <div class="s-name">${h(user.name)}</div>
        <div class="s-sub">${subTitle}</div>
      </div>
    </div>

    <nav class="sidebar-nav">
      ${navItems}
    </nav>

    <div class="sidebar-foot">
      <a href="#" class="nav-link-item logout-item" id="logoutBtn">
        <i class="bi bi-box-arrow-right"></i><span>Log Out</span>
      </a>
    </div>
  </aside>

  <!-- OVERLAY -->
  <div class="s-overlay" id="sOverlay"></div>

  <!-- MAIN -->
  <div class="kv-main">
    <header class="kv-topbar">
      <div class="tb-left">
        <button class="tb-toggle d-lg-none" id="sidebarToggle"><i class="bi bi-list"></i></button>
        <div class="tb-bc">
          <span class="bc-sys">KV Attendance</span>
          <i class="bi bi-chevron-right bc-sep"></i>
          <span class="bc-page">${h(pageTitle)}</span>
        </div>
      </div>
      <div class="tb-right">
        <div class="tb-time" id="kvClock"></div>
        <div class="tb-tz"><span class="s-dot"></span><span>Asia/Kuala_Lumpur</span></div>
      </div>
    </header>
    <div class="kv-content animate-slide-up">
      ${contentHtml}
    </div>
    <footer class="kv-footer">
      <div class="kv-footer-inner">
        <div class="footer-brand">
          <span>Smart Attendance Verification System © ${new Date().getFullYear()} · Supabase + face-api.js</span>
        </div>
        <span>Created by <strong class="creator-name">Hamiz</strong></span>
      </div>
    </footer>
  </div>
</div>`;

  // Init sidebar toggle
  initSidebar();
  // Init clock
  initClock();
  // Init logout button
  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  // Remove the initial loading spinner INSTANTLY
  const appSpinner = document.getElementById('app');
  if (appSpinner) appSpinner.remove();

  // Move any modals to the body to prevent z-index/stacking context issues completely
  document.querySelectorAll('.modal').forEach(m => document.body.appendChild(m));
  
  // Init 3D Tilt on all cards
  setTimeout(init3DTilt, 100);
}

function initSidebar() {
  const tog = document.getElementById('sidebarToggle');
  const cls = document.getElementById('sidebarClose');
  const ovl = document.getElementById('sOverlay');
  const sb = document.getElementById('kvSidebar');
  function openSb() { sb?.classList.add('open'); ovl?.classList.add('show'); }
  function closeSb() { sb?.classList.remove('open'); ovl?.classList.remove('show'); }
  tog?.addEventListener('click', openSb);
  cls?.addEventListener('click', closeSb);
  ovl?.addEventListener('click', closeSb);
}

function init3DTilt() {
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -4;
      const rotateY = ((x - centerX) / centerX) * 4;
      
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
      card.style.transition = 'transform 0.1s ease-out';
    });
    
    card.addEventListener('mouseleave', () => {
      card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
      card.style.transition = 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    });
  });
}

function initClock() {
  const el = document.getElementById('kvClock');
  function t() {
    if (el) el.textContent = new Date().toLocaleTimeString('en-MY', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
  }
  t();
  setInterval(t, 1000);
}

function showFlash(type, msg) {
  const icons = { success:'check-circle-fill', error:'exclamation-triangle-fill', warning:'exclamation-circle-fill', info:'info-circle-fill' };
  const cls = { success:'alert-success', error:'alert-danger', warning:'alert-warning', info:'alert-info' };
  const container = document.querySelector('.kv-content');
  if (!container) return;
  const div = document.createElement('div');
  div.className = `alert ${cls[type]||'alert-info'} d-flex align-items-center gap-2 mb-3`;
  div.innerHTML = `<i class="bi bi-${icons[type]||'info-circle-fill'}"></i><span>${h(msg)}</span>
    <button type="button" class="btn-close ms-auto" onclick="this.parentElement.remove()"></button>`;
  container.prepend(div);
  setTimeout(() => div.remove(), 5000);
}

function pageHead() {
  return `<!DOCTYPE html>
<html lang="en" data-bs-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=IBM+Plex+Mono:wght@400;500&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css">
<link rel="stylesheet" href="/css/style.css?v=3">`;
}

export { renderLayout, showFlash, h, pageHead, GRACE_MINUTES };
