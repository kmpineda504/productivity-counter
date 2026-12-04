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

/* Counter Card Events */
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
