import { NextResponse } from 'next/server';
import { checkBotId } from 'botid/server';
import { z } from 'zod';
import { ServerClient } from 'postmark';

const problemLabels: Record<string, string> = {
	support: 'Support',
	securityRisk: 'Security risk',
	complaint: 'Complaint',
};

const schema = z.object({
	problemType: z.enum(['support', 'securityRisk', 'complaint']),
	name: z.string().trim().min(1).max(200),
	email: z.string().trim().email().max(200),
	organization: z.string().trim().min(1).max(200),
	product: z.string().trim().min(1).max(200),
	articleNumber: z.string().trim().min(1).max(100),
	description: z.string().trim().min(1).max(5000),
	dateDiscovery: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function escapeHtml(value: string) {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

export async function POST(req: Request) {
	const verification = await checkBotId();
	if (verification.isBot) {
		return NextResponse.json({ error: 'Access denied' }, { status: 403 });
	}

	let body: unknown;
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
	}

	const parsed = schema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Invalid form data', issues: parsed.error.flatten().fieldErrors },
			{ status: 400 },
		);
	}

	const { problemType, name, email, organization, product, articleNumber, description, dateDiscovery } =
		parsed.data;

	const apiToken = process.env.POSTMARK_API_TOKEN || process.env.POSTMARK_SERVER_TOKEN;
	const fromEmail = process.env.POSTMARK_FROM_EMAIL;
	const fromName = process.env.POSTMARK_FROM_NAME;
	const supportEmail = process.env.SUPPORT_EMAIL;

	if (!apiToken || !fromEmail || !fromName || !supportEmail) {
		console.error('Contact form email is missing Postmark or support configuration');
		return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
	}

	const problemLabel = problemLabels[problemType];
	const rows = [
		['Type of problem', problemLabel],
		['Name', name],
		['Email', email],
		['Organization', organization],
		['Product', product],
		['Article number', articleNumber],
		['Date of discovery', dateDiscovery],
		['Problem description', description],
	].filter(([, value]) => value);

	const textBody = rows.map(([label, value]) => `${label}: ${value}`).join('\n\n');
	const htmlBody = `
		<h2>New support request</h2>
		<table cellpadding="4" cellspacing="0">
			${rows
				.map(
					([label, value]) =>
						`<tr><td style="vertical-align: top; white-space: nowrap;"><strong>${escapeHtml(label)}</strong></td><td style="white-space: pre-wrap;">${escapeHtml(String(value))}</td></tr>`,
				)
				.join('')}
		</table>
	`;

	try {
		const client = new ServerClient(apiToken);
		const response = await client.sendEmail({
			From: `"${fromName}" <${fromEmail}>`,
			To: supportEmail,
			ReplyTo: email,
			Subject: `New support request: ${problemLabel} — ${name}`,
			TextBody: textBody,
			HtmlBody: htmlBody,
			MessageStream: 'outbound',
		});

		if (response.ErrorCode) {
			throw new Error(`Postmark error ${response.ErrorCode}: ${response.Message}`);
		}

		return NextResponse.json({ ok: true });
	} catch (error) {
		console.error('Failed to send contact form email', error);
		return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
	}
}
