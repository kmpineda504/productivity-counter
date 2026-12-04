/* Config */
const DAILY_TARGET = 435;

/* DOM */
const DOM = {
  // Productivity
  progressFill: document.getElementById("progressFill"),
  progressPercent: document.getElementById("progressPercent"),
  minutesProduced: document.getElementById("minutesProduced"),

  // Main UI
  cardsContainer: document.getElementById("cardsContainer"),
  templatesContainer: document.getElementById("templatesContainer"),
  currentDepartment: document.getElementById("currentDepartment"),
  currentDate: document.getElementById("currentDate"),

  // Navigation & Theme
  menuButton: document.getElementById("menuButton"),
  sidebar: document.getElementById("sidebar"),
  collapseBtn: document.getElementById("collapseBtn"),
  themeToggle: document.getElementById("themeToggle"),

  // Templates Panel
  templatesToggle: document.getElementById("templatesToggle"),
  templatesPanel: document.getElementById("templatesPanel"),
  closeTemplates: document.getElementById("closeTemplates"),

  // Save status
  lastSaved: document.getElementById("lastSaved")
};

/* App state */
let templateFileHandle = null;

const AppState = {
  currentDepartment: loadDepartment(),
  darkMode: localStorage.getItem("darkMode") === "true",
  departments: departments,
  templates: {}
};


/* Storage */
function loadDepartment() {
  return localStorage.getItem("department") || "cargo";
}

function loadCounters() {
  try {
    return JSON.parse(localStorage.getItem("departmentCounters")) || {};
  } catch (error) {
    console.error("Failed to load department counters:", error);
    return {};
  }
}

function loadLastSavedTime() {
  return localStorage.getItem("lastSavedTime");
}

function saveCounters() {
  localStorage.setItem("departmentCounters", JSON.stringify(AppState.departments));
  localStorage.setItem("department", AppState.currentDepartment);

  const timestamp = new Date().toLocaleTimeString();
  localStorage.setItem("lastSavedTime", timestamp);

  DOM.lastSaved.innerText = `Last saved: ${timestamp}`;
}

// Initialize saved data
const savedData = loadCounters();
const savedTime = loadLastSavedTime();

if (savedTime) {
  DOM.lastSaved.innerText = `Last saved: ${savedTime}`;
}

Object.keys(AppState.departments).forEach((dep) => {
  if (savedData[dep]) {
    AppState.departments[dep] = savedData[dep];
  }
});