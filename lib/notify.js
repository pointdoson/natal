// Aviso al móvil (Pushcut) cuando entra un pedido. Nunca bloquea ni rompe el pedido.
// Se envía sin título ni texto: Pushcut muestra la notificación tal como está configurada en la app.
export async function notifyPushcut(url) {
  if (!url || !/^https:\/\/api\.pushcut\.io\//.test(url)) return { ok: false, motivo: 'sin URL' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Length': '0' }, body: '', signal: ctrl.signal });
    return { ok: r.ok, status: r.status };
  } catch (e) {
    return { ok: false, motivo: String(e.message || e) };
  } finally {
    clearTimeout(timer);
  }
}
