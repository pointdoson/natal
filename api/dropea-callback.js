// Webhooks de Dropea (order.created, order.status.changed, order.cancelled).
// URL: https://TU-DOMINIO/api/dropea-callback
import { get, set, hget, hset } from '../lib/store.js';
import { send } from '../lib/util.js';
import { verifyDropea, mapDropeaStatus } from '../lib/dropea.js';

async function rawBody(req) {
  if (typeof req.rawBody === 'string') return req.rawBody;
  if (!req.readableEnded) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    if (chunks.length) return Buffer.concat(chunks).toString('utf8');
  }
  return typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
}

const TXT = { en_reparto: 'En reparto', entregado: 'Entregado', devuelto: 'Devuelto / rechazado', cancelado: 'Cancelado' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  const raw = await rawBody(req);
  if (!verifyDropea(raw, req.headers)) return send(res, 401, { error: 'Firma no válida' });

  const evId = String(req.headers['x-dropea-event-id'] || '');
  if (evId && (await get('dpev:' + evId))) return send(res, 200, { ok: true, duplicado: true });

  let ev;
  try { ev = JSON.parse(raw); } catch { return send(res, 400, { error: 'JSON no válido' }); }
  const topic = ev.topic || req.headers['x-dropea-topic'];
  const r = ev.resource || ev.data || {};
  const orderId = r.external_order_id || ev.external_order_id;
  const order = orderId ? await hget('orders', orderId) : null;

  if (order) {
    const t = new Date().toISOString();
    const status = r.status || null;
    order.dropea = {
      ...(order.dropea || {}),
      pedidoId: r.id || order.dropea?.pedidoId || null,
      estadoRemoto: status, subEstado: r.sub_status || null,
      tracking: r.tracking_number || r.tracking || order.dropea?.tracking || null,
      trackingUrl: r.tracking_url || order.dropea?.trackingUrl || null,
      actualizado: t,
    };
    order.historial.push({ fecha: t, texto: `Dropea (${topic}): ${status || '?'}${r.sub_status ? ' / ' + r.sub_status : ''}` });
    const nuevo = mapDropeaStatus(`${status || ''}.${r.sub_status || ''}`, topic);
    if (nuevo && nuevo !== order.estado) {
      order.historial.push({ fecha: t, texto: `Estado actualizado automáticamente a "${TXT[nuevo]}"` });
      order.estado = nuevo;
    }
    await hset('orders', order.id, order);
  }

  if (evId) await set('dpev:' + evId, 1, 60 * 60 * 24 * 35);
  return send(res, 200, { ok: true, procesado: Boolean(order) });
}
