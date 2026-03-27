/**
 * COLLEGE MANAGEMENT SYSTEM
 * script.js — All logic, data management, and UI interactions
 * Uses localStorage as persistent storage
 */

// ============================================================
//  UTILITY: Storage Helpers
// ============================================================

/** Save data array to localStorage */
function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

/** Load data array from localStorage */
function getData(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

/** Generate next ID like STU001, FAC003, etc. */
function generateID(prefix, key) {
  const items = getData(key);
  if (items.length === 0) return prefix + '001';
  const nums = items.map(i => parseInt(i[Object.keys(i)[0]].replace(prefix, '')) || 0);
  const next = Math.max(...nums) + 1;
  return prefix + String(next).padStart(3, '0');
}

/** Format date for display */
function fmtDate(d) {
  if (!d) return '—';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Today's date as YYYY-MM-DD */
function today() {
  return new Date().toISOString().split('T')[0];
}

// ============================================================
//  UTILITY: Activity Log
// ============================================================

function logActivity(icon, text) {
  const logs = getData('cms_activity');
  logs.unshift({ icon, text, time: new Date().toLocaleString('en-IN') });
  if (logs.length > 30) logs.pop();
  saveData('cms_activity', logs);
  addNotification(text);
}

// ============================================================
//  UTILITY: Notifications
// ============================================================

function addNotification(text) {
  const notifs = getData('cms_notifs');
  notifs.unshift({ text, time: new Date().toLocaleString('en-IN') });
  if (notifs.length > 20) notifs.pop();
  saveData('cms_notifs', notifs);
  updateNotifBadge();
}

function updateNotifBadge() {
  const count = getData('cms_notifs').length;
  document.getElementById('notifCount').textContent = count;
}

function toggleNotif() {
  const panel = document.getElementById('notifPanel');
  panel.classList.toggle('hidden');
  if (!panel.classList.contains('hidden')) {
    const notifs = getData('cms_notifs');
    if (notifs.length === 0) {
      panel.innerHTML = '<div class="notif-item">No notifications</div>';
    } else {
      panel.innerHTML = notifs.map(n =>
        `<div class="notif-item">${n.text}<div class="activity-time">${n.time}</div></div>`
      ).join('');
    }
  }
}

// ============================================================
//  UTILITY: Toast
// ============================================================

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type}`;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3000);
}

// ============================================================
//  UTILITY: Validation
// ============================================================

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
  return /^\d{10}$/.test(phone.replace(/\s/g, ''));
}

// ============================================================
//  UTILITY: Grade Calculation
// ============================================================

function calcGrade(marks) {
  marks = parseInt(marks);
  if (marks >= 80) return 'A';
  if (marks >= 65) return 'B';
  if (marks >= 50) return 'C';
  return 'Fail';
}

// ============================================================
//  UTILITY: Export CSV
// ============================================================

function exportCSV(tableId, filename) {
  const table = document.getElementById(tableId);
  if (!table) return;
  const rows = table.querySelectorAll('tr');
  const csv = [];
  rows.forEach(row => {
    const cols = row.querySelectorAll('th, td');
    const rowData = [...cols].map(c => `"${c.innerText.replace(/"/g, '""').replace(/\n/g, ' ')}"`);
    // Skip "Actions" column (last)
    rowData.pop();
    csv.push(rowData.join(','));
  });
  const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${filename}_${today()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${filename}.csv successfully`, 'success');
}

// ============================================================
//  UTILITY: Table filter
// ============================================================

function filterTable(tableId, query) {
  const table = document.getElementById(tableId);
  const rows = table.querySelectorAll('tbody tr');
  const q = query.toLowerCase();
  rows.forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

// ============================================================
//  UTILITY: Column sort
// ============================================================

const sortState = {};
function sortTable(tableId, colIdx) {
  const table = document.getElementById(tableId);
  const tbody = table.querySelector('tbody');
  const rows = [...tbody.querySelectorAll('tr')];
  const key = `${tableId}-${colIdx}`;
  sortState[key] = !sortState[key]; // toggle asc/desc
  const asc = sortState[key];

  rows.sort((a, b) => {
    const aText = (a.cells[colIdx]?.innerText || '').trim().toLowerCase();
    const bText = (b.cells[colIdx]?.innerText || '').trim().toLowerCase();
    // Try numeric
    const aNum = parseFloat(aText.replace(/[₹,]/g, ''));
    const bNum = parseFloat(bText.replace(/[₹,]/g, ''));
    if (!isNaN(aNum) && !isNaN(bNum)) return asc ? aNum - bNum : bNum - aNum;
    return asc ? aText.localeCompare(bText) : bText.localeCompare(aText);
  });

  tbody.innerHTML = '';
  rows.forEach(r => tbody.appendChild(r));
}

// ============================================================
//  NAVIGATION
// ============================================================

function showSection(name) {
  // Hide all sections
  document.querySelectorAll('.section').forEach(s => {
    s.classList.remove('active');
    s.classList.add('hidden');
  });
  // Show target
  const sec = document.getElementById(`sec-${name}`);
  if (sec) { sec.classList.remove('hidden'); sec.classList.add('active'); }

  // Update nav items
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const nav = document.querySelector(`.nav-item[data-section="${name}"]`);
  if (nav) nav.classList.add('active');

  // Update page title
  const titles = {
    dashboard: 'Dashboard', students: 'Students', faculty: 'Faculty',
    courses: 'Courses', attendance: 'Attendance', exams: 'Exams / Results',
    fees: 'Fees / Payments', reports: 'Reports / Analytics', schema: 'DB Schema'
  };
  document.getElementById('pageTitle').textContent = titles[name] || name;

  // Refresh section data
  if (name === 'dashboard') refreshDashboard();
  if (name === 'students') renderStudents();
  if (name === 'faculty') renderFaculty();
  if (name === 'courses') renderCourses();
  if (name === 'attendance') { renderAttendance(); renderAttSummary('attSummary'); }
  if (name === 'exams') renderExams();
  if (name === 'fees') renderFees();
  if (name === 'reports') refreshReports();

  // Close sidebar on mobile
  if (window.innerWidth < 768) document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ============================================================
//  LOGIN / LOGOUT
// ============================================================

function doLogin() {
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value.trim();
  if (user === 'admin' && pass === 'admin123') {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    refreshDashboard();
    updateNotifBadge();
    renderCharts();
  } else {
    document.getElementById('loginError').textContent = '❌ Invalid credentials. Try admin / admin123';
  }
}

function doLogout() {
  document.getElementById('app').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPass').value = '';
}

// Enter key login
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !document.getElementById('loginScreen').classList.contains('hidden')) {
    doLogin();
  }
});

// ============================================================
//  MODAL HELPERS
// ============================================================

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

// Close modal when clicking outside
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.add('hidden');
  }
});

// ============================================================
//  SAMPLE DATA PRELOADING
// ============================================================

function preloadSampleData() {
  // Only load if empty
  if (getData('cms_faculty').length > 0) return;

  // Faculty
  const faculty = [
    { facultyId: 'FAC001', name: 'Dr. Ramesh Kumar', department: 'Computer Science', email: 'ramesh.k@college.edu', phone: '9876543210', joiningDate: '2018-07-01' },
    { facultyId: 'FAC002', name: 'Prof. Sneha Joshi', department: 'Electronics', email: 'sneha.j@college.edu', phone: '9876543211', joiningDate: '2019-08-15' },
    { facultyId: 'FAC003', name: 'Dr. Anil Sharma', department: 'Mechanical', email: 'anil.s@college.edu', phone: '9876543212', joiningDate: '2017-06-10' },
    { facultyId: 'FAC004', name: 'Prof. Meera Rao', department: 'Business', email: 'meera.r@college.edu', phone: '9876543213', joiningDate: '2020-01-05' },
  ];
  saveData('cms_faculty', faculty);

  // Courses
  const courses = [
    { courseId: 'CRS001', courseName: 'B.Tech Computer Science', duration: '4 Years', fees: 95000, facultyId: 'FAC001' },
    { courseId: 'CRS002', courseName: 'B.Tech Electronics', duration: '4 Years', fees: 90000, facultyId: 'FAC002' },
    { courseId: 'CRS003', courseName: 'B.Tech Mechanical', duration: '4 Years', fees: 85000, facultyId: 'FAC003' },
    { courseId: 'CRS004', courseName: 'BBA Management', duration: '3 Years', fees: 60000, facultyId: 'FAC004' },
    { courseId: 'CRS005', courseName: 'MCA', duration: '2 Years', fees: 75000, facultyId: 'FAC001' },
  ];
  saveData('cms_courses', courses);

  // Students
  const students = [
    { studentId: 'STU001', name: 'Aarav Singh', email: 'aarav.s@gmail.com', phone: '9123456701', address: 'Nagpur, MH', courseId: 'CRS001', admissionDate: '2023-07-15', status: 'Active' },
    { studentId: 'STU002', name: 'Priya Patel', email: 'priya.p@gmail.com', phone: '9123456702', address: 'Pune, MH', courseId: 'CRS002', admissionDate: '2023-07-15', status: 'Active' },
    { studentId: 'STU003', name: 'Ravi Mehta', email: 'ravi.m@gmail.com', phone: '9123456703', address: 'Mumbai, MH', courseId: 'CRS001', admissionDate: '2023-08-01', status: 'Active' },
    { studentId: 'STU004', name: 'Ananya Reddy', email: 'ananya.r@gmail.com', phone: '9123456704', address: 'Hyderabad, TS', courseId: 'CRS004', admissionDate: '2023-07-20', status: 'Active' },
    { studentId: 'STU005', name: 'Karan Verma', email: 'karan.v@gmail.com', phone: '9123456705', address: 'Delhi, DL', courseId: 'CRS003', admissionDate: '2023-08-10', status: 'Inactive' },
    { studentId: 'STU006', name: 'Divya Nair', email: 'divya.n@gmail.com', phone: '9123456706', address: 'Kochi, KL', courseId: 'CRS005', admissionDate: '2023-07-25', status: 'Active' },
    { studentId: 'STU007', name: 'Mohit Gupta', email: 'mohit.g@gmail.com', phone: '9123456707', address: 'Jaipur, RJ', courseId: 'CRS001', admissionDate: '2023-07-15', status: 'Active' },
    { studentId: 'STU008', name: 'Shreya Desai', email: 'shreya.d@gmail.com', phone: '9123456708', address: 'Ahmedabad, GJ', courseId: 'CRS004', admissionDate: '2023-09-01', status: 'Active' },
  ];
  saveData('cms_students', students);

  // Attendance (last 10 days)
  const attendance = [];
  let attId = 1;
  const attStudents = ['STU001','STU002','STU003','STU004','STU006','STU007','STU008'];
  const attCourseMap = { STU001:'CRS001', STU002:'CRS002', STU003:'CRS001', STU004:'CRS004', STU006:'CRS005', STU007:'CRS001', STU008:'CRS004' };

  for (let d = 0; d < 10; d++) {
    const date = new Date(); date.setDate(date.getDate() - d);
    const dateStr = date.toISOString().split('T')[0];
    attStudents.forEach(sid => {
      const rand = Math.random();
      // STU006 has bad attendance (50%)
      const present = sid === 'STU006' ? rand > 0.5 : rand > 0.2;
      attendance.push({
        attendanceId: 'ATT' + String(attId++).padStart(3, '0'),
        studentId: sid,
        courseId: attCourseMap[sid],
        date: dateStr,
        status: present ? 'Present' : 'Absent'
      });
    });
  }
  saveData('cms_attendance', attendance);

  // Exams / Results
  const results = [
    { resultId: 'RES001', studentId: 'STU001', courseId: 'CRS001', marks: 88, grade: 'A' },
    { resultId: 'RES002', studentId: 'STU002', courseId: 'CRS002', marks: 72, grade: 'B' },
    { resultId: 'RES003', studentId: 'STU003', courseId: 'CRS001', marks: 55, grade: 'C' },
    { resultId: 'RES004', studentId: 'STU004', courseId: 'CRS004', marks: 91, grade: 'A' },
    { resultId: 'RES005', studentId: 'STU007', courseId: 'CRS001', marks: 45, grade: 'Fail' },
    { resultId: 'RES006', studentId: 'STU008', courseId: 'CRS004', marks: 82, grade: 'A' },
    { resultId: 'RES007', studentId: 'STU006', courseId: 'CRS005', marks: 67, grade: 'B' },
  ];
  saveData('cms_results', results);

  // Fees / Payments
  const fees = [
    { paymentId: 'PAY001', studentId: 'STU001', amount: 47500, paymentDate: '2023-08-01', status: 'Paid' },
    { paymentId: 'PAY002', studentId: 'STU002', amount: 45000, paymentDate: '2023-08-05', status: 'Paid' },
    { paymentId: 'PAY003', studentId: 'STU003', amount: 47500, paymentDate: '2023-08-10', status: 'Paid' },
    { paymentId: 'PAY004', studentId: 'STU004', amount: 30000, paymentDate: '2023-08-12', status: 'Paid' },
    { paymentId: 'PAY005', studentId: 'STU005', amount: 42500, paymentDate: '2023-08-15', status: 'Pending' },
    { paymentId: 'PAY006', studentId: 'STU006', amount: 37500, paymentDate: '2023-08-20', status: 'Paid' },
    { paymentId: 'PAY007', studentId: 'STU007', amount: 47500, paymentDate: '2023-09-01', status: 'Pending' },
    { paymentId: 'PAY008', studentId: 'STU008', amount: 30000, paymentDate: '2023-09-10', status: 'Paid' },
  ];
  saveData('cms_fees', fees);

  // Activity log
  logActivity('🎓', 'System initialized with sample data');
  logActivity('📚', 'New admission: Aarav Singh enrolled in B.Tech CSE');
  logActivity('💳', 'Fee payment received from Priya Patel — ₹45,000');
  logActivity('📝', 'Results published for STU004 — Grade A');
}

// ============================================================
//  DASHBOARD
// ============================================================

let chartInstances = {};

function refreshDashboard() {
  const students = getData('cms_students');
  const faculty = getData('cms_faculty');
  const courses = getData('cms_courses');
  const attendance = getData('cms_attendance');
  const fees = getData('cms_fees');
  const results = getData('cms_results');

  // Stat counts
  document.getElementById('d-students').textContent = students.length;
  document.getElementById('d-faculty').textContent = faculty.length;
  document.getElementById('d-courses').textContent = courses.length;

  // Present today
  const todayDate = today();
  const todayAtt = attendance.filter(a => a.date === todayDate && a.status === 'Present');
  document.getElementById('d-present').textContent = todayAtt.length;

  // Revenue (paid fees)
  const revenue = fees.filter(f => f.status === 'Paid').reduce((s, f) => s + Number(f.amount), 0);
  document.getElementById('d-revenue').textContent = '₹' + revenue.toLocaleString('en-IN');

  // Low attendance alerts
  const lowAtt = countLowAttendanceStudents(students, attendance);
  document.getElementById('d-lowatt').textContent = lowAtt;

  // Recent activity
  const activities = getData('cms_activity');
  const actEl = document.getElementById('recentActivity');
  if (activities.length === 0) {
    actEl.innerHTML = '<div class="activity-item"><span class="activity-icon">💤</span><span class="activity-text">No recent activity</span></div>';
  } else {
    actEl.innerHTML = activities.slice(0, 8).map(a =>
      `<div class="activity-item">
        <span class="activity-icon">${a.icon}</span>
        <div>
          <div class="activity-text">${a.text}</div>
          <div class="activity-time">${a.time}</div>
        </div>
      </div>`
    ).join('');
  }

  renderCharts();
}

function countLowAttendanceStudents(students, attendance) {
  let count = 0;
  students.forEach(s => {
    const rec = attendance.filter(a => a.studentId === s.studentId);
    if (rec.length === 0) return;
    const pct = (rec.filter(a => a.status === 'Present').length / rec.length) * 100;
    if (pct < 75) count++;
  });
  return count;
}

function renderCharts() {
  const courses = getData('cms_courses');
  const students = getData('cms_students');
  const fees = getData('cms_fees');
  const results = getData('cms_results');

  const chartDefaults = {
    plugins: { legend: { labels: { color: '#8fa3be', font: { family: 'Space Grotesk' } } } },
    scales: {
      x: { ticks: { color: '#8fa3be' }, grid: { color: 'rgba(30,45,69,0.6)' } },
      y: { ticks: { color: '#8fa3be' }, grid: { color: 'rgba(30,45,69,0.6)' } }
    }
  };

  // Students per Course — Bar Chart
  const courseLabels = courses.map(c => c.courseName.split(' ').slice(0,2).join(' '));
  const courseData = courses.map(c => students.filter(s => s.courseId === c.courseId).length);
  destroyChart('courseChart');
  const ccCtx = document.getElementById('courseChart')?.getContext('2d');
  if (ccCtx) {
    chartInstances['courseChart'] = new Chart(ccCtx, {
      type: 'bar',
      data: {
        labels: courseLabels,
        datasets: [{ label: 'Students', data: courseData, backgroundColor: 'rgba(45,126,245,0.7)', borderColor: '#2d7ef5', borderWidth: 1, borderRadius: 4 }]
      },
      options: { ...chartDefaults, plugins: { ...chartDefaults.plugins, legend: { display: false } } }
    });
  }

  // Monthly Admissions — Line Chart
  const months = {};
  students.forEach(s => {
    const m = new Date(s.admissionDate).toLocaleString('default', { month: 'short', year: '2-digit' });
    months[m] = (months[m] || 0) + 1;
  });
  const mLabels = Object.keys(months);
  const mData = Object.values(months);
  destroyChart('admissionChart');
  const acCtx = document.getElementById('admissionChart')?.getContext('2d');
  if (acCtx) {
    chartInstances['admissionChart'] = new Chart(acCtx, {
      type: 'line',
      data: {
        labels: mLabels,
        datasets: [{ label: 'Admissions', data: mData, borderColor: '#0fb8b0', backgroundColor: 'rgba(15,184,176,0.15)', fill: true, tension: 0.4, pointBackgroundColor: '#0fb8b0' }]
      },
      options: chartDefaults
    });
  }

  // Fee Collection — Doughnut Chart
  const paid = fees.filter(f => f.status === 'Paid').length;
  const pending = fees.filter(f => f.status === 'Pending').length;
  destroyChart('feeChart');
  const fcCtx = document.getElementById('feeChart')?.getContext('2d');
  if (fcCtx) {
    chartInstances['feeChart'] = new Chart(fcCtx, {
      type: 'doughnut',
      data: {
        labels: ['Paid', 'Pending'],
        datasets: [{ data: [paid, pending], backgroundColor: ['rgba(34,197,94,0.8)', 'rgba(239,68,68,0.7)'], borderColor: '#101828', borderWidth: 2 }]
      },
      options: { plugins: { legend: { labels: { color: '#8fa3be' } } } }
    });
  }

  // Grade Distribution — Report Page
  const gradeChart = document.getElementById('gradeChart');
  if (gradeChart) {
    const grades = { A: 0, B: 0, C: 0, Fail: 0 };
    results.forEach(r => { if (grades[r.grade] !== undefined) grades[r.grade]++; });
    destroyChart('gradeChart');
    const gcCtx = gradeChart.getContext('2d');
    chartInstances['gradeChart'] = new Chart(gcCtx, {
      type: 'bar',
      data: {
        labels: ['Grade A', 'Grade B', 'Grade C', 'Fail'],
        datasets: [{ label: 'Students', data: Object.values(grades), backgroundColor: ['rgba(34,197,94,0.7)', 'rgba(45,126,245,0.7)', 'rgba(245,158,11,0.7)', 'rgba(239,68,68,0.7)'], borderRadius: 4 }]
      },
      options: { ...chartDefaults, plugins: { ...chartDefaults.plugins, legend: { display: false } } }
    });
  }
}

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

// ============================================================
//  STUDENTS MODULE
// ============================================================

function renderStudents() {
  const students = getData('cms_students');
  const courses = getData('cms_courses');
  const tbody = document.getElementById('studentTableBody');

  if (students.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="8">No students found. Add your first student!</td></tr>';
    return;
  }

  tbody.innerHTML = students.map(s => {
    const course = courses.find(c => c.courseId === s.courseId);
    return `<tr>
      <td>${s.studentId}</td>
      <td class="td-name">${s.name}</td>
      <td>${s.email}</td>
      <td>${s.phone}</td>
      <td>${course ? course.courseName : s.courseId}</td>
      <td>${fmtDate(s.admissionDate)}</td>
      <td><span class="badge badge-${s.status.toLowerCase()}">${s.status}</span></td>
      <td><div class="td-actions">
        <button class="btn btn-sm btn-edit" onclick="editStudent('${s.studentId}')">✏️ Edit</button>
        <button class="btn btn-sm btn-delete" onclick="deleteRecord('cms_students','studentId','${s.studentId}','Student',renderStudents)">🗑️</button>
      </div></td>
    </tr>`;
  }).join('');
}

function openAddStudentModal() {
  document.getElementById('studentModalTitle').textContent = 'Add Student';
  document.getElementById('s-edit-id').value = '';
  clearFields(['s-name','s-email','s-phone','s-address','s-date']);
  document.getElementById('s-status').value = 'Active';
  populateSelect('s-course', getData('cms_courses'), 'courseId', 'courseName');
  document.getElementById('s-date').value = today();
  openModal('addStudentModal');
}

function editStudent(id) {
  const s = getData('cms_students').find(x => x.studentId === id);
  if (!s) return;
  document.getElementById('studentModalTitle').textContent = 'Edit Student';
  document.getElementById('s-edit-id').value = id;
  document.getElementById('s-name').value = s.name;
  document.getElementById('s-email').value = s.email;
  document.getElementById('s-phone').value = s.phone;
  document.getElementById('s-address').value = s.address;
  document.getElementById('s-date').value = s.admissionDate;
  document.getElementById('s-status').value = s.status;
  populateSelect('s-course', getData('cms_courses'), 'courseId', 'courseName', s.courseId);
  openModal('addStudentModal');
}

function saveStudent() {
  const name = document.getElementById('s-name').value.trim();
  const email = document.getElementById('s-email').value.trim();
  const phone = document.getElementById('s-phone').value.trim();
  const courseId = document.getElementById('s-course').value;
  const address = document.getElementById('s-address').value.trim();
  const admissionDate = document.getElementById('s-date').value;
  const status = document.getElementById('s-status').value;
  const editId = document.getElementById('s-edit-id').value;

  if (!name || !email || !phone || !courseId || !admissionDate) return showToast('Please fill all required fields', 'error');
  if (!validateEmail(email)) return showToast('Invalid email format', 'error');
  if (!validatePhone(phone)) return showToast('Phone must be 10 digits', 'error');

  const students = getData('cms_students');

  if (editId) {
    const idx = students.findIndex(s => s.studentId === editId);
    students[idx] = { ...students[idx], name, email, phone, courseId, address, admissionDate, status };
    logActivity('✏️', `Student updated: ${name}`);
    showToast('Student updated successfully');
  } else {
    const newStudent = { studentId: generateID('STU', 'cms_students'), name, email, phone, courseId, address, admissionDate, status };
    students.push(newStudent);
    logActivity('🎓', `New admission: ${name} enrolled`);
    showToast('Student added successfully');
  }

  saveData('cms_students', students);
  closeModal('addStudentModal');
  renderStudents();
}

// Override the open button
document.querySelector('[onclick="openModal(\'addStudentModal\')"]')?.setAttribute('onclick', 'openAddStudentModal()');

// ============================================================
//  FACULTY MODULE
// ============================================================

function renderFaculty() {
  const faculty = getData('cms_faculty');
  const tbody = document.getElementById('facultyTableBody');

  if (faculty.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="7">No faculty found.</td></tr>';
    return;
  }

  tbody.innerHTML = faculty.map(f => `<tr>
    <td>${f.facultyId}</td>
    <td class="td-name">${f.name}</td>
    <td>${f.department}</td>
    <td>${f.email}</td>
    <td>${f.phone}</td>
    <td>${fmtDate(f.joiningDate)}</td>
    <td><div class="td-actions">
      <button class="btn btn-sm btn-edit" onclick="editFaculty('${f.facultyId}')">✏️ Edit</button>
      <button class="btn btn-sm btn-delete" onclick="deleteRecord('cms_faculty','facultyId','${f.facultyId}','Faculty member',renderFaculty)">🗑️</button>
    </div></td>
  </tr>`).join('');
}

function openAddFacultyModal() {
  document.getElementById('facultyModalTitle').textContent = 'Add Faculty';
  document.getElementById('f-edit-id').value = '';
  clearFields(['f-name','f-dept','f-email','f-phone','f-date']);
  document.getElementById('f-date').value = today();
  openModal('addFacultyModal');
}

function editFaculty(id) {
  const f = getData('cms_faculty').find(x => x.facultyId === id);
  if (!f) return;
  document.getElementById('facultyModalTitle').textContent = 'Edit Faculty';
  document.getElementById('f-edit-id').value = id;
  document.getElementById('f-name').value = f.name;
  document.getElementById('f-dept').value = f.department;
  document.getElementById('f-email').value = f.email;
  document.getElementById('f-phone').value = f.phone;
  document.getElementById('f-date').value = f.joiningDate;
  openModal('addFacultyModal');
}

function saveFaculty() {
  const name = document.getElementById('f-name').value.trim();
  const department = document.getElementById('f-dept').value.trim();
  const email = document.getElementById('f-email').value.trim();
  const phone = document.getElementById('f-phone').value.trim();
  const joiningDate = document.getElementById('f-date').value;
  const editId = document.getElementById('f-edit-id').value;

  if (!name || !department || !email || !phone || !joiningDate) return showToast('Please fill all required fields', 'error');
  if (!validateEmail(email)) return showToast('Invalid email format', 'error');
  if (!validatePhone(phone)) return showToast('Phone must be 10 digits', 'error');

  const faculty = getData('cms_faculty');

  if (editId) {
    const idx = faculty.findIndex(f => f.facultyId === editId);
    faculty[idx] = { ...faculty[idx], name, department, email, phone, joiningDate };
    logActivity('✏️', `Faculty updated: ${name}`);
    showToast('Faculty updated successfully');
  } else {
    faculty.push({ facultyId: generateID('FAC', 'cms_faculty'), name, department, email, phone, joiningDate });
    logActivity('👨‍🏫', `New faculty added: ${name}`);
    showToast('Faculty added successfully');
  }

  saveData('cms_faculty', faculty);
  closeModal('addFacultyModal');
  renderFaculty();
}

// ============================================================
//  COURSES MODULE
// ============================================================

function renderCourses() {
  const courses = getData('cms_courses');
  const faculty = getData('cms_faculty');
  const tbody = document.getElementById('courseTableBody');

  if (courses.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No courses found.</td></tr>';
    return;
  }

  tbody.innerHTML = courses.map(c => {
    const fac = faculty.find(f => f.facultyId === c.facultyId);
    return `<tr>
      <td>${c.courseId}</td>
      <td class="td-name">${c.courseName}</td>
      <td>${c.duration}</td>
      <td>₹${Number(c.fees).toLocaleString('en-IN')}</td>
      <td>${fac ? fac.name : c.facultyId}</td>
      <td><div class="td-actions">
        <button class="btn btn-sm btn-edit" onclick="editCourse('${c.courseId}')">✏️ Edit</button>
        <button class="btn btn-sm btn-delete" onclick="deleteRecord('cms_courses','courseId','${c.courseId}','Course',renderCourses)">🗑️</button>
      </div></td>
    </tr>`;
  }).join('');
}

function openAddCourseModal() {
  document.getElementById('courseModalTitle').textContent = 'Add Course';
  document.getElementById('c-edit-id').value = '';
  clearFields(['c-name','c-duration','c-fees']);
  populateSelect('c-faculty', getData('cms_faculty'), 'facultyId', 'name');
  openModal('addCourseModal');
}

function editCourse(id) {
  const c = getData('cms_courses').find(x => x.courseId === id);
  if (!c) return;
  document.getElementById('courseModalTitle').textContent = 'Edit Course';
  document.getElementById('c-edit-id').value = id;
  document.getElementById('c-name').value = c.courseName;
  document.getElementById('c-duration').value = c.duration;
  document.getElementById('c-fees').value = c.fees;
  populateSelect('c-faculty', getData('cms_faculty'), 'facultyId', 'name', c.facultyId);
  openModal('addCourseModal');
}

function saveCourse() {
  const courseName = document.getElementById('c-name').value.trim();
  const duration = document.getElementById('c-duration').value.trim();
  const fees = document.getElementById('c-fees').value;
  const facultyId = document.getElementById('c-faculty').value;
  const editId = document.getElementById('c-edit-id').value;

  if (!courseName || !duration || !fees || !facultyId) return showToast('Please fill all required fields', 'error');

  const courses = getData('cms_courses');

  if (editId) {
    const idx = courses.findIndex(c => c.courseId === editId);
    courses[idx] = { ...courses[idx], courseName, duration, fees: Number(fees), facultyId };
    logActivity('📚', `Course updated: ${courseName}`);
    showToast('Course updated successfully');
  } else {
    courses.push({ courseId: generateID('CRS', 'cms_courses'), courseName, duration, fees: Number(fees), facultyId });
    logActivity('📚', `New course added: ${courseName}`);
    showToast('Course added successfully');
  }

  saveData('cms_courses', courses);
  closeModal('addCourseModal');
  renderCourses();
}

// ============================================================
//  ATTENDANCE MODULE
// ============================================================

function renderAttendance() {
  const attendance = getData('cms_attendance');
  const students = getData('cms_students');
  const courses = getData('cms_courses');
  const tbody = document.getElementById('attTableBody');

  if (attendance.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No attendance records found.</td></tr>';
    return;
  }

  // Show most recent first
  const sorted = [...attendance].sort((a, b) => new Date(b.date) - new Date(a.date));

  tbody.innerHTML = sorted.map(a => {
    const stu = students.find(s => s.studentId === a.studentId);
    const crs = courses.find(c => c.courseId === a.courseId);
    return `<tr>
      <td>${a.attendanceId}</td>
      <td class="td-name">${stu ? stu.name : a.studentId}</td>
      <td>${crs ? crs.courseName.split(' ').slice(0,2).join(' ') : a.courseId}</td>
      <td>${fmtDate(a.date)}</td>
      <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
      <td><div class="td-actions">
        <button class="btn btn-sm btn-edit" onclick="editAttendance('${a.attendanceId}')">✏️ Edit</button>
        <button class="btn btn-sm btn-delete" onclick="deleteRecord('cms_attendance','attendanceId','${a.attendanceId}','Record',()=>{renderAttendance();renderAttSummary(\'attSummary\')})">🗑️</button>
      </div></td>
    </tr>`;
  }).join('');
}

function renderAttSummary(containerId) {
  const attendance = getData('cms_attendance');
  const students = getData('cms_students');
  const container = document.getElementById(containerId);
  if (!container) return;

  if (students.length === 0) { container.innerHTML = '<p style="color:var(--text-muted);padding:1rem">No students yet.</p>'; return; }

  const rows = students.map(s => {
    const recs = attendance.filter(a => a.studentId === s.studentId);
    if (recs.length === 0) return { name: s.name, pct: 0 };
    const pct = Math.round((recs.filter(a => a.status === 'Present').length / recs.length) * 100);
    return { name: s.name, pct };
  });

  container.innerHTML = rows.map(r => {
    const cls = r.pct >= 75 ? 'good' : r.pct >= 50 ? 'warn' : 'bad';
    const alert = r.pct < 75 ? '⚠️' : '';
    return `<div class="att-row">
      <div class="att-name">${r.name}</div>
      <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${r.pct}%"></div></div>
      <div class="att-pct" style="color:var(--${cls === 'good' ? 'green' : cls === 'warn' ? 'gold' : 'red'})">${r.pct}%</div>
      <div class="att-alert">${alert}</div>
    </div>`;
  }).join('');
}

function openAddAttModal() {
  document.getElementById('attModalTitle').textContent = 'Mark Attendance';
  document.getElementById('att-edit-id').value = '';
  populateSelect('att-student', getData('cms_students'), 'studentId', 'name');
  populateSelect('att-course', getData('cms_courses'), 'courseId', 'courseName');
  document.getElementById('att-date').value = today();
  document.getElementById('att-status').value = 'Present';
  openModal('addAttModal');
}

function editAttendance(id) {
  const a = getData('cms_attendance').find(x => x.attendanceId === id);
  if (!a) return;
  document.getElementById('attModalTitle').textContent = 'Edit Attendance';
  document.getElementById('att-edit-id').value = id;
  populateSelect('att-student', getData('cms_students'), 'studentId', 'name', a.studentId);
  populateSelect('att-course', getData('cms_courses'), 'courseId', 'courseName', a.courseId);
  document.getElementById('att-date').value = a.date;
  document.getElementById('att-status').value = a.status;
  openModal('addAttModal');
}

function saveAttendance() {
  const studentId = document.getElementById('att-student').value;
  const courseId = document.getElementById('att-course').value;
  const date = document.getElementById('att-date').value;
  const status = document.getElementById('att-status').value;
  const editId = document.getElementById('att-edit-id').value;

  if (!studentId || !courseId || !date) return showToast('Please fill all required fields', 'error');

  const att = getData('cms_attendance');

  if (editId) {
    const idx = att.findIndex(a => a.attendanceId === editId);
    att[idx] = { ...att[idx], studentId, courseId, date, status };
    showToast('Attendance updated');
  } else {
    att.push({ attendanceId: generateID('ATT', 'cms_attendance'), studentId, courseId, date, status });
    const stu = getData('cms_students').find(s => s.studentId === studentId);
    logActivity('✅', `Attendance marked: ${stu ? stu.name : studentId} — ${status}`);
    showToast('Attendance marked');
  }

  saveData('cms_attendance', att);
  closeModal('addAttModal');
  renderAttendance();
  renderAttSummary('attSummary');
}

// ============================================================
//  EXAMS / RESULTS MODULE
// ============================================================

function renderExams() {
  const results = getData('cms_results');
  const students = getData('cms_students');
  const courses = getData('cms_courses');
  const tbody = document.getElementById('examTableBody');

  if (results.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No results found.</td></tr>';
    return;
  }

  tbody.innerHTML = results.map(r => {
    const stu = students.find(s => s.studentId === r.studentId);
    const crs = courses.find(c => c.courseId === r.courseId);
    return `<tr>
      <td>${r.resultId}</td>
      <td class="td-name">${stu ? stu.name : r.studentId}</td>
      <td>${crs ? crs.courseName.split(' ').slice(0,2).join(' ') : r.courseId}</td>
      <td>${r.marks}/100</td>
      <td><span class="badge badge-${r.grade.toLowerCase()}">${r.grade}</span></td>
      <td><div class="td-actions">
        <button class="btn btn-sm btn-edit" onclick="editExam('${r.resultId}')">✏️ Edit</button>
        <button class="btn btn-sm btn-delete" onclick="deleteRecord('cms_results','resultId','${r.resultId}','Result',renderExams)">🗑️</button>
      </div></td>
    </tr>`;
  }).join('');
}

function openAddExamModal() {
  document.getElementById('examModalTitle').textContent = 'Add Result';
  document.getElementById('ex-edit-id').value = '';
  document.getElementById('ex-marks').value = '';
  populateSelect('ex-student', getData('cms_students'), 'studentId', 'name');
  populateSelect('ex-course', getData('cms_courses'), 'courseId', 'courseName');
  openModal('addExamModal');
}

function editExam(id) {
  const r = getData('cms_results').find(x => x.resultId === id);
  if (!r) return;
  document.getElementById('examModalTitle').textContent = 'Edit Result';
  document.getElementById('ex-edit-id').value = id;
  document.getElementById('ex-marks').value = r.marks;
  populateSelect('ex-student', getData('cms_students'), 'studentId', 'name', r.studentId);
  populateSelect('ex-course', getData('cms_courses'), 'courseId', 'courseName', r.courseId);
  openModal('addExamModal');
}

function saveExam() {
  const studentId = document.getElementById('ex-student').value;
  const courseId = document.getElementById('ex-course').value;
  const marks = parseInt(document.getElementById('ex-marks').value);
  const editId = document.getElementById('ex-edit-id').value;

  if (!studentId || !courseId || isNaN(marks)) return showToast('Please fill all required fields', 'error');
  if (marks < 0 || marks > 100) return showToast('Marks must be between 0 and 100', 'error');

  const grade = calcGrade(marks);
  const results = getData('cms_results');

  if (editId) {
    const idx = results.findIndex(r => r.resultId === editId);
    results[idx] = { ...results[idx], studentId, courseId, marks, grade };
    showToast('Result updated');
  } else {
    results.push({ resultId: generateID('RES', 'cms_results'), studentId, courseId, marks, grade });
    const stu = getData('cms_students').find(s => s.studentId === studentId);
    logActivity('📝', `Result published: ${stu ? stu.name : studentId} — ${marks}/100 (Grade ${grade})`);
    showToast(`Result saved — Grade ${grade}`);
  }

  saveData('cms_results', results);
  closeModal('addExamModal');
  renderExams();
}

// ============================================================
//  FEES / PAYMENTS MODULE
// ============================================================

function renderFees() {
  const fees = getData('cms_fees');
  const students = getData('cms_students');
  const tbody = document.getElementById('feeTableBody');

  if (fees.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No payment records found.</td></tr>';
    return;
  }

  tbody.innerHTML = fees.map(f => {
    const stu = students.find(s => s.studentId === f.studentId);
    return `<tr>
      <td>${f.paymentId}</td>
      <td class="td-name">${stu ? stu.name : f.studentId}</td>
      <td>₹${Number(f.amount).toLocaleString('en-IN')}</td>
      <td>${fmtDate(f.paymentDate)}</td>
      <td><span class="badge badge-${f.status.toLowerCase()}">${f.status}</span></td>
      <td><div class="td-actions">
        <button class="btn btn-sm btn-edit" onclick="editFee('${f.paymentId}')">✏️ Edit</button>
        <button class="btn btn-sm btn-delete" onclick="deleteRecord('cms_fees','paymentId','${f.paymentId}','Payment',renderFees)">🗑️</button>
      </div></td>
    </tr>`;
  }).join('');
}

function openAddFeeModal() {
  document.getElementById('feeModalTitle').textContent = 'Add Payment';
  document.getElementById('fee-edit-id').value = '';
  document.getElementById('fee-amount').value = '';
  document.getElementById('fee-date').value = today();
  document.getElementById('fee-status').value = 'Paid';
  populateSelect('fee-student', getData('cms_students'), 'studentId', 'name');
  openModal('addFeeModal');
}

function editFee(id) {
  const f = getData('cms_fees').find(x => x.paymentId === id);
  if (!f) return;
  document.getElementById('feeModalTitle').textContent = 'Edit Payment';
  document.getElementById('fee-edit-id').value = id;
  document.getElementById('fee-amount').value = f.amount;
  document.getElementById('fee-date').value = f.paymentDate;
  document.getElementById('fee-status').value = f.status;
  populateSelect('fee-student', getData('cms_students'), 'studentId', 'name', f.studentId);
  openModal('addFeeModal');
}

function saveFee() {
  const studentId = document.getElementById('fee-student').value;
  const amount = document.getElementById('fee-amount').value;
  const paymentDate = document.getElementById('fee-date').value;
  const status = document.getElementById('fee-status').value;
  const editId = document.getElementById('fee-edit-id').value;

  if (!studentId || !amount || !paymentDate) return showToast('Please fill all required fields', 'error');
  if (Number(amount) <= 0) return showToast('Amount must be positive', 'error');

  const fees = getData('cms_fees');

  if (editId) {
    const idx = fees.findIndex(f => f.paymentId === editId);
    fees[idx] = { ...fees[idx], studentId, amount: Number(amount), paymentDate, status };
    showToast('Payment updated');
  } else {
    fees.push({ paymentId: generateID('PAY', 'cms_fees'), studentId, amount: Number(amount), paymentDate, status });
    const stu = getData('cms_students').find(s => s.studentId === studentId);
    logActivity('💳', `Fee ${status}: ${stu ? stu.name : studentId} — ₹${Number(amount).toLocaleString('en-IN')}`);
    showToast('Payment recorded');
  }

  saveData('cms_fees', fees);
  closeModal('addFeeModal');
  renderFees();
}

// ============================================================
//  REPORTS MODULE
// ============================================================

function refreshReports() {
  const students = getData('cms_students');
  const fees = getData('cms_fees');
  const attendance = getData('cms_attendance');
  const results = getData('cms_results');

  // Total revenue
  const revenue = fees.filter(f => f.status === 'Paid').reduce((s, f) => s + Number(f.amount), 0);
  document.getElementById('r-revenue').textContent = '₹' + revenue.toLocaleString('en-IN');
  document.getElementById('r-students').textContent = students.length;

  // Avg attendance
  let totalPct = 0; let count = 0;
  students.forEach(s => {
    const recs = attendance.filter(a => a.studentId === s.studentId);
    if (recs.length > 0) {
      totalPct += (recs.filter(a => a.status === 'Present').length / recs.length) * 100;
      count++;
    }
  });
  const avgAtt = count > 0 ? Math.round(totalPct / count) : 0;
  document.getElementById('r-avgatt').textContent = avgAtt + '%';

  // Top student by marks
  const top = [...results].sort((a, b) => b.marks - a.marks)[0];
  if (top) {
    const stu = students.find(s => s.studentId === top.studentId);
    document.getElementById('r-topstu').textContent = stu ? stu.name.split(' ')[0] : '—';
  }

  // Top students list
  const ranked = [...results].sort((a, b) => b.marks - a.marks).slice(0, 5);
  const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
  const topEl = document.getElementById('topStudents');
  const courses = getData('cms_courses');
  topEl.innerHTML = ranked.map((r, i) => {
    const stu = students.find(s => s.studentId === r.studentId);
    const crs = courses.find(c => c.courseId === r.courseId);
    return `<div class="top-item">
      <div class="top-rank">${medals[i]}</div>
      <div class="top-info">
        <div class="top-name">${stu ? stu.name : r.studentId}</div>
        <div class="top-course">${crs ? crs.courseName.split(' ').slice(0,2).join(' ') : r.courseId}</div>
      </div>
      <div class="top-marks">${r.marks}</div>
    </div>`;
  }).join('') || '<div style="padding:1rem;color:var(--text-muted)">No results yet.</div>';

  // Attendance summary
  renderAttSummary('reportAttSummary');

  // Grade chart (render after DOM is ready)
  setTimeout(() => renderCharts(), 50);
}

// ============================================================
//  GENERIC DELETE
// ============================================================

function deleteRecord(storageKey, idField, idValue, label, refreshFn) {
  if (!confirm(`Delete this ${label}? This action cannot be undone.`)) return;
  const data = getData(storageKey).filter(item => item[idField] !== idValue);
  saveData(storageKey, data);
  logActivity('🗑️', `${label} deleted (ID: ${idValue})`);
  showToast(`${label} deleted`, 'info');
  if (typeof refreshFn === 'function') refreshFn();
}

// ============================================================
//  HELPER: Populate select dropdown
// ============================================================

function populateSelect(selectId, items, valueField, labelField, selectedValue = '') {
  const sel = document.getElementById(selectId);
  sel.innerHTML = '<option value="">-- Select --</option>' + items.map(item =>
    `<option value="${item[valueField]}" ${item[valueField] === selectedValue ? 'selected' : ''}>${item[labelField]}</option>`
  ).join('');
}

function clearFields(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

// ============================================================
//  BUTTON onclick overrides — wire modal open buttons correctly
// ============================================================

// We patch the HTML onclick at runtime for buttons
// that need pre-population (selects, defaults)
function patchButtons() {
  const patches = {
    'addStudentModal': 'openAddStudentModal()',
    'addFacultyModal': 'openAddFacultyModal()',
    'addCourseModal': 'openAddCourseModal()',
    'addAttModal': 'openAddAttModal()',
    'addExamModal': 'openAddExamModal()',
    'addFeeModal': 'openAddFeeModal()',
  };

  document.querySelectorAll('[onclick]').forEach(el => {
    const oc = el.getAttribute('onclick');
    for (const [modal, fn] of Object.entries(patches)) {
      if (oc === `openModal('${modal}')`) {
        el.setAttribute('onclick', fn);
      }
    }
  });
}

// ============================================================
//  INIT
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  preloadSampleData();
  patchButtons();
  updateNotifBadge();
  // Auto-show dashboard
  refreshDashboard();
});
