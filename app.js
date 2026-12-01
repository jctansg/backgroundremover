/*
 * Background Remover — application logic
 *
 * ES module. Imports { t, applyStaticI18n } from ./i18n.js and translates the
 * static markup on boot. All user-facing strings go through t().
 *
 * Storage: localStorage key 'backgroundremover:theme' (light/dark theme only).
 * Deps: @imgly/background-removal via jsDelivr (+esm) and JSZip via CDN <script>.
 */

  import { t, applyStaticI18n } from './i18n.js';

  // Translate all static markup (data-i18n attributes) up front.
  applyStaticI18n();

  // Language selector: custom dropdown — the button face swaps to a short
  // code on small screens via CSS, while the menu always lists full names.
  const langSelect = document.getElementById('langSelect');
  if (langSelect) {
    const langBtn = langSelect.querySelector('.lang-btn');
    const langMenu = langSelect.querySelector('.lang-menu');
    const langItems = [...langMenu.querySelectorAll('li')];
    const langFull = langBtn.querySelector('.lang-full');
    const langCode = langBtn.querySelector('.lang-code');
    const curFile = location.pathname.split('/').pop() || 'index.html';

    /**
     * Mark the menu item matching the current page as selected and sync the button label.
     * @returns {void}
     * Side effect: writes textContent into the button's name/code spans.
     */
    const markLang = () => {
      langItems.forEach(li => {
        const on = li.dataset.value === curFile;
        li.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) { langFull.textContent = li.dataset.full; langCode.textContent = li.dataset.code; }
      });
    };
    /**
     * Hide the language menu and reset the button's expanded state.
     * @returns {void} Side effect: toggles hidden/aria-expanded on the menu elements.
     */
    const closeLang = () => {
      langMenu.hidden = true;
      langBtn.setAttribute('aria-expanded', 'false');
    };
    markLang();
    langBtn.addEventListener('click', e => {
      e.stopPropagation();
      const open = langMenu.hidden;
      langMenu.hidden = !open;
      langBtn.setAttribute('aria-expanded', String(open));
    });
    langItems.forEach(li => li.addEventListener('click', () => { location.href = li.dataset.value; }));
    document.addEventListener('click', e => { if (!langSelect.contains(e.target)) closeLang(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLang(); });
  }

  // Share button: use the native share sheet when available, otherwise copy
  // the page URL to the clipboard and confirm with a toast.
  const shareBtn = document.getElementById('shareBtn');
  if (shareBtn) shareBtn.addEventListener('click', async () => {
    const data = { title: document.title, url: location.href };
    try {
      if (navigator.share) { await navigator.share(data); }
      else {
        await navigator.clipboard.writeText(location.href);
        showToast(t('nav.copied'));
      }
    } catch (e) {}
  });
  // ---------- Footer share + contact dialog ----------
  const footShare = document.getElementById('footShare');
  if (footShare && shareBtn) footShare.addEventListener('click', () => shareBtn.click());

  const contactSheet = document.getElementById('contactSheet');
  const contactBtns = document.querySelectorAll('[data-contact-open]');
  const contactForm = document.getElementById('contactForm');
  const contactStatus = document.getElementById('contactStatus');
  const cfSend = document.getElementById('cfSend');

  /**
   * Hide the contact dialog.
   * @returns {void} Side effect: sets the sheet's hidden attribute (no-op if absent).
   */
  function closeContact(){ if (contactSheet) contactSheet.hidden = true; }
  contactBtns.forEach(btn => btn.addEventListener('click', () => {
    if (!contactSheet) return;
    contactStatus.hidden = true; contactStatus.textContent = '';
    contactStatus.className = 'cStatus';
    contactSheet.hidden = false;
    const n = document.getElementById('cfName'); if (n) n.focus();
  }));
  document.querySelectorAll('[data-close-contact]').forEach(el => el.addEventListener('click', closeContact));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && contactSheet && !contactSheet.hidden) closeContact(); });

  if (contactForm) contactForm.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (cfSend.disabled) return;
    /**
     * Show a status message inside the contact form.
     * @param {string} msg - message text
     * @param {boolean} ok - true for success styling, false for error styling
     * @returns {void} Side effect: unhides and rewrites #contactStatus.
     */
    const status = (msg, ok) => {
      contactStatus.hidden = false;
      contactStatus.textContent = msg;
      contactStatus.className = 'cStatus ' + (ok ? 'ok' : 'err');
    };
    const name = document.getElementById('cfName').value.trim();
    const email = document.getElementById('cfEmail').value.trim();
    const message = document.getElementById('cfMessage').value.trim();
    if (!name) { status(t('contact.errName'), false); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status(t('contact.errEmail'), false); return; }
    if (message.length < 10) { status(t('contact.errMessage'), false); return; }
    cfSend.disabled = true;
    const sendLabel = cfSend.querySelector('span');
    const oldLabel = sendLabel ? sendLabel.textContent : '';
    if (sendLabel) sendLabel.textContent = t('contact.sending');
    try {
      const body = new URLSearchParams({
        name, email, message,
        // Honeypot: bots fill the hidden "website" field; humans never see it.
        website: document.querySelector('#contactForm [name="website"]').value || ''
      });
      const res = await fetch('https://jctansg.alwaysdata.net/contact/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        contactForm.reset();
        status(t('contact.success'), true);
        setTimeout(closeContact, 2200);
      } else {
        status(t('contact.error'), false);
      }
    } catch (e) {
      status(t('contact.error'), false);
    } finally {
      cfSend.disabled = false;
      if (sendLabel) sendLabel.textContent = oldLabel;
    }
  });


  // Import the background-removal library straight from a CDN.
  // "type=module" means this script can use modern features like import/export.
  import { removeBackground } from 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';

  // --- Grab references to the page elements we'll need ---
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  const progressWrap = document.getElementById('progressWrap');
  const progressFill = document.getElementById('progressFill');
  const progressPct = document.getElementById('progressPct');
  const progressText = document.getElementById('progressText');
  const result = document.getElementById('result');
  const origImg = document.getElementById('origImg');
  const resultImg = document.getElementById('resultImg');
  const downloadBtn = document.getElementById('downloadBtn');
  const resetBtn = document.getElementById('resetBtn');
  const results = document.getElementById('results');
  const resultsGrid = document.getElementById('resultsGrid');
  const resultsSub = document.getElementById('resultsSub');
  const downloadAllBtn = document.getElementById('downloadAllBtn');
  const lightbox = document.getElementById('lightbox');
  const lightboxName = document.getElementById('lightboxName');
  const lightboxOrig = document.getElementById('lightboxOrig');
  const lightboxResult = document.getElementById('lightboxResult');
  const lightboxDownload = document.getElementById('lightboxDownload');
  const lightboxClose = document.getElementById('lightboxClose');
  const toast = document.getElementById('toast');

  // resultBlob = the finished transparent image; resultUrl = a temporary
  // browser URL that lets an <img> tag display a file that only exists in memory.
  let resultBlob = null;
  let resultUrl = null;
  // batchItems = one record per image in a multi-file run:
  // { name, origUrl, blob, outUrl }
  let batchItems = [];

  /**
   * Show a small notification toast that auto-hides after ~3.2 s.
   * Repeated calls restart the hide timer so rapid messages don't flicker.
   * @param {string} msg - localized message text
   * @returns {void} Side effect: sets #toast text and toggles its .show class.
   */
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._t); // cancel any toast timer already running
    toast._t = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  /**
   * Update the progress bar width, percentage label, and optional stage text.
   * @param {number} pct - completion 0–100
   * @param {string} [label] - optional stage label (e.g. "Downloading…")
   * @returns {void} Side effect: writes styles/textContent on progress elements.
   */
  function setProgress(pct, label) {
    progressFill.style.width = pct + '%';
    progressPct.textContent = Math.round(pct) + '%';
    if (label) progressText.textContent = label;
  }

  /**
   * Pick the segmentation model based on the browser-reported connection.
   * @returns {string} model id — 'isnet_quint8' for very slow connections, else 'isnet_fp16'
   * Business rule: quality wins unless the network is measurably slow; an
   * unmeasurable connection (no Network Information API) defaults to quality.
   */
  function pickModel() {
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return 'isnet_fp16'; // can't measure → prefer quality
    const slowType = c.effectiveType === 'slow-2g' || c.effectiveType === '2g';
    const slowSpeed = typeof c.downlink === 'number' && c.downlink < 1.5; // Mbps
    return (slowType || slowSpeed) ? 'isnet_quint8' : 'isnet_fp16';
  }

  /**
   * Escape user-controlled text before interpolating it into HTML.
   * @param {string} s - raw text (typically a filename)
   * @returns {string} HTML-safe string — prevents filenames from injecting markup.
   */
  function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  /* ---------- Batch pipeline ---------- */
  /**
   * Entry point for picked/dropped files: filters to images, skips oversized
   * ones with a warning, then routes to single or batch processing.
   * @param {FileList|File[]} fileList - files from input.change or drop event
   * @returns {void} Side effect: may call processFile() or processBatch().
   */
  function addFiles(fileList) {
    const files = [...fileList].filter(f => f.type.startsWith('image/'));
    if (!files.length) {
      showToast(t('toast.noImages'));
      return;
    }
    // Skip oversized files with a warning instead of failing the whole batch.
    const ok = files.filter(f => {
      if (f.size > 30 * 1024 * 1024) {
        showToast(t('toast.tooLargeSkip', { name: f.name }));
        return false;
      }
      return true;
    });
    if (!ok.length) return;
    if (ok.length === 1) processFile(ok[0]);
    else processBatch(ok);
  }

  /**
   * Process several images sequentially (the model is memory-heavy, so no
   * parallel runs). Overall progress = finished files + current file's own %.
   * @param {File[]} files - image files to process
   * @returns {Promise<void>} resolves when all files are done; failures are
   * toasted and skipped rather than thrown, so one bad image never kills the batch.
   * Side effect: fills #resultsGrid with batch cards.
   */
  async function processBatch(files) {
    result.classList.remove('visible');
    results.classList.remove('visible');
    clearBatch();
    progressWrap.classList.add('visible');
    setProgress(0, t('prog.preparingMany', { n: files.length }));

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProgress((i / files.length) * 100, t('prog.processingOf', { i: i + 1, n: files.length }));
      try {
        const blob = await removeBackground(file, {
          progress: (key, current, total) => {
            // Map this file's progress into its slice of the overall bar.
            const local = total ? current / total : 0;
            const pct = ((i + local) / files.length) * 100;
            const label = key === 'fetch' ? t('prog.fetch')
              : key === 'compute' ? t('prog.compute')
              : t('prog.processing');
            setProgress(Math.max(2, pct), `${i + 1}/${files.length} · ${label}`);
          },
          model: pickModel()
        });
        const item = { name: file.name, origUrl: URL.createObjectURL(file), blob, outUrl: null };
        item.outUrl = URL.createObjectURL(blob);
        batchItems.push(item);
        resultsGrid.appendChild(buildBatchCard(item));
      } catch (err) {
        // One bad image shouldn't kill the whole batch — skip it and continue.
        console.error(err);
        showToast(t('toast.processFail', { name: file.name }));
      }
    }

    setProgress(100, t('prog.done'));
    setTimeout(() => {
      progressWrap.classList.remove('visible');
      if (batchItems.length) {
        resultsSub.textContent = batchItems.length === 1 ? t('sub.one', { n: batchItems.length }) : t('sub.many', { n: batchItems.length });
        results.classList.add('visible');
        results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        showToast(t('toast.noneProcessed'));
      }
    }, 400);
  }

  /**
   * Build one batch result card: original|result thumbnails, filename,
   * download and remove buttons.
   * @param {object} item - batch record { name, origUrl, blob, outUrl }
   * @returns {HTMLElement} the assembled .batch-card element
   * Side effect: attaches click handlers that download, delete, or open the item.
   */
  function buildBatchCard(item) {
    const card = document.createElement('div');
    card.className = 'batch-card';
    const safeName = escapeHtml(item.name);
    card.innerHTML = `
      <div class="pair">
        <div class="cell"><span class="tag">${t('lbl.original')}</span><img src="${item.origUrl}" alt="${t('lbl.original')} ${safeName}" /></div>
        <div class="cell checker"><span class="tag">${t('card.result')}</span><img src="${item.outUrl}" alt="${t('lbl.removed')}" /></div>
      </div>
      <div class="body">
        <div class="fname" title="${safeName}">${safeName}</div>
        <div class="mini-actions">
          <button class="btn btn-primary" type="button">${t('card.download')}</button>
          <button class="btn btn-ghost rm" type="button" data-rm aria-label="${t('card.remove')} ${safeName}">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>`;
    card.querySelector('.btn-primary').addEventListener('click', e => {
      e.stopPropagation(); // don't also open the lightbox
      const a = document.createElement('a');
      a.href = item.outUrl;
      a.download = item.name.replace(/\.[^.]+$/, '') + '.png';
      a.click();
    });
    // Remove button: free this item's URLs and drop its card.
    card.querySelector('[data-rm]').addEventListener('click', e => {
      e.stopPropagation();
      const idx = batchItems.indexOf(item);
      if (idx > -1) batchItems.splice(idx, 1);
      URL.revokeObjectURL(item.origUrl);
      URL.revokeObjectURL(item.outUrl);
      if (lightboxItem === item) closeLightbox(); // don't show a dead image
      card.remove();
      if (!batchItems.length) results.classList.remove('visible');
      else resultsSub.textContent = batchItems.length === 1 ? t('sub.one', { n: batchItems.length }) : t('sub.many', { n: batchItems.length });
    });
    // Clicking anywhere else on the card opens the enlarged before/after view.
    card.addEventListener('click', () => openLightbox(item));
    return card;
  }

  /**
   * Free every in-memory object URL and empty the batch grid.
   * @returns {void} Side effect: revokes all batch URLs, resets batchItems,
   * clears #resultsGrid. Call before starting a new run to avoid leaks.
   */
  function clearBatch() {
    batchItems.forEach(it => { URL.revokeObjectURL(it.origUrl); URL.revokeObjectURL(it.outUrl); });
    batchItems = [];
    resultsGrid.innerHTML = '';
  }

  /* ---------- Single-image processing ---------- */
  /**
   * Main entry point for single-image processing: validate the file, preview
   * it immediately, then run the on-device AI model via removeBackground().
   * @param {File} file - image file to process
   * @returns {void} Side effect: drives progress bar, result view, toasts.
   * Errors are caught and reported via toast; never throws to the caller.
   */
  function processFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast(t('toast.noImage'));
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      showToast(t('toast.tooLarge'));
      return;
    }

    // Free the previous in-memory URL so we don't leak memory, then
    // create a new one pointing at the file the user just picked.
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = URL.createObjectURL(file);
    origImg.src = resultUrl; // show the "before" preview right away

    // Hide any old single-image result or batch grid, and show the progress bar.
    result.classList.remove('visible');
    clearBatch(); // frees previous batch image URLs and empties the grid
    results.classList.remove('visible');
    progressWrap.classList.add('visible');
    setProgress(2, t('prog.preparing'));

    // removeBackground() runs the segmentation model in the browser.
    // The progress callback fires as the model downloads and processes.
    removeBackground(file, {
      progress: (key, current, total) => {
        // Convert "item X of Y" into a percentage (guard against total = 0).
        const pct = total ? (current / total) * 100 : 0;
        // Give each stage a friendly label.
        const label = key === 'fetch' ? t('prog.fetch')
          : key === 'compute' ? t('prog.compute')
          : t('prog.processing');
        setProgress(Math.max(2, pct), label); // never show less than 2%
      },
      // Balanced quality/size model on normal connections; the small
      // quantized variant only when the connection is very slow.
      // Use 'isnet' (~176 MB) for absolute maximum quality.
      model: pickModel()
    }).then(blob => {
      // Success: the library returns a Blob (raw image data) we can display/download.
      resultBlob = blob;
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = URL.createObjectURL(blob);
      resultImg.src = resultUrl;
      setProgress(100, t('prog.done'));
      // Brief pause at 100% so the user sees "Done!" before we swap views.
      setTimeout(() => {
        progressWrap.classList.remove('visible');
        result.classList.add('visible');
        result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 400);
    }).catch(err => {
      // Something failed — log details for debugging and tell the user nicely.
      console.error(err);
      progressWrap.classList.remove('visible');
      showToast(t('toast.wrong'));
    });
  }

  /* ---------- File input & dropzone ---------- */
  // --- Ways to pick a file: click, keyboard, or drag & drop ---

  // Clicking the dropzone opens the hidden file picker.
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', e => {
    // Enter or Space should also open the picker (keyboard accessibility).
    if (e.key === 'Enter' || e.key === ' ') fileInput.click();
  });
  // Fires when the user picks file(s) in the OS dialog.
  fileInput.addEventListener('change', e => {
    addFiles(e.target.files);
    e.target.value = ''; // allow re-picking the same file later
  });

  // Drag-over events: highlight the dropzone while a file hovers over it.
  ['dragenter', 'dragover'].forEach(ev =>
    dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('dragover'); })
  );
  // Drag-leave/drop events: remove the highlight.
  // preventDefault on "drop" is required — otherwise the browser opens the file instead.
  ['dragleave', 'drop'].forEach(ev =>
    dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('dragover'); })
  );
  dropzone.addEventListener('drop', e => addFiles(e.dataTransfer.files));

  // Download button: turn the result Blob into a downloadable file.
  downloadBtn.addEventListener('click', () => {
    if (!resultBlob) return;
    const a = document.createElement('a'); // make a temporary <a> link…
    a.href = URL.createObjectURL(resultBlob); // …pointing at our image data…
    a.download = 'nobg-image.png';            // …with a filename…
    a.click();                                // …then "click" it to trigger the download.
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); // clean up the temp URL
  });

  // Reset button: wipe state and go back to the upload view.
  resetBtn.addEventListener('click', () => {
    result.classList.remove('visible');
    progressWrap.classList.remove('visible');
    fileInput.value = ''; // clear the picker so the same file can be chosen again
    if (resultUrl) { URL.revokeObjectURL(resultUrl); resultUrl = null; }
    resultBlob = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // "Download all" zips every processed PNG into one file (JSZip runs locally).
  downloadAllBtn.addEventListener('click', async () => {
    if (!batchItems.length) return;
    downloadAllBtn.disabled = true;
    try {
      const zip = new JSZip();
      batchItems.forEach(it => {
        zip.file(it.name.replace(/\.[^.]+$/, '') + '.png', it.blob);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'background-removed.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      showToast(batchItems.length === 1 ? t('toast.dlOne', { n: batchItems.length }) : t('toast.dlMany', { n: batchItems.length }));
    } catch (err) {
      console.error(err);
      showToast(t('toast.zipFail'));
    } finally {
      downloadAllBtn.disabled = false;
    }
  });

  /* ---------- Lightbox ---------- */
  // --- Lightbox: enlarged view of one batch result ---
  let lightboxItem = null;

  /**
   * Open the lightbox showing one batch item's before/after images.
   * @param {object} item - batch record { name, origUrl, outUrl }
   * @returns {void} Side effect: fills lightbox elements, adds .open class,
   * locks body scroll.
   */
  function openLightbox(item) {
    lightboxItem = item;
    lightboxName.textContent = item.name; // textContent can't inject markup
    lightboxOrig.src = item.origUrl;
    lightboxResult.src = item.outUrl;
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden'; // stop background scrolling
  }

  /**
   * Close the lightbox and release the reference to its item.
   * @returns {void} Side effect: removes .open class, restores body scroll.
   */
  function closeLightbox() {
    lightbox.classList.remove('open');
    lightboxItem = null;
    document.body.style.overflow = '';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxDownload.addEventListener('click', () => {
    if (!lightboxItem) return;
    const a = document.createElement('a');
    a.href = lightboxItem.outUrl;
    a.download = lightboxItem.name.replace(/\.[^.]+$/, '') + '.png';
    a.click();
  });
  // Click the dark backdrop (not the panel) to close.
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  // Escape key closes the lightbox too.
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && lightbox.classList.contains('open')) closeLightbox();
  });

  /* ---------- Theme ---------- */
  // --- Light/dark theme toggle ---
  const themeToggle = document.getElementById('themeToggle');

  /**
   * Keep the theme toggle's label/tooltip in sync with the active theme.
   * @returns {void} Side effect: writes aria-label and title attributes.
   */
  function syncThemeLabel() {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeToggle.setAttribute('aria-label', dark ? t('theme.toLight') : t('theme.toDark'));
    themeToggle.setAttribute('title', dark ? t('theme.light') : t('theme.dark'));
  }

  themeToggle.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    // Flip the theme attribute on <html>; CSS variables do the rest.
    document.documentElement.dataset.theme = dark ? 'light' : 'dark';
    // Remember the choice so it survives a page reload (wrapped in try/catch
    // because localStorage can throw in private browsing modes).
    try { localStorage.setItem('backgroundremover:theme', dark ? 'light' : 'dark'); } catch (e) {}
    syncThemeLabel();
  });

  syncThemeLabel();
