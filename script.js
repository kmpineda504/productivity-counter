/* ---------------- CONFIG ---------------- */
const DAILY_TARGET = 435;

/* ---------------- DOM ---------------- */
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

/* ---------------- APP STATE ---------------- */
const AppState = {
  currentDepartment: loadDepartment(),
  darkMode: localStorage.getItem("darkMode") === "true",
  departments: departments
};

/* ---------------- STORAGE ---------------- */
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

/* ---------------- PRODUCTIVITY ---------------- */
function updateProductivityProgress() {
  let producedMinutes = 0;

  Object.values(AppState.departments).forEach((department) => {
    department.forEach((task) => {
      const minutes = productivityValues[task.id] || 0;
      producedMinutes += task.value * minutes;
    });
  });

  const fill = DOM.progressFill;
  const percent = Math.min((producedMinutes / DAILY_TARGET) * 100, 100);

  if (percent < 50) {
    fill.style.background = "#d83b01";
  } else if (percent < 80) {
    fill.style.background = "#ffb900";
  } else {
    fill.style.background = "#107c10";
  }

  fill.style.width = `${percent}%`;
  DOM.progressPercent.innerText = `${Math.round(percent)}%`;
  DOM.minutesProduced.innerText = `${producedMinutes.toFixed(1)} / ${DAILY_TARGET} productive minutes`;
}

/* ---------------- RENDERING ---------------- */
function renderCards() {
  const container = DOM.cardsContainer;
  container.innerHTML = "";

  AppState.departments[AppState.currentDepartment].forEach((counter) => {
    const card = document.createElement("div");
    card.className = "card";

    card.innerHTML = `
      <span>${counter.label}</span>
      <div class="actions">
        <span class="counter">${counter.value}</span>
        <button data-action="increment" data-id="${counter.id}">+</button>
        <button class="decrement-btn" data-action="decrement" data-id="${counter.id}">−</button>
      </div>
    `;

    container.appendChild(card);
  });
}

function renderTemplates() {
  const container = DOM.templatesContainer;
  if (!container) return;

  container.innerHTML = "";

  const departmentTemplates = templates[AppState.currentDepartment];
  if (!departmentTemplates) {
    container.innerHTML = "<p>No templates available.</p>";
    return;
  }

  Object.entries(departmentTemplates).forEach(([category, items]) => {
    const title = document.createElement("h3");
    title.textContent = category;
    container.appendChild(title);

    items.forEach((template) => {
      const card = document.createElement("div");
      card.className = "template-card";

      card.innerHTML = `
        <div class="template-content">
          <div class="template-title">${template.title}</div>
          <p>${template.text}</p>
        </div>
        <button class="copy-btn" data-text="${template.text}">
          <i class="fa-regular fa-copy"></i>
        </button>
      `;

      container.appendChild(card);
    });
  });
}

function updateDepartmentTitle() {
  const names = {
    cargo: "📦 Cargo Unit",
    reservations: "✈️ Reservations Unit",
    customer_care: "🧳 Customer Care Unit"
  };

  DOM.currentDepartment.innerText = names[AppState.currentDepartment];
}

function renderApp() {
  renderCards();
  renderTemplates();
  updateDepartmentTitle();
  updateProductivityProgress();
}

/* ---------------- COUNTERS ---------------- */
function increment(type) {
  const counter = AppState.departments[AppState.currentDepartment].find((c) => c.id === type);
  counter.value++;

  saveCounters();
  renderApp();
}

function decrement(type) {
  const counter = AppState.departments[AppState.currentDepartment].find((c) => c.id === type);
  counter.value = Math.max(0, counter.value - 1);

  saveCounters();
  renderApp();
}

function resetCounters() {
  if (!confirm("Reset all counters for this department?")) {
    return;
  }

  AppState.departments[AppState.currentDepartment].forEach((c) => {
    c.value = 0;
  });

  saveCounters();
  renderApp();
}

/* ---------------- DEPARTMENTS ---------------- */
function switchDepartment(dep) {
  AppState.currentDepartment = dep;

  saveCounters();
  renderApp();
  toggleMenu();
}

