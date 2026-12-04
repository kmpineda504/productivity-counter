/* Imports / Exports */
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