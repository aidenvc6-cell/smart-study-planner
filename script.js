// ── Auth Guard ──
if (localStorage.getItem("loggedIn") !== "true") {
  window.location.href = "login.html";
}

// ── State ──
let currentUser = localStorage.getItem("currentUser");
let tasks = JSON.parse(localStorage.getItem("tasks_" + currentUser)) || [];
let notes = JSON.parse(localStorage.getItem("notes_" + currentUser)) || [];
let currentDate = new Date();

// ── Drawing ──
let drawCanvas, drawCtx, drawing = false;

// ── Init ──
window.onload = function () {
  // Show username in sidebar
  let users = JSON.parse(localStorage.getItem("users")) || [];
  let user = users.find(u => u.email === currentUser);
  if (user) {
    document.getElementById("welcomeMsg").textContent = "👋 " + user.name.split(" ")[0];
    document.getElementById("sidebarUser").textContent = user.email;
  }

  initDrawCanvas();
  displayTasks();
  generateCalendar();
  displayNotes();
  checkReminders();
};

// ── Toast Notification ──
function showToast(msg) {
  let t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3000);
}

// ── Section Navigation ──
function showSection(sec) {
  ["tasks", "calendar", "notes"].forEach(s => {
    document.getElementById(s + "Section").style.display = sec === s ? "block" : "none";
    let btn = document.getElementById("btn-" + s);
    if (btn) btn.classList.toggle("active", sec === s);
  });
  if (sec === "calendar") generateCalendar();
  if (sec === "notes") displayNotes();
  if (sec === "tasks") drawTaskChart();
}

// ── Task Storage ──
function saveTasks() {
  localStorage.setItem("tasks_" + currentUser, JSON.stringify(tasks));
}

// ── Add Task ──
function addTask() {
  let text = document.getElementById("taskInput").value.trim();
  let deadline = document.getElementById("deadline").value;
  if (text === "") {
    showToast("⚠️ Please enter a task name.");
    return;
  }
  let priority = document.getElementById("priority").value;
  tasks.push({ text, deadline, priority, completed: false });
  saveTasks();
  document.getElementById("taskInput").value = "";
  document.getElementById("deadline").value = "";
  displayTasks();
  showToast("✅ Task added!");
}

// ── Allow pressing Enter to add task ──
document.addEventListener("DOMContentLoaded", function () {
  let inp = document.getElementById("taskInput");
  if (inp) {
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") addTask();
    });
  }
});

// ── Toggle Complete ──
function toggleTask(i) {
  tasks[i].completed = !tasks[i].completed;
  saveTasks();
  displayTasks();
}

// ── Delete Task ──
function deleteTask(i) {
  tasks.splice(i, 1);
  saveTasks();
  displayTasks();
  showToast("🗑️ Task removed.");
}

// ── Display Tasks ──
function displayTasks() {
  let list = document.getElementById("taskList");
  if (!list) return;
  list.innerHTML = "";

  if (tasks.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon">📋</div>No tasks yet. Add one above!</div>`;
    updateProgress();
    drawTaskChart();
    return;
  }

  let today = new Date().toISOString().split("T")[0];

  tasks.forEach((t, i) => {
    let li = document.createElement("li");
    if (t.completed) li.classList.add("completed");

    let isOverdue = t.deadline && t.deadline < today && !t.completed;
    let deadlineClass = isOverdue ? "task-deadline overdue" : "task-deadline";
    let deadlineLabel = t.deadline
      ? (isOverdue ? "⚠ " + t.deadline : t.deadline)
      : "No deadline";
let color = t.priority === "High" ? "red" :
            t.priority === "Medium" ? "orange" : "green";
    li.innerHTML = `
      <span class="task-text" style="color:${color}; font-weight:bold;">
    ${escapeHtml(t.text)}
  </span>

  <span class="${deadlineClass}">${deadlineLabel}</span>

  <div class="task-actions">
    <button class="btn btn-sm" onclick="toggleTask(${i})">
      ${t.completed ? "↩" : "✔"}
    </button>

    <!-- ⭐ EDIT BUTTON -->
    <button class="btn btn-sm" onclick="editTask(${i})">✏️</button>

    <button class="btn btn-sm btn-danger" onclick="deleteTask(${i})">✕</button>
  </div>
`;
    list.appendChild(li);
  });

  updateProgress();
  generateCalendar();
  drawTaskChart();
}

// ── XSS Guard ──
function escapeHtml(str) {
  let d = document.createElement("div");
  d.appendChild(document.createTextNode(str));
  return d.innerHTML;
}

// ── Progress Ring ──
function updateProgress() {
  let total = tasks.length;
  let done = tasks.filter(t => t.completed).length;
  let left = total - done;

  document.getElementById("doneCount").textContent = done;
  document.getElementById("leftCount").textContent = left;

  let pct = total === 0 ? 0 : Math.round((done / total) * 100);
  document.getElementById("pctText").textContent = pct + "%";

  let circumference = 226;
  let offset = circumference - (circumference * pct / 100);
  document.getElementById("progressRing").style.strokeDashoffset = offset;
}

