// Minimal stateless session store for development.
// WARNING: This implementation stores session as plain JSON in a cookie and is
// NOT suitable for production. It exists to provide a lightweight session store
// compatible with AuthClient's expected API during local development.

export class MinimalStatelessSessionStore {
  constructor({ secret, cookieOptions }) {
    this.secret = secret;
    this.cookieOptions = cookieOptions || { path: '/', sameSite: 'lax', httpOnly: true };
    this.sessionCookieName = process.env.AUTH0_SESSION_COOKIE_NAME || '__session_dev';
  }

  // reqCookies: object with get(name) -> { value }
  async get(reqCookies) {
    try {
      const cookie = reqCookies.get(this.sessionCookieName);
      const raw = cookie?.value;
      if (!raw) return null;
      // plain JSON in dev
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  // resCookies: object with set(name, value, options)
  async set(reqCookies, resCookies, session, isNew = false) {
    try {
      const value = JSON.stringify(session);
      // set cookie on response
      if (resCookies && typeof resCookies.set === 'function') {
        resCookies.set(this.sessionCookieName, value, this.cookieOptions);
      }
      // ensure present for immediate reads
      if (reqCookies && typeof reqCookies.set === 'function') {
        reqCookies.set(this.sessionCookieName, value);
      }
    } catch (e) {
      // swallow errors in dev
    }
  }

  async delete(reqCookies, resCookies) {
    try {
      if (resCookies && typeof resCookies.delete === 'function') {
        resCookies.delete(this.sessionCookieName, this.cookieOptions);
      }
      if (reqCookies && typeof reqCookies.delete === 'function') {
        reqCookies.delete(this.sessionCookieName);
      }
    } catch (e) {
      // ignore
    }
  }
}
