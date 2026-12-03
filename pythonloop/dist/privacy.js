const notice = document.getElementById('privacyNotice');
const settings = document.getElementById('privacySettings');
const accept = document.getElementById('acceptAnalytics');
const decline = document.getElementById('dismissPrivacy');
const key = 'gymtype-posthog-consent-v1';
let replayModule;
let consent;
let sessionId;
let viewed = false;

try { consent = localStorage.getItem(key); } catch {}
notice.hidden = consent === 'granted' || consent === 'denied';

function capture(event, properties, replayId) {
  if (consent !== 'granted' || !crypto.randomUUID) return;
  sessionId ??= crypto.randomUUID();
  void fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, sessionId, properties, replayId }),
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
  if (consent === 'granted') {
    replayModule ??= import('/replay.js').catch(() => { replayModule = undefined; });
  }
  void replayModule?.then(module => module?.setReplayEnabled(consent === 'granted')).catch(() => {});
}

function save(value) {
  consent = value;
  updateReplay();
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
window.addEventListener('gymtype:practice-action', ({ detail }) => {
  if (consent !== 'granted') return;
  if (replayModule) {
    void replayModule.then(module => capture(detail.event, detail.properties, module?.currentReplayId()));
  } else capture(detail.event, detail.properties);
});
capturePageView();
updateReplay();
