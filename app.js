(function () {
  // 1. Theme toggle (default Dark, persists in localStorage)
  var root = document.documentElement;
  var toggleBtn = document.getElementById('theme-toggle');
  var toggleLabel = toggleBtn ? toggleBtn.querySelector('.theme-label') : null;

  function syncThemeUI(theme) {
    if (!toggleBtn || !toggleLabel) return;
    if (theme === 'light') {
      toggleLabel.textContent = 'Dark';
      toggleBtn.setAttribute('aria-label', 'Switch to dark mode');
    } else {
      toggleLabel.textContent = 'Light';
      toggleBtn.setAttribute('aria-label', 'Switch to light mode');
    }
  }

  var initialTheme = root.getAttribute('data-theme') || 'dark';
  syncThemeUI(initialTheme);

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      var next = current === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      localStorage.setItem('om-theme', next);
      syncThemeUI(next);
    });
  }

  // 2. Copy email button with tactile confirmation
  var copyBtn = document.getElementById('copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email') || 'omar.yaxya@gmail.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          var original = copyBtn.textContent;
          copyBtn.textContent = 'Copied';
          setTimeout(function () {
            copyBtn.textContent = original;
          }, 1800);
        });
      }
    });
  }
})();