// ── Search ──
function searchTasks() {
  let s = document.getElementById("searchInput").value.toLowerCase();
  let items = document.querySelectorAll("#taskList li");
  items.forEach(item => {
    item.style.display = item.textContent.toLowerCase().includes(s) ? "flex" : "none";
  });
}

// ── Reminders ──
function checkReminders() {
  let today = new Date().toISOString().split("T")[0];
  tasks.forEach(t => {
    if (t.deadline === today && !t.completed) {
      showToast("⏰ Due today: " + t.text);
    }
  });
}

// ── Calendar ──
function generateCalendar() {
  let cal = document.getElementById("calendar");
  let monthYear = document.getElementById("monthYear");
  if (!cal || !monthYear) return;

  cal.innerHTML = "";
  let year = currentDate.getFullYear();
  let month = currentDate.getMonth();

  monthYear.textContent =
    currentDate.toLocaleString("default", { month: "long" }) + " " + year;

  let firstDay = new Date(year, month, 1).getDay();
  let days = new Date(year, month + 1, 0).getDate();
  let today = new Date();

  for (let i = 0; i < firstDay; i++) {
    cal.innerHTML += "<div></div>";
  }

  for (let d = 1; d <= days; d++) {
    let dateStr =
      year + "-" +
      String(month + 1).padStart(2, "0") + "-" +
      String(d).padStart(2, "0");

    let div = document.createElement("div");
    div.classList.add("day");
    div.innerHTML = "<strong>" + d + "</strong>";

    if (
      d === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    ) {
      div.classList.add("today");
    }

    tasks.forEach(t => {
      if (t.deadline === dateStr) {
        let tag = document.createElement("div");
        tag.classList.add("deadline");
        tag.title = t.text;
        tag.textContent = t.text;
        div.appendChild(tag);
      }
    });

    cal.appendChild(div);
  }
}

function changeMonth(dir) {
  currentDate.setMonth(currentDate.getMonth() + dir);
  generateCalendar();
}

// ── Notes ──
function uploadNote() {
  let file = document.getElementById("noteUpload").files[0];
  if (!file) return;

  // Store as base64 so it persists across sessions
  let reader = new FileReader();
  reader.onload = function (e) {
    notes.push({ name: file.name, data: e.target.result, type: file.type });
    localStorage.setItem("notes_" + currentUser, JSON.stringify(notes));
    displayNotes();
    showToast("📎 File uploaded: " + file.name);
  };
  reader.readAsDataURL(file);

  document.getElementById("noteUpload").value = "";
}

function displayNotes() {
  let list = document.getElementById("notesList");
  if (!list) return;
  list.innerHTML = "";

  if (notes.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon">📁</div>No files uploaded yet.</div>`;
    return;
  }

  notes.forEach((note, index) => {
    let li = document.createElement("li");
    li.innerHTML = `
      <a href="${note.data}" target="_blank" download="${escapeHtml(note.name)}">
        📄 ${escapeHtml(note.name)}
      </a>
      <button class="btn btn-sm btn-danger" onclick="deleteNote(${index})">✕</button>
    `;
    list.appendChild(li);
  });
}

function deleteNote(i) {
  notes.splice(i, 1);
  localStorage.setItem("notes_" + currentUser, JSON.stringify(notes));
  displayNotes();
  showToast("🗑️ Note removed.");
}

// ── Drawing Canvas ──
function initDrawCanvas() {
  drawCanvas = document.getElementById("drawCanvas");
  if (!drawCanvas) return;
  drawCtx = drawCanvas.getContext("2d");

  drawCanvas.addEventListener("mousedown", (e) => {
    drawing = true;
    drawCtx.beginPath();
    drawCtx.moveTo(e.offsetX, e.offsetY);
  });
  drawCanvas.addEventListener("mouseup", () => { drawing = false; drawCtx.beginPath(); });
  drawCanvas.addEventListener("mouseleave", () => { drawing = false; drawCtx.beginPath(); });
  drawCanvas.addEventListener("mousemove", drawLine);

  // Touch support
  drawCanvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    let r = drawCanvas.getBoundingClientRect();
    drawing = true;
    drawCtx.beginPath();
    drawCtx.moveTo(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
  });
  drawCanvas.addEventListener("touchend", () => { drawing = false; });
  drawCanvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    if (!drawing) return;
    let r = drawCanvas.getBoundingClientRect();
    drawCtx.lineWidth = parseInt(document.getElementById("penSize").value);
    drawCtx.lineCap = "round";
    drawCtx.strokeStyle = document.getElementById("penColor").value;
    drawCtx.lineTo(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
    drawCtx.stroke();
    drawCtx.beginPath();
    drawCtx.moveTo(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
  });
}

