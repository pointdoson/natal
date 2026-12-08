// Integración con la API de parceiros de N1 Global.
// Documentación: https://n1global.app/ajuda/integracao-parceiros-api
//
// Inbound (tienda -> N1): POST {base}/api/webhooks/partner/orders
//   Headers: X-API-Key, X-Webhook-Timestamp (segundos), X-Webhook-Signature (HMAC-SHA256 hex, SIN prefijo)
//   Firma POST: HMAC_SHA256_hex(timestamp + "." + rawBody, webhook_secret)
//   Firma GET : HMAC_SHA256_hex(timestamp + "." + path_con_query, webhook_secret)
// Outbound (N1 -> tienda): callbacks con X-N1-Signature = "sha256=" + hex, X-N1-Timestamp, X-N1-Event, X-N1-Delivery-Id
import crypto from 'node:crypto';

export function n1Creds(cfg) {
  return {
    base: (process.env.N1_BASE_URL || cfg.baseUrl || 'https://n1global.app').replace(/\/+$/, ''),
    apiKey: process.env.N1_API_KEY || cfg.apiKey || '',
    secret: process.env.N1_WEBHOOK_SECRET || cfg.webhookSecret || '',
  };
}

const hmacHex = (secret, s) => crypto.createHmac('sha256', secret).update(s, 'utf8').digest('hex');

async function signedFetch(cfg, method, path, bodyObj) {
  const { base, apiKey, secret } = n1Creds(cfg);
  if (!apiKey || !secret) throw new Error('Faltan la API Key y/o el Webhook Secret de N1 (Integración N1 o variables de entorno).');
  const ts = String(Math.floor(Date.now() / 1000));
  const raw = bodyObj === undefined ? '' : JSON.stringify(bodyObj);
  const signed = ts + '.' + (method === 'GET' ? path : raw);
  const headers = {
    'X-API-Key': apiKey,
    'X-Webhook-Timestamp': ts,
    'X-Webhook-Signature': hmacHex(secret, signed),
    Accept: 'application/json',
  };
  if (method !== 'GET') headers['Content-Type'] = 'application/json';

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(base + path, { method, headers, body: method === 'GET' ? undefined : raw, signal: ctrl.signal });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: r.status, json, text: text.slice(0, 4000) };
  } catch (e) {
    return { status: 0, json: null, text: e.name === 'AbortError' ? 'Tiempo de espera agotado (15 s)' : String(e.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

const MENSAJES = {
  201: 'Pedido creado en N1',
  400: 'Datos no válidos para N1 (revisa "details" en la respuesta y ajusta la plantilla)',
  401: 'API Key inválida/inactiva, firma HMAC incorrecta o reloj desajustado',
  403: 'IP no permitida para esta API Key',
  409: 'Este pedido ya existía en N1 (external_order_id duplicado)',
  429: 'Demasiadas peticiones a N1; reintenta en unos segundos',
};

// ---------- Plantilla ----------
const esc = (v) => JSON.stringify(v == null ? '' : String(v)).slice(1, -1);

export function orderVars(o) {
  const unit = o.cantidad ? Math.round((o.total / o.cantidad) * 100) / 100 : o.total;
  return {
    id: o.id,
    nombre: o.nombre,
    telefono: o.telefono,
    telefono_int: '+34' + o.telefono,
    email: o.email || '',
    direccion: o.direccion,
    ciudad: o.ciudad,
    provincia: o.provincia,
    cp: o.cp,
    notas: o.notas || '',
    sku: o.sku,
    producto: o.producto,
    cantidad: o.cantidad,
    total: o.total,
    precio_unidad: unit,
    fecha: o.creado,
  };
}

export function buildPayload(template, o) {
  const vars = orderVars(o);
  const filled = template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (k in vars ? esc(vars[k]) : ''));
  const p = JSON.parse(filled);
  // El esquema de N1 acepta null pero no "" en los campos opcionales del cliente
  if (p.customer && typeof p.customer === 'object') {
    for (const k of ['email', 'state', 'zip_code']) if (p.customer[k] === '') p.customer[k] = null;
  }
  if (p.notes === '') delete p.notes;
  return p;
}

// ---------- Operaciones ----------
export async function sendToN1(cfg, order) {
  const payload = buildPayload(cfg.plantilla, order);
  const r = await signedFetch(cfg, 'POST', '/api/webhooks/partner/orders', payload);
  const ok = r.status === 201 || r.status === 200 || r.status === 409;
  return {
    ok,
    status: r.status,
    mensaje: MENSAJES[r.status] || (r.status ? `Respuesta HTTP ${r.status}` : 'Sin conexión con N1'),
    n1OrderId: r.json?.order_id || r.json?.order?.order_id || null,
    warnings: r.json?.warnings || [],
    respuesta: r.text,
    enviado: payload,
    fecha: new Date().toISOString(),
  };
}

export async function cancelInN1(cfg, externalId, reason) {
  const r = await signedFetch(cfg, 'POST', `/api/webhooks/partner/orders/${encodeURIComponent(externalId)}/cancel`, { reason: String(reason || '').slice(0, 500) });
  const ok = r.status === 200;
  const msg = { 200: 'Cancelado en N1', 404: 'N1 no encuentra el pedido', 409: 'Ya despachado: no se puede cancelar por API', 422: 'Debe cancelarse en el origen' }[r.status];
  return { ok, status: r.status, mensaje: msg || `Respuesta HTTP ${r.status}`, respuesta: r.text };
}

export async function listN1Products(cfg) {
  const r = await signedFetch(cfg, 'GET', '/api/webhooks/partner/products');
  return { ok: r.status === 200, status: r.status, mensaje: MENSAJES[r.status] || `Respuesta HTTP ${r.status}`, products: r.json?.products || null, respuesta: r.text };
}

export async function getN1Order(cfg, externalId) {
  const r = await signedFetch(cfg, 'GET', `/api/webhooks/partner/orders/${encodeURIComponent(externalId)}`);
  return { ok: r.status === 200, status: r.status, order: r.json?.order || null, respuesta: r.text };
}

export async function n1Health(cfg) {
  const { base } = n1Creds(cfg);
  try { const r = await fetch(base + '/api/webhooks/partner/health'); return { ok: r.ok, status: r.status, respuesta: (await r.text()).slice(0, 500) }; }
  catch (e) { return { ok: false, status: 0, respuesta: String(e.message || e) }; }
}

// ---------- Callbacks (N1 -> tienda) ----------
export function verifyN1Callback(rawBody, headers, secret, toleranceS = 300) {
  const sig = String(headers['x-n1-signature'] || '');
  const ts = String(headers['x-n1-timestamp'] || '');
  if (!sig || !ts || !secret) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(ts)) > toleranceS) return false;
  const expected = 'sha256=' + hmacHex(secret, ts + '.' + rawBody);
  const a = Buffer.from(sig), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// public_status de N1 -> estado del panel
export const STATUS_MAP = {
  shipped: 'en_reparto',
  out_for_delivery: 'en_reparto',
  delivered: 'entregado',
  refused: 'devuelto',
  returned: 'devuelto',
  cancelled: 'cancelado',
};
