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

/* Template Storage & Auto-Sync */
function normalizeTemplates(rawTemplates) {
  const normalized = {};
  Object.entries(rawTemplates).forEach(([dept, categories]) => {
    normalized[dept] = {};
    Object.entries(categories).forEach(([catName, items]) => {
      const cleanCat = catName.trim();
      normalized[dept][cleanCat] = items.map((item) =>
        typeof item === "string"
          ? { title: "", text: item }
          : { title: item.title || "", text: item.text || "" }
      );
    });
  });
  return normalized;
}

AppState.templates = normalizeTemplates(templates);

async function saveTemplatesToFile() {
  if (!templateFileHandle) return;

  try {
    const writable = await templateFileHandle.createWritable();
    await writable.write(JSON.stringify(AppState.templates, null, 2));
    await writable.close();
    showToast("Synced to file", "fa-solid fa-check");
  } catch (err) {
    console.error("File sync error:", err);
    templateFileHandle = null;
    showToast("File sync lost — please re-link", "fa-solid fa-circle-exclamation", true);
  }
}

async function linkTemplatesFile() {
  try {
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: "JSON Templates", accept: { "application/json": [".json"] } }],
      multiple: false
    });

    const file = await handle.getFile();
    const content = await file.text();

    if (content.trim()) {
      AppState.templates = normalizeTemplates(JSON.parse(content));
    }

    templateFileHandle = handle;
    renderTemplates();
    showToast(`Linked: ${handle.name}`, "fa-solid fa-check");
  } catch (err) {
    if (err.name !== "AbortError") {
      showToast("Could not open file", "fa-solid fa-circle-exclamation", true);
    }
  }
}

async function createNewTemplatesFile() {
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: "my-templates.json",
      types: [{ description: "JSON Templates", accept: { "application/json": [".json"] } }]
    });

    templateFileHandle = handle;
    await saveTemplatesToFile();
    renderTemplates();
  } catch (err) {
    if (err.name !== "AbortError") {
      showToast("Could not create file", "fa-solid fa-circle-exclamation", true);
    }
  }
}

