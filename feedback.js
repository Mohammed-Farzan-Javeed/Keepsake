const json = (res, status, body) => {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

function validEmail(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function supabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase is not configured.');
  return { url, key };
}

async function supabaseFetch(path, options = {}) {
  const { url, key } = supabaseConfig();
  return fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
}

async function getCount(table) {
  const response = await supabaseFetch(`${table}?select=id`, {
    method: 'HEAD',
    headers: { Prefer: 'count=exact', Range: '0-0' },
  });
  if (!response.ok) throw new Error(`Supabase count query failed (${response.status}).`);
  const range = response.headers.get('content-range') || '';
  const total = range.split('/')[1];
  return total && total !== '*' ? Number(total) : 0;
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const [interestCount, suggestionCount] = await Promise.all([
        getCount('interest_signups'), getCount('suggestions'),
      ]);
      return json(res, 200, { interestCount, suggestionCount });
    } catch (error) {
      console.error('Feedback counts unavailable:', error?.message);
      return json(res, 503, { error: 'The feedback database is not configured yet.' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return json(res, 405, { error: 'Method not allowed.' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
    if (!body || typeof body !== 'object') return json(res, 400, { error: 'Invalid submission.' });
    const { kind, email, message, consent } = body;
    if (!['interest', 'suggestion'].includes(kind)) return json(res, 400, { error: 'Choose a valid submission type.' });
    if (!validEmail(email)) return json(res, 400, { error: 'Enter a valid email address.' });
    if (consent !== true) return json(res, 400, { error: 'Please confirm the data-use notice before submitting.' });
    if (kind === 'suggestion' && (typeof message !== 'string' || !message.trim() || message.length > 4000)) {
      return json(res, 400, { error: 'Write a suggestion of up to 4,000 characters.' });
    }

    const table = kind === 'interest' ? 'interest_signups' : 'suggestions';
    const record = kind === 'interest'
      ? { email: email.trim().toLowerCase() }
      : { email: email.trim().toLowerCase(), message: message.trim() };
    const response = await supabaseFetch(table, {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(record),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error('Supabase insert failed:', response.status, detail.slice(0, 400));
      if (response.status === 409) return json(res, 409, { error: 'That email is already on the interest list.' });
      return json(res, 503, { error: 'Could not save your response right now. Please try again later.' });
    }
    return json(res, 201, { ok: true });
  } catch (error) {
    console.error('Feedback save failed:', error?.message);
    return json(res, 503, { error: 'Could not save your response right now. Please try again later.' });
  }
}
