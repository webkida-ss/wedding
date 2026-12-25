// The shared invitation never carries credentials. Only the submitting tab knows its edit key.
window.RSVP = (() => {
  'use strict';
  const storageKey = 'wedding-rsvp-v1';
  let token;
  try { token = sessionStorage.getItem(storageKey); } catch { /* In-memory fallback. */ }
  if (!/^[0-9a-f]{64}$/.test(token)) token = null;
  const fail = code => { throw Object.assign(new Error(code), { code }); };

  async function request(payload) {
    if (!window.RSVP_ENDPOINT || location.protocol === 'file:') fail('unavailable');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(window.RSVP_ENDPOINT, {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload), signal: controller.signal
      });
      if (!response.ok) fail('unavailable');
      const result = await response.json();
      if (result.error) fail(result.error);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(result.deadline)) fail('unavailable');
      if (payload.action !== 'info' && (!result.guest || typeof result.guest.name !== 'string' ||
          !Number.isSafeInteger(result.guest.revision))) fail('unavailable');
      return result;
    } finally { clearTimeout(timeout); }
  }

  function forget() {
    token = null;
    try { sessionStorage.removeItem(storageKey); } catch { /* Storage disabled. */ }
  }

  return Object.freeze({
    forget,
    async load() {
      if (token) {
        try { return await request({ action: 'read', token }); }
        catch (e) {
          if (e.code !== 'invalid') throw e;
          forget();
        }
      }
      return request({ action: 'info' });
    },
    save({ name, revision, attendance, allergy, message }) {
      if (!token) {
        if (revision !== 0) fail('invalid');
        token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
        try { sessionStorage.setItem(storageKey, token); } catch { /* Retry with the in-memory key. */ }
      }
      return request({ action: 'save', token, name, revision, attendance, allergy, message });
    }
  });
})();