function ensureTemplatesToolbar() {
  let toolbar = document.getElementById("templatesToolbar");

  if (!toolbar) {
    toolbar = document.createElement("div");
    toolbar.id = "templatesToolbar";
    toolbar.className = "templates-toolbar";
    toolbar.innerHTML = `
      <div class="templates-toolbar-actions">
        <button id="linkTemplatesBtn" class="sync-btn" title="Load and auto-sync an existing templates JSON file">
          <i class="fa-solid fa-rotate"></i> Sync File
        </button>
        <button id="createTemplatesBtn" class="sync-btn" title="Save current templates to a new JSON file">
          <i class="fa-solid fa-floppy-disk"></i> Save As
        </button>
        <button id="addTemplateBtn" title="Add a new template">
          <i class="fa-solid fa-plus"></i> Add
        </button>
      </div>
      <div id="templateSyncStatus" class="sync-status"></div>
    `;


    DOM.templatesContainer.parentNode.insertBefore(toolbar, DOM.templatesContainer);

    document.getElementById("linkTemplatesBtn").addEventListener("click", linkTemplatesFile);
    document.getElementById("createTemplatesBtn").addEventListener("click", createNewTemplatesFile);
    document.getElementById("addTemplateBtn").addEventListener("click", () => openTemplateModal());

  }

  const statusEl = document.getElementById("templateSyncStatus");
  if (templateFileHandle) {
    statusEl.className = "sync-status active";
    statusEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> Auto-syncing: <strong>${templateFileHandle.name}</strong>`;
  } else {
    statusEl.className = "sync-status";
    statusEl.innerHTML = `<i class="fa-solid fa-circle-info"></i> Not linked (using default templates)`;
  }
}



/* Productivity */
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

/* Rendering */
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

  ensureTemplatesToolbar();
  container.innerHTML = "";


  const departmentTemplates = AppState.templates[AppState.currentDepartment];
  
  if (!departmentTemplates) {
    container.innerHTML = "<p>No templates available.</p>";
    return;
  }

  Object.entries(departmentTemplates).forEach(([category, items]) => {
    const title = document.createElement("h3");
    title.textContent = category;
    container.appendChild(title);

    items.forEach((template, index) => {
      const card = document.createElement("div");
      card.className = "template-card";

      const content = document.createElement("div");
      content.className = "template-content";

      if (template.title) {
        const templateTitle = document.createElement("div");
        templateTitle.className = "template-title";
        templateTitle.textContent = template.title;
        content.appendChild(templateTitle);
      }

      const templateText = document.createElement("p");
      templateText.textContent = template.text;
      content.appendChild(templateText);

      const actions = document.createElement("div");
      actions.className = "template-actions";

      const copyBtn = document.createElement("button");
      copyBtn.className = "template-action-btn copy-btn";
      copyBtn.dataset.action = "copy";
      copyBtn.dataset.text = template.text;
      copyBtn.title = "Copy template";
      copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';

      const editBtn = document.createElement("button");
      editBtn.className = "template-action-btn edit-template-btn";
      editBtn.dataset.action = "edit";
      editBtn.dataset.category = category;
      editBtn.dataset.index = index;
      editBtn.title = "Edit template";
      editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "template-action-btn delete-template-btn";
      deleteBtn.dataset.action = "delete";
      deleteBtn.dataset.category = category;
      deleteBtn.dataset.index = index;
      deleteBtn.title = "Delete template";
      deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';

      actions.appendChild(copyBtn);
      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      card.appendChild(content);
      card.appendChild(actions);
      container.appendChild(card);
    });

  });
}

function updateDepartmentTitle() {
  const names = {
    cargo: '<i class="fa-solid fa-box"></i> Cargo Unit',
    reservations: '<i class="fa-solid fa-plane"></i> Reservations Unit',
    customer_care: '<i class="fa-solid fa-suitcase"></i> Customer Care Unit'
  };

  const shortNames = {
    cargo: "Cargo",
    reservations: "Reservations",
    customer_care: "Customer Care"
  };

  DOM.currentDepartment.innerHTML = names[AppState.currentDepartment];

  const templatesHeading = DOM.templatesPanel?.querySelector("h2");
  if (templatesHeading) {
    templatesHeading.textContent = `${shortNames[AppState.currentDepartment]} – Templates`;
  }
}


function renderCountersOnly() {
  renderCards();
  updateProductivityProgress();
}

function renderApp() {
  renderCards();
  renderTemplates();
  updateDepartmentTitle();
  updateProductivityProgress();
}

/* Counters */
function increment(type) {
  const counter = AppState.departments[AppState.currentDepartment].find((c) => c.id === type);
  if (!counter) return;

  counter.value++;
  saveCounters();
  renderCountersOnly();
}

function decrement(type) {
  const counter = AppState.departments[AppState.currentDepartment].find((c) => c.id === type);
  if (!counter) return;

  counter.value = Math.max(0, counter.value - 1);
  saveCounters();
  renderCountersOnly();
}

function resetCounters() {
  if (document.getElementById("resetModal")) return;

  const modal = document.createElement("div");
  modal.id = "resetModal";
  modal.className = "modal-overlay";

  modal.innerHTML = `
    <div class="modal-box">
      <h3><i class="fa-solid fa-triangle-exclamation"></i> Reset Counters</h3>
      <p>This action cannot be undone. What would you like to reset?</p>
      <div class="modal-actions">
        <button data-reset="current" class="modal-btn-warn">
          Current Department
        </button>
        <button data-reset="all" class="modal-btn-danger">
          All Departments
        </button>
        <button data-reset="cancel" class="decrement-btn">
          Cancel
        </button>
      </div>
    </div>
  `;

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      modal.remove();
      return;
    }

    const button = event.target.closest("button");
    if (!button) return;

    const action = button.dataset.reset;

    if (action === "current") {
      AppState.departments[AppState.currentDepartment].forEach((counter) => {
        counter.value = 0;
      });
      saveCounters();
      renderCountersOnly();
      showToast("Current department reset", "fa-solid fa-rotate-left");
    } else if (action === "all") {
      Object.values(AppState.departments).forEach((department) => {
        department.forEach((counter) => {
          counter.value = 0;
        });
      });
      saveCounters();
      renderCountersOnly();
      showToast("All departments reset", "fa-solid fa-rotate-left");
    }

    modal.remove();
  });

  document.body.appendChild(modal);
}


/* Departments */
function switchDepartment(dep) {
  AppState.currentDepartment = dep;

  saveCounters();
  renderApp();
  toggleMenu();
}

/* Menu */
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

/* Events */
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

function openTemplateModal(editCategory = null, editIndex = null) {
  if (document.getElementById("templateModal")) return;

  const isEdit = editCategory !== null && editIndex !== null;
  const deptTemplates = AppState.templates[AppState.currentDepartment] || {};
  const existingCategories = Object.keys(deptTemplates);
  const currentItem = isEdit
    ? deptTemplates[editCategory][editIndex]
    : { title: "", text: "" };

  const modal = document.createElement("div");
  modal.id = "templateModal";
  modal.className = "modal-overlay";

  const categoryOptions = existingCategories
    .map(
      (cat) =>
        `<option value="${cat}" ${cat === editCategory ? "selected" : ""}>${cat}</option>`
    )
    .join("");

  modal.innerHTML = `
    <div class="modal-box template-modal-box">
      <h3><i class="fa-solid fa-${isEdit ? "pen-to-square" : "plus"}"></i> ${isEdit ? "Edit Template" : "New Template"}</h3>
      
      <div class="form-group">
        <label for="tplCategorySelect">Category</label>
        <select id="tplCategorySelect">
          ${categoryOptions}
          <option value="__new__">+ Create new category...</option>
        </select>
        <input type="text" id="tplNewCategoryInput" placeholder="Enter new category name" style="display: ${existingCategories.length === 0 ? "block" : "none"};" />
      </div>

      <div class="form-group">
        <label for="tplTitleInput">Title (Optional)</label>
        <input type="text" id="tplTitleInput" placeholder="e.g., SD - Location Inquiry" value="${currentItem.title.replace(/"/g, "&quot;")}" />
      </div>

      <div class="form-group">
        <label for="tplTextInput">Template Text</label>
        <textarea id="tplTextInput" placeholder="Write your message template here...">${currentItem.text}</textarea>
      </div>

      <div class="template-modal-actions">
        <button id="cancelTemplateBtn" class="decrement-btn">Cancel</button>
        <button id="saveTemplateBtn">Save Template</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const catSelect = document.getElementById("tplCategorySelect");
  const newCatInput = document.getElementById("tplNewCategoryInput");

  if (existingCategories.length === 0) {
    catSelect.value = "__new__";
  }

  catSelect.addEventListener("change", () => {
    newCatInput.style.display = catSelect.value === "__new__" ? "block" : "none";
    if (catSelect.value === "__new__") newCatInput.focus();
  });

  document.getElementById("cancelTemplateBtn").addEventListener("click", () => modal.remove());
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.remove();
  });

  document.getElementById("saveTemplateBtn").addEventListener("click", async () => {
    const selectedCat =
      catSelect.value === "__new__" ? newCatInput.value.trim() : catSelect.value;
    const title = document.getElementById("tplTitleInput").value.trim();
    const text = document.getElementById("tplTextInput").value.trim();

    if (!selectedCat) {
      showToast("Please enter a category name", "fa-solid fa-circle-exclamation", true);
      return;
    }
    if (!text) {
      showToast("Template text cannot be empty", "fa-solid fa-circle-exclamation", true);
      return;
    }

    if (!AppState.templates[AppState.currentDepartment]) {
      AppState.templates[AppState.currentDepartment] = {};
    }

    // If editing and category changed, remove from old category
    if (isEdit) {
      AppState.templates[AppState.currentDepartment][editCategory].splice(editIndex, 1);
      if (AppState.templates[AppState.currentDepartment][editCategory].length === 0) {
        delete AppState.templates[AppState.currentDepartment][editCategory];
      }
    }

    if (!AppState.templates[AppState.currentDepartment][selectedCat]) {
      AppState.templates[AppState.currentDepartment][selectedCat] = [];
    }

    if (isEdit && selectedCat === editCategory) {
      AppState.templates[AppState.currentDepartment][selectedCat].splice(editIndex, 0, {
        title,
        text
      });
    } else {
      AppState.templates[AppState.currentDepartment][selectedCat].push({ title, text });
    }

    modal.remove();
    renderTemplates();
    await saveTemplatesToFile();
  });
}



