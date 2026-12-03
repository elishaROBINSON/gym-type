const notice = document.getElementById('privacyNotice');
const settings = document.getElementById('privacySettings');
const accept = document.getElementById('acceptAnalytics');
const decline = document.getElementById('dismissPrivacy');
const key = 'gymtype-posthog-consent-v1';
let replayModule;
let replay;
let lastEventTime = 0;
let consent;
let sessionId;
let viewed = false;
const campaignSources = ['linkedin', 'reddit', 'hackernews', 'hacker-news', 'hn', 'devto', 'dev.to', 'peerlist', 'devhunt', 'producthunt', 'product-hunt', 'alternativeto', 'libhunt', 'discord', 'wordpress', 'x', 'twitter', 'newsletter'];
const requestedSource = new URLSearchParams(location.search).get('utm_source')?.trim().toLowerCase();
const utmSource = campaignSources.includes(requestedSource) ? requestedSource : undefined;

try { consent = localStorage.getItem(key); } catch {}
notice.hidden = consent === 'granted' || consent === 'denied';

function capture(event, properties, replayId) {
  if (consent !== 'granted' || !crypto.randomUUID) return;
  sessionId ??= crypto.randomUUID();
  lastEventTime = Math.max(Date.now(), lastEventTime + 1);
  void fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, sessionId, properties, replayId, utmSource, occurredAt: lastEventTime }),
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
  void replayModule?.then(module => {
    replay = module;
    replay?.setReplayEnabled(consent === 'granted');
  }).catch(() => {});
}

function save(value) {
  consent = value;
  updateReplay();
  if (value === 'denied') {
    sessionId = undefined;
    viewed = false;
  }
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
  capture(detail.event, detail.properties, replay?.currentReplayId());
});
capturePageView();
updateReplay();
