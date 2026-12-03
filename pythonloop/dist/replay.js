let enabled = false;
let sdk;
let loading;
const pending = [];

async function loadRecorder() {
  const response = await fetch('/api/replay-config', { credentials: 'omit' });
  if (!response.ok || !enabled) return;
  const { token, host } = await response.json();
  if (!enabled || !token || host !== 'https://us.i.posthog.com') return;

  // Queue initialization for PostHog's HTML snippet loader.
  const queue = window.posthog = [];
  queue._i = [];
  queue.__SV = 1;
  queue._i.push([token, {
    api_host: host,
    defaults: '2026-08-30',
    persistence: 'memory',
    person_profiles: 'never',
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_performance: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    disable_surveys: true,
    advanced_disable_feature_flags: true,
    disable_session_recording: true,
    session_recording: {
      blockSelector: '#editorShell, #librarySearch, #privacyNotice, #newsletterPrompt',
      maskAllInputs: true,
      recordCanvas: false,
      recordCrossOriginIframes: false,
      recordHeaders: false,
      recordBody: false,
    },
    enable_recording_console_log: false,
    loaded(client) {
      sdk = client;
      if (enabled) {
        sdk.startSessionRecording();
        for (const action of pending.splice(0)) capturePracticeAction(action);
      }
      else sdk.opt_out_capturing();
    },
  }, 'posthog']);

  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://us-assets.i.posthog.com/static/1.456.7/array.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

export function setReplayEnabled(value) {
  enabled = value;
  if (!enabled) pending.length = 0;
  if (sdk) {
    if (enabled) {
      sdk.opt_in_capturing({ captureEventName: false });
      sdk.startSessionRecording();
    } else {
      sdk.stopSessionRecording();
      sdk.opt_out_capturing();
    }
  } else if (enabled && !loading) {
    loading = loadRecorder().catch(() => {}).finally(() => { loading = undefined; });
  }
}

export function capturePracticeAction({ event, properties }) {
  if (!enabled) return;
  if (sdk) {
    sdk.capture(event, { ...properties, $current_url: location.origin + '/', $geoip_disable: true });
  } else if (pending.length < 20) {
    pending.push({ event, properties });
  }
}
