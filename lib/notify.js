// Aviso al móvil (Pushcut) cuando entra un pedido. Nunca bloquea ni rompe el pedido.
const eur = (n) => Number(n || 0).toFixed(2).replace('.', ',') + ' €';

export async function notifyPushcut(url, order) {
  if (!url || !/^https:\/\/api\.pushcut\.io\//.test(url)) return { ok: false, motivo: 'sin URL' };
  const dup = order.posibleDuplicado ? ' (posible duplicado)' : '';
  const payload = {
    title: `Nuevo pedido ${eur(order.total)}${dup}`,
    text: `${order.nombre} · ${order.ciudad} (${order.provincia || order.cp})\n${order.cantidad}× ${order.producto}\nPedido ${order.id}`,
  };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
    return { ok: r.ok, status: r.status };
  } catch (e) {
    return { ok: false, motivo: String(e.message || e) };
  } finally {
    clearTimeout(timer);
  }
}
