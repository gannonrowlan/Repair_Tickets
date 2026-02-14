(() => {
  const pw = document.getElementById("password");
  const toggle = document.getElementById("showPassword");

  if (!pw || !toggle) return;

  const sync = () => {
    pw.type = toggle.checked ? "text" : "password";
  };

  toggle.addEventListener("change", sync);
  sync();
})();
