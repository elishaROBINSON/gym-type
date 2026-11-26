const shell = (body: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>GymType newsletter</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
         max-width: 34rem; margin: 12vh auto; padding: 0 1.25rem; line-height: 1.5; }
  h1 { font-size: 1.6rem; margin-bottom: .25rem; }
  p.sub { color: #666; margin-top: 0; }
  form { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1.5rem; }
  input[type=email] { flex: 1; padding: .7rem .85rem; font-size: 1rem;
         border: 1px solid #bbb; border-radius: 8px; background: transparent; color: inherit; }
  button { padding: .7rem 1.1rem; font-size: 1rem; border: 0; border-radius: 8px;
         background: #f6821f; color: #fff; font-weight: 600; cursor: pointer; }
  button:disabled { opacity: .6; cursor: default; }
  #msg { margin-top: 1rem; font-size: .95rem; min-height: 1.4em; }
  .ok { color: #1a7f37; } .err { color: #b42318; }
</style>
</head>
<body>${body}</body>
</html>`;

export function signupPage(siteKey: string): Response {
	const html = shell(`
  <h1>GymType</h1>
  <p class="sub">Training tips and product updates. No spam, unsubscribe anytime.</p>
  <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
  <form id="f">
    <input id="email" type="email" name="email" placeholder="you@example.com" required autocomplete="email">
    <button id="b" type="submit">Subscribe</button>
    <label style="flex-basis:100%"><input id="consent" type="checkbox" required> Email me GymType training tips and product updates. I can unsubscribe anytime.</label>
    <div class="cf-turnstile" data-sitekey="${siteKey}" data-action="newsletter_signup"></div>
  </form>
  <p><a href="https://gymtype.dev/privacy.html">Privacy notice</a></p>
  <div id="msg" role="status" aria-live="polite"></div>
  <script>
    const f = document.getElementById('f');
    const msg = document.getElementById('msg');
    const btn = document.getElementById('b');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      btn.disabled = true;
      msg.className = '';
      msg.textContent = 'Sending…';
      try {
        const res = await fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: document.getElementById('email').value, consent: document.getElementById('consent').checked, turnstileToken: new FormData(f).get('cf-turnstile-response') }),
        });
        const data = await res.json();
        msg.className = res.ok ? 'ok' : 'err';
        msg.textContent = data.message || data.error || 'Something went wrong.';
        if (res.ok) f.reset();
      } catch {
        msg.className = 'err';
        msg.textContent = 'Network error. Try again.';
      } finally {
        window.turnstile?.reset();
        btn.disabled = false;
      }
    });
  </script>`);

	return new Response(html, {
		headers: { "content-type": "text/html; charset=utf-8" },
	});
}

export function messagePage(title: string, body: string, status = 200): Response {
	const html = shell(`<h1>${title}</h1><p class="sub">${body}</p>`);
	return new Response(html, {
		status,
		headers: { "content-type": "text/html; charset=utf-8" },
	});
}

export function confirmationPage(): Response {
	return new Response(shell(`<h1>Confirm your subscription</h1>
<p>Click Confirm to receive GymType training tips and product updates.</p>
<form method="post"><button type="submit">Confirm subscription</button></form>`), {
		headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" },
	});
}
