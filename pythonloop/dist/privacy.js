const notice = document.getElementById('privacyNotice');
const settings = document.getElementById('privacySettings');
const accept = document.getElementById('acceptAnalytics');
const decline = document.getElementById('dismissPrivacy');
const analyticsChoice = document.getElementById('analyticsConsent');
const replayChoice = document.getElementById('replayConsent');
const replayKey = 'gymtype-replay-consent-v1';
let replayConsent;
let replayModule;
const key = 'gymtype-analytics-consent-v1';
let consent;
let sessionId;
let viewed = false;

try {
  consent = localStorage.getItem(key);
  replayConsent = localStorage.getItem(replayKey);
} catch {}
analyticsChoice.checked = consent === 'granted';
replayChoice.checked = replayConsent === 'granted';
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

function updateReplay() {
  if (replayConsent === 'granted') {
    replayModule ??= import('/replay.js').catch(() => { replayModule = undefined; });
  }
  void replayModule?.then(module => module?.setReplayEnabled(replayConsent === 'granted')).catch(() => {});
}

function save(value, replayValue) {
  replayConsent = replayValue;
  replayChoice.checked = replayValue === 'granted';
  analyticsChoice.checked = value === 'granted';
  try { localStorage.setItem(replayKey, replayValue); } catch {}
  updateReplay();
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
accept.addEventListener('click', () => save(analyticsChoice.checked ? 'granted' : 'denied', replayChoice.checked ? 'granted' : 'denied'));
decline.addEventListener('click', () => save('denied', 'denied'));
window.addEventListener('gymtype:drill-completed', () => capture('drill_completed'));
capturePageView();

updateReplay();
