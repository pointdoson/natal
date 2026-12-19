import { getSettings, saveSettings, DEFAULT_SETTINGS, defaultsDe, tiendaDe } from '../lib/settings.js';
import { get, set, hget, hset, hdel, hvals, storeKind } from '../lib/store.js';
import { send, body, isAdmin, makeSessionCookie, clearSessionCookie, adminPassword, safeEqual } from '../lib/util.js';
import { sendToN1, buildPayload, cancelInN1, listN1Products, n1Health, getN1Order } from '../lib/n1.js';
import { sendToDropea, cancelInDropea, dropeaHealth, dropeaShops, dropeaRegisterWebhooks } from '../lib/dropea.js';
import { listarBloqueos, bloquear, desbloquear } from '../lib/bloqueos.js';

const ESTADOS = ['nuevo', 'confirmado', 'enviado_n1', 'en_reparto', 'entregado', 'devuelto', 'cancelado'];

const SAMPLE = {
  id: 'ES261208-TEST01', creado: new Date().toISOString(), nombre: 'María García López', telefono: '612345678',
  email: 'maria@example.com', direccion: 'Calle Mayor 12, 3º B', ciudad: 'Madrid', provincia: 'Madrid', cp: '28013',
  notas: 'Llamar antes', sku: 'CORTINA-RGBIC-01', producto: 'Cortina LED – 2 Cortinas', cantidad: 2, total: 64.95,
};