function drawLine(e) {
  if (!drawing || !drawCtx) return;
  drawCtx.lineWidth = parseInt(document.getElementById("penSize").value);
  drawCtx.lineCap = "round";
  drawCtx.strokeStyle = document.getElementById("penColor").value;
  drawCtx.lineTo(e.offsetX, e.offsetY);
  drawCtx.stroke();
  drawCtx.beginPath();
  drawCtx.moveTo(e.offsetX, e.offsetY);
}

function clearCanvas() {
  if (drawCtx) {
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  }
}

function saveDrawing() {
  if (!drawCanvas) return;
  let dataURL = drawCanvas.toDataURL("image/png");
  let name = "sketch-" + new Date().toLocaleDateString().replace(/\//g, "-") + ".png";
  notes.push({ name, data: dataURL, type: "image/png" });
  localStorage.setItem("notes_" + currentUser, JSON.stringify(notes));
  displayNotes();
  showToast("💾 Drawing saved to notes!");
}

// ── Task Bar Chart ──
function drawTaskChart() {
  let canvas = document.getElementById("chartCanvas");
  if (!canvas) return;
  let ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  let count = {};
  tasks.forEach(t => {
    if (t.deadline) {
      count[t.deadline] = (count[t.deadline] || 0) + 1;
    }
  });

  let keys = Object.keys(count).sort();
  let values = keys.map(k => count[k]);

  if (keys.length === 0) {
    ctx.fillStyle = "#9ca3af";
    ctx.font = "13px DM Sans, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("No deadline data to display.", canvas.width / 2, canvas.height / 2);
    return;
  }

  let maxVal = Math.max(...values);
  let barW = Math.min(40, (canvas.width - 60) / keys.length - 12);
  let gap = (canvas.width - 50 - barW * keys.length) / (keys.length + 1);
  let chartH = canvas.height - 40;

  // Axis
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(40, 10);
  ctx.lineTo(40, chartH);
  ctx.lineTo(canvas.width - 10, chartH);
  ctx.stroke();

  keys.forEach((date, i) => {
    let h = Math.max(4, (values[i] / maxVal) * (chartH - 20));
    let x = 40 + gap + i * (barW + gap);
    let y = chartH - h;

    // Bar
    ctx.fillStyle = "#7c6fff";
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, barW, h, [4, 4, 0, 0]) : ctx.rect(x, y, barW, h);
    ctx.fill();

    // Count label
    ctx.fillStyle = "#1a1a2e";
    ctx.font = "bold 12px DM Sans, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(values[i], x + barW / 2, y - 5);

    // Date label
    ctx.fillStyle = "#6b7280";
    ctx.font = "10px Space Mono, monospace";
    ctx.fillText(date.slice(5), x + barW / 2, chartH + 16);
  });
}

function editTask(i){

  let newText = prompt("Edit task:", tasks[i].text);
  if(newText !== null && newText !== ""){
    tasks[i].text = newText;
  }

  let newDate = prompt("Edit deadline (YYYY-MM-DD):", tasks[i].deadline);
  if(newDate !== null){
    tasks[i].deadline = newDate;
  }

  let newPriority = prompt("Edit priority (Low/Medium/High):", tasks[i].priority);
  if(newPriority){
    tasks[i].priority = newPriority;
  }

  saveTasks();
  displayTasks();
}

// ── Logout ──
function logout() {
  localStorage.setItem("loggedIn", "false");
  window.location.href = "login.html";
}
let time = 25 * 60;
let timerInterval;
let isPaused = false;

function startTimer(){

  if(timerInterval) return;

  isPaused = false;

  timerInterval = setInterval(()=>{

    if(isPaused) return;  // ⭐ pause logic

    time--;

    updateTimerDisplay();

    if(time <= 0){
      clearInterval(timerInterval);
      timerInterval = null;
      showToast("⏰ Time's up!");
    }

  },1000);
}

function resetTimer(){
  clearInterval(timerInterval);
  timerInterval = null;

  isPaused = false;

  time = 25 * 60;
  updateTimerDisplay();

  document.getElementById("pauseBtn").textContent = "Pause";
}
function setCustomTime(){

  let min = parseInt(document.getElementById("minutesInput").value) || 0;
  let sec = parseInt(document.getElementById("secondsInput").value) || 0;

  if(min === 0 && sec === 0){
    showToast("⚠️ Enter valid time");
    return;
  }

  time = (min * 60) + sec;

  updateTimerDisplay();
  showToast("⏱ Timer updated!");
}
function updateTimerDisplay(){
  let minutes = Math.floor(time/60);
  let seconds = time % 60;

  document.getElementById("timer").textContent =
    String(minutes).padStart(2,"0") + ":" +
    String(seconds).padStart(2,"0");
}
function pauseTimer(){

  if(!timerInterval) return;

  isPaused = !isPaused;

  let btn = document.getElementById("pauseBtn");

  if(isPaused){
    btn.textContent = "Resume";
    showToast("⏸ Timer paused");
  } else {
    btn.textContent = "Pause";
    showToast("▶ Timer resumed");
  }
}