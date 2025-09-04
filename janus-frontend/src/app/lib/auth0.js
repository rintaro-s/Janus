// Middleware helper for Next.js using Auth0 server client
// Middleware helper for Next.js using Auth0 server client
import { AuthClient, TransactionStore } from "@auth0/nextjs-auth0/server";
import { NextResponse } from "next/server";
import { MinimalStatelessSessionStore } from "./minimal-session-store";

const appBase = process.env.NEXT_PUBLIC_BASE_URL || process.env.AUTH0_BASE_URL || 'http://localhost:3000';

// Derive domain/issuer
const rawDomain = process.env.AUTH0_DOMAIN || process.env.AUTH0_ISSUER_BASE_URL || '';
const domain = (() => {
  try {
    // If a full URL is provided, keep as is; otherwise prefix with https://
    if (rawDomain.startsWith('http://') || rawDomain.startsWith('https://')) return rawDomain;
    if (rawDomain) return `https://${rawDomain}`;
  } catch (e) {
    // ignore
  }
  return '';
})();

// Configure cookie options (dev friendly)
const isProd = process.env.NODE_ENV === 'production';
const cookieOptions = { path: '/', sameSite: 'lax', secure: isProd };

// Instantiate required stores
const sessionStore = new MinimalStatelessSessionStore({
  secret: process.env.AUTH0_SECRET,
  cookieOptions
});
const transactionStore = new TransactionStore({
  secret: process.env.AUTH0_SECRET,
  cookieOptions,
  enableParallelTransactions: true
});

const authClient = new AuthClient({
  domain,
  baseURL: appBase,
  appBaseUrl: appBase,
  issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL || domain,
  clientId: process.env.AUTH0_CLIENT_ID,
  clientSecret: process.env.AUTH0_CLIENT_SECRET,
  secret: process.env.AUTH0_SECRET,
  routes: {
    login: '/api/auth/login',
    logout: '/api/auth/logout',
    callback: '/api/auth/callback',
    profile: '/api/auth/profile',
    accessToken: '/api/auth/access_token',
    backChannelLogout: '/api/auth/backchannel-logout'
  },
  authorizationParameters: {
    scope: process.env.AUTH0_SCOPE || 'openid profile email',
    audience: process.env.AUTH0_AUDIENCE || undefined
  },
  sessionStore,
  transactionStore
});

export async function handleMiddleware(request) {
  // If the request is for auth routes, skip (avoid redirect loops)
  try {
    const url = request.nextUrl || new URL(request.url);
    if (url.pathname.startsWith('/api/auth')) {
      return NextResponse.next();
    }
  } catch (e) {
    // ignore
  }
  // Attempt to get the user session from cookie
  try {
    const session = await authClient.getSession(request);
    // If there is a session, continue the request unchanged
    if (session && session.user) {
      return NextResponse.next();
    }
  }
  catch (e) {
    // ignore; do not auto-redirect here to avoid loops. Let pages trigger login explicitly.
  }
  // No valid session -> allow request to continue; pages/components should call /api/auth/login when they require login.
  return NextResponse.next();
}

export default authClient;

// Provide a compatibility named export `auth0` with a `middleware` method
export const auth0 = {
  middleware: async (req) => {
    // Convert NextRequest (app router) to a Web Request for the AuthClient.
    try {
      const incomingUrl = req.nextUrl || new URL(req.url);
      if (process.env.NODE_ENV !== 'production') {
        try { console.debug('[auth0.middleware] incomingUrl:', incomingUrl && incomingUrl.href ? incomingUrl.href : incomingUrl); } catch(e){}
      }
      if (incomingUrl && incomingUrl.origin) {
        authClient.appBaseUrl = incomingUrl.origin;
        authClient.baseURL = incomingUrl.origin;
      }

      // Build headers object from NextRequest.headers
      const headers = {};
      try {
        // NextRequest.headers typically has a forEach method in Next, but support multiple shapes defensively
        if (req.headers && typeof req.headers.forEach === 'function') {
          req.headers.forEach((value, key) => {
            headers[key] = value;
          });
        } else if (req.headers && Symbol.iterator in Object(req.headers)) {
          for (const [k, v] of req.headers) {
            headers[k] = v;
          }
        }
      } catch (e) {
        // fallback: ignore header iteration issues
      }

      // Use the original NextRequest when calling authClient.handler so that
      // properties like `nextUrl` and cookie helpers are available.
      if (process.env.NODE_ENV !== 'production') {
        try { console.debug('[auth0.middleware] calling authClient.handler with bridged Request', req.url, req.method); } catch(e){}
      }
      // authClient.handler expects req.nextUrl to exist; build a safe nextUrl
      let nextUrl;
      try {
        if (req.nextUrl && req.nextUrl.pathname) {
          nextUrl = req.nextUrl;
        } else {
          // derive origin from headers or env fallback
          let host = undefined;
          try {
            if (req.headers && typeof req.headers.get === 'function') {
              host = req.headers.get('host');
            } else if (req.headers && req.headers.host) {
              host = req.headers.host;
            }
          } catch (e) {
            // ignore
          }
          const base = host ? `http://${host}` : (process.env.NEXT_PUBLIC_BASE_URL || process.env.AUTH0_BASE_URL || 'http://localhost:3000');
          nextUrl = new URL(req.url, base);
        }
      } catch (e) {
        nextUrl = new URL(req.url, process.env.NEXT_PUBLIC_BASE_URL || process.env.AUTH0_BASE_URL || 'http://localhost:3000');
      }

      const bridgeReq = Object.assign({}, req, {
        nextUrl,
        url: req.url,
        method: req.method || 'GET',
        headers: req.headers,
        cookies: req.cookies,
      });

      // Prefer mutating the original req to add nextUrl so handler sees it directly.
      let reqForHandler = bridgeReq;
      try {
        if (!req.nextUrl) {
          try { req.nextUrl = nextUrl; reqForHandler = req; } catch (e) { /* not writable, use bridgeReq */ }
        } else {
          reqForHandler = req;
        }
      } catch (e) {
        // ignore and use bridgeReq
      }

      const res = await authClient.handler(reqForHandler);
      if (process.env.NODE_ENV !== 'production') {
        try { console.debug('[auth0.middleware] handler returned', res && typeof res.status === 'number' ? res.status : 'unknown'); } catch(e){}
      }
      return res;
    } catch (err) {
      // Return a JSON response with error info to make debugging easier in dev.
      try {
        const message = err?.message || String(err);
        const stack = err?.stack || '';
        return new Response(JSON.stringify({ error: { message, stack } }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (e) {
        return new Response('Internal Server Error', { status: 500 });
      }
    }
  }
};