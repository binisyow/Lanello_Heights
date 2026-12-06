
const reply = (status, message, ok = false) =>
  Response.json({ ok, message }, {
    status,
    headers: { 'Cache-Control': 'no-store' }
  });

const types = [
  'Pricing',
  'Site viewing',
  'Financing',
  'Floor plans',
  'General inquiry'
];

const models = [
  'Brenda',
  'Chelsea',
  'Undecided'
];

export default {
  async fetch(request) {

    if (request.method !== 'POST') {
      return reply(405, 'Use POST.');
    }

    const origin = request.headers.get('origin');

    if (origin && origin !== new URL(request.url).origin) {
      return reply(403, 'Request origin is not allowed.');
    }

    if (!/^application\/json(?:;|$)/i.test(
      request.headers.get('content-type') || ''
    )) {
      return reply(415, 'Expected JSON.');
    }

    let body;

    try {
      const raw = await request.text();

      if (raw.length > 8192) {
        return reply(413, 'Request too large.');
      }

      body = JSON.parse(raw);

      if (!body || typeof body !== 'object' ||
          Array.isArray(body)) {
        throw new Error('Invalid body');
      }

    } catch {
      return reply(400, 'Invalid request.');
    }

    if (body.website) {
      return reply(400, 'Invalid inquiry.');
    }

    const fields = [
      'firstName',
      'surname',
      'phone',
      'email',
      'address',
      'preferredModel',
      'inquiryType'
    ];

    if (fields.some(k =>
      body[k] != null && typeof body[k] !== 'string'
    )) {
      return reply(400, 'Invalid inquiry details.');
    }

    const data = Object.fromEntries(
      fields.map(k => [k, (body[k] || '').trim()])
    );

    data.preferredModel ||= 'Undecided';
    data.inquiryType ||= 'General inquiry';
    data.consent = body.consent === true;

    const digits = data.phone.replace(/\D/g, '');

    if (
      !data.firstName ||
      data.firstName.length > 80 ||
      !data.surname ||
      data.surname.length > 80 ||
      data.address.length > 200 ||
      data.email.length > 254 ||
      (data.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) ||
      !/^\+?[\d\s().-]+$/.test(data.phone) ||
      data.phone.length > 25 ||
      digits.length < 7 ||
      digits.length > 15 ||
      !data.consent ||
      !models.includes(data.preferredModel) ||
      !types.includes(data.inquiryType)
    ) {
      return reply(
        400,
        'Please complete your contact details and consent.'
      );
    }

    const url = process.env.APPS_SCRIPT_URL;
    const secret = process.env.INQUIRY_SECRET;

    if (
      !url ||
      !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url) ||
      url.includes('REPLACE_WITH') ||
      !secret ||
      secret.startsWith('REPLACE_WITH')
    ) {
      console.error(
        '[Inquiry API] Missing or invalid configuration.'
      );

      return reply(
        503,
        'Inquiry service is not configured. Please contact the property team.'
      );
    }

    try {

      console.log('[Inquiry API] Sending request to Google Apps Script...');

      const upstream = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          secret,
          data
        }),
        redirect: 'follow',
        signal: AbortSignal.timeout(25000)
      });

      const contentType =
        upstream.headers.get('content-type') || '';

      console.info(
        '[Inquiry API] Google response:',
        upstream.status,
        'JSON:',
        /application\/json/i.test(contentType),
        'Redirected:',
        upstream.redirected
      );

      let result;

      try {
        result = await upstream.json();
      } catch {
        console.error(
          '[Inquiry API] Google returned a non-JSON response. Check deployment access and URL.'
        );

        return reply(
          502,
          'Unable to confirm your inquiry. Please contact the property team if this continues.'
        );
      }

      if (!upstream.ok || result?.ok !== true) {

        console.error(
          '[Inquiry API] Apps Script did not confirm success. Check the Web app doPost execution logs.'
        );

        return reply(
          502,
          'Unable to confirm your inquiry. Please contact the property team if this continues.'
        );
      }

      console.info(
        '[Inquiry API] Inquiry confirmed by Apps Script.'
      );

      return reply(
        200,
        'Your inquiry has been saved.',
        true
      );

    } catch (error) {

      console.error(
        '[Inquiry API] Upstream request failed:',
        error?.name === 'TimeoutError' ||
        error?.name === 'AbortError'
          ? 'Request timed out'
          : 'Network or upstream request error'
      );

      return reply(
        502,
        'Unable to confirm your inquiry. Please contact the property team if this continues.'
      );
    }
  }
};
