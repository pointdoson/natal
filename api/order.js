import { getSettings, tiendaDe } from '../lib/settings.js';
import { get, set, hset, storeKind } from '../lib/store.js';
import { send, body, newOrderId, PROVINCIAS } from '../lib/util.js';
import { sendToN1 } from '../lib/n1.js';
import { notifyPushcut } from '../lib/notify.js';
import { sendToDropea } from '../lib/dropea.js';
import { buscarBloqueo, bloquear } from '../lib/bloqueos.js';

const clean = (v, max = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const ipDe = (req) => clean(req.headers['x-forwarded-for']?.split(',')[0] || req.headers['x-real-ip'] || req.socket?.remoteAddress, 60);
const yaPedido = (id) => `Ya has realizado un pedido (nº ${id}). Lo recibirás en 24/48h y pagarás al recibirlo. Si necesitas cambiar algo, contáctanos.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (storeKind === 'none') return send(res, 500, { error: 'Base de datos no configurada (conecta Upstash Redis en Vercel).' });

  const b = body(req);
  if (b.web) return send(res, 200, { ok: true, id: 'OK' }); // honeypot anti-bots

  const tienda = tiendaDe(req);
  const s = await getSettings(tienda);
  const errores = {};

  const nombre = clean(b.nombre, 80);
  if (nombre.length < 3 || !/\s/.test(nombre)) errores.nombre = 'Escribe tu nombre y apellidos';

  let telefono = String(b.telefono || '').replace(/[\s.\-()]/g, '').replace(/^(\+34|0034)/, '');
  if (!/^[6789]\d{8}$/.test(telefono)) errores.telefono = 'Teléfono no válido (9 dígitos)';

  const direccion = clean(b.direccion, 160);
  if (direccion.length < 5 || (direccion.match(/[a-záéíóúüñ]/gi) || []).length < 3) errores.direccion = 'Escribe la calle y el número. Ej.: Calle Mayor 12, 3º B';
  else if (!/\d/.test(direccion) && !/\bs\s*\/\s*n\b|sin n[uú]mero/i.test(direccion)) errores.direccion = 'Falta el número de la calle. Ej. casa: «Calle Mayor 12» · piso: «Calle Mayor 12, 3º B». Si no tiene número, escribe «s/n».';

  const cp = String(b.cp || '').replace(/\D/g, '');
  const pref = cp.slice(0, 2);
  if (!/^\d{5}$/.test(cp) || !PROVINCIAS[pref]) errores.cp = 'Código postal no válido';
  else if (s.envio.cpBloqueados.includes(pref)) errores.cp = s.envio.mensajeBloqueo;

  const ciudad = clean(b.ciudad, 80);
  if (ciudad.length < 2) errores.ciudad = 'Indica tu localidad';

  const email = clean(b.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errores.email = 'Email no válido';

  let oferta = s.producto.ofertas.find((o) => o.id === String(b.oferta));
  // iphone: la cantidad (1 o 2) se calcula a partir de la oferta de 1 unidad si no hay oferta para esa cantidad
  if (oferta && tienda === 'iphone') {
    const n = parseInt(b.cantidad, 10) || oferta.cantidad;
    if (n < 1 || n > 2) errores.oferta = 'Solo puedes comprar 2 unidades en esta promoción';
    else if (n !== oferta.cantidad) {
      const base = s.producto.ofertas.find((o) => Number(o.cantidad) === 1);
      if (!base) errores.oferta = 'Elige una oferta';
      else oferta = { ...base, cantidad: n, precio: Math.round(base.precio * n * 100) / 100, titulo: `${n} ${String(base.titulo).replace(/^1 /, '')}` };
    }
  }
  if (!oferta) errores.oferta = 'Elige una oferta';

  if (Object.keys(errores).length) return send(res, 400, { error: 'Revisa los datos', errores });

  // ¿Ya pidió desde este IP o con este teléfono? Se bloquea y se avisa
  const ip = ipDe(req);
  const prev = (await buscarBloqueo(tienda, 'ip', ip)) || (await buscarBloqueo(tienda, 'tel', telefono));
  if (prev) {
    if (prev.pedido) return send(res, 409, { error: yaPedido(prev.pedido), yaPedido: prev.pedido });
    return send(res, 403, { error: 'No podemos aceptar pedidos desde este dispositivo o teléfono. Si crees que es un error, contáctanos.' });
  }

  const recentKey = 'recent:' + telefono;
  const previo = await get(recentKey);

  const order = {
    id: newOrderId(),
    tienda,
    creado: new Date().toISOString(),
    estado: 'nuevo',
    nombre, telefono, email, direccion, ciudad, cp,
    provincia: PROVINCIAS[pref],
    notas: clean(b.notas, 300),
    oferta: oferta.id,
    producto: `${s.producto.nombre} – ${oferta.titulo}`,
    sku: oferta.sku || s.producto.sku,
    cantidad: oferta.cantidad,
    total: oferta.precio,
    posibleDuplicado: previo ? previo.id : null,
    origen: clean(b.origen, 300),
    utm: typeof b.utm === 'object' && b.utm ? Object.fromEntries(Object.entries(b.utm).slice(0, 10).map(([k, v]) => [clean(k, 40), clean(v, 200)])) : {},
    ip,
    n1: null,
    historial: [{ fecha: new Date().toISOString(), texto: 'Pedido creado desde la web' }],
  };

  if (s.dropea?.activo && s.dropea.modo === 'auto' && !order.posibleDuplicado) {
    try { order.dropea = await sendToDropea(s.dropea, order); }
    catch (e) { order.dropea = { ok: false, status: 0, mensaje: String(e.message || e), fecha: new Date().toISOString() }; }
    if (order.dropea.ok) order.estado = 'enviado_n1';
    order.historial.push({ fecha: new Date().toISOString(), texto: `Envío automático a Dropea: ${order.dropea.mensaje} (HTTP ${order.dropea.status})` });
  } else if (s.n1.activo && s.n1.modo === 'auto' && !order.posibleDuplicado) {
    try { order.n1 = await sendToN1(s.n1, order); }
    catch (e) { order.n1 = { ok: false, status: 0, mensaje: String(e.message || e), respuesta: '', fecha: new Date().toISOString() }; }
    if (order.n1.ok) order.estado = 'enviado_n1';
    order.historial.push({ fecha: new Date().toISOString(), texto: `Envío automático a N1: ${order.n1.mensaje} (HTTP ${order.n1.status})` });
  }

  await hset('orders', order.id, order);
  await set(recentKey, { id: order.id }, 60 * 30);
  if (ip) await bloquear(tienda, 'ip', ip, { pedido: order.id, motivo: 'Pedido realizado' });
  await bloquear(tienda, 'tel', telefono, { pedido: order.id, motivo: 'Pedido realizado' });
  await notifyPushcut(s.avisos?.pushcutUrl, order).catch(() => {});

  send(res, 200, { ok: true, id: order.id, total: order.total, cantidad: order.cantidad });
}
