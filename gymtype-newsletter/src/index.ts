import { signupPage, messagePage, confirmationPage } from "./pages";

export interface Env {
	EMAIL: SendEmail;
	DB: D1Database;
	SEND_QUEUE: Queue<SendJob>;
	SENDER_ADDRESS: string;
	SITE_URL: string;
	ADMIN_TOKEN: string;
	TURNSTILE_SECRET_KEY: string;
	TURNSTILE_SITE_KEY: string;
}

interface SendJob {
	campaignId: string;
	email: string;
	subject: string;
	html: string;
	text: string;
	unsubscribeUrl: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		const { pathname } = url;

		if (request.method === "GET" && pathname === "/") return signupPage(env.TURNSTILE_SITE_KEY);
		if (request.method === "POST" && pathname === "/api/subscribe") return subscribe(request, env);
		if (pathname === "/confirm") {
			if (request.method === "GET") return confirmationPage();
			if (request.method === "POST") return confirm(url, env);
		}
		if (request.method === "GET" && pathname === "/unsubscribe") return unsubscribe(url, env);
		if (request.method === "POST" && pathname === "/api/campaigns") return startCampaign(request, env);
		if (request.method === "GET" && pathname === "/api/stats") return stats(request, env);

		return new Response("Not found", { status: 404 });
	},

	async queue(batch: MessageBatch<SendJob>, env: Env): Promise<void> {
		for (const msg of batch.messages) {
			const job = msg.body;
			const token = new URL(job.unsubscribeUrl).searchParams.get("token");
			const eligible = await env.DB.prepare(
				"SELECT 1 FROM subscribers WHERE email = ? AND token = ? AND status = 'confirmed' AND verified_opt_in_at IS NOT NULL",
			).bind(job.email, token).first();
			if (!eligible) {
				msg.ack();
				continue;
			}

			const html = `${job.html}
<hr style="border:none;border-top:1px solid #ddd;margin:24px 0">
<p style="font-size:12px;color:#666">
You are receiving this because you subscribed at gymtype.dev.
<a href="${job.unsubscribeUrl}">Unsubscribe</a>
</p>`;
			const text = `${job.text}\n\n---\nUnsubscribe: ${job.unsubscribeUrl}`;

			try {
				const result = await env.EMAIL.send({
					from: { email: env.SENDER_ADDRESS, name: "GymType" },
					to: job.email,
					subject: job.subject,
					html,
					text,
				});
				await record(env, job, "sent", result.messageId, null);
				msg.ack();
			} catch (err) {
				const code = (err as { code?: string }).code ?? "UNKNOWN";

				if (code === "E_RECIPIENT_SUPPRESSED") {
					// Bounced or complained previously: never retry, just record it.
					await record(env, job, "suppressed", null, code);
					msg.ack();
				} else if (code === "E_RATE_LIMIT_EXCEEDED") {
					msg.retry({ delaySeconds: 30 });
				} else if (code === "E_DAILY_LIMIT_EXCEEDED") {
					// Quota resets daily; park the message and try again later.
					msg.retry({ delaySeconds: 3600 });
				} else {
					await record(env, job, "failed", null, code);
					msg.ack();
				}
			}
		}
	},
} satisfies ExportedHandler<Env>;

async function subscribe(request: Request, env: Env): Promise<Response> {
	let body: { email?: string; consent?: boolean; turnstileToken?: string };
	try {
		body = await request.json();
	} catch {
		return json({ error: "Invalid request." }, 400);
	}

	const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
	if (body?.consent !== true) return json({ error: "Please agree to receive the newsletter." }, 400);
	if (!EMAIL_RE.test(email)) return json({ error: "Enter a valid email address." }, 400);

	if (!env.TURNSTILE_SECRET_KEY) return json({ error: "Signup temporarily unavailable." }, 503);
	const challenge = body.turnstileToken;
	if (typeof challenge !== "string" || !challenge || challenge.length > 2048) {
		return json({ error: "Complete the bot check and try again." }, 400);
	}
	try {
		const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
			method: "POST",
			body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: challenge }),
			signal: AbortSignal.timeout(5000),
		});
		if (!verification.ok) return json({ error: "Bot check unavailable. Try again shortly." }, 503);
		const result = await verification.json<{ success?: boolean; hostname?: string; action?: string }>();
		if (!result.success || result.hostname !== new URL(env.SITE_URL).hostname || result.action !== "newsletter_signup") {
			return json({ error: "Complete the bot check and try again." }, 400);
		}
	} catch {
		return json({ error: "Bot check unavailable. Try again shortly." }, 503);
	}

	const token = crypto.randomUUID();
	const reservation = await env.DB.prepare(`
		INSERT INTO subscribers (email, token, status, confirmation_requested_at)
		VALUES (?, ?, 'pending', datetime('now'))
		ON CONFLICT(email) DO UPDATE SET
			token = excluded.token,
			status = 'pending',
			confirmation_requested_at = excluded.confirmation_requested_at,
			verified_opt_in_at = NULL
		WHERE NOT (subscribers.status = 'confirmed' AND subscribers.verified_opt_in_at IS NOT NULL)
		  AND (subscribers.confirmation_requested_at IS NULL
		       OR subscribers.confirmation_requested_at <= datetime('now', '-15 minutes'))
	`).bind(email, token).run();

	const accepted = { ok: true, message: "If a confirmation is needed, check your inbox. Please wait 15 minutes before retrying." };
	if (!reservation.meta.changes) return json(accepted);

	const confirmUrl = `${env.SITE_URL}/confirm?token=${token}`;
	try {
		await env.EMAIL.send({
			from: { email: env.SENDER_ADDRESS, name: "GymType" },
			to: email,
			subject: "Confirm your GymType subscription",
			html: `<p>Thanks for signing up. Confirm your subscription:</p>
<p><a href="${confirmUrl}">${confirmUrl}</a></p>
<p style="font-size:12px;color:#666">If you did not request this, ignore this email.</p>`,
			text: `Confirm your GymType subscription: ${confirmUrl}`,
		});
	} catch {
		return json({ error: "We could not send the confirmation email. Try again shortly." }, 502);
	}

	return json(accepted);
}

