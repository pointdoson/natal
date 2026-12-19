// Integración con Dropea (API Dropshipper). Docs: https://public-api.dropea.com/dropshipper/docs
// Clave: variable de entorno DROPEA_API_KEY. Secreto de webhooks: DROPEA_WEBHOOK_SECRET.
import crypto from 'node:crypto';

const BASE = (process.env.DROPEA_BASE_URL || 'https://es.public-api.dropea.com').replace(/\/$/, '');
const now = () => new Date().toISOString();

export const dropeaKey = () => (process.env.DROPEA_API_KEY || '').trim();
export const dropeaSecret = () => (process.env.DROPEA_WEBHOOK_SECRET || '').trim();

async function call(method, path, bodyObj, extraHeaders = {}) {
  const key = dropeaKey();
  if (!key) return { ok: false, status: 0, data: null, mensaje: 'Falta DROPEA_API_KEY en Vercel' };
  const r = await fetch(BASE + path, {
    method,
    headers: { Authorization: 'Bearer ' + key, Accept: 'application/json', ...(bodyObj ? { 'Content-Type': 'application/json' } : {}), ...extraHeaders },
    body: bodyObj ? JSON.stringify(bodyObj) : undefined,
    signal: AbortSignal.timeout(25000),
  });
  const text = await r.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text; }
  const msg = (data && ((data.failure && data.failure.message) || data.message || data.error || data.detail)) || '';
  return { ok: r.ok, status: r.status, data, mensaje: r.ok ? 'OK' : String(typeof msg === 'string' ? msg : JSON.stringify(msg)).slice(0, 300) || 'Error ' + r.status };
}

function splitName(full) {
  const p = String(full || '').trim().split(/\s+/);
  return { first: p[0] || '-', last: p.slice(1).join(' ') || '-' };
}

export function buildDropeaOrder(cfg, o) {
  const n = splitName(o.nombre);
  const qty = Math.max(1, Number(o.cantidad) || 1);
  const dir = String(o.direccion || '').slice(0, 100);
  return {
    store_id: Number(cfg.storeId),
    external_order_id: o.id,
    payment_method: 'COD',
    line_items: [{ variant_id: Number(String(cfg.variantId).replace(/\D/g, "")), quantity: qty, unit_price: Math.round((Number(o.total) / qty) * 100) / 100 }],
    customer_details: {
      name: String(o.nombre || '').slice(0, 120),
      email: o.email || `pedidos+${String(o.id).toLowerCase()}@navilux.site`,
      phone: '+34' + o.telefono,
      phone_country: 'ES',
      area_code: '+34',
      phone_number: String(o.telefono),
      shipping_address: {
        first_name: n.first, last_name: n.last,
        address_line_1: dir,
        city: o.ciudad, state: o.provincia, postal_code: o.cp, country: 'ES',
      },
    },
    ...(o.utm && Object.keys(o.utm).length ? { utm: pickUtm(o.utm) } : {}),
  };
}

function pickUtm(u) {
  const out = {};
  for (const k of ['source', 'medium', 'campaign', 'content', 'term']) {
    const v = u['utm_' + k] ?? u[k];
    if (typeof v === 'string' && v.trim()) out[k] = v.trim().slice(0, 200);
  }
  return Object.keys(out).length ? out : undefined;
}

export async function sendToDropea(cfg, order) {
  if (!cfg.storeId || !cfg.variantId) return { ok: false, status: 0, mensaje: 'Faltan ID de tienda o de variante de Dropea', fecha: now() };
  const payload = buildDropeaOrder(cfg, order);
  const r = await call('POST', '/dropshipper/orders', payload, { 'Idempotency-Key': 'navilux-' + order.id + '-' + crypto.createHash('sha1').update(JSON.stringify(payload)).digest('hex').slice(0, 10) });
  const d = r.data && typeof r.data === 'object' ? (r.data.data || r.data) : {};
  // 504 = Dropea lo sigue procesando: se considera aceptado (llegará el webhook order.created)
  const ok = r.ok || r.status === 504;
  const pedidoId = d.id || d.order_id || d.order?.id || null;
  // Dropea deja el pedido en PENDING: hay que confirmarlo para que el proveedor lo prepare
  let confirmado = null;
  if (r.ok && pedidoId && cfg.confirmarEnDropea !== false) {
    const c = await call('POST', `/dropshipper/orders/${pedidoId}/confirm`, null, { 'Idempotency-Key': 'navilux-confirm-' + order.id });
    confirmado = { ok: c.ok || c.status === 504, status: c.status, mensaje: c.mensaje };
  }
  return {
    confirmado,
    ok, status: r.status, fecha: now(),
    mensaje: r.status === 504 ? 'Recibido, en proceso' : r.mensaje + (confirmado ? (confirmado.ok ? ' · confirmado' : ' · sin confirmar: ' + confirmado.mensaje) : ''),
    pedidoId,
    respuesta: typeof r.data === 'string' ? r.data.slice(0, 500) : JSON.stringify(r.data).slice(0, 800),
  };
}

export async function cancelInDropea(order, motivo) {
  const id = order.dropea?.pedidoId;
  if (!id) return { ok: false, status: 0, mensaje: 'Sin ID de Dropea' };
  const r = await call('POST', `/dropshipper/orders/${id}/cancel`, { reason: String(motivo || '').slice(0, 200) }, { 'Idempotency-Key': 'navilux-cancel-' + order.id });
  return { ok: r.ok, status: r.status, mensaje: r.mensaje };
}

export async function dropeaHealth(cfg = {}) {
  const r = await call('GET', cfg.storeId ? `/dropshipper/shops/${cfg.storeId}` : '/dropshipper/shops');
  return { ok: r.ok, status: r.status, mensaje: r.mensaje, data: r.ok ? r.data : null };
}

export async function dropeaShops() {
  return call('GET', '/dropshipper/shops');
}

export async function dropeaRegisterWebhooks(url) {
  const out = [];
  for (const topic of ['order.created', 'order.status.changed', 'order.cancelled']) {
    const r = await call('POST', '/dropshipper/webhooks', { topic, url }, { 'Idempotency-Key': ('navilux-wh-' + topic + '-' + url).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 200) });
    out.push({ topic, ok: r.ok, status: r.status, mensaje: r.mensaje });
  }
  return out;
}

export function verifyDropea(raw, headers) {
  const secret = dropeaSecret();
  if (!secret) return false;
  const got = String(headers['x-dropea-signature'] || '');
  const exp = 'sha256=' + crypto.createHmac('sha256', secret).update(raw, 'utf8').digest('base64');
  const a = Buffer.from(got), b = Buffer.from(exp);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Traduce el estado de Dropea al estado de la tienda
export function mapDropeaStatus(status, topic) {
  const s = String(status || '').toUpperCase();
  if (topic === 'order.cancelled' || /CANCEL/.test(s)) return 'cancelado';
  if (/RETURN|REJECT|REFUS|DEVOL/.test(s)) return 'devuelto';
  if (/DELIVERED|ENTREG/.test(s)) return 'entregado';
  if (/SHIPPING|TRANSIT|SHIPPED|OUT_FOR|DISPATCH|ENVIAD|REPARTO/.test(s)) return 'en_reparto';
  return null;
}
