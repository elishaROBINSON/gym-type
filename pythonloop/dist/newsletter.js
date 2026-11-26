(() => {
  const prompt = document.getElementById('newsletterPrompt');
  const storageKey = 'gymtype-newsletter-prompt';
  const daysBetweenPrompts = 7;
  const cooldown = daysBetweenPrompts * 24 * 60 * 60 * 1000;
  let shownThisVisit = false;

  window.addEventListener('gymtype:drill-completed', event => {
    if (shownThisVisit || event.detail.sessionCompletions < 3) return;
    const now = Date.now();
    try {
      const lastShown = Number(localStorage.getItem(storageKey));
      if (lastShown && now - lastShown < cooldown) return;
      localStorage.setItem(storageKey, String(now));
    } catch {
      // The per-visit limit still applies if browser storage is disabled.
    }
    shownThisVisit = true;
    prompt.hidden = false;
  });

  document.getElementById('dismissNewsletter').addEventListener('click', () => {
    prompt.hidden = true;
    document.getElementById('input').focus({preventScroll:true});
  });
})();
