// Bloqueos de clientes (IP o teléfono) por tienda. Se guardan en el hash "bloqueos"
// para poder listarlos y quitarlos desde el panel.
import { hget, hset, hdel, hvals } from './store.js';

const H = 'bloqueos';
const tk = (tienda) => tienda || 'principal';
const campo = (tienda, tipo, valor) => `${tk(tienda)}:${tipo}:${valor}`;
const vigente = (b) => b && (!b.hasta || new Date(b.hasta).getTime() > Date.now());

export const HORAS_AUTO = 24; // bloqueo automático tras un pedido

export async function buscarBloqueo(tienda, tipo, valor) {
  if (!valor) return null;
  const b = await hget(H, campo(tienda, tipo, valor));
  if (b && !vigente(b)) { await hdel(H, campo(tienda, tipo, valor)); return null; }
  return b;
}

// horas = 0 → permanente
export async function bloquear(tienda, tipo, valor, { pedido = null, horas = HORAS_AUTO, motivo = '', manual = false } = {}) {
  if (!valor || !['ip', 'tel'].includes(tipo)) return null;
  const b = {
    tienda: tk(tienda), tipo, valor: String(valor).slice(0, 60), pedido, motivo: String(motivo).slice(0, 200), manual,
    creado: new Date().toISOString(),
    hasta: horas ? new Date(Date.now() + horas * 3600e3).toISOString() : null,
  };
  await hset(H, campo(tienda, tipo, b.valor), b);
  return b;
}

export async function desbloquear(tienda, tipo, valor) {
  await hdel(H, campo(tienda, tipo, valor));
}

export async function listarBloqueos(tienda) {
  const todos = await hvals(H);
  const vivos = [];
  for (const b of todos) {
    if (b.tienda !== tk(tienda)) continue;
    if (!vigente(b)) { await hdel(H, campo(b.tienda === 'principal' ? '' : b.tienda, b.tipo, b.valor)); continue; }
    vivos.push(b);
  }
  return vivos.sort((a, b) => (b.creado || '').localeCompare(a.creado || ''));
}
