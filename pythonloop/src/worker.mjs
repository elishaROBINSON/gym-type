function privacyPolicy(request, env) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
  const country = request.cf?.country;
  const europeanCountries = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');
  const requiresOptIn = !/^[A-Z]{2}$/.test(country ?? '') ||
    request.cf?.isEUCountry === '1' ||
    europeanCountries.includes(country) || ['AE', 'XX', 'T1'].includes(country) ||
    request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1';
  // Add a country only after reviewing the notice and both analytics and replay for that jurisdiction.
  const optOutCountries = (env.PRIVACY_OPT_OUT_COUNTRIES ?? '').split(',').map(value => value.trim());
  return Response.json({ defaultEnabled: !requiresOptIn && optOutCountries.includes(country) }, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

const practiceEvents = new Set([
  'practice_drill_opened', 'practice_typing_started', 'practice_typing_error',
  'practice_typing_recovered', 'practice_typing_progress', 'practice_drill_finished',
  'practice_view_changed',
]);
const campaignSources = ['linkedin', 'reddit', 'hackernews', 'hacker-news', 'hn', 'devto', 'dev.to', 'peerlist', 'devhunt', 'producthunt', 'product-hunt', 'alternativeto', 'libhunt', 'discord', 'wordpress', 'x', 'twitter', 'newsletter'];
const views = ['practice', 'library', 'progress'];
const reasons = ['opened', 'advance', 'auto_advance', 'skip', 'restart', 'reset_session', 'filter_change', 'order_change', 'library'];

function practiceProperties(data) {
  const p = data.properties ?? {};
  const fields = {};
  for (const key of ['drill_id', 'previous_drill_id']) {
    if (typeof p[key] === 'string' && /^[a-z0-9-]{1,64}$/.test(p[key])) fields[key] = p[key];
  }
  if (['Easy', 'Medium', 'Hard'].includes(p.difficulty)) fields.difficulty = p.difficulty;
  if (reasons.includes(p.reason)) fields.reason = p.reason;
  if (views.includes(p.from_view)) fields.from_view = p.from_view;
  if (views.includes(p.to_view)) fields.to_view = p.to_view;
  if ([25, 50, 75].includes(p.milestone)) fields.milestone = p.milestone;
  if (typeof p.had_errors === 'boolean') fields.had_errors = p.had_errors;
  if (data.event === 'practice_typing_started' && typeof p.is_repeat_drill === 'boolean') fields.is_repeat_drill = p.is_repeat_drill;
  if (typeof data.replayId === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.replayId)) {
    fields.$session_id = data.replayId;
  }
  return fields;
}

async function captureAnalytics(request, env) {
  const url = new URL(request.url);
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return new Response(null, { status: 403 });
  }
  if (!env.POSTHOG_PROJECT_TOKEN || !env.POSTHOG_HOST) return new Response(null, { status: 503 });

  let data;
  try {
    const reader = request.body?.getReader();
    let body = '';
    let size = 0;
    const decoder = new TextDecoder();
    if (!reader) return new Response(null, { status: 400 });
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      body += decoder.decode(value, { stream: true });
    }
    data = JSON.parse(body + decoder.decode());
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!(practiceEvents.has(data?.event) || ['$pageview', 'drill_completed'].includes(data?.event)) ||
      typeof data.sessionId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.sessionId)) {
    return new Response(null, { status: 400 });
  }

  const now = Date.now();
  const occurredAt = Number.isSafeInteger(data.occurredAt) && Math.abs(now - data.occurredAt) <= 300_000
    ? data.occurredAt : now;
  try {
    const result = await fetch(new URL('/i/v0/e/', env.POSTHOG_HOST), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        api_key: env.POSTHOG_PROJECT_TOKEN,
        event: data.event,
        distinct_id: data.sessionId,
        timestamp: new Date(occurredAt).toISOString(),
        properties: {
          $current_url: url.origin + '/',
          $process_person_profile: false,
          $geoip_disable: true,
          ...(campaignSources.includes(data.utmSource) ? { utm_source: data.utmSource } : {}),
          ...(practiceEvents.has(data.event) ? practiceProperties(data) : {}),
        },
      }),
    });
    return new Response(null, { status: result.ok ? 204 : 502 });
  } catch {
    return new Response(null, { status: 502 });
  }
}

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === '/api/analytics') {
      return captureAnalytics(request, env);
    }
    if (new URL(request.url).pathname === '/api/privacy-policy') return privacyPolicy(request, env);
    if (new URL(request.url).pathname === '/api/replay-config') return replayConfig(request, env);
    return env.ASSETS.fetch(request);
  },
};

function replayConfig(request, env) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
  if (!env.POSTHOG_PROJECT_TOKEN || !env.POSTHOG_HOST) return new Response(null, { status: 503 });
  return Response.json({ token: env.POSTHOG_PROJECT_TOKEN, host: env.POSTHOG_HOST }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