async function deleteTemplate(category, index) {
  if (!confirm("Delete this template?")) return;

  const list = AppState.templates[AppState.currentDepartment][category];
  list.splice(index, 1);

  if (list.length === 0) {
    delete AppState.templates[AppState.currentDepartment][category];
  }

  renderTemplates();
  await saveTemplatesToFile();
}

DOM.templatesContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const { action, text, category, index } = button.dataset;

  if (action === "copy") {
    copyTemplate(text);
  } else if (action === "edit") {
    openTemplateModal(category, Number(index));
  } else if (action === "delete") {
    deleteTemplate(category, Number(index));
  }
});


document.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "s") {
    event.preventDefault();
    exportData();
    return;
  }

  if (event.key === "Escape") {
    const templateModal = document.getElementById("templateModal");
    if (templateModal) {
      templateModal.remove();
      return;
    }

    
    const resetModal = document.getElementById("resetModal");
    if (resetModal) {
      resetModal.remove();
      return;
    }

    if (DOM.sidebar.classList.contains("active")) {
      DOM.sidebar.classList.remove("active");
      DOM.menuButton.classList.remove("hidden");
      return;
    }

    if (DOM.templatesPanel.classList.contains("active")) {
      document.body.classList.remove("templates-open");
      DOM.templatesPanel.classList.remove("active");
    }
  }
});


