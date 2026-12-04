(function () {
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
      syncThemeUI(next);
      try {
        localStorage.setItem('om-theme', next);
      } catch (error) {
        console.warn('Theme changed, but the preference could not be saved.', error);
      }
    });
  }

  var copyBtn = document.getElementById('copy-email');
  var copyStatus = document.getElementById('copy-status');
  if (copyBtn) {
    copyBtn.addEventListener('click', async function () {
      if (copyBtn.disabled) return;
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        copyStatus.textContent = 'Copy is unavailable in this browser. Use the email link instead.';
        return;
      }

      var original = copyBtn.textContent;
      copyBtn.disabled = true;
      copyBtn.textContent = 'Copying...';
      copyStatus.textContent = '';
      try {
        await navigator.clipboard.writeText(copyBtn.getAttribute('data-email'));
      } catch (error) {
        console.error('Email address could not be copied.', error);
        copyStatus.textContent = 'Could not copy the email address. Use the email link instead.';
        copyBtn.textContent = original;
        copyBtn.disabled = false;
        return;
      }

      copyBtn.textContent = 'Copied';
      copyStatus.textContent = 'Email address copied.';
      setTimeout(function () {
        copyBtn.textContent = original;
        copyBtn.disabled = false;
      }, 1800);
    });
  }
})();
