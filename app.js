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

  // Project Galleries & Lightbox
  var GALLERIES = {
    rag: {
      title: 'GCP RAG Playground',
      items: [
        {
          src: 'assets/gcp-rag-playground.png',
          label: 'Interface',
          alt: 'Screenshot of the GCP RAG Playground interface showing document ingestion, chunking configuration, and streaming chat with source citations',
          caption: 'Document upload, chunking controls, and streaming Gemini responses with retrieved source citations.'
        }
      ]
    },
    scheduletime: {
      title: 'ScheduleTime',
      items: [
        {
          src: 'assets/scheduletime-timetable.jpg',
          label: 'Timetable',
          alt: 'ScheduleTime Flutter app daily class timetable screen showing Friday lectures and labs',
          caption: 'Daily timetable view organizing recurring lectures, tutorials, and labs.'
        },
        {
          src: 'assets/scheduletime-courses.jpg',
          label: 'Courses',
          alt: 'ScheduleTime Flutter app courses overview listing enrolled classes and total weekly hours',
          caption: 'Courses overview tracking enrolled classes and weekly class duration.'
        },
        {
          src: 'assets/scheduletime-timer.jpg',
          label: 'Study timer',
          alt: 'ScheduleTime Flutter app study and break countdown timer interface',
          caption: 'Built-in study and break timer for focused coursework sessions.'
        }
      ]
    },
    vr: {
      title: 'VR Architectural Showroom',
      items: [
        {
          src: 'assets/vr-tile-plank.jpg',
          label: 'Plank',
          alt: 'VR Architectural Showroom living room scene rendered with light plank floor tiles in Unity',
          caption: 'Unity VR living room previewing light plank floor tiles.'
        },
        {
          src: 'assets/vr-tile-square.jpg',
          label: 'Marble square',
          alt: 'VR Architectural Showroom living room scene rendered with large-format white marble square floor tiles in Unity',
          caption: 'Live tile swap in Unity VR: large-format white marble square tiles.'
        },
        {
          src: 'assets/vr-tile-slate.jpg',
          label: 'Charcoal slate',
          alt: 'VR Architectural Showroom living room scene rendered with dark charcoal slate floor tiles in Unity',
          caption: 'Live tile swap in Unity VR: dark charcoal slate tiles.'
        }
      ]
    }
  };

  function setCardSlide(galleryKey, index) {
    if (typeof document.querySelector !== 'function') return;
    var widget = document.querySelector('[data-gallery-widget="' + galleryKey + '"]');
    var gallery = GALLERIES[galleryKey];
    if (!widget || !gallery || !gallery.items[index]) return;

    var item = gallery.items[index];
    var img = widget.querySelector('.gallery-preview-img');
    var trigger = widget.querySelector('[data-gallery]');
    var pills = widget.querySelectorAll('[data-gallery-switch]');

    if (img) {
      img.setAttribute('src', item.src);
      img.setAttribute('alt', item.alt);
    }
    if (trigger) {
      trigger.setAttribute('data-index', String(index));
    }
    for (var i = 0; i < pills.length; i++) {
      var isActive = Number(pills[i].getAttribute('data-gallery-switch')) === index;
      pills[i].setAttribute('aria-pressed', isActive ? 'true' : 'false');
      if (pills[i].classList) {
        pills[i].classList.toggle('is-active', isActive);
      }
    }
  }

  if (typeof document.querySelectorAll === 'function') {
    var widgets = document.querySelectorAll('[data-gallery-widget]');
    for (var w = 0; w < widgets.length; w++) {
      (function (widget) {
        var galleryKey = widget.getAttribute('data-gallery-widget');
        var buttons = widget.querySelectorAll('[data-gallery-switch]');
        for (var b = 0; b < buttons.length; b++) {
          (function (btn) {
            btn.addEventListener('click', function () {
              var idx = Number(btn.getAttribute('data-gallery-switch')) || 0;
              setCardSlide(galleryKey, idx);
            });
          })(buttons[b]);
        }
      })(widgets[w]);
    }
  }

  // Lightbox controller
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightbox-img');
  var lbTitle = document.getElementById('lightbox-title');
  var lbCounter = document.getElementById('lightbox-counter');
  var lbCaption = document.getElementById('lightbox-caption');
  var lbPills = document.getElementById('lightbox-pills');
  var lbPrev = document.getElementById('lightbox-prev');
  var lbNext = document.getElementById('lightbox-next');
  var lbClose = document.getElementById('lightbox-close');
  var activeGalleryKey = null;
  var activeIndex = 0;
  var lastTrigger = null;

  function renderLightbox() {
    if (!lightbox || !activeGalleryKey || !GALLERIES[activeGalleryKey]) return;
    var gallery = GALLERIES[activeGalleryKey];
    var total = gallery.items.length;
    var item = gallery.items[activeIndex];
    if (!item) return;

    if (lbTitle) lbTitle.textContent = gallery.title;
    if (lbCounter) lbCounter.textContent = total > 1 ? (activeIndex + 1) + ' / ' + total : '';
    if (lbImg) {
      lbImg.setAttribute('src', item.src);
      lbImg.setAttribute('alt', item.alt);
    }
    if (lbCaption) lbCaption.textContent = item.caption;

    var hasMultiple = total > 1;
    if (lbPrev) {
      if (hasMultiple) lbPrev.removeAttribute('hidden');
      else lbPrev.setAttribute('hidden', '');
    }
    if (lbNext) {
      if (hasMultiple) lbNext.removeAttribute('hidden');
      else lbNext.setAttribute('hidden', '');
    }

    if (lbPills && typeof document.createElement === 'function') {
      lbPills.innerHTML = '';
      if (hasMultiple) {
        for (var i = 0; i < total; i++) {
          (function (idx) {
            var pill = document.createElement('button');
            pill.type = 'button';
            pill.className = 'gallery-pill' + (idx === activeIndex ? ' is-active' : '');
            pill.setAttribute('aria-pressed', idx === activeIndex ? 'true' : 'false');
            pill.textContent = gallery.items[idx].label;
            pill.addEventListener('click', function () {
              activeIndex = idx;
              setCardSlide(activeGalleryKey, activeIndex);
              renderLightbox();
            });
            lbPills.appendChild(pill);
          })(i);
        }
      }
    }
  }

  function openLightbox(galleryKey, index, triggerEl) {
    if (!lightbox || !GALLERIES[galleryKey]) return;
    activeGalleryKey = galleryKey;
    activeIndex = index || 0;
    lastTrigger = triggerEl || null;
    lightbox.removeAttribute('hidden');
    if (document.body && document.body.classList) {
      document.body.classList.add('lightbox-open');
    }
    renderLightbox();
    if (lbClose && typeof lbClose.focus === 'function') {
      lbClose.focus();
    }
  }

  function closeLightbox() {
    if (!lightbox || lightbox.getAttribute('hidden') !== null) return;
    lightbox.setAttribute('hidden', '');
    if (document.body && document.body.classList) {
      document.body.classList.remove('lightbox-open');
    }
    activeGalleryKey = null;
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  function stepLightbox(delta) {
    if (!activeGalleryKey || !GALLERIES[activeGalleryKey]) return;
    var total = GALLERIES[activeGalleryKey].items.length;
    if (total <= 1) return;
    activeIndex = (activeIndex + delta + total) % total;
    setCardSlide(activeGalleryKey, activeIndex);
    renderLightbox();
  }

  if (typeof document.querySelectorAll === 'function') {
    var triggers = document.querySelectorAll('[data-gallery]');
    for (var t = 0; t < triggers.length; t++) {
      (function (trigger) {
        trigger.addEventListener('click', function () {
          var key = trigger.getAttribute('data-gallery');
          var idx = Number(trigger.getAttribute('data-index')) || 0;
          openLightbox(key, idx, trigger);
        });
      })(triggers[t]);
    }

    var closeEls = document.querySelectorAll('[data-lightbox-close]');
    for (var c = 0; c < closeEls.length; c++) {
      closeEls[c].addEventListener('click', closeLightbox);
    }
  }

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', function () { stepLightbox(-1); });
  if (lbNext) lbNext.addEventListener('click', function () { stepLightbox(1); });

  if (typeof document.addEventListener === 'function') {
    document.addEventListener('keydown', function (event) {
      if (!activeGalleryKey) return;
      if (event.key === 'Escape') {
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        stepLightbox(-1);
      } else if (event.key === 'ArrowRight') {
        stepLightbox(1);
      }
    });
  }
})();
