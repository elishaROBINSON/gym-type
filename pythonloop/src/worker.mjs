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
  if (!['$pageview', 'drill_completed'].includes(data?.event) ||
      typeof data.sessionId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.sessionId)) {
    return new Response(null, { status: 400 });
  }

  try {
    const result = await fetch(new URL('/i/v0/e/', env.POSTHOG_HOST), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        api_key: env.POSTHOG_PROJECT_TOKEN,
        event: data.event,
        distinct_id: data.sessionId,
        properties: {
          $current_url: url.origin + '/',
          $process_person_profile: false,
          $geoip_disable: true,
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
