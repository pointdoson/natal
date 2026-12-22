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
    version: 'cortina-1', // al cambiar, los textos y fotos del producto se actualizan (los precios no)
    nombre: 'Cortina de Luces LED Inteligente RGBIC',
    subtitulo: 'Papá Noel, renos, muñecos de nieve y tus propios mensajes en tu balcón, ventana o pared. Cada luz se controla desde el móvil.',
    sku: 'EH-LUZNAVIDAD-15242-ES',
    precioAntes: 89.9,
    stockTexto: 'Stock limitado para la campaña de Navidad',
    ofertas: [
      { id: '1', cantidad: 1, titulo: '1 Cortina de luces', precio: 44.95, etiqueta: '', sku: 'EH-LUZNAVIDAD-15242-ES' },
      { id: '2', cantidad: 2, titulo: '2 Cortinas de luces', precio: 74.95, etiqueta: 'MÁS VENDIDO', sku: 'EH-LUZNAVIDAD-15242-ES' },
      { id: '3', cantidad: 3, titulo: '3 Cortinas de luces', precio: 99.95, etiqueta: 'MEJOR PRECIO', sku: 'EH-LUZNAVIDAD-15242-ES' },
    ],
    beneficios: [
      'Escenas navideñas animadas: Papá Noel, trineo, renos y copos de nieve',
      'Escribe mensajes y nombres que se iluminan en la cortina',
      'Cada LED cambia de color por separado (RGBIC): ondas, cascadas y arcoíris',
      'Convierte tus fotos en dibujos de luz desde la App',
      'Resistente a la intemperie: balcón, ventana, terraza o pared',
    ],
    incluye: [
      'Cortina de luces LED RGBIC de 1,6 × 1,6 m (256 LED)',
      'Controlador inteligente',
      'Cable de alimentación',
      'Acceso a la App gratuita (iOS y Android)',
      'Instrucciones en español',
    ],
    especificaciones: [
      ['Tamaño', '1,6 m × 1,6 m'],
      ['Número de LED', '256 LED RGBIC direccionables uno a uno'],
      ['Control', 'App para el móvil'],
      ['Efectos', 'Animaciones programables, textos, dibujos, fotos en luz y modo música'],
      ['Uso', 'Interior y exterior (resistente a la intemperie)'],
      ['Montaje', 'Barandilla de balcón, ventana, pared o como cortina'],
    ],
    secciones: [
      { titulo: 'Cada luz, un píxel de color', texto: 'No son luces que solo parpadean. Cada LED se controla por separado, así que la cortina dibuja a Papá Noel con su trineo, renos que avanzan y copos de nieve que caen, con colores vivos que se ven desde la calle.', imagen: '/media/cortina-4.webp' },
      { titulo: 'Tus ideas, escritas con luz', texto: 'Desde la App escribes "Feliz Navidad", el nombre de tus hijos o un mensaje para tus invitados, eliges una escena o subes una foto y la conviertes en un dibujo luminoso. Todo en segundos y desde el sofá.', imagen: '/media/cortina-5.webp' },
      { titulo: 'Tu casa, la más bonita de la calle', texto: 'Cuélgala en la barandilla del balcón o en la ventana y transforma la fachada en un escaparate navideño. Aguanta el frío y la lluvia, y puedes programar a qué hora se enciende y se apaga.', imagen: '/media/cortina-6.webp' },
      { titulo: 'Para Navidad y para todo el año', texto: 'Cambia de escena con un toque: Navidad, cumpleaños, San Valentín o simplemente un ambiente de colores para el salón o el dormitorio. Una sola cortina, mil decoraciones distintas.', imagen: '/media/cortina-8.webp' },
    ],
    imagenes: ['/media/cortina-1.webp', '/media/cortina-2.webp', '/media/cortina-3.webp', '/media/cortina-4.webp', '/media/cortina-5.webp', '/media/cortina-6.webp', '/media/cortina-7.webp'],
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
    ['¿Cómo se controla?', 'Con la App gratuita para iOS y Android. Desde ella eliges escenas, escribes mensajes, conviertes fotos en luz y programas el encendido.'],
    ['¿Se puede poner en el exterior?', 'Sí. Es resistente a la intemperie, así que puedes colgarla en el balcón, la terraza o la fachada. Te recomendamos proteger el enchufe de la lluvia.'],
    ['¿Qué tamaño tiene?', 'Cada cortina mide 1,6 × 1,6 m y tiene 256 LED. Para cubrir una barandilla o una ventana más grande puedes colocar dos o tres cortinas una al lado de otra.'],
    ['¿Y si no me gusta?', 'Tienes 14 días para devolverlo. Escríbenos y te ayudamos.'],
    ['¿Hacéis envíos a Canarias, Ceuta o Melilla?', 'Por ahora solo enviamos a la Península y Baleares.'],
  ],
  avisos: {
    pushcutUrl: 'https://api.pushcut.io/kEZPLvKMdgtMxNA5IfHYB/notifications/VENDAS', // aviso al móvil por cada pedido (privado: no se publica)
  },
  envio: {
    cpBloqueados: ['35', '38', '51', '52'],
    mensajeBloqueo: 'Lo sentimos, por ahora no enviamos a Canarias, Ceuta ni Melilla.',
  },
  dropea: {
    activo: false,
    modo: 'auto', // 'auto' = envía al crear el pedido | 'confirmar' = al marcar "Confirmado"
    cancelarAlCancelar: true,
    storeId: '20836', // tienda navilux.site en Dropea (ES20836)
    variantId: '12806', // Luces de Navidad Cascada (ES12806)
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


// ===== Segunda tienda: calefactor (calor.navilux.site) =====
export const CALOR_SETTINGS = {
  ...structuredClone(DEFAULT_SETTINGS),
  tienda: { ...DEFAULT_SETTINGS.tienda, nombre: 'Navilux Calor', corteTexto: 'Pide antes de las 13:00 y sale hoy' },
  producto: {
    version: 'calor-3',
    nombre: 'Mini Calefactor de Enchufe con Mando',
    subtitulo: 'Calor al instante donde tú estás: se enchufa a la pared, lo controlas desde la cama y gasta menos de 5 céntimos la hora.',
    sku: '38-HI0069',
    precioAntes: 59.9,
    stockTexto: 'Últimas unidades de la campaña de invierno',
    ofertas: [
      { id: '1', cantidad: 1, titulo: '1 Calefactor', precio: 29.9, etiqueta: '', sku: '38-HI0069' },
      { id: '2', cantidad: 2, titulo: '2 Calefactores', precio: 49.9, etiqueta: 'MÁS VENDIDO', sku: '38-HI0069' },
      { id: '3', cantidad: 3, titulo: '3 Calefactores', precio: 64.9, etiqueta: 'MEJOR PRECIO', sku: '38-HI0069' },
    ],
    beneficios: [
      'Calor en 2 minutos sin encender la calefacción de toda la casa',
      'Gasta menos de 5 céntimos la hora (350 W)',
      'Se enchufa directo a la pared: sin cables ni ocupar suelo',
      'Mando a distancia: lo enciendes desde la cama o el sofá',
      'Termostato 15–32 °C y temporizador de hasta 12 horas',
    ],
    incluye: ['1 calefactor eléctrico de enchufe 350 W', '1 mando a distancia', 'Manual de usuario'],
    especificaciones: [
      ['Potencia', '350 W'],
      ['Voltaje', '230 V (enchufe europeo)'],
      ['Temperatura', 'Regulable de 15 a 32 °C'],
      ['Temporizador', 'Hasta 12 horas'],
      ['Control', 'Panel digital con pantalla LED y mando a distancia'],
      ['Medidas y peso', '12,5 × 11 × 14 cm · 400 g'],
      ['Uso', 'Interior: dormitorio, despacho, baño, oficina'],
    ],
    secciones: [
      { titulo: 'Calor en minutos, justo donde lo necesitas', texto: 'Su resistencia cerámica empieza a dar calor en segundos. Ideal para los pies bajo el escritorio, el dormitorio antes de dormir o el baño al salir de la ducha.', imagen: '/media/calor-b.webp' },
      { titulo: 'Menos de 5 céntimos la hora', texto: 'Con solo 350 W, una hora encendido cuesta unos 5 céntimos de luz. Calientas la habitación en la que estás sin pagar por calentar toda la casa.', imagen: '/media/calor-d.webp' },
      { titulo: 'Todo desde el mando', texto: 'Enciéndelo, sube la temperatura o programa el apagado sin levantarte. La pantalla LED te muestra los grados en todo momento.', imagen: '/media/calor-a.webp' },
      { titulo: 'Sin cables, sin ocupar sitio', texto: 'Va enchufado directamente a la pared. No ocupa suelo, no hay cables por medio y lo cambias de habitación en un segundo.', imagen: '/media/calor-c.webp' },
    ],
    imagenes: ['/media/calor-a.webp', '/media/calor-b.webp', '/media/calor-c.webp', '/media/calor-d.webp'],
    video: '',
  },
  opiniones: structuredClone(DEFAULT_SETTINGS.opiniones),
  faq: [
    ['¿Tengo que pagar algo por adelantado?', 'No. Pagas en efectivo al repartidor cuando recibes el paquete en tu casa.'],
    ['¿Cuánto tarda en llegar?', 'Entre 24 y 48 horas laborables en la Península.'],
    ['¿Cuánto gasta de luz?', 'Tiene 350 W. Con un precio medio de 0,15 €/kWh, una hora encendido cuesta unos 5 céntimos.'],
    ['¿Calienta toda la casa?', 'No. Es un calor de apoyo para la zona donde estás: dormitorio, despacho, baño o una habitación pequeña.'],
    ['¿Es seguro?', 'Tiene termostato y temporizador para que se apague solo. Úsalo en interior, lejos de cortinas y del agua.'],
    ['¿Y si no me gusta?', 'Tienes 14 días para devolverlo. Escríbenos y te ayudamos.'],
    ['¿Hacéis envíos a Canarias, Ceuta o Melilla?', 'Por ahora solo enviamos a la Península y Baleares.'],
  ],
  dropea: { ...DEFAULT_SETTINGS.dropea, activo: true, variantId: '45757' },
};

// ===== Tercera tienda: juego de reacción (navilux.site/juego) =====
export const JUEGO_SETTINGS = {
  ...structuredClone(DEFAULT_SETTINGS),
  tienda: { ...DEFAULT_SETTINGS.tienda, nombre: 'Navilux', corteTexto: 'Pide hoy y llega antes de Reyes' },
  producto: {
    version: 'juego-2',
    nombre: 'Juego de Reacción con Luces LED',
    subtitulo: 'Las luces bajan por la tira y hay que pulsar el botón del mismo color justo a tiempo. Sin pantallas, sin móvil: solo reflejos y muchas risas en familia.',
    sku: 'JUEGO-LUZ',
    precioAntes: 79.9,
    stockTexto: 'Pocas unidades para Reyes',
    ofertas: [
      { id: '1', cantidad: 1, titulo: '1 Juego', precio: 39.9, etiqueta: '', sku: 'JUEGO-LUZ' },
      { id: '2', cantidad: 2, titulo: '2 Juegos (modo duelo)', precio: 64.9, etiqueta: 'MÁS VENDIDO', sku: 'JUEGO-LUZ' },
      { id: '3', cantidad: 3, titulo: '3 Juegos', precio: 84.9, etiqueta: 'MEJOR PRECIO', sku: 'JUEGO-LUZ' },
    ],
    beneficios: [
      'Cero pantallas: los niños sueltan el móvil y la tablet',
      '8 modos de juego y 5 niveles: de 4 años a adultos',
      'Mejora reflejos, concentración, memoria y colores',
      'Marcador digital: se acabaron las discusiones entre hermanos',
      'Batería recargable por USB: sin comprar pilas',
    ],
    incluye: ['1 consola con 3 botones luminosos', '1 tira de luces LED flexible', '1 batería recargable', '1 cable de carga USB', '2 cintas de velcro', 'Manual y caja de regalo'],
    especificaciones: [
      ['Modos de juego', '8 (reacción, música, memoria, topo y más)'],
      ['Niveles', '5 de dificultad'],
      ['Botones', '3 botones de colores con anillo de luz'],
      ['Pantalla', 'Marcador digital de puntos'],
      ['Tira de luces', 'LED multicolor flexible: recta, en curva o en forma de corazón'],
      ['Batería', 'Recargable por USB'],
      ['Edad', 'Desde 4 años'],
    ],
    secciones: [
      { titulo: 'Atrapa la luz antes de que llegue', texto: 'Las luces de colores bajan por la tira hacia la consola. Cuando llegan, hay que pulsar el botón del mismo color. Rápido, divertido y adictivo: siempre hay "una partida más".', imagen: '/media/juego-1.webp' },
      { titulo: 'Adiós pantallas', texto: 'Un regalo que saca a los niños del móvil y la tablet. Juegan con las manos, se ríen y entrenan reflejos, atención y memoria sin darse cuenta.', imagen: '/media/juego-4.webp' },
      { titulo: 'Crece con ellos', texto: 'Cinco niveles: empieza despacio para los más pequeños y sube la dificultad cuando se vuelven más rápidos. En el nivel máximo, hasta los adultos sudan.', imagen: '/media/juego-2.webp' },
      { titulo: 'Duelo en familia', texto: 'Con dos juegos, dos jugadores se enfrentan cara a cara. El marcador decide quién gana. Perfecto para hermanos, primos y la sobremesa de Navidad.', imagen: '/media/juego-3.webp' },
    ],
    imagenes: ['/media/juego-1.webp', '/media/juego-2.webp', '/media/juego-3.webp', '/media/juego-4.webp', '/media/juego-5.webp'],
    video: '',
  },
  opiniones: structuredClone(DEFAULT_SETTINGS.opiniones),
  faq: [
    ['¿Tengo que pagar algo por adelantado?', 'No. Pagas en efectivo al repartidor cuando recibes el paquete en tu casa.'],
    ['¿Cuánto tarda en llegar?', 'Entre 24 y 48 horas laborables en la Península.'],
    ['¿Desde qué edad?', 'Desde 4 años. Con los 5 niveles de dificultad, también es un reto para niños mayores y adultos.'],
    ['¿Necesita pilas?', 'No. Lleva batería recargable y se carga con el cable USB incluido.'],
    ['¿Necesita móvil o app?', 'No. Se enciende y se juega. Sin pantallas ni conexión.'],
    ['¿Y si no me gusta?', 'Tienes 14 días para devolverlo. Escríbenos y te ayudamos.'],
    ['¿Hacéis envíos a Canarias, Ceuta o Melilla?', 'Por ahora solo enviamos a la Península y Baleares.'],
  ],
  // Provisional: Pop It Dino de Dropea (ES5599). Cambiar por el producto definitivo.
  dropea: { ...DEFAULT_SETTINGS.dropea, activo: true, variantId: '5599' },
};
// ===== Modelo navilux.site/iphone (diseño tipo app) — de momento con el producto del juego =====
export const IPHONE_SETTINGS = {
  ...structuredClone(JUEGO_SETTINGS),
  producto: { ...structuredClone(JUEGO_SETTINGS.producto), version: 'iphone-1' },
  // Modelo: los pedidos se guardan en el panel y NO se envían a Dropea hasta elegir el producto
  dropea: { ...DEFAULT_SETTINGS.dropea, activo: false, variantId: '' },
};
const EXTRAS = { calor: CALOR_SETTINGS, juego: JUEGO_SETTINGS, iphone: IPHONE_SETTINGS };
export const defaultsDe = (t) => EXTRAS[t] || DEFAULT_SETTINGS;

function deepMerge(base, over) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over || {})) out[k] = deepMerge(base[k], over[k]);
  return out;
}

