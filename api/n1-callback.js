// Recibe los callbacks de estado de N1 (order.created, order.status_changed, order.tracking_added).
// URL para configurar en N1 (Configuraciones > API Keys de Parceiros > icono de webhook):
//   https://TU-DOMINIO/api/n1-callback
import { getSettings } from '../lib/settings.js';
import { get, set, hget, hset } from '../lib/store.js';
import { send } from '../lib/util.js';
import { n1Creds, verifyN1Callback, STATUS_MAP } from '../lib/n1.js';

async function rawBody(req) {
  if (typeof req.rawBody === 'string') return req.rawBody; // servidor local
  if (!req.readableEnded) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    if (chunks.length) return Buffer.concat(chunks).toString('utf8');
  }
  // Si la plataforma ya leyó el cuerpo, N1 firma JSON compacto (JSON.stringify)
  return typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
}

const ESTADO_TXT = { en_reparto: 'En reparto', entregado: 'Entregado', devuelto: 'Devuelto / rechazado', cancelado: 'Cancelado' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });

  const s = await getSettings();
  const { secret } = n1Creds(s.n1);
  const raw = await rawBody(req);
  if (!verifyN1Callback(raw, req.headers, secret)) return send(res, 401, { error: 'Firma no válida' });

  const deliveryId = String(req.headers['x-n1-delivery-id'] || '');
  if (deliveryId) {
    if (await get('n1dlv:' + deliveryId)) return send(res, 200, { ok: true, duplicado: true });
  }

  let ev;
  try { ev = JSON.parse(raw); } catch { return send(res, 400, { error: 'JSON no válido' }); }
  const event = ev.event || req.headers['x-n1-event'];
  const d = ev.data || {};
  const externalId = ev.external_order_id || d.external_order_id;

  const order = externalId ? await hget('orders', externalId) : null;
  if (order) {
    const now = new Date().toISOString();
    // v1.2 manda data.public_status; claves antiguas solo mappedStatus / data.new_status
    const status = d.public_status || ev.mappedStatus || d.new_status || null;
    const prev = d.previous_public_status || d.previous_status || '?';
    order.n1Remoto = {
      orderId: ev.order_id || d.order_id || order.n1Remoto?.orderId || null,
      publicStatus: status || order.n1Remoto?.publicStatus || null,
      tracking: ev.trackingNumber || d.tracking_number || order.n1Remoto?.tracking || null,
      trackingUrl: d.tracking_url || order.n1Remoto?.trackingUrl || null,
      transportista: d.carrier_name || order.n1Remoto?.transportista || null,
      actualizado: now,
    };
    if (event === 'order.tracking_added') {
      order.historial.push({ fecha: now, texto: `N1: código de seguimiento ${order.n1Remoto.tracking || ''}${order.n1Remoto.transportista ? ' (' + order.n1Remoto.transportista + ')' : ''}` });
    } else if (event === 'order.status_changed') {
      const nuevo = STATUS_MAP[status];
      order.historial.push({ fecha: now, texto: `N1: estado ${prev} → ${status || '?'}` });
      if (nuevo && nuevo !== order.estado) {
        order.historial.push({ fecha: now, texto: `Estado actualizado automáticamente a "${ESTADO_TXT[nuevo]}"` });
        order.estado = nuevo;
      }
    } else if (event === 'order.created') {
      order.historial.push({ fecha: now, texto: `N1 confirmó la creación del pedido (${order.n1Remoto.orderId || ''})` });
    }
    await hset('orders', order.id, order);
  }

  if (deliveryId) await set('n1dlv:' + deliveryId, 1, 60 * 60 * 24 * 35);
  return send(res, 200, { ok: true, procesado: Boolean(order) });
}