/* Imports/exports */
function exportData() {
  const data = {
    department: AppState.currentDepartment,
    counters: AppState.departments,
    exportedAt: new Date().toISOString()
  };

  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const today = new Date().toISOString().slice(0, 10);
  const link = document.createElement("a");
  link.href = url;
  link.download = `productivity-backup-${today}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showToast("Backup file downloaded", "fa-solid fa-download");
}

function importData() {
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = ".json,application/json";

  fileInput.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (loadEvent) => {
      try {
        const parsed = JSON.parse(loadEvent.target.result);

        if (!parsed.department || !parsed.counters || typeof parsed.counters !== "object") {
          throw new Error("Invalid backup structure");
        }

        if (!confirm("This will overwrite current counters. Continue?")) {
          return;
        }

        AppState.currentDepartment = parsed.department;
        Object.assign(AppState.departments, parsed.counters);

        saveCounters();
        renderApp();
        showToast("Backup restored", "fa-solid fa-check");
      } catch (error) {
        showToast("Invalid backup file", "fa-solid fa-circle-exclamation", true);
      }
    };

    reader.onerror = () => {
      showToast("Failed to read file", "fa-solid fa-circle-exclamation", true);
    };

    reader.readAsText(file);
  });

  fileInput.click();
}


/* Toast */
function showToast(text, iconClass = "fa-solid fa-check", isError = false) {
  const message = document.createElement("div");
  message.className = "toast-message";
  if (isError) message.classList.add("toast-error");

  message.innerHTML = `<i class="${iconClass}"></i> ${text}`;
  document.body.appendChild(message);

  setTimeout(() => {
    message.remove();
  }, 2000);
}

/* Templates */
function copyTemplate(text) {
  navigator.clipboard.writeText(text);
  showToast("Copied", "fa-solid fa-check");
}


document.addEventListener("DOMContentLoaded", () => {
  if (DOM.templatesToggle) {
    DOM.templatesToggle.addEventListener("click", () => {
      document.body.classList.add("templates-open");
      DOM.templatesPanel.classList.add("active");
    });
  }

  if (DOM.closeTemplates) {
    DOM.closeTemplates.addEventListener("click", () => {
      document.body.classList.remove("templates-open");
      DOM.templatesPanel.classList.remove("active");
    });
  }
});


/* Date */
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
/* Theme */

if (AppState.darkMode) {
  document.body.classList.add("dark-mode");
  DOM.themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i> Light Mode';
}

DOM.themeToggle.addEventListener("click", () => {
  AppState.darkMode = !AppState.darkMode;
  document.body.classList.toggle("dark-mode");
  localStorage.setItem("darkMode", AppState.darkMode);
  DOM.themeToggle.innerHTML = AppState.darkMode
    ? '<i class="fa-solid fa-sun"></i> Light Mode'
    : '<i class="fa-solid fa-moon"></i> Dark Mode';
});

/* Initialization  */
displayCurrentDate();
renderApp();