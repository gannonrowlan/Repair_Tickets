(() => {
  const btn = document.getElementById("bulkDeleteBtn");
  const form = document.getElementById("bulkDeleteForm");
  const idsInput = document.getElementById("bulkDeleteIds");
  const confirmInput = document.getElementById("bulkDeleteConfirm");
  const selectAll = document.getElementById("selectAllTickets");

  if (!btn || !form || !idsInput || !confirmInput) return;

  const getChecks = () => Array.from(document.querySelectorAll(".ticketSelect"));
  const selectedIds = () => getChecks().filter(c => c.checked).map(c => c.value);

  const refresh = () => {
    const n = selectedIds().length;
    btn.disabled = n === 0;
    btn.textContent = n === 0 ? "Bulk delete" : `Bulk delete (${n})`;
  };

  if (selectAll) {
    selectAll.addEventListener("change", () => {
      getChecks().forEach(c => (c.checked = selectAll.checked));
      refresh();
    });
  }

  document.addEventListener("change", (e) => {
    if (e.target && e.target.classList && e.target.classList.contains("ticketSelect")) {
      refresh();
    }
  });

  form.addEventListener("submit", (e) => {
    const ids = selectedIds();
    if (ids.length === 0) {
      e.preventDefault();
      refresh();
      return;
    }

    const typed = window.prompt(
      `You are about to PERMANENTLY delete ${ids.length} ticket(s).\n\nType DELETE to confirm:`,
      ""
    );

    if ((typed || "").trim().toUpperCase() !== "DELETE") {
      e.preventDefault();
      return;
    }

    idsInput.value = ids.join(",");
    confirmInput.value = "DELETE";
  });

  refresh();
})();