/* ---------------- MENU ---------------- */
function toggleMenu() {
  DOM.sidebar.classList.toggle("active");
  DOM.menuButton.classList.toggle("hidden");
}

DOM.menuButton.addEventListener("click", toggleMenu);

DOM.collapseBtn.addEventListener("click", () => {
  DOM.sidebar.classList.remove("active");
  DOM.menuButton.classList.remove("hidden");
});

document.addEventListener("click", (event) => {
  const isClickInsideMenu = DOM.sidebar.contains(event.target);
  const isMenuButton = event.target.closest("#menuButton");

  if (!isClickInsideMenu && !isMenuButton) {
    DOM.sidebar.classList.remove("active");
    DOM.menuButton.classList.remove("hidden");
  }
});

/* ---------------- EVENTS ---------------- */
DOM.cardsContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const { action, id } = button.dataset;

  if (action === "increment") {
    increment(id);
  } else if (action === "decrement") {
    decrement(id);
  }
});

DOM.templatesContainer.addEventListener("click", (event) => {
  const button = event.target.closest(".copy-btn");
  if (!button) return;

  copyTemplate(button.dataset.text);
});

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "s") {
    event.preventDefault();
    exportData();
  }
});

/* ---------------- IMPORT / EXPORT ---------------- */
function exportData() {
  const data = {
    department: AppState.currentDepartment,
    counters: AppState.departments
  };

  navigator.clipboard.writeText(JSON.stringify(data));
  alert("Data copied to clipboard ✅");
}

function importData() {
  if (!confirm("This will overwrite current counters. Continue?")) {
    return;
  }

  const input = prompt("Paste your backup data:");
  if (!input) return;

  try {
    const parsed = JSON.parse(input);
    AppState.currentDepartment = parsed.department;
    Object.assign(AppState.departments, parsed.counters);

    saveCounters();
    renderApp();
    alert("Data restored ✅");
  } catch (error) {
    alert("Invalid data ❌");
  }
}

/* ---------------- TEMPLATES ---------------- */
function copyTemplate(text) {
  navigator.clipboard.writeText(text);

  const message = document.createElement("div");
  message.innerText = "Copied ✓";

  Object.assign(message.style, {
    position: "fixed",
    bottom: "20px",
    right: "20px",
    background: "#107c10",
    color: "#fff",
    padding: "12px 16px",
    borderRadius: "8px",
    zIndex: "9999"
  });

  document.body.appendChild(message);

  setTimeout(() => {
    message.remove();
  }, 1500);
}

document.addEventListener("DOMContentLoaded", () => {
  if (DOM.templatesToggle) {
    DOM.templatesToggle.addEventListener("click", () => {
      document.body.classList.add("templates-open");
      DOM.templatesPanel.classList.add("active");
      DOM.templatesToggle.style.opacity = "0";
      DOM.templatesToggle.style.pointerEvents = "none";
    });
  }

  if (DOM.closeTemplates) {
    DOM.closeTemplates.addEventListener("click", () => {
      document.body.classList.remove("templates-open");
      DOM.templatesPanel.classList.remove("active");

      setTimeout(() => {
        DOM.templatesToggle.style.opacity = "1";
        DOM.templatesToggle.style.pointerEvents = "auto";
      }, 200);
    });
  }
});

/* ---------------- DATE ---------------- */
function displayCurrentDate() {
  const today = new Date();
  const formattedDate = today.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  DOM.currentDate.innerText = formattedDate;
}

/* ---------------- THEME ---------------- */
if (AppState.darkMode) {
  document.body.classList.add("dark-mode");
  DOM.themeToggle.textContent = "☀️ Light Mode";
}

DOM.themeToggle.addEventListener("click", () => {
  AppState.darkMode = !AppState.darkMode;

  document.body.classList.toggle("dark-mode");
  localStorage.setItem("darkMode", AppState.darkMode);
  DOM.themeToggle.textContent = AppState.darkMode
  ? "☀️ Light Mode"
  : "🌙 Dark Mode";
});

/* ---------------- INITIALIZATION ---------------- */
displayCurrentDate();
renderApp();