// Tienda según el subdominio: calor.navilux.site → 'calor'; el resto → '' (cortina)
export function tiendaDe(req) {
  const h = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '').toLowerCase();
  let q = '';
  try { q = new URL(req?.url || '/', 'http://x').searchParams.get('t') || ''; } catch {}
  if (h.startsWith('calor.')) return 'calor';
  return ['calor', 'juego', 'iphone'].includes(q) ? q : '';
}
const keyDe = (t) => (t ? 'settings:' + t : 'settings');

export async function getSettings(tienda = '') {
  if (EXTRAS[tienda]) {
    const D = EXTRAS[tienda];
    const savedC = await get(keyDe(tienda));
    const c = deepMerge(D, savedC || {});
    // iphone: máximo 2 por cliente en la promoción; la oferta de 3 juegos se quita (aplica a la tienda, al pedido y al panel)
    if (tienda === 'iphone') c.producto.ofertas = (c.producto.ofertas || []).filter((o) => Number(o.cantidad) <= 2);
    // Nueva versión de fotos: reemplaza las fotos guardadas en el panel
    if (savedC && savedC.producto?.version !== D.producto.version) {
      c.producto.imagenes = structuredClone(D.producto.imagenes);
      c.producto.secciones = structuredClone(D.producto.secciones);
      c.producto.version = D.producto.version;
    }
    if (!String(c.avisos?.pushcutUrl || '').trim() || /MinhaNotifica/.test(c.avisos.pushcutUrl)) c.avisos = { ...c.avisos, pushcutUrl: DEFAULT_SETTINGS.avisos.pushcutUrl };
    if (!String(c.tienda?.pixelMeta || '').trim()) c.tienda.pixelMeta = DEFAULT_SETTINGS.tienda.pixelMeta;
    return c;
  }
  const saved = await get('settings');
  const s = deepMerge(DEFAULT_SETTINGS, saved || {});
  // Cambio de producto (cortina): actualiza textos y fotos una vez, conservando precios, precio anterior y SKU
  const D = DEFAULT_SETTINGS.producto;
  if (saved && s.producto && saved.producto?.version !== D.version) {
    for (const k of ['nombre', 'subtitulo', 'stockTexto', 'beneficios', 'incluye', 'especificaciones', 'secciones', 'imagenes']) s.producto[k] = structuredClone(D[k]);
    s.producto.ofertas = (s.producto.ofertas || []).map((o) => ({ ...o, titulo: `${o.cantidad} ${o.cantidad === 1 ? 'Cortina' : 'Cortinas'} de luces` }));
    s.faq = structuredClone(DEFAULT_SETTINGS.faq);
    s.producto.version = D.version;
  }
  // Si la URL de Pushcut se guardó vacía, usa la de por defecto
  if (!String(s.avisos?.pushcutUrl || '').trim() || /MinhaNotifica/.test(s.avisos.pushcutUrl)) s.avisos = { ...s.avisos, pushcutUrl: DEFAULT_SETTINGS.avisos.pushcutUrl };
  // Si el píxel de Meta se guardó vacío en el panel, usa el de por defecto
  if (!String(s.tienda?.pixelMeta || '').trim()) s.tienda.pixelMeta = DEFAULT_SETTINGS.tienda.pixelMeta;
  // La tienda ya no anuncia llamada de confirmación: limpia ese texto de las FAQ guardadas
  if (Array.isArray(s.faq)) {
    s.faq = s.faq.map(([q, a]) => [q, String(a || '').replace(/\s*Antes de enviarlo te llamamos o escribimos para confirmar el pedido\.?/g, '')]);
  }
  return s;
}

export async function saveSettings(s, tienda = '') {
  await set(keyDe(tienda), s);
  return s;
}

// Versión pública (sin claves de la integración)
export function publicSettings(s) {
  const { n1, avisos, dropea, ...rest } = s;
  return rest;
}