async function enviarPedido(s, order, motivo) {
  if (s.dropea?.activo) {
    try { order.dropea = await sendToDropea(s.dropea, order); }
    catch (e) { order.dropea = { ok: false, status: 0, mensaje: String(e.message || e), fecha: new Date().toISOString() }; }
    if (order.dropea.ok && ['nuevo', 'confirmado'].includes(order.estado)) order.estado = 'enviado_n1';
    order.historial.push({ fecha: new Date().toISOString(), texto: `${motivo.replace('N1', 'Dropea')}: ${order.dropea.mensaje} (HTTP ${order.dropea.status})` });
    return;
  }
  try {
    order.n1 = await sendToN1(s.n1, order);
  } catch (e) {
    order.n1 = { ok: false, status: 0, mensaje: String(e.message || e), respuesta: '', fecha: new Date().toISOString() };
  }
  if (order.n1.ok && ['nuevo', 'confirmado'].includes(order.estado)) order.estado = 'enviado_n1';
  const w = order.n1.warnings?.length ? ` · avisos: ${order.n1.warnings.map((x) => x.code + (x.sku ? ' ' + x.sku : '')).join(', ')}` : '';
  order.historial.push({ fecha: new Date().toISOString(), texto: `${motivo}: ${order.n1.mensaje} (HTTP ${order.n1.status})${w}` });
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const a = url.searchParams.get('a');
  const b = req.method === 'POST' ? body(req) : {};
  const T = tiendaDe(req);
  const mia = (o) => (o.tienda || '') === T;

  if (a === 'login') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0];
    const failKey = 'loginfail:' + ip;
    const fails = (await get(failKey).catch(() => 0)) || 0;
    if (fails >= 8) return send(res, 429, { error: 'Demasiados intentos. Espera 15 minutos.' });
    if (!safeEqual(b.password || '', adminPassword())) {
      await set(failKey, fails + 1, 900).catch(() => {});
      return send(res, 401, { error: 'Contraseña incorrecta' });
    }
    return send(res, 200, { ok: true }, { 'Set-Cookie': makeSessionCookie() });
  }
  if (a === 'logout') return send(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });

  if (!isAdmin(req)) return send(res, 401, { error: 'No autorizado' });

  try {
    switch (a) {
      case 'me':
        return send(res, 200, {
          ok: true, tienda: T || 'principal', store: storeKind,
          passwordPorDefecto: !process.env.ADMIN_PASSWORD,
          n1KeyEnEnv: Boolean(process.env.N1_API_KEY),
          n1SecretEnEnv: Boolean(process.env.N1_WEBHOOK_SECRET),
        });

      case 'orders': {
        const list = (await hvals('orders')).filter(mia);
        list.sort((x, y) => (x.creado < y.creado ? 1 : -1));
        return send(res, 200, { orders: list, estados: ESTADOS });
      }

      case 'order-update': {
        const o = await hget('orders', b.id);
        if (!o) return send(res, 404, { error: 'Pedido no encontrado' });
        const s = await getSettings(T);
        if (b.estado && ESTADOS.includes(b.estado) && b.estado !== o.estado) {
          o.historial.push({ fecha: new Date().toISOString(), texto: `Estado: ${o.estado} → ${b.estado}` });
          o.estado = b.estado;
          if (b.estado === 'confirmado' && s.dropea?.activo && s.dropea.modo === 'confirmar' && !o.dropea?.ok) {
            await enviarPedido(s, o, 'Envío a Dropea al confirmar');
          }
          if (b.estado === 'cancelado' && s.dropea?.activo && s.dropea.cancelarAlCancelar && o.dropea?.ok && !o.dropeaCancelado) {
            const c = await cancelInDropea(o, b.nota || 'Cancelado desde la tienda').catch((e) => ({ ok: false, status: 0, mensaje: e.message }));
            if (c.ok) o.dropeaCancelado = true;
            o.historial.push({ fecha: new Date().toISOString(), texto: `Cancelación en Dropea: ${c.mensaje} (HTTP ${c.status})` });
          }
          if (!s.dropea?.activo && b.estado === 'confirmado' && s.n1.activo && s.n1.modo === 'confirmar' && !o.n1?.ok) {
            await enviarPedido(s, o, 'Envío a N1 al confirmar');
          }
          if (b.estado === 'cancelado' && s.n1.activo && s.n1.cancelarAlCancelar && o.n1?.ok && !o.n1Cancelado) {
            const c = await cancelInN1(s.n1, o.id, b.nota || 'Cancelado desde el panel de la tienda').catch((e) => ({ ok: false, status: 0, mensaje: e.message }));
            if (c.ok) o.n1Cancelado = true;
            o.historial.push({ fecha: new Date().toISOString(), texto: `Cancelación en N1: ${c.mensaje} (HTTP ${c.status})` });
          }
        }
        if (b.campos && typeof b.campos === 'object') {
          for (const k of ['nombre', 'telefono', 'email', 'direccion', 'ciudad', 'provincia', 'cp', 'notas']) {
            if (k in b.campos) o[k] = String(b.campos[k]).slice(0, 200);
          }
          o.historial.push({ fecha: new Date().toISOString(), texto: 'Datos del cliente editados' });
        }
        if (b.nota) o.historial.push({ fecha: new Date().toISOString(), texto: 'Nota: ' + String(b.nota).slice(0, 500) });
        await hset('orders', o.id, o);
        return send(res, 200, { order: o });
      }

      case 'order-send': {
        const o = await hget('orders', b.id);
        if (!o) return send(res, 404, { error: 'Pedido no encontrado' });
        const s = await getSettings(T);
        await enviarPedido(s, o, 'Envío manual a N1');
        await hset('orders', o.id, o);
        return send(res, 200, { order: o });
      }

      case 'bloqueos':
        return send(res, 200, { bloqueos: await listarBloqueos(T) });

      case 'bloqueo-add': {
        const tipo = b.tipo === 'tel' ? 'tel' : 'ip';
        let valor = String(b.valor || '').trim();
        if (tipo === 'tel') valor = valor.replace(/\D/g, '').replace(/^(0034|34)(?=\d{9}$)/, '');
        if (!valor || (tipo === 'tel' && !/^\d{9}$/.test(valor))) return send(res, 400, { error: tipo === 'tel' ? 'Teléfono no válido (9 dígitos)' : 'Indica una IP' });
        const horas = Math.max(0, Number(b.horas) || 0);
        const bl = await bloquear(T, tipo, valor, { pedido: b.pedido || null, horas, motivo: b.motivo || 'Bloqueado desde el panel', manual: true });
        return send(res, 200, { bloqueo: bl });
      }

      case 'bloqueo-quitar':
        await desbloquear(T, b.tipo === 'tel' ? 'tel' : 'ip', String(b.valor || ''));
        return send(res, 200, { ok: true });

      case 'order-delete':
        await hdel('orders', b.id);
        return send(res, 200, { ok: true });

      case 'settings':
        if (req.method === 'POST') {
          const nuevo = b.settings;
          if (!nuevo || typeof nuevo !== 'object') return send(res, 400, { error: 'Datos no válidos' });
          try { buildPayload(nuevo.n1?.plantilla || '{}', SAMPLE); } catch (e) {
            return send(res, 400, { error: 'La plantilla de N1 no genera un JSON válido: ' + e.message });
          }
          await saveSettings(nuevo, T);
          return send(res, 200, { ok: true });
        }
        return send(res, 200, { settings: await getSettings(T), defaults: defaultsDe(T) });

      case 'n1-preview': {
        try { return send(res, 200, { payload: buildPayload(b.plantilla || '', SAMPLE) }); } catch (e) {
          return send(res, 400, { error: 'JSON no válido: ' + e.message });
        }
      }

      case 'dropea-health': {
        const s = await getSettings(T);
        const h = await dropeaHealth(s.dropea || {});
        return send(res, 200, { ...h, tiendas: h.data ?? null });
      }

      case 'dropea-webhooks': {
        const host = req.headers['x-forwarded-host'] || req.headers.host;
        return send(res, 200, { url: `https://${host}/api/dropea-callback`, resultado: await dropeaRegisterWebhooks(`https://${host}/api/dropea-callback`) });
      }

      case 'n1-health': {
        const s = await getSettings(T);
        return send(res, 200, await n1Health({ ...s.n1, ...(b.n1 || {}) }));
      }

      case 'n1-products': {
        // Prueba de credenciales sin crear pedidos: lee el catálogo de la operación
        const s = await getSettings(T);
        return send(res, 200, await listN1Products({ ...s.n1, ...(b.n1 || {}) }));
      }

      case 'n1-status': {
        const s = await getSettings(T);
        return send(res, 200, await getN1Order(s.n1, b.id));
      }

      case 'n1-test': {
        // Crea un pedido de PRUEBA real en N1 y lo cancela inmediatamente
        const s = await getSettings(T);
        const cfg = { ...s.n1, ...(b.n1 || {}) };
        const of = s.producto.ofertas[0];
        const test = { ...SAMPLE, id: 'TEST-' + Date.now().toString(36).toUpperCase(), creado: new Date().toISOString(), notas: 'PEDIDO DE PRUEBA - NO ENVIAR',
          sku: of?.sku || s.producto.sku, producto: `${s.producto.nombre} – ${of?.titulo || ''}`, cantidad: of?.cantidad || 1, total: of?.precio || SAMPLE.total };
        const r = await sendToN1(cfg, test);
        let cancel = null;
        if (r.ok) cancel = await cancelInN1(cfg, test.id, 'Pedido de prueba de integración');
        return send(res, 200, { ...r, testId: test.id, cancel });
      }

      case 'export': {
        const list = (await hvals('orders')).filter(mia);
        list.sort((x, y) => (x.creado < y.creado ? 1 : -1));
        const cols = ['id', 'creado', 'estado', 'nombre', 'telefono', 'email', 'direccion', 'cp', 'ciudad', 'provincia', 'producto', 'sku', 'cantidad', 'total', 'notas'];
        const csv = '﻿' + [cols.join(';'), ...list.map((o) => cols.map((c) => csvCell(o[c])).join(';'))].join('\n');
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="pedidos-${new Date().toISOString().slice(0, 10)}.csv"`);
        return res.end(csv);
      }

      default:
        return send(res, 404, { error: 'Acción desconocida' });
    }
  } catch (e) {
    return send(res, 500, { error: String(e.message || e) });
  }
}
