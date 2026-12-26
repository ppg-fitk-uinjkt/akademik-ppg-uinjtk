/**
 * Cloudflare Worker Gateway + Workers Static Assets
 * (Diekspor juga sebagai helper untuk Cloudflare Pages Functions di /functions/api/)
 * Meneruskan request /api/gas ke Google Apps Script Web App yang tertanam
 * di environment secret (GAS_WEBAPP_URL & GAS_API_SECRET), tanpa pernah
 * mengekspos endpoint/secret ke browser atau form Admin di frontend.
 */
export function handleHealthRequest(env) {
  return jsonResponse({
    ok: true,
    gasConfigured: Boolean(env.GAS_WEBAPP_URL && env.GAS_API_SECRET),
    timestamp: new Date().toISOString(),
  });
}

export async function handleGasRequest(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, message: 'Method not allowed' }, 405);
  }

  if (!env.GAS_WEBAPP_URL || !env.GAS_API_SECRET) {
    return jsonResponse(
      {
        ok: false,
        message:
          'Backend GAS belum dikonfigurasi pada Cloudflare Secrets / Environment Variables (GAS_WEBAPP_URL / GAS_API_SECRET).',
      },
      503
    );
  }

  try {
    const body = await request.json();
    const authHeader = request.headers.get('Authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : body.token || '';
    const serviceToken = request.headers.get('X-Service-Token') || body.serviceToken || '';
    const originHeader = request.headers.get('Origin') || '';

    const gasPayload = {
      action: body.action || '',
      payload: body.payload || {},
      token,
      serviceToken,
      origin: originHeader,
      internalSecret: env.GAS_API_SECRET,
    };

    const gasResponse = await fetch(env.GAS_WEBAPP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(gasPayload),
      redirect: 'follow',
    });

    const text = await gasResponse.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return jsonResponse(
        {
          ok: false,
          message: 'Respons tidak valid dari backend Apps Script. Pastikan Deploy Web App GAS diset "Anyone" dan URL berakhir /exec.',
          rawStatus: gasResponse.status,
        },
        502
      );
    }

    return jsonResponse(parsed, gasResponse.ok ? 200 : 502);
  } catch (err) {
    return jsonResponse(
      { ok: false, message: err?.message || 'Gagal menghubungi backend Apps Script.' },
      500
    );
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return handleHealthRequest(env);
    }

    if (url.pathname === '/api/gas') {
      return handleGasRequest(request, env);
    }

    if (url.pathname === '/api/service') {
      return handleServiceRequest(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};

export async function handleServiceRequest(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (request.method !== 'GET' && request.method !== 'POST') {
    return jsonResponse({ ok: false, message: 'Method not allowed' }, 405);
  }
  if (!env.GAS_WEBAPP_URL || !env.GAS_API_SECRET) {
    return jsonResponse({ ok: false, message: 'Backend GAS belum dikonfigurasi.' }, 503);
  }
  try {
    const url = new URL(request.url);
    const authHeader = request.headers.get('Authorization') || '';
    const headerToken = request.headers.get('X-Service-Token') || (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');
    let body = {};
    if (request.method === 'POST') {
      try { body = await request.json(); } catch {}
    }
    const serviceToken = headerToken || body.serviceToken || url.searchParams.get('token') || '';
    const payload = {
      dataset: body.dataset || url.searchParams.get('dataset') || 'ping',
      search: body.search || url.searchParams.get('search') || '',
      kelas: body.kelas || url.searchParams.get('kelas') || '',
      noAkun: body.noAkun || url.searchParams.get('noAkun') || '',
      limit: Number(body.limit || url.searchParams.get('limit') || 500),
      offset: Number(body.offset || url.searchParams.get('offset') || 0),
    };
    const gasResponse = await fetch(env.GAS_WEBAPP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'wos.fetchData',
        payload,
        serviceToken,
        origin: request.headers.get('Origin') || '',
        internalSecret: env.GAS_API_SECRET,
      }),
      redirect: 'follow',
    });
    const text = await gasResponse.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return jsonResponse({ ok: false, message: 'Respons tidak valid dari backend Apps Script.' }, 502);
    }
    return jsonResponse(parsed, parsed?.ok ? 200 : parsed?.code === 'SCOPE_FORBIDDEN' ? 403 : 401);
  } catch (err) {
    return jsonResponse({ ok: false, message: err?.message || 'Gagal menghubungi Web Of Services.' }, 500);
  }
}

export function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Service-Token',
  };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(),
    },
  });
}
