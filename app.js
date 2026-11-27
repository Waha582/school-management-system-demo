(() => {
  "use strict";

  const STORE_KEY = "smms-client-demo-v1";
  const today = new Date();
  const isoToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const firstNames = ["Ayaan", "Aiza", "Ali", "Amna", "Arham", "Areeba", "Daniyal", "Esha", "Hamza", "Hania", "Ibrahim", "Inaya", "Musa", "Maham", "Rayyan", "Sana", "Saad", "Zoya", "Taha", "Maira"];
  const lastNames = ["Ahmed", "Khan", "Malik", "Hussain", "Sheikh", "Iqbal", "Raza", "Siddiqui", "Ali", "Farooq", "Chaudhry", "Nawaz"];
  const subjects = ["English", "Mathematics", "Science", "Urdu", "Computer Studies", "Social Studies"];
  const grades = Array.from({ length: 10 }, (_, i) => `Grade ${i + 1}`);
  const sections = ["A", "B", "C", "D", "E"];
  const roles = {
    owner: { label: "Owner / Group", name: "Group Owner", initials: "GO", nav: ["dashboard", "reports", "finance", "security", "announcements"] },
    principal: { label: "Principal", name: "School Principal", initials: "SP", nav: ["dashboard", "students", "academics", "attendance", "timetable", "exams", "promotions", "finance", "staff", "reports", "announcements", "security"] },
    teacher: { label: "Teacher", name: "Ayesha Khan · Teacher", initials: "AK", nav: ["dashboard", "attendance", "timetable", "exams", "announcements"] },
    parent: { label: "Parent", name: "Ahmed Raza · Parent", initials: "AR", nav: ["dashboard", "timetable", "attendance", "results", "finance", "announcements", "meetings"] },
    student: { label: "Student", name: "Ayesha Khan · Student", initials: "AK", nav: ["dashboard", "timetable", "attendance", "results", "announcements"] }
  };
  const navItems = [
    ["dashboard", "⌂", "Dashboard"], ["students", "♙", "Students & admissions"],
    ["academics", "▦", "Academic structure"], ["attendance", "✓", "Attendance"],
    ["timetable", "▤", "Timetable"], ["exams", "▣", "Exams & marks"],
    ["results", "◈", "Results & DMC"], ["promotions", "⇧", "Promotions"],
    ["finance", "¤", "Fees & finance"], ["staff", "♟", "Staff & payroll"],
    ["reports", "▥", "Reports & analytics"], ["announcements", "♧", "Announcements"],
    ["meetings", "▣", "Parent meetings"], ["security", "⛨", "Security & audit"]
  ];

  function makeStudents() {
    const list = [];
    for (let grade = 1; grade <= 10; grade++) {
      for (const section of sections) {
        for (let index = 0; index < 60; index++) {
          const n = list.length;
          const first = firstNames[(grade * 3 + index) % firstNames.length];
          const last = lastNames[(grade + index * 2) % lastNames.length];
          list.push({
            id: `STU-${String(n + 1).padStart(4, "0")}`,
            name: `${first} ${last}`,
            grade: `Grade ${grade}`,
            section,
            roll: `${String(grade).padStart(2, "0")}${section}${String(index + 1).padStart(3, "0")}`,
            admission: `ADM-2025-${String(n + 1).padStart(4, "0")}`,
            guardian: `${last} ${first}`,
            status: "Active",
            fee: index % 8 === 0 ? "Due" : "Paid",
            attendance: 90 + ((n * 7) % 11),
            email: `${first.toLowerCase()}.${last.toLowerCase()}@example.test`
          });
        }
      }
    }
    return list;
  }

  function makeStaff() {
    return Array.from({ length: 50 }, (_, i) => ({
      id: `EMP-${String(i + 1).padStart(3, "0")}`,
      name: `${firstNames[(i + 6) % firstNames.length]} ${lastNames[(i * 3 + 2) % lastNames.length]}`,
      role: i < 38 ? "Teacher" : ["Principal", "Accountant", "Admin Officer", "Librarian", "Support Staff"][i - 38],
      assigned: `Grade ${(i % 10) + 1} · ${sections[i % 5]}`,
      salary: 45000 + (i % 9) * 5000,
      status: "Active"
    }));
  }

  function initialState() {
    return {
      attendance: {},
      payments: [],
      announcements: [
        { title: "Parent-teacher meeting", text: "Meeting slots for this term are now open. Please request a time with your child's class teacher.", date: isoToday, audience: "Parents" },
        { title: "School assembly", text: "Students should arrive by 7:45 AM for the weekly assembly.", date: isoToday, audience: "Students & staff" },
        { title: "Term examination schedule", text: "The examination timetable is available in the Exams section.", date: isoToday, audience: "All" }
      ],
      meetings: [],
      expenses: [],
      audit: [{ at: new Date().toLocaleString(), user: "System", action: "Demo data initialized" }],
      newStudents: [],
      newStaff: [],
      customSubjects: [],
      classConfig: {},
      timetable: {},
      examConfig: { title: "Term 1 Examination", term: "Aug–Dec 2025", maxMarks: 100 },
      promotions: {},
      payrollProcessed: false,
      marks: {},
      settings: { passingPercent: 40, schoolYear: "2025–2026", term1: "Aug–Dec 2025", term2: "Jan–May 2026" }
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      return saved && typeof saved === "object" ? { ...initialState(), ...saved } : initialState();
    } catch (error) {
      return initialState();
    }
  }

  let state = loadState();
  const students = makeStudents();
  const staff = makeStaff();
  let role = "principal";
  let route = "dashboard";
  let toastTimer;
  let studentSearch = "";
  let studentGrade = "All grades";
  let attendanceGrade = "Grade 6";
  let attendanceSection = "A";
  let attendanceDate = isoToday;
  let examGrade = "Grade 6";
  let examSubject = "Mathematics";

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const money = value => `Rs ${Number(value).toLocaleString("en-PK")}`;
  const currentRole = () => roles[role];
  const allStudents = () => [...state.newStudents, ...students].map(student => ({
    ...student,
    ...(state.promotions[student.id] || {})
  }));
  const allStaff = () => [...(state.newStaff || []), ...staff];
  const allSubjects = () => [...subjects, ...(state.customSubjects || [])];

  function persist(action = "") {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      if (action) {
        state.audit.unshift({ at: new Date().toLocaleString(), user: currentRole().name, action });
        state.audit = state.audit.slice(0, 100);
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
      }
      return true;
    } catch (error) {
      notify("Browser storage is full or unavailable. Export a backup and clear space.");
      return false;
    }
  }

  function notify(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function portalName() {
    return role === "parent" ? "Parent portal" : role === "student" ? "Student portal" : `${currentRole().label} portal`;
  }

  function statusClass(status) {
    return ({ Paid: "green", Active: "green", Present: "green", Promoted: "green", Absent: "red", Due: "red", Late: "amber", Pending: "amber", "Needs review": "amber" })[status] || "blue";
  }

  function pill(text) {
    return `<span class="pill ${statusClass(text)}">${esc(text)}</span>`;
  }

  function selectOptions(items, selected) {
    return items.map(item => `<option ${item === selected ? "selected" : ""} value="${esc(item)}">${esc(item)}</option>`).join("");
  }

  function navMarkup() {
    const allowed = new Set(currentRole().nav);
    const items = navItems.filter(([key]) => allowed.has(key));
    const links = items.map(([key, icon, label]) =>
      `<a class="nav-link ${route === key ? "active" : ""}" href="#${key}" data-route="${key}"><span class="nav-icon">${icon}</span><span>${label}</span></a>`
    ).join("");
    const mobile = items.slice(0, 5).map(([key, icon, label]) =>
      `<a class="${route === key ? "active" : ""}" href="#${key}" data-route="${key}"><span>${icon}</span>${label.split(" ")[0]}</a>`
    ).join("");
    $("#navigation").innerHTML = `<div class="nav-caption">${esc(portalName())}</div><div class="nav-list">${links}</div><div class="mobile-nav">${mobile}</div>`;
  }

  function setRole(nextRole) {
    role = nextRole;
    if (!currentRole().nav.includes(route)) route = "dashboard";
    $("#user-avatar").textContent = currentRole().initials;
    $("#user-label").innerHTML = `${esc(currentRole().name)}<small>${esc(currentRole().label)} portal</small>`;
    navMarkup();
    render();
  }

  function pageHeader(title, subtitle, actions = "") {
    return `<div class="page-head"><div><h1>${title}</h1><p class="subhead">${subtitle}</p></div><div class="head-actions">${actions}</div></div>`;
  }

  function statCard(label, value, note, icon, tone = "") {
    return `<article class="card stat ${tone}"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></article>`;
  }

  function panel(title, body, extra = "") {
    return `<section class="card"><div class="card-title"><h2>${title}</h2>${extra}</div>${body}</section>`;
  }

  function table(headers, rows, empty = "No records to show.") {
    return `<div class="table-wrap"><table><thead><tr>${headers.map(header => `<th>${header}</th>`).join("")}</tr></thead><tbody>${rows || `<tr><td colspan="${headers.length}"><div class="empty">${empty}</div></td></tr>`}</tbody></table></div>`;
  }

  function studentRows(list, includeActions = false) {
    return list.map(student => `<tr>
      <td><div class="person"><span class="person-avatar">${esc(student.name.split(" ").map(part => part[0]).slice(0, 2).join(""))}</span><strong>${esc(student.name)}</strong></div></td>
      <td>${esc(student.admission)}</td><td>${esc(student.grade)}-${esc(student.section)}</td><td>${esc(student.roll)}</td>
      <td>${pill(student.status)}</td><td>${includeActions ? `<button class="button small" data-action="view-student" data-id="${esc(student.id)}">Profile</button>` : `${student.attendance ?? 96}%`}</td>
    </tr>`).join("");
  }

  function dashboard() {
    const activeStudents = allStudents().filter(student => student.status === "Active").length;
    const paidCount = allStudents().filter(student => student.fee === "Paid").length;
    const dueCount = allStudents().length - paidCount;
    const attendanceKey = `${attendanceDate}:${attendanceGrade}:${attendanceSection}`;
    const marked = state.attendance[attendanceKey] || {};
    const present = Object.values(marked).filter(value => value === "Present" || value === "Late").length;
    const attendancePct = Math.round(present / 60 * 100);
    const cards = role === "parent" || role === "student"
      ? [
          statCard("Attendance this term", "96%", "Above school target", "✓", "good"),
          statCard("Latest result", "A−", "Term 1 · 88%", "◈", "good"),
          statCard("Fee status", "Paid", "No outstanding dues", "¤", "good"),
          statCard("Next class", "09:00", "Mathematics · Room 204", "▤")
        ].join("")
      : [
          statCard("Total students", activeStudents.toLocaleString(), "Across 50 sections", "♙"),
          statCard("Today's attendance", `${attendancePct}%`, `${present} of 60 in Grade 6-A`, "✓", "good"),
          statCard("Fee dues", dueCount.toLocaleString(), "Students with pending fee", "¤", "warn"),
          statCard("Active staff", allStaff().length, "Teachers and school staff", "♟")
        ].join("");
    const recent = state.audit.slice(0, 5).map(item => `<div class="list-row"><strong>${esc(item.action)}</strong><span>${esc(item.at)}</span></div>`).join("");
    const announcementRows = state.announcements.slice(0, 3).map(item => `<article class="announcement"><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p><small>${esc(item.audience)} · ${esc(item.date)}</small></article>`).join("");
    return `${pageHeader(`Good day, ${esc(currentRole().name.split(" · ")[0])}`, "Here is your school overview for today.", `<button class="button primary" data-route="attendance">Take attendance</button>`)}
      <div class="grid stats">${cards}</div>
      <div class="grid two">
        ${panel("School activity", `<div class="card-content"><div class="list-row"><strong>Students enrolled</strong><span>3,000 active records</span></div><div class="list-row"><strong>Attendance</strong><span>${attendancePct}% marked in Grade 6-A</span></div><div class="list-row"><strong>Fee collection</strong><span>${paidCount.toLocaleString()} students paid</span></div><div class="list-row"><strong>Class sections</strong><span>10 grades · 5 sections each</span></div><div class="role-note">Dashboard changes according to the selected portal.</div></div>`)}
        ${panel("Recent announcements", `<div class="card-content">${announcementRows}</div>`, `<button class="button small" data-route="announcements">View all</button>`)}
        ${panel("Recent activity", `<div class="card-content">${recent || '<div class="empty">No activity yet.</div>'}</div>`, `<span class="pill blue">Audit logged</span>`)}
        ${panel("Quick access", `<div class="card-content button-row"><button class="button" data-route="students">Student records</button><button class="button" data-route="exams">Marks & results</button><button class="button" data-route="finance">Fee management</button><button class="button" data-route="reports">Reports</button></div>`)}
      </div>`;
  }

  function studentsPage() {
    const list = allStudents().filter(student =>
      (studentGrade === "All grades" || student.grade === studentGrade) &&
      `${student.name} ${student.admission} ${student.roll}`.toLowerCase().includes(studentSearch.toLowerCase())
    ).slice(0, 80);
    const rows = studentRows(list, true);
    const toolbar = `<div class="toolbar"><input class="field search" id="student-search" placeholder="Search name, admission no." value="${esc(studentSearch)}"><select class="select" id="student-grade">${selectOptions(["All grades", ...grades], studentGrade)}</select><button class="button primary" data-action="add-student">＋ Add student</button><button class="button" data-action="export-students">Export list</button></div>`;
    return `${pageHeader("Students & admissions", "Manage admissions, digital student profiles and enrollment lifecycle.", `<button class="button primary" data-action="add-student">＋ New admission</button>`)}
      <div class="grid stats">${statCard("Enrolled students", "3,000", "Across 10 grades", "♙")}${statCard("New admissions", state.newStudents.length, "Added in this demo", "＋", "good")}${statCard("Active records", "2,976", "24 inactive / transferred", "▣")}${statCard("Sections", "50", "60 seats per section", "▦")}</div>
      <section class="card">${toolbar}${table(["Student", "Admission no.", "Class", "Roll no.", "Status", "Profile"], rows, "No matching students.")}<div class="table-foot"><span>Showing ${list.length} records (demo dataset: 3,000)</span><span>Search and grade filters apply</span></div></section>`;
  }

  function academicsPage() {
    const classRows = grades.map((grade, i) => {
      const config = state.classConfig[grade] || {};
      const assigned = config.subjects || allSubjects().slice(i < 5 ? 0 : 1, i < 5 ? 5 : 6);
      return `<tr><td><strong>${grade}</strong></td><td>${sections.map(section => pill(section)).join(" ")}</td><td>${assigned.map(esc).join(", ")}</td><td>${esc(config.track || (i % 2 ? "Science" : "General"))}</td><td><button class="button small" data-action="edit-class" data-grade="${esc(grade)}">Configure</button></td></tr>`;
    }).join("");
    return `${pageHeader("Academic structure", "Configure grades, sections, subjects, school year and enrollment groups.", `<button class="button primary" data-action="add-subject">＋ Add subject</button>`)}
      <div class="banner"><span>▦</span><div><strong>Current academic year: 2025–2026</strong><br>One campus · 10 grades · 50 sections · 3,000 demo student seats.</div></div>
      <div class="grid two" style="margin-top:14px">
        ${panel("Grades, sections & subjects", table(["Grade", "Sections", "Subjects", "Track", "Actions"], classRows))}
        ${panel("Subject catalogue", `<div class="card-content">${allSubjects().map((subject, i) => `<div class="list-row"><strong>${esc(subject)}</strong><span>${i < 3 ? "Core subject" : "Required"}</span></div>`).join("")}</div>`, `<button class="button small" data-action="add-subject">＋ Add</button>`)}
        ${panel("Academic year settings", `<div class="card-content"><div class="list-row"><strong>School year</strong><span>${esc(state.settings.schoolYear)}</span></div><div class="list-row"><strong>Term 1</strong><span>${esc(state.settings.term1)}</span></div><div class="list-row"><strong>Term 2</strong><span>${esc(state.settings.term2)}</span></div><div class="list-row"><strong>Passing mark</strong><span>${state.settings.passingPercent}%</span></div><button class="button" data-action="settings">Edit academic settings</button></div>`)}
        ${panel("Enrollment lifecycle", `<div class="card-content"><div class="list-row"><strong>Admission</strong><span>${pill("Active")}</span></div><div class="list-row"><strong>Current enrollment</strong><span>Class and section assigned</span></div><div class="list-row"><strong>Annual promotion</strong><span>Promotions module</span></div><div class="list-row"><strong>Graduation / transfer</strong><span>Student status updated</span></div></div>`)}
      </div>`;
  }

  function getClassStudents(grade = attendanceGrade, section = attendanceSection) {
    return allStudents().filter(student => student.grade === grade && student.section === section).slice(0, 60);
  }

  function attendanceStatus(studentId) {
    return (state.attendance[`${attendanceDate}:${attendanceGrade}:${attendanceSection}`] || {})[studentId] || "Pending";
  }

  function attendancePage() {
    const classStudents = getClassStudents();
    const counts = { Present: 0, Absent: 0, Late: 0, Pending: 0 };
    classStudents.forEach(student => counts[attendanceStatus(student.id)]++);
    const rows = classStudents.map(student => {
      const status = attendanceStatus(student.id);
      return `<tr><td><div class="person"><span class="person-avatar">${esc(student.name.split(" ").map(part => part[0]).join(""))}</span><strong>${esc(student.name)}</strong></div></td>
        <td>${esc(student.roll)}</td><td>${pill(status)}</td>
        <td><div class="mark-group">${["Present", "Absent", "Late"].map((item, i) => `<button class="mark ${status === item ? `selected ${item.toLowerCase()}` : ""}" data-action="attendance-mark" data-id="${esc(student.id)}" data-status="${item}" title="Mark ${item}">${["P", "A", "L"][i]}</button>`).join("")}</div></td></tr>`;
    }).join("");
    const toolbar = `<div class="toolbar"><select class="select" id="attendance-grade">${selectOptions(grades, attendanceGrade)}</select><select class="select" id="attendance-section">${selectOptions(sections, attendanceSection)}</select><input class="field" id="attendance-date" type="date" value="${esc(attendanceDate)}"><button class="button primary" data-action="mark-all">✓ Mark all present</button><button class="button" data-action="attendance-export">Export CSV</button></div>`;
    return `${pageHeader("Attendance", "Teachers can record class attendance on their phones; changes are saved in this browser.", `<span class="pill amber">Demo · local device storage</span>`)}
      <div class="grid stats">${statCard("Present", counts.Present, "Selected class", "✓", "good")}${statCard("Absent", counts.Absent, "Selected class", "!", "bad")}${statCard("Late", counts.Late, "Selected class", "◷", "warn")}${statCard("Not marked", counts.Pending, "Selected class", "…")}</div>
      <section class="card">${toolbar}${table(["Student", "Roll no.", "Status", "Mark"], rows, "No enrolled students in this section.")}<div class="table-foot"><span>${classStudents.length} students · ${attendanceGrade} ${attendanceSection}</span><span>Saved on this device only</span></div></section>`;
  }

  function timetablePage() {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const periods = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00"];
    const timetableRows = days.map((day, dayIndex) => `<tr><td><strong>${day}</strong></td>${periods.map((time, i) => {
      const classKey = role === "teacher" ? "Grade 6-A" : "Grade 8-A";
      const slot = state.timetable[`${classKey}:${day}:${time}`];
      const subject = slot?.subject || allSubjects()[(dayIndex * 2 + i) % allSubjects().length];
      return `<td><strong>${esc(subject)}</strong><br><span style="color:#8a95a8;font-size:8px">${time} · Room ${esc(slot?.room || 101 + (i % 6))}</span></td>`;
    }).join("")}</tr>`).join("");
    const isFamily = role === "parent" || role === "student";
    return `${pageHeader("Weekly timetable", isFamily ? "View your weekly class schedule and room assignments." : "Manage weekly teacher, class, subject and room schedules.", !isFamily ? `<button class="button primary" data-action="edit-timetable">Edit timetable</button>` : "")}
      <div class="grid stats">${statCard("Class", role === "teacher" ? "Grade 6-A" : "Grade 8-A", "Current enrollment", "▦")}${statCard("Periods / day", "6", "Monday to Friday", "◷")}${statCard("Subjects", "6", "Core curriculum", "▤")}${statCard("Room changes", "0", "No conflicts in demo", "✓", "good")}</div>
      ${panel("Week schedule", `<div class="table-wrap"><table class="timetable"><thead><tr><th>Day</th>${periods.map(time => `<th>${time}</th>`).join("")}</tr></thead><tbody>${timetableRows}</tbody></table></div><div class="table-foot"><span>Academic year 2025–2026</span><span>Sample timetable</span></div>`)}
      <p class="role-note">Teacher portal shows assigned classes; parent and student portals show the learner schedule.</p>`;
  }

  function examPage() {
    const list = getClassStudents(examGrade, "A");
    const marksKey = `${examGrade}:${examSubject}`;
    const savedMarks = state.marks[marksKey] || {};
    const rows = list.slice(0, 20).map((student, i) => {
      const value = savedMarks[student.id] ?? (72 + (i * 7) % 26);
      const grade = value >= 90 ? "A+" : value >= 80 ? "A" : value >= 70 ? "B" : value >= 60 ? "C" : value >= 40 ? "D" : "F";
      return `<tr><td>${i + 1}</td><td><strong>${esc(student.name)}</strong></td><td>${esc(student.roll)}</td><td>100</td><td><input class="field mark-input" data-student="${esc(student.id)}" type="number" min="0" max="100" value="${value}" style="width:64px"></td><td>${pill(grade)}</td></tr>`;
    }).join("");
    return `${pageHeader("Exams & marks", "Set up terms, enter marks and automatically calculate grades and class results.", `<button class="button primary" data-action="save-marks">Save marks</button>`)}
      <div class="toolbar card" style="margin-bottom:13px"><select class="select" id="exam-grade">${selectOptions(grades, examGrade)}</select><select class="select" id="exam-subject">${selectOptions(allSubjects(), examSubject)}</select><span class="pill blue">${esc(state.examConfig?.title || "Term 1 Examination")}</span><button class="button" data-action="exam-setup">⚙ Exam setup</button></div>
      <div class="grid stats">${statCard("Exam", esc(state.examConfig?.title || "Term 1"), esc(state.examConfig?.term || "Aug–Dec 2025"), "▣")}${statCard("Subject", esc(examSubject), `Maximum marks: ${state.examConfig?.maxMarks || 100}`, "▤")}${statCard("Passing mark", `${state.settings.passingPercent}%`, "Set in academic settings", "✓", "good")}${statCard("Entered", `${Object.keys(savedMarks).length || 20}/60`, "Students in class", "✎")}</div>
      <section class="card">${table(["#", "Student", "Roll no.", "Max", "Marks", "Grade"], rows)}<div class="table-foot"><span>Showing first 20 of 60 students</span><button class="button small" data-route="results">Preview class results</button></div></section>
      <p class="role-note">Marks are validated between 0 and 100. Save to calculate grades and update result reports.</p>`;
  }

  function resultsPage() {
    const student = allStudents().find(item => item.grade === "Grade 8" && item.section === "A") || allStudents()[0];
    const scoreRows = allSubjects().map((subject, i) => {
      const mark = 92 - i * 4;
      const grade = mark >= 90 ? "A+" : mark >= 80 ? "A" : "B";
      return `<tr><td><strong>${subject}</strong></td><td>100</td><td>${mark}</td><td>${pill(grade)}</td></tr>`;
    }).join("");
    const percent = 80;
    return `${pageHeader("Results & student DMC", "Review calculated totals, class rankings, grade distribution and report cards.", `<button class="button" data-action="export-results">Export results</button><button class="button primary" data-action="print-dmc">Print DMC</button>`)}
      <div class="grid stats">${statCard("Student", esc(student.name), `${student.grade}-${student.section} · Roll ${student.roll}`, "♙")}${statCard("Total marks", "480 / 600", "Term 1 examination", "▣")}${statCard("Percentage", `${percent}%`, "Overall performance", "◈", "good")}${statCard("Class position", "5th", "Among 60 students", "🏆", "good")}</div>
      <div class="grid two">${panel("Student DMC / report card", table(["Subject", "Maximum", "Obtained", "Grade"], scoreRows), `<span class="pill green">Term 1</span>`)}
        ${panel("Class ranking", `<div class="card-content">${[student, ...allStudents().slice(30, 34)].map((item, i) => `<div class="list-row"><strong>${i + 1}. ${esc(item.name)}</strong><span>${[96, 93, 91, 89, 87][i]}% · ${item.grade}</span></div>`).join("")}</div>`)}
        ${panel("Grade distribution", `<div class="card-content"><div class="list-row"><strong>A / A+</strong><span>18 students</span></div><div class="list-row"><strong>B</strong><span>22 students</span></div><div class="list-row"><strong>C</strong><span>12 students</span></div><div class="list-row"><strong>D / F</strong><span>8 students</span></div></div>`)}
        ${panel("Result workflow", `<div class="card-content"><div class="list-row"><strong>1. Marks entry</strong><span>${pill("Complete")}</span></div><div class="list-row"><strong>2. Automatic calculations</strong><span>${pill("Complete")}</span></div><div class="list-row"><strong>3. Principal approval</strong><span>${pill("Pending")}</span></div><div class="list-row"><strong>4. Print & share DMC</strong><span>${pill("Ready")}</span></div></div>`)}</div>`;
  }

  function promotionsPage() {
    const list = allStudents().filter(item => item.grade === "Grade 8" && item.section === "A").slice(0, 15);
    const rows = list.map((student, i) => `<tr><td><strong>${esc(student.name)}</strong></td><td>${student.grade}-A</td><td>Grade 9-A</td><td>${i % 7 === 0 ? pill("Needs review") : pill("Promoted")}</td><td><input type="checkbox" class="promotion-check" data-id="${esc(student.id)}" ${i % 7 === 0 ? "" : "checked"}></td></tr>`).join("");
    return `${pageHeader("Student promotions", "Review annual progression, retention and graduation before applying changes.", `<button class="button primary" data-action="apply-promotions">Apply selected promotions</button>`)}
      <div class="banner warn"><span>!</span><div><strong>Review before applying.</strong><br>Promotion changes affect enrollment records and should be approved by the principal.</div></div>
      <div class="grid stats" style="margin-top:13px">${statCard("Students reviewed", "60", "Grade 8-A sample", "♙")}${statCard("Recommended", "53", "Passing requirements met", "✓", "good")}${statCard("Needs review", "7", "Attendance or marks check", "!", "warn")}${statCard("Next academic year", "2026–2027", "Proposed progression", "⇧")}</div>
      <section class="card">${table(["Student", "Current class", "Next class", "Recommendation", "Select"], rows)}<div class="table-foot"><span>Sample list · select students to promote</span><span>Promotion action is simulated</span></div></section>`;
  }

  function financePage() {
    const paid = allStudents().filter(student => student.fee === "Paid").length;
    const due = allStudents().length - paid;
    const paymentRows = state.payments.slice(0, 8).map(payment => `<tr><td>${esc(payment.date)}</td><td><strong>${esc(payment.student)}</strong></td><td>${esc(payment.kind)}</td><td>${money(payment.amount)}</td><td>${pill("Paid")}</td></tr>`).join("");
    const recentRows = paymentRows || `<tr><td>—</td><td><strong>Ayesha Khan</strong></td><td>Monthly tuition</td><td>${money(18000)}</td><td>${pill("Paid")}</td></tr><tr><td>—</td><td><strong>Ahmed Raza</strong></td><td>Monthly tuition</td><td>${money(18000)}</td><td>${pill("Paid")}</td></tr>`;
    return `${pageHeader("Fees & finance", "Manage monthly billing, dues, payment receipts, payroll and school expenses.", `<button class="button" data-action="fee-challan">Generate challan</button><button class="button primary" data-action="fee-payment">＋ Record payment</button>`)}
      <div class="grid stats">${statCard("Monthly billing", money(54000000), "3,000 students × demo fee", "¤")}${statCard("Collected", money(54000000 - due * 18000), `${paid.toLocaleString()} paid records`, "✓", "good")}${statCard("Outstanding dues", money(due * 18000), `${due.toLocaleString()} students`, "◷", "warn")}${statCard("Operational expenses", money(state.expenses.reduce((sum, item) => sum + item.amount, 0)), `${state.expenses.length} entries in demo`, "▣")}</div>
      <div class="grid two">${panel("Recent fee activity", table(["Date", "Student", "Fee type", "Amount", "Status"], recentRows))}
        ${panel("Fee tools", `<div class="card-content"><div class="list-row"><strong>Monthly fee ledger</strong><button class="button small" data-action="fee-ledger">Open ledger</button></div><div class="list-row"><strong>Bank challan (3 copies)</strong><button class="button small" data-action="fee-challan">Generate</button></div><div class="list-row"><strong>Payment receipt</strong><button class="button small" data-action="fee-receipt">Preview</button></div><div class="list-row"><strong>Outstanding dues</strong><button class="button small" data-action="fee-dues">View dues</button></div></div>`)}
        ${panel("Staff payroll", `<div class="card-content"><div class="list-row"><strong>Active staff</strong><span>${allStaff().length}</span></div><div class="list-row"><strong>Estimated monthly payroll</strong><span>${money(allStaff().reduce((sum, item) => sum + item.salary, 0))}</span></div><div class="list-row"><strong>Current payroll status</strong><span>${pill(state.payrollProcessed ? "Paid" : "Pending")}</span></div><button class="button teal" data-action="process-payroll">${state.payrollProcessed ? "Payroll processed" : "Process monthly payroll"}</button></div>`)}
        ${panel("Institutional expenses", `<div class="card-content"><div class="list-row"><strong>Utilities & internet</strong><span>${money(85000)}</span></div><div class="list-row"><strong>Maintenance</strong><span>${money(42000)}</span></div><div class="list-row"><strong>Supplies</strong><span>${money(28000)}</span></div><button class="button" data-action="add-expense">＋ Record expense</button></div>`)}</div>`;
  }

  function staffPage() {
    const staffList = allStaff();
    const rows = staffList.slice(0, 20).map(person => `<tr><td><div class="person"><span class="person-avatar">${esc(person.name.split(" ").map(part => part[0]).join(""))}</span><strong>${esc(person.name)}</strong></div></td><td>${esc(person.id)}</td><td>${esc(person.role)}</td><td>${esc(person.assigned)}</td><td>${money(person.salary)}</td><td>${pill(person.status)}</td></tr>`).join("");
    return `${pageHeader("Staff & payroll", "Manage staff records, role assignments, teaching classes and payroll.", `<button class="button" data-action="staff-export">Export staff</button><button class="button primary" data-action="add-staff">＋ Add staff</button>`)}
      <div class="grid stats">${statCard("Total staff", staffList.length, "All active employees", "♟")}${statCard("Teachers", staffList.filter(person => person.role === "Teacher").length, "Teaching assignments", "▤")}${statCard("Admin & support", staffList.filter(person => person.role !== "Teacher").length, "Operations and support", "▣")}${statCard("Payroll this month", money(staffList.reduce((sum, person) => sum + person.salary, 0)), "Estimated demo total", "¤")}</div>
      <section class="card">${table(["Staff member", "Employee ID", "Role", "Teaching assignment", "Salary", "Status"], rows)}<div class="table-foot"><span>Showing ${Math.min(20, staffList.length)} of ${staffList.length} staff</span><button class="button small" data-route="finance">Open payroll</button></div></section>`;
  }

  function reportsPage() {
    const records = [
      ["Attendance summary", "Daily and monthly attendance by class", "Attendance"],
      ["Student performance", "Marks, grades and class averages", "Academics"],
      ["Fee collection ledger", "Payments, balances and overdue fees", "Finance"],
      ["Payroll & expenses", "Salary and school operating costs", "Finance"],
      ["Admissions & enrollment", "New admissions, status and grade totals", "Students"],
      ["Promotion report", "Promoted, retained and graduating students", "Academics"]
    ];
    const rows = records.map(([name, description, area]) => `<tr><td><strong>${name}</strong><br><span style="color:#8995a8;font-size:9px">${description}</span></td><td>${area}</td><td><select class="select"><option>This academic year</option><option>This month</option><option>Custom dates</option></select></td><td><button class="button small" data-action="report-export" data-name="${esc(name)}">Download CSV</button></td></tr>`).join("");
    return `${pageHeader("Reports & analytics", "Owner and principal dashboards for financial, academic and operational insight.", `<button class="button primary" data-action="export-backup">Export full backup</button>`)}
      <div class="grid stats">${statCard("Attendance rate", "94.6%", "School average", "✓", "good")}${statCard("Academic average", "82.4%", "Term 1 results", "◈")}${statCard("Fee collection", "91.8%", "Current academic year", "¤", "good")}${statCard("Report templates", records.length, "Ready to export", "▥")}</div>
      <section class="card">${table(["Report", "Category", "Period", "Action"], rows)}<div class="table-foot"><span>Exports are generated locally in the browser.</span><span>Sample data only</span></div></section>
      <div class="grid two" style="margin-top:13px">${panel("Financial overview", `<div class="card-content"><div class="list-row"><strong>Fee income</strong><span>${money(54000000)}</span></div><div class="list-row"><strong>Payroll</strong><span>${money(allStaff().reduce((sum, item) => sum + item.salary, 0))}</span></div><div class="list-row"><strong>Expenses recorded</strong><span>${money(state.expenses.reduce((sum, item) => sum + item.amount, 0))}</span></div></div>`)}${panel("Academic performance", `<div class="card-content">${["Excellent", "Good", "Average", "Needs improvement"].map((label, i) => `<div class="list-row"><strong>${label}</strong><span>${[48, 32, 15, 5][i]}%</span></div>`).join("")}</div>`)}</div>`;
  }

  function announcementsPage() {
    const rows = state.announcements.map(item => `<article class="announcement"><h3>${esc(item.title)} <span class="pill blue">${esc(item.audience)}</span></h3><p>${esc(item.text)}</p><small>Posted ${esc(item.date)}</small></article>`).join("");
    const canPost = role !== "parent" && role !== "student";
    return `${pageHeader("Announcements", "Share school notices with staff, students and parents.", canPost ? `<button class="button primary" data-action="add-announcement">＋ New announcement</button>` : "")}
      <div class="grid two">${panel("School notices", `<div class="card-content">${rows || '<div class="empty">No announcements posted.</div>'}</div>`)}
        ${panel("Audience & delivery", `<div class="card-content"><div class="list-row"><strong>Teachers & staff</strong><span>${pill("Enabled")}</span></div><div class="list-row"><strong>Parents</strong><span>${pill("Enabled")}</span></div><div class="list-row"><strong>Students</strong><span>${pill("Enabled")}</span></div><div class="banner warn" style="margin-top:12px"><span>i</span><div>SMS, email and push notifications require internet and a messaging provider. This demo shows in-app notices only.</div></div></div>`)}</div>`;
  }

  function meetingsPage() {
    const list = state.meetings.map(item => `<tr><td><strong>${esc(item.parent)}</strong></td><td>${esc(item.student)}</td><td>${esc(item.date)}</td><td>${esc(item.time)}</td><td>${pill("Pending")}</td></tr>`).join("");
    const isParent = role === "parent";
    return `${pageHeader("Parent-teacher meetings", isParent ? "Request a meeting with your child's teacher." : "Review parent requests and coordinate meeting slots.", isParent ? `<button class="button primary" data-action="book-meeting">＋ Request a meeting</button>` : `<button class="button primary" data-action="book-meeting">＋ Add meeting slot</button>`)}
      <div class="grid stats">${statCard("Upcoming meetings", state.meetings.length, "Requests in demo", "▣")}${statCard("Available slots", "12", "This week", "◷")}${statCard("Teachers", "38", "Available for meetings", "♟")}${statCard("Meeting mode", "On campus", "In-person appointment", "⌂")}</div>
      ${panel(isParent ? "My requests" : "Meeting requests", table(["Parent", "Student", "Date", "Time", "Status"], list, "No meeting requests yet."))}
      <p class="role-note">Scheduling demo only. SMS reminders and remote video meetings need an internet connection/provider.</p>`;
  }

  function securityPage() {
    const rows = state.audit.slice(0, 15).map(item => `<tr><td>${esc(item.at)}</td><td><strong>${esc(item.user)}</strong></td><td>${esc(item.action)}</td><td>${pill("Recorded")}</td></tr>`).join("");
    return `${pageHeader("Security & audit", "Preview access roles and activity history. Demo role switching is not authentication.", `<button class="button" data-action="export-audit">Export audit log</button>`)}
      <div class="banner warn"><span>!</span><div><strong>Demo security notice.</strong><br>This browser-only prototype has no real user accounts, password controls, encryption or server authorization. Do not enter real student or financial data.</div></div>
      <div class="grid two" style="margin-top:13px">
        ${panel("Role-based access model", `<div class="card-content">${Object.entries(roles).map(([key, item]) => `<div class="list-row"><strong>${esc(item.label)}</strong><span>${item.nav.length} permitted areas · ${key === role ? pill("Previewing") : pill("Role")}</span></div>`).join("")}<div class="role-note">Production access must be enforced by the server, not just hidden in the interface.</div></div>`)}
        ${panel("Data protection checklist", `<div class="card-content"><div class="list-row"><strong>Private student records</strong><span>Server-side permissions</span></div><div class="list-row"><strong>Encrypted connections</strong><span>HTTPS for remote access</span></div><div class="list-row"><strong>Encrypted backups</strong><span>Off-device rotation</span></div><div class="list-row"><strong>Change history</strong><span>Audit trail</span></div><div class="list-row"><strong>Recovery testing</strong><span>Scheduled restore tests</span></div></div>`)}
        ${panel("Recent activity audit", table(["Time", "User", "Action", "Result"], rows, "No activity recorded."), `<span class="pill blue">Last 100</span>`)}</div>`;
  }

  function parentStudentPage(kind) {
    const own = allStudents().find(item => item.grade === "Grade 8" && item.section === "A");
    const title = kind === "parent" ? "My child" : "My student profile";
    return `${pageHeader(title, "Private family view of attendance, timetable, results and fee status.")}
      <div class="grid stats">${statCard("Student", esc(own.name), `${own.grade}-A · Roll ${own.roll}`, "♙")}${statCard("Attendance", `${own.attendance}%`, "This academic year", "✓", "good")}${statCard("Latest result", "A−", "Term 1 · 88%", "◈", "good")}${statCard("Fee status", own.fee, own.fee === "Paid" ? "No current dues" : "Please review outstanding balance", "¤", own.fee === "Paid" ? "good" : "warn")}</div>
      <div class="grid two">${panel("Student profile", `<div class="card-content"><div class="list-row"><strong>Admission no.</strong><span>${esc(own.admission)}</span></div><div class="list-row"><strong>Class & section</strong><span>${esc(own.grade)}-A</span></div><div class="list-row"><strong>Guardian</strong><span>${esc(own.guardian)}</span></div><div class="list-row"><strong>Academic year</strong><span>2025–2026</span></div></div>`)}
        ${panel("Quick links", `<div class="card-content button-row"><button class="button" data-route="timetable">My timetable</button><button class="button" data-route="attendance">Attendance</button><button class="button" data-route="results">Results / DMC</button><button class="button" data-route="finance">Fee challan</button><button class="button" data-route="meetings">Book teacher meeting</button></div>`)}</div>
      <p class="role-note">Family portal is shown as a local preview. Remote access requires a secure internet connection to the school system.</p>`;
  }

  function render() {
    const page = $("#page");
    const views = {
      dashboard, students: studentsPage, academics: academicsPage, attendance: attendancePage,
      timetable: timetablePage, exams: examPage, results: resultsPage, promotions: promotionsPage,
      finance: financePage, staff: staffPage, reports: reportsPage, announcements: announcementsPage,
      meetings: meetingsPage, security: securityPage
    };
    if (role === "parent" && route === "dashboard") page.innerHTML = parentStudentPage("parent");
    else if (role === "student" && route === "dashboard") page.innerHTML = parentStudentPage("student");
    else if ((role === "parent" || role === "student") && route === "results") page.innerHTML = resultsPage();
    else page.innerHTML = (views[route] || dashboard)();
    $("#page-breadcrumb").textContent = (navItems.find(item => item[0] === route) || ["dashboard", "", "Dashboard"])[2];
    navMarkup();
  }

  function modalForm(title, fields, submitLabel, onSubmit) {
    const dialog = $("#modal");
    dialog.innerHTML = `<form id="modal-form"><div class="modal-head"><h2>${esc(title)}</h2><button class="icon-button" type="button" data-action="close-modal" aria-label="Close">×</button></div><div class="modal-body">${fields}</div><div class="modal-foot"><button class="button" type="button" data-action="close-modal">Cancel</button><button class="button primary" type="submit">${esc(submitLabel)}</button></div></form>`;
    dialog.showModal();
    $("#modal-form").addEventListener("submit", event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget).entries());
      if (onSubmit(data)) dialog.close();
    });
  }

  function field(label, name, placeholder, type = "text", required = true) {
    return `<label class="form-field">${esc(label)}<input class="field" name="${esc(name)}" type="${type}" placeholder="${esc(placeholder)}" ${required ? "required" : ""}></label>`;
  }

  function selectField(label, name, options, selected) {
    return `<label class="form-field">${esc(label)}<select class="select" name="${esc(name)}">${options.map(option => `<option value="${esc(option)}" ${option === selected ? "selected" : ""}>${esc(option)}</option>`).join("")}</select></label>`;
  }

  function download(name, content, type = "text/plain") {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv(name, headers, rows) {
    const quote = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const content = [headers, ...rows].map(row => row.map(quote).join(",")).join("\r\n");
    download(name, content, "text/csv;charset=utf-8");
    notify("CSV exported to this device.");
  }

  function backup() {
    download(`smms-demo-backup-${isoToday}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), state }, null, 2), "application/json");
    notify("Demo backup exported. Keep backup files private.");
  }

  function runAction(action, target) {
    if (action === "add-student") {
      modalForm("New student admission", `${field("Student full name", "name", "Student name")}${field("Grade", "grade", "e.g. Grade 6")}${field("Section", "section", "e.g. A")}${field("Guardian name", "guardian", "Parent or guardian")}${field("Admission number", "admission", "ADM-2026-0001")}`, "Create record", data => {
        const student = { id: `NEW-${Date.now()}`, name: data.name.trim(), grade: data.grade.trim(), section: data.section.trim().toUpperCase(), roll: `NEW${String(state.newStudents.length + 1).padStart(3, "0")}`, admission: data.admission.trim(), guardian: data.guardian.trim(), status: "Active", fee: "Due", attendance: 100 };
        state.newStudents.unshift(student);
        if (persist(`Admitted student ${student.admission}`)) { render(); notify("Student record added to demo."); return true; }
        return false;
      });
    } else if (action === "view-student") {
      const student = allStudents().find(item => item.id === target.dataset.id);
      if (student) modalForm("Student profile", `<div class="banner"><div><strong>${esc(student.name)}</strong><br>${esc(student.admission)} · ${esc(student.grade)}-${esc(student.section)} · Roll ${esc(student.roll)}</div></div><div class="list-row"><strong>Guardian</strong><span>${esc(student.guardian)}</span></div><div class="list-row"><strong>Attendance</strong><span>${student.attendance}%</span></div><div class="list-row"><strong>Fee status</strong><span>${pill(student.fee)}</span></div>`, "Close", () => true);
    } else if (action === "attendance-mark") {
      const key = `${attendanceDate}:${attendanceGrade}:${attendanceSection}`;
      state.attendance[key] ||= {};
      state.attendance[key][target.dataset.id] = target.dataset.status;
      if (persist(`Marked ${target.dataset.status.toLowerCase()} attendance for ${attendanceGrade}-${attendanceSection}`)) render();
    } else if (action === "mark-all") {
      const key = `${attendanceDate}:${attendanceGrade}:${attendanceSection}`;
      state.attendance[key] ||= {};
      getClassStudents().forEach(student => { state.attendance[key][student.id] = "Present"; });
      if (persist(`Marked all present: ${attendanceGrade}-${attendanceSection}`)) { render(); notify("Class marked present."); }
    } else if (action === "attendance-export") {
      exportCsv(`attendance-${attendanceGrade}-${attendanceSection}-${attendanceDate}.csv`, ["Date", "Student", "Roll", "Status"], getClassStudents().map(student => [attendanceDate, student.name, student.roll, attendanceStatus(student.id)]));
    } else if (action === "save-marks") {
      const inputs = [...document.querySelectorAll(".mark-input")];
      const values = {};
      for (const input of inputs) {
        const value = Number(input.value);
        if (!Number.isFinite(value) || value < 0 || value > 100) { input.focus(); notify("Marks must be between 0 and 100."); return; }
        values[input.dataset.student] = value;
      }
      state.marks[`${examGrade}:${examSubject}`] = { ...(state.marks[`${examGrade}:${examSubject}`] || {}), ...values };
      if (persist(`Saved ${examSubject} marks for ${examGrade}`)) { render(); notify("Marks saved and grades recalculated."); }
    } else if (action === "fee-payment") {
      modalForm("Record fee payment", `${field("Student name", "student", "Search or enter student name")}${field("Amount (Rs)", "amount", "18000", "number")}${field("Fee type", "kind", "Monthly tuition")}${field("Payment date", "date", isoToday, "date")}`, "Record payment", data => {
        const amount = Number(data.amount);
        if (!Number.isFinite(amount) || amount <= 0) { notify("Enter a valid payment amount."); return false; }
        state.payments.unshift({ student: data.student.trim(), amount, kind: data.kind.trim(), date: data.date });
        if (persist(`Recorded fee payment for ${data.student.trim()}`)) { render(); notify("Payment recorded in demo ledger."); return true; }
        return false;
      });
    } else if (action === "fee-challan") {
      modalForm("Generate bank challan", `${field("Student name", "student", "Student or guardian name")}${field("Admission number", "admission", "ADM-2025-0001")}${field("Fee month", "month", "November 2026")}${field("Amount (Rs)", "amount", "18000", "number")}`, "Generate 3 copies", data => {
        const amount = Number(data.amount);
        if (!Number.isFinite(amount) || amount <= 0) { notify("Enter a valid challan amount."); return false; }
        const copies = ["Bank copy", "School copy", "Student copy"].map(copy => `<section><h1>GREEN VALLEY SCHOOL · ${copy}</h1><p>Fee challan</p><hr><p>Student: ${esc(data.student)} · Admission: ${esc(data.admission)}</p><p>Fee month: ${esc(data.month)}</p><h2>Total due: ${money(amount)}</h2><p>Generated ${isoToday}</p><br><hr></section>`).join("");
        const document = `<!doctype html><meta charset="utf-8"><title>Fee challan</title><style>body{font:16px Arial;color:#17233b}section{padding:24px;margin:12px;border:1px solid #bbb;page-break-after:always}h1{font-size:20px}@media print{section{border:0}}</style>${copies}`;
        state.challans ||= [];
        state.challans.unshift({ student: data.student.trim(), admission: data.admission.trim(), month: data.month.trim(), amount, date: isoToday });
        if (persist(`Generated fee challan for ${data.student.trim()}`)) {
          download(`challan-${data.admission.trim() || "student"}.html`, document, "text/html");
          notify("Three-copy challan downloaded. Open it to print.");
          return true;
        }
        return false;
      });
    } else if (action === "fee-receipt") {
      const payment = state.payments[0];
      if (!payment) { notify("Record a payment first to generate a receipt."); return; }
      const receipt = `<!doctype html><meta charset="utf-8"><title>Fee receipt</title><style>body{font:16px Arial;color:#17233b;margin:40px}main{max-width:620px;margin:auto;padding:28px;border:1px solid #bbb}h1{text-align:center}</style><main><h1>GREEN VALLEY SCHOOL</h1><h2>Fee payment receipt</h2><p>Receipt date: ${esc(payment.date)}</p><p>Student: ${esc(payment.student)}</p><p>Fee type: ${esc(payment.kind)}</p><h2>Amount paid: ${money(payment.amount)}</h2><p>Payment recorded in demo ledger.</p></main>`;
      download(`receipt-${payment.date}.html`, receipt, "text/html");
      notify("Payment receipt downloaded.");
    } else if (action === "fee-ledger") {
      exportCsv("fee-ledger.csv", ["Date", "Student", "Fee type", "Amount"], state.payments.map(payment => [payment.date, payment.student, payment.kind, payment.amount]));
    } else if (action === "fee-dues") {
      exportCsv("outstanding-fees.csv", ["Student", "Admission", "Class", "Guardian", "Status"], allStudents().filter(student => student.fee === "Due").map(student => [student.name, student.admission, `${student.grade}-${student.section}`, student.guardian, student.fee]));
    } else if (action === "process-payroll") {
      if (!state.payrollProcessed && window.confirm("Mark this demo month's payroll as processed?")) {
        state.payrollProcessed = true;
        if (persist("Processed monthly payroll (demo)")) { render(); notify("Payroll marked processed in demo."); }
      }
    } else if (action === "add-expense") {
      modalForm("Record school expense", `${field("Expense category", "category", "Utilities, maintenance, supplies")}${field("Amount (Rs)", "amount", "10000", "number")}${field("Date", "date", isoToday, "date")}`, "Save expense", data => {
        const amount = Number(data.amount);
        if (!Number.isFinite(amount) || amount <= 0) { notify("Enter a valid expense amount."); return false; }
        state.expenses.unshift({ category: data.category.trim(), amount, date: data.date });
        if (persist(`Recorded expense: ${data.category.trim()}`)) { render(); notify("Expense saved."); return true; }
        return false;
      });
    } else if (action === "add-announcement") {
      modalForm("New school announcement", `${field("Title", "title", "Announcement title")}<label class="form-field">Message<textarea class="textarea" name="text" required></textarea></label><label class="form-field">Audience<select class="select" name="audience"><option>All</option><option>Parents</option><option>Students</option><option>Staff</option></select></label>`, "Publish", data => {
        state.announcements.unshift({ title: data.title.trim(), text: data.text.trim(), audience: data.audience, date: isoToday });
        if (persist(`Posted announcement: ${data.title.trim()}`)) { render(); notify("Announcement published in the demo."); return true; }
        return false;
      });
    } else if (action === "book-meeting") {
      modalForm(role === "parent" ? "Request parent-teacher meeting" : "Add meeting request", `${field("Parent name", "parent", "Parent / guardian name")}${field("Student name", "student", "Student name")}${field("Date", "date", isoToday, "date")}${field("Time", "time", "10:30 AM")}`, "Request meeting", data => {
        state.meetings.unshift({ parent: data.parent.trim(), student: data.student.trim(), date: data.date, time: data.time.trim() });
        if (persist(`Requested parent-teacher meeting for ${data.student.trim()}`)) { render(); notify("Meeting request saved."); return true; }
        return false;
      });
    } else if (action === "apply-promotions") {
      const selected = [...document.querySelectorAll(".promotion-check:checked")];
      if (!selected.length) { notify("Select at least one student to promote."); return; }
      if (window.confirm(`Apply demo promotion to ${selected.length} selected students?`)) {
        selected.forEach(input => { state.promotions[input.dataset.id] = { grade: "Grade 9", section: "A" }; });
        if (persist(`Applied promotion to ${selected.length} students (demo)`)) { render(); notify("Selected students promoted in demo records."); }
      }
    } else if (action === "report-export") {
      exportCsv(`${target.dataset.name.toLowerCase().replaceAll(" ", "-")}.csv`, ["Report", "Metric", "Value"], [[target.dataset.name, "School", "Green Valley"], [target.dataset.name, "Academic year", state.settings.schoolYear], [target.dataset.name, "Students", allStudents().length]]);
    } else if (action === "export-students" || action === "staff-export" || action === "export-results" || action === "export-audit") {
      const content = action === "export-students" ? allStudents().map(item => [item.name, item.admission, `${item.grade}-${item.section}`, item.roll, item.status]) :
        action === "staff-export" ? allStaff().map(item => [item.name, item.id, item.role, item.assigned, item.salary, item.status]) :
        action === "export-audit" ? state.audit.map(item => [item.at, item.user, item.action]) :
        allStudents().slice(0, 60).map((item, i) => [item.name, `${72 + i % 26}`, "Term 1"]);
      const headers = action === "export-students" ? ["Name", "Admission", "Class", "Roll", "Status"] : action === "staff-export" ? ["Name", "Employee ID", "Role", "Assignment", "Salary", "Status"] : action === "export-audit" ? ["Time", "User", "Action"] : ["Student", "Marks", "Exam"];
      exportCsv(`${action.replace("export-", "")}.csv`, headers, content);
    } else if (action === "export-backup") {
      backup();
    } else if (action === "add-subject") {
      modalForm("Add academic subject", `${field("Subject name", "name", "e.g. Biology")}`, "Add subject", data => {
        const name = data.name.trim();
        if (!name || allSubjects().some(item => item.toLowerCase() === name.toLowerCase())) { notify("Enter a new subject name."); return false; }
        state.customSubjects.push(name);
        if (persist(`Added subject ${name}`)) { if (!allSubjects().includes(examSubject)) examSubject = name; render(); notify("Subject added to demo catalogue."); return true; }
        return false;
      });
    } else if (action === "edit-class") {
      const grade = target.dataset.grade;
      const config = state.classConfig[grade] || {};
      modalForm(`Configure ${grade}`, `${field("Track", "track", config.track || "General")}${field("Subjects (comma separated)", "subjects", (config.subjects || allSubjects().slice(0, 4)).join(", ") )}`, "Save class", data => {
        const assigned = data.subjects.split(",").map(item => item.trim()).filter(Boolean);
        if (!assigned.length) { notify("Add at least one subject."); return false; }
        state.classConfig[grade] = { track: data.track.trim(), subjects: assigned };
        if (persist(`Updated academic structure for ${grade}`)) { render(); notify(`${grade} configuration saved.`); return true; }
        return false;
      });
    } else if (action === "edit-timetable") {
      const classOptions = grades.flatMap(grade => sections.map(section => `${grade}-${section}`));
      modalForm("Edit timetable period", `${selectField("Class", "class", classOptions, "Grade 8-A")}${selectField("Day", "day", ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "Monday")}${selectField("Period", "period", ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00"], "08:00")}${selectField("Subject", "subject", allSubjects(), allSubjects()[0])}${field("Room", "room", "Room 101")}${field("Teacher", "teacher", "Teacher name", "text", false)}`, "Save period", data => {
        state.timetable[`${data.class}:${data.day}:${data.period}`] = { subject: data.subject, room: data.room.trim(), teacher: data.teacher.trim() };
        if (persist(`Updated timetable: ${data.class} ${data.day} ${data.period}`)) { render(); notify("Timetable period saved."); return true; }
        return false;
      });
    } else if (action === "exam-setup") {
      const exam = state.examConfig || { title: "Term 1 Examination", term: "Aug–Dec 2025", maxMarks: 100 };
      modalForm("Exam setup", `${field("Exam name", "title", exam.title)}${field("Term / date range", "term", exam.term)}${field("Maximum marks", "maxMarks", String(exam.maxMarks), "number")}${field("Passing percentage", "passPercent", String(state.settings.passingPercent), "number")}`, "Save exam setup", data => {
        const maxMarks = Number(data.maxMarks);
        const passPercent = Number(data.passPercent);
        if (!Number.isFinite(maxMarks) || maxMarks <= 0 || !Number.isFinite(passPercent) || passPercent < 0 || passPercent > 100) { notify("Enter valid maximum marks and a passing percentage from 0 to 100."); return false; }
        state.examConfig = { title: data.title.trim(), term: data.term.trim(), maxMarks };
        state.settings.passingPercent = passPercent;
        if (persist(`Updated exam setup: ${data.title.trim()}`)) { render(); notify("Exam setup saved."); return true; }
        return false;
      });
    } else if (action === "add-staff") {
      modalForm("Add staff member", `${field("Full name", "name", "Staff name")}${selectField("Role", "role", ["Teacher", "Principal", "Accountant", "Admin Officer", "Librarian", "Support Staff"], "Teacher")}${field("Teaching assignment", "assigned", "e.g. Grade 6 · A", "text", false)}${field("Monthly salary (Rs)", "salary", "50000", "number")}`, "Add staff", data => {
        const salary = Number(data.salary);
        if (!Number.isFinite(salary) || salary <= 0) { notify("Enter a valid monthly salary."); return false; }
        state.newStaff.unshift({ id: `EMP-${String(allStaff().length + 1).padStart(3, "0")}`, name: data.name.trim(), role: data.role, assigned: data.assigned.trim() || "Not assigned", salary, status: "Active" });
        if (persist(`Added staff member ${data.name.trim()}`)) { render(); notify("Staff record added."); return true; }
        return false;
      });
    } else if (action === "settings") {
      modalForm("Academic settings", `${field("Academic year", "schoolYear", state.settings.schoolYear)}${field("Term 1 dates", "term1", state.settings.term1)}${field("Term 2 dates", "term2", state.settings.term2)}${field("Passing percentage", "passingPercent", String(state.settings.passingPercent), "number")}`, "Save settings", data => {
        const passingPercent = Number(data.passingPercent);
        if (!Number.isFinite(passingPercent) || passingPercent < 0 || passingPercent > 100) { notify("Passing percentage must be from 0 to 100."); return false; }
        state.settings = { ...state.settings, schoolYear: data.schoolYear.trim(), term1: data.term1.trim(), term2: data.term2.trim(), passingPercent };
        if (persist("Updated academic year settings")) { render(); notify("Academic settings saved."); return true; }
        return false;
      });
    } else if (action === "print-dmc") {
      window.print();
    } else if (action === "close-modal") {
      $("#modal").close();
    }
  }

  function handleChange(target) {
    if (target.id === "portal-select") setRole(target.value);
    else if (target.id === "student-search") { studentSearch = target.value; render(); const input = $("#student-search"); input?.focus(); input?.setSelectionRange(studentSearch.length, studentSearch.length); }
    else if (target.id === "student-grade") { studentGrade = target.value; render(); }
    else if (target.id === "attendance-grade") { attendanceGrade = target.value; render(); }
    else if (target.id === "attendance-section") { attendanceSection = target.value; render(); }
    else if (target.id === "attendance-date") { attendanceDate = target.value || isoToday; render(); }
    else if (target.id === "exam-grade") { examGrade = target.value; render(); }
    else if (target.id === "exam-subject") { examSubject = target.value; render(); }
  }

  function init() {
    const picker = $("#portal-select");
    picker.innerHTML = Object.entries(roles).map(([key, item]) => `<option value="${key}">${esc(item.label)} portal</option>`).join("");
    picker.value = role;
    picker.addEventListener("change", event => setRole(event.target.value));
    $("#backup-button").addEventListener("click", backup);
    document.addEventListener("click", event => {
      const routeLink = event.target.closest("[data-route]");
      if (routeLink) {
        event.preventDefault();
        route = routeLink.dataset.route;
        studentSearch = "";
        render();
        $("#page").focus({ preventScroll: true });
        return;
      }
      const action = event.target.closest("[data-action]");
      if (action) runAction(action.dataset.action, action);
    });
    document.addEventListener("change", event => handleChange(event.target));
    document.addEventListener("input", event => {
      if (event.target.id === "student-search") handleChange(event.target);
    });
    $("#modal").addEventListener("click", event => {
      if (event.target === $("#modal")) $("#modal").close();
    });
    role = "principal";
    picker.value = role;
    setRole(role);
  }

  init();
})();
