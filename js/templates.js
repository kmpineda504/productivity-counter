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

/* Render Templates */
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

/* Add / Edit / Delete Modal */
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

function copyTemplate(text) {
  navigator.clipboard.writeText(text);
  showToast("Copied", "fa-solid fa-check");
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
