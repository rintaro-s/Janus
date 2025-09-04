import { auth0 } from '../../lib/auth0';
import type { NextRequest } from "next/server";

async function delegate(req: NextRequest) {
  try {
    const url = req.nextUrl ? req.nextUrl.toString() : req.url;
    const init: RequestInit = {
      method: req.method,
      headers: Object.fromEntries(req.headers.entries()),
      body: await req.text().catch(() => null),
    };
    const nativeReq = new Request(url, init);

    const res = await (auth0.middleware as any)(nativeReq as any);
    return res as any;
  } catch (err: any) {
    return new Response(JSON.stringify({ error: { code: "error", message: err?.message || String(err) } }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    }) as any;
  }
}

export async function GET(req: NextRequest) {
  return delegate(req as NextRequest);
}

export async function POST(req: NextRequest) {
  return delegate(req as NextRequest);
}
