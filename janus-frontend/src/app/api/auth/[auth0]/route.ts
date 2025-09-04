import { auth0 } from '../../../lib/auth0';
import type { NextRequest } from "next/server";

async function delegate(req: NextRequest) {
	try {
		// Delegate the NextRequest directly to the auth0 middleware wrapper so it
		// receives the expected shape (nextUrl, cookies, headers).
		const webRes = await (auth0.middleware as any)(req as any);
		// webRes is a Web Response; convert to NextResponse
		const body = await webRes.text();
		const nextRes = new Response(body, { status: webRes.status, headers: webRes.headers as any });
		return nextRes as unknown as Response;
	}
	catch (err: any) {
		return new Response(JSON.stringify({ error: { code: "error", message: err?.message || String(err) }, stack: err?.stack }), {
			status: 500,
			headers: { "Content-Type": "application/json" },
		});
	}
}

export async function GET(req: NextRequest) {
	return delegate(req);
}

export async function POST(req: NextRequest) {
	return delegate(req);
}

export { auth0 };