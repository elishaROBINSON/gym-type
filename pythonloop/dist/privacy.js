const notice = document.getElementById('privacyNotice');
const settings = document.getElementById('privacySettings');
const accept = document.getElementById('acceptAnalytics');
const decline = document.getElementById('dismissPrivacy');
const key = 'gymtype-analytics-consent-v1';
let consent;
let sessionId;
let viewed = false;

try { consent = localStorage.getItem(key); } catch {}
notice.hidden = consent === 'granted' || consent === 'denied';

function capture(event) {
  if (consent !== 'granted' || !crypto.randomUUID) return;
  sessionId ??= crypto.randomUUID();
  void fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, sessionId }),
    keepalive: true,
    credentials: 'omit',
  }).catch(() => {});
}

function capturePageView() {
  if (consent !== 'granted' || viewed) return;
  viewed = true;
  capture('$pageview');
}

function save(value) {
  consent = value;
  if (value === 'denied') sessionId = undefined;
  try { localStorage.setItem(key, value); } catch {}
  notice.hidden = true;
  settings.focus();
  capturePageView();
}

settings.addEventListener('click', () => {
  notice.hidden = false;
  accept.focus();
});
accept.addEventListener('click', () => save('granted'));
decline.addEventListener('click', () => save('denied'));
window.addEventListener('gymtype:drill-completed', () => capture('drill_completed'));
capturePageView();
