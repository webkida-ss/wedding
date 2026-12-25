// The presentation layer can use this client without knowing the server URL or token format.
window.RSVP = (() => {
  'use strict';
  const fragment = location.hash.slice(1);
  const endpoint = window.RSVP_ENDPOINT;
  const fail = code => { throw Object.assign(new Error(code), { code }); };

  async function request(payload) {
    if (!/^[a-f0-9]{64}$/.test(fragment)) fail('invalid');
    if (!endpoint) fail('unavailable');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      // A simple request lets a public Apps Script web app handle POST without an OPTIONS preflight.
      const response = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ ...payload, token: fragment }), signal: controller.signal
      });
      if (!response.ok) fail('unavailable');
      const result = await response.json();
      if (result.error) fail(result.error);
      if (!result.guest || typeof result.guest.name !== 'string' ||
          !Number.isSafeInteger(result.guest.revision)) fail('unavailable');
      return result.guest;
    } finally { clearTimeout(timeout); }
  }
  return Object.freeze({
    link(path) {
      const target = new URL(path, location.href);
      if (target.origin !== location.origin || !/^[a-f0-9]{64}$/.test(fragment)) fail('invalid');
      target.hash = fragment;
      return target.href;
    },
    read: () => request({ action: 'read' }),
    save: ({ revision, attendance, allergy, message }) =>
      request({ action: 'save', revision, attendance, allergy, message })
  });
})();
