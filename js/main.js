/* App Render Coordinator */
function renderApp() {
  renderCards();
  renderTemplates();
  updateDepartmentTitle();
  updateProductivityProgress();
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

/* Keyboard Shortcuts */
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

/* Templates Panel Toggle */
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

/* Initialization */
displayCurrentDate();
renderApp();