async function confirm(url: URL, env: Env): Promise<Response> {
	const token = url.searchParams.get("token");
	if (!token) return messagePage("Missing token", "That link is incomplete.", 400);

	const res = await env.DB.prepare(
		"UPDATE subscribers SET status = 'confirmed', confirmed_at = datetime('now'), verified_opt_in_at = datetime('now') WHERE token = ? AND status = 'pending' AND confirmation_requested_at >= datetime('now', '-24 hours')",
	)
		.bind(token)
		.run();

	if (!res.meta.changes) {
		return messagePage("Link expired", "This confirmation link is invalid or has already been used.", 400);
	}
	return messagePage("You're in!", "Your subscription is confirmed. Watch your inbox.");
}

async function unsubscribe(url: URL, env: Env): Promise<Response> {
	const token = url.searchParams.get("token");
	if (!token) return messagePage("Missing token", "That link is incomplete.", 400);

	const res = await env.DB.prepare(
		"UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = datetime('now') WHERE token = ?",
	)
		.bind(token)
		.run();

	if (!res.meta.changes) {
		return messagePage("Not found", "We could not find that subscription.", 404);
	}
	return messagePage("Unsubscribed", "You have been removed from the list.");
}

async function startCampaign(request: Request, env: Env): Promise<Response> {
	const auth = request.headers.get("Authorization") ?? "";
	if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) return json({ error: "Unauthorized" }, 401);

	let body: { subject?: string; html?: string; text?: string };
	try {
		body = await request.json();
	} catch {
		return json({ error: "Invalid request." }, 400);
	}

	if (!body.subject || !body.html) {
		return json({ error: "subject and html are required." }, 400);
	}

	const campaignId = crypto.randomUUID();
	const { results } = await env.DB.prepare(
		"SELECT email, token FROM subscribers WHERE status = 'confirmed' AND verified_opt_in_at IS NOT NULL",
	).all<{ email: string; token: string }>();

	if (!results.length) return json({ campaignId, queued: 0 });

	const jobs = results.map((row) => ({
		body: {
			campaignId,
			email: row.email,
			subject: body.subject as string,
			html: body.html as string,
			text: body.text ?? stripHtml(body.html as string),
			unsubscribeUrl: `${env.SITE_URL}/unsubscribe?token=${row.token}`,
		},
	}));

	// sendBatch accepts up to 100 messages per call.
	for (let i = 0; i < jobs.length; i += 100) {
		await env.SEND_QUEUE.sendBatch(jobs.slice(i, i + 100));
	}

	return json({ campaignId, queued: jobs.length });
}

async function stats(request: Request, env: Env): Promise<Response> {
	const auth = request.headers.get("Authorization") ?? "";
	if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) return json({ error: "Unauthorized" }, 401);

	const { results } = await env.DB.prepare(
		"SELECT status, COUNT(*) AS count FROM subscribers GROUP BY status",
	).all<{ status: string; count: number }>();

	return json({ subscribers: results });
}

async function record(
	env: Env,
	job: SendJob,
	status: "sent" | "failed" | "suppressed",
	messageId: string | null,
	error: string | null,
): Promise<void> {
	await env.DB.prepare(
		"INSERT INTO sends (campaign_id, email, message_id, status, error) VALUES (?, ?, ?, ?, ?)",
	)
		.bind(job.campaignId, job.email, messageId, status, error)
		.run();
}

function stripHtml(html: string): string {
	return html
		.replace(/<style[\s\S]*?<\/style>/gi, "")
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function json(data: unknown, status = 200): Response {
	return Response.json(data, { status });
}
