import { get, set } from './store.js';

export const DEFAULT_SETTINGS = {
  tienda: {
    nombre: 'Navilux',
    email: 'atencion@tutienda.es',
    whatsapp: '', // ej: 34600111222 (sin +)
    empresa: 'Nombre de tu empresa S.L.',
    nif: 'B00000000',
    direccion: 'Calle Ejemplo 1, 28001 Madrid',
    pixelMeta: '1541516127890811',
    pixelTikTok: '',
    envioTexto: 'Envío GRATIS en 24/48h laborables',
    corteTexto: 'Pide antes de las 14:00 y sale hoy',
    devolucionDias: 14,
  },
  producto: {
    nombre: 'Luces LED Inteligentes para Árbol de Navidad',
    subtitulo: 'Papá Noel, renos, nieve y mensajes con tu nombre iluminando tu árbol. Lo controlas todo desde el móvil o con el mando.',
    sku: 'EH-LUZNAVIDAD-15242-ES',
    precioAntes: 89.9,
    stockTexto: 'Stock limitado para la campaña de Navidad',
    ofertas: [
      { id: '1', cantidad: 1, titulo: '1 Kit de luces', precio: 44.95, etiqueta: '', sku: 'EH-LUZNAVIDAD-15242-ES' },
      { id: '2', cantidad: 2, titulo: '2 Kits de luces', precio: 74.95, etiqueta: 'MÁS VENDIDO', sku: 'EH-LUZNAVIDAD-15242-ES' },
      { id: '3', cantidad: 3, titulo: '3 Kits de luces', precio: 99.95, etiqueta: 'MEJOR PRECIO', sku: 'EH-LUZNAVIDAD-15242-ES' },
    ],
    beneficios: [
      'Figuras animadas: Papá Noel, trineo, renos, copos de nieve',
      'Escribe mensajes y nombres que aparecen en el árbol',
      'Control desde la App gratuita o con el mando a distancia',
      'Modo música: las luces siguen el ritmo de la canción',
      'Se coloca en minutos: tiras de arriba abajo, sin enrollar ramas',
    ],
    incluye: [
      'Sistema de luces LED inteligente para árbol',
      'Mando a distancia',
      'Controlador y adaptador de corriente',
      'Acceso a la App gratuita (iOS y Android)',
      'Instrucciones en español',
    ],
    especificaciones: [
      ['Control', 'App móvil (Bluetooth) + mando a distancia'],
      ['Efectos', 'Animaciones navideñas, textos, dibujos y modo música'],
      ['Colocación', 'Tiras verticales de arriba abajo'],
      ['Alimentación', 'Enchufe doméstico (adaptador incluido)'],
      ['Uso', 'Interior'],
    ],
    secciones: [
      { titulo: 'La Navidad cobra vida en tu árbol', texto: 'Enciende el árbol y mira cómo aparece Papá Noel con su trineo y los renos recorriendo las ramas. No son luces que parpadean: son figuras animadas que convierten tu salón en el rincón favorito de la casa.', imagen: '/media/produto-2.webp' },
      { titulo: 'Tu mensaje, escrito con luz', texto: 'Escribe "Feliz Navidad", el nombre de tus hijos o una felicitación para tus invitados. Lo tecleas en la App y aparece al instante en el árbol, con los colores que tú elijas.', imagen: '/media/produto-3.webp' },
      { titulo: 'Cambia de ambiente sin levantarte del sofá', texto: 'Con el mando a distancia o desde el móvil pasas de una escena navideña a un arcoíris de colores o a un blanco elegante. Sin tocar ni un cable del árbol.', imagen: '/media/produto-6.webp' },
      { titulo: 'Menos tiempo poniendo luces, más tiempo en familia', texto: 'Olvídate de enredar guirnaldas rama por rama. Solo tienes que distribuir las tiras de arriba abajo, enchufar y elegir el efecto. En pocos minutos tu árbol está listo.', imagen: '/media/produto-7.webp' },
    ],
    imagenes: ['/media/produto-1.webp', '/media/produto-2.webp', '/media/produto-4.webp', '/media/produto-5.webp', '/media/produto-3.webp', '/media/produto-6.webp', '/media/produto-7.webp'],
    video: '', // ruta o URL de un .mp4
  },
  opiniones: [
    { id: 'e1', ejemplo: true, nombre: 'Nombre del cliente', ciudad: 'Ciudad', estrellas: 5, fecha: '', texto: 'EJEMPLO – Aquí irá la opinión real de un cliente que ya recibió su pedido. Edítala desde el panel.', foto: '' },
    { id: 'e2', ejemplo: true, nombre: 'Nombre del cliente', ciudad: 'Ciudad', estrellas: 5, fecha: '', texto: 'EJEMPLO – Opinión con foto del producto instalado en la casa del cliente.', foto: '' },
    { id: 'e3', ejemplo: true, nombre: 'Nombre del cliente', ciudad: 'Ciudad', estrellas: 4, fecha: '', texto: 'EJEMPLO – Comentario sobre la entrega y el pago al repartidor.', foto: '' },
  ],
  faq: [
    ['¿Tengo que pagar algo por adelantado?', 'No. No pagas nada hoy. Pagas en efectivo al repartidor cuando recibes el paquete en tu casa. Sin tarjetas, sin riesgos.'],
    ['¿Cuánto tarda en llegar?', 'Entre 24 y 48 horas laborables en la Península.'],
    ['¿Necesito WiFi para usar la App?', 'No. Funciona por Bluetooth desde tu móvil. También incluye mando a distancia para usarlo sin móvil.'],
    ['¿Sirve para cualquier árbol?', 'Sí. Las tiras se distribuyen de arriba abajo, así que se adaptan a árboles artificiales o naturales de distintos tamaños.'],
    ['¿Y si no me gusta?', 'Tienes 14 días para devolverlo. Escríbenos y te ayudamos.'],
    ['¿Hacéis envíos a Canarias, Ceuta o Melilla?', 'Por ahora solo enviamos a la Península y Baleares.'],
  ],
  envio: {
    cpBloqueados: ['35', '38', '51', '52'],
    mensajeBloqueo: 'Lo sentimos, por ahora no enviamos a Canarias, Ceuta ni Melilla.',
  },
  n1: {
    activo: false,
    modo: 'confirmar', // 'auto' = envía al crear el pedido | 'confirmar' = envía al marcar "confirmado"
    cancelarAlCancelar: true, // al marcar "cancelado" en el panel, cancela también en N1
    baseUrl: 'https://n1global.app', // host de tu panel N1
    apiKey: '', // pk_live_... (mejor: variable de entorno N1_API_KEY)
    webhookSecret: '', // (mejor: variable de entorno N1_WEBHOOK_SECRET)
    // Estructura basada en el pedido que devuelve N1 en el callback order.created.
    // Si N1 responde 400, ajusta los campos según "details".
    plantilla: `{
  "external_order_id": "{{id}}",
  "payment_method": "cod",
  "payment_status": "cod",
  "currency": "EUR",
  "total": {{total}},
  "customer": {
    "name": "{{nombre}}",
    "email": "{{email}}",
    "phone": "{{telefono_int}}",
    "address": "{{direccion}}",
    "city": "{{ciudad}}",
    "state": "{{provincia}}",
    "zip_code": "{{cp}}",
    "country": "ES"
  },
  "products": [
    { "sku": "{{sku}}", "name": "{{producto}}", "quantity": {{cantidad}}, "price": {{precio_unidad}} }
  ],
  "notes": "{{notas}}"
}`,
  },
};

function deepMerge(base, over) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over || {})) out[k] = deepMerge(base[k], over[k]);
  return out;
}

export async function getSettings() {
  const saved = await get('settings');
  const s = deepMerge(DEFAULT_SETTINGS, saved || {});
  // Si el píxel de Meta se guardó vacío en el panel, usa el de por defecto
  if (!String(s.tienda?.pixelMeta || '').trim()) s.tienda.pixelMeta = DEFAULT_SETTINGS.tienda.pixelMeta;
  // La tienda ya no anuncia llamada de confirmación: limpia ese texto de las FAQ guardadas
  if (Array.isArray(s.faq)) {
    s.faq = s.faq.map(([q, a]) => [q, String(a || '').replace(/\s*Antes de enviarlo te llamamos o escribimos para confirmar el pedido\.?/g, '')]);
  }
  return s;
}

export async function saveSettings(s) {
  await set('settings', s);
  return s;
}

// Versión pública (sin claves de la integración)
export function publicSettings(s) {
  const { n1, ...rest } = s;
  return rest;
}
