import { getSettings, publicSettings, tiendaDe } from '../lib/settings.js';
import { send } from '../lib/util.js';

export default async function handler(req, res) {
  try {
    const s = await getSettings(tiendaDe(req));
    send(res, 200, publicSettings(s), { 'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=300' });
  } catch (e) {
    send(res, 500, { error: 'No se pudo cargar la configuración' });
  }
}
