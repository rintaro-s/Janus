import { auth0 } from '@/app/lib/auth0';
import type { NextRequest } from 'next/server';

async function delegate(req: NextRequest) {
  try {
    const webRes = await (auth0.middleware as any)(req as any);
    const body = await webRes.text();
    return new Response(body, { status: webRes.status, headers: webRes.headers as any });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: { code: 'error', message: err?.message || String(err) }, stack: err?.stack }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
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
