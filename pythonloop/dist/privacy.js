const notice = document.getElementById('privacyNotice');
const settings = document.getElementById('privacySettings');
const message = document.getElementById('privacyMessage');
const form = document.getElementById('privacyChoices');
const accept = document.getElementById('acceptAnalytics');
const decline = document.getElementById('dismissPrivacy');
const fields = {
  audience: document.getElementById('privacyAudience'),
  drills: document.getElementById('privacyDrills'),
  replay: document.getElementById('privacyReplay'),
};
const key = 'gymtype-posthog-preferences-v2';
const categories = Object.keys(fields);
const choices = enabled => ({ audience: enabled, drills: enabled, replay: enabled });
let preference;
let effective = choices(false);
let replayModule;
let replay;
let lastEventTime = 0;
let sessionId;
let viewed = false;
const campaignSources = ['linkedin', 'reddit', 'hackernews', 'hacker-news', 'hn', 'devto', 'dev.to', 'peerlist', 'devhunt', 'producthunt', 'product-hunt', 'alternativeto', 'libhunt', 'discord', 'wordpress', 'x', 'twitter', 'newsletter'];
const requestedSource = new URLSearchParams(location.search).get('utm_source')?.trim().toLowerCase();
const utmSource = campaignSources.includes(requestedSource) ? requestedSource : undefined;

function readPreference() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && categories.every(category => typeof saved[category] === 'boolean')) return saved;
    if (localStorage.getItem('gymtype-posthog-consent-v1') === 'denied') return choices(false);
  } catch {}
}

function capture(event, properties, replayId) {
  const category = event === '$pageview' ? 'audience' : 'drills';
  if (!effective[category] || !crypto.randomUUID) return;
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

function applyPreference(next) {
  if (effective.audience && !next.audience) viewed = false;
  if ((!next.audience && effective.audience) || (!next.drills && effective.drills)) sessionId = undefined;
  effective = next;
  if (effective.audience && !viewed) {
    viewed = true;
    capture('$pageview');
  }
  if (effective.replay) {
    replayModule ??= import('/replay.js').catch(() => { replayModule = undefined; });
  }
  void replayModule?.then(module => {
    replay = module;
    replay?.setReplayEnabled(effective.replay);
  }).catch(() => {});
}

function showNotice(moveFocus = false) {
  for (const category of categories) fields[category].checked = effective[category];
  notice.hidden = false;
  if (moveFocus) fields.audience.focus();
}

function save(next) {
  preference = next;
  try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  applyPreference(next);
  notice.hidden = true;
  settings.focus();
}

settings.addEventListener('click', () => showNotice(true));
accept.addEventListener('click', () => save(choices(true)));
decline.addEventListener('click', () => save(choices(false)));
form.addEventListener('submit', event => {
  event.preventDefault();
  save(Object.fromEntries(categories.map(category => [category, fields[category].checked])));
});
window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return;
  preference = readPreference();
  applyPreference(preference ?? choices(false));
  if (preference) notice.hidden = true;
});
window.addEventListener('gymtype:drill-completed', () => capture('drill_completed'));
window.addEventListener('gymtype:practice-action', ({ detail }) => {
  if (!effective.drills) return;
  capture(detail.event, detail.properties, effective.replay ? replay?.currentReplayId() : undefined);
});

async function initializePrivacy() {
  preference = readPreference();
  if (preference) {
    applyPreference(preference);
    return;
  }
  const signal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  if (!signal) {
    const policy = await fetch('/api/privacy-policy', {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    }).then(response => response.ok ? response.json() : null).catch(() => null);
    if (preference) return;
    if (policy?.defaultEnabled === true) {
      message.textContent = 'GymType uses PostHog for audience counts, drill activity, and session replay. Use Decline all or choose which to turn off.';
      notice.hidden = false;
      applyPreference(choices(true));
      showNotice();
      return;
    }
  }
  showNotice();
}

void initializePrivacy();
