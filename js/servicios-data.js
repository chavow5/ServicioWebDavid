/**
 * Catálogo Central de Servicios Web - David Ramirez (CHAVO)
 * 
 * Modelo de Negocio:
 * - Principal: Abonos Mensuales con Subida de Proyecto (Setup inicial + Cuota mensual recurrente)
 * - Hosting Cloud + Certificado SSL: 20 USD
 * - Proyectos Completos (Casos específicos de pago único)
 */

const STORAGE_KEYS_SERVICIOS = 'david_servicios_catalog_v1';
const STORAGE_KEYS_BASE_ITEMS = 'david_base_items_catalog_v1';

// Ítems Base de Desarrollo (bloques sumables con 1 clic en Presupuestos)
const BASE_ITEMS_DEFAULT = [
  {
    id: 'config-carpetas',
    icon: '📁',
    shortLabel: 'Config. Carpetas',
    name: 'Configuración inicial del proyecto y arquitectura de carpetas',
    observations: 'Armado de estructura de carpetas, repositorio Git, configuración de estilos base y entorno de desarrollo local.',
    price: 25000,
    priceUsd: 20
  },
  {
    id: 'deploy-prueba',
    icon: '🔗',
    shortLabel: 'Deploy + Link Prueba',
    name: 'Deploy de desarrollo y Link de prueba online (Staging / Preview)',
    observations: 'Publicación en entorno de pruebas (Vercel) con link compartible para revisar avances en vivo desde celular y PC antes del lanzamiento.',
    price: 20000,
    priceUsd: 15
  },
  {
    id: 'diseno-responsive',
    icon: '📱',
    shortLabel: 'Diseño Responsive',
    name: 'Diseño UI y maquetación 100% responsive (Celular, Tablet y PC)',
    observations: 'Adaptación visual moderna a todos los tamaños de pantalla con identidad de marca, tipografía y navegación optimizada para móvil.',
    price: 45000,
    priceUsd: 35
  },
  {
    id: 'base-datos-firebase',
    icon: '🔥',
    shortLabel: 'Base Datos + Login',
    name: 'Integración de Base de Datos en la nube y Autenticación (Firebase)',
    observations: 'Configuración de Cloud Firestore, reglas de seguridad, inicio de sesión seguro con Google y sincronización en tiempo real.',
    price: 55000,
    priceUsd: 40
  },
  {
    id: 'integraciones-wa-pagos',
    icon: '⚡',
    shortLabel: 'WhatsApp / Formularios',
    name: 'Integraciones comerciales (WhatsApp directo, Formularios o Medios de Pago)',
    observations: 'Botón flotante / envío de pedidos a WhatsApp, formularios de contacto funcionales o vinculación con pasarela de pagos.',
    price: 30000,
    priceUsd: 22
  },
  {
    id: 'deploy-produccion-ssl',
    icon: '🚀',
    shortLabel: 'Deploy + Dominio + SSL',
    name: 'Deploy a Producción, vinculación de Dominio propio y Certificado SSL',
    observations: 'Publicación final optimizada, configuración de DNS de dominio (.com / .com.ar), candado seguro HTTPS y SEO básico inicial.',
    price: 25000,
    priceUsd: 20
  },
  {
    id: 'abono-hosting-mant',
    icon: '🔒',
    shortLabel: 'Hosting + SSL / Mes',
    name: 'Abono Mensual: Hosting Cloud, Certificado SSL (20 USD) y Mantenimiento',
    observations: 'Infraestructura cloud activa 24/7, certificado HTTPS oficial, copias de seguridad y soporte técnico continuo.',
    price: 40000,
    priceUsd: 30
  }
];

// Bloques Rápidos específicos para Ecommerce Tienda Nube (clic para sumar sin borrar)
const TIENDANUBE_ITEMS_DEFAULT = [
  {
    id: 'tn-setup-base',
    icon: '☁️',
    shortLabel: 'Config. Inicial',
    name: 'Configuración inicial y puesta en marcha de Tienda Nube',
    observations: 'Armado de cuenta, plantilla personalizada con identidad visual, categorías, páginas institucionales y pruebas de compra.',
    price: 130000,
    priceUsd: 100,
    isSetup: true
  },
  {
    id: 'tn-pagos-envios',
    icon: '💳',
    shortLabel: 'Pagos + Envíos',
    name: 'Integración de Medios de Pago y Logística en Tienda Nube',
    observations: 'Vinculación de Mercado Pago, transferencias con descuento, cuotas y configuración de correos / puntos de retiro.',
    price: 35000,
    priceUsd: 25
  },
  {
    id: 'tn-carga-productos',
    icon: '📦',
    shortLabel: 'Carga Productos',
    name: 'Carga inicial de catálogo de productos (fotos, variantes y stock)',
    observations: 'Organización de categorías, talles/colores, descripciones optimizadas, precios y control de stock inicial.',
    price: 30000,
    priceUsd: 22
  },
  {
    id: 'tn-banners',
    icon: '🎨',
    shortLabel: 'Banners / Marca',
    name: 'Diseño de banners principales y estética de marca',
    observations: 'Placas promocionales para portada (PC y celular), paleta de colores, tipografía y botones de WhatsApp.',
    price: 25000,
    priceUsd: 20
  },
  {
    id: 'tn-dominio',
    icon: '🌐',
    shortLabel: 'Dominio Propio',
    name: 'Vinculación de Dominio propio (.com / .com.ar) y SSL',
    observations: 'Configuración de registros DNS en NIC.ar / registrador y verificación segura HTTPS en Tienda Nube.',
    price: 20000,
    priceUsd: 15
  },
  {
    id: 'tn-mensual',
    icon: '🔄',
    shortLabel: 'Mantención / Mes',
    name: 'Mantención Mensual Tienda Nube (Soporte, banners y actualizaciones)',
    observations: 'Soporte técnico prioritario, cambios de precios/banners, promociones mensuales y control operativo. Plan de Tienda Nube aparte.',
    price: 40000,
    priceUsd: 30,
    isMonthly: true
  }
];

// Catálogo por defecto oficial
const SERVICIOS_DEFAULT = [
  {
    id: 'landing-page',
    name: 'Landing Page Comercial',
    tag: 'One-Page',
    icon: '🚀',
    shortDesc: 'Página de aterrizaje moderna enfocada en captación y ventas directas.',
    fullDesc: 'Diseño y desarrollo de Landing Page profesional (One-Page, adaptable a celulares y PC). Estructura moderna enfocada en conversión, botón flotante directo a WhatsApp, formulario de contacto, enlaces a redes sociales y optimización SEO básica.',
    // Modalidad Principal (Subida + Abono Mensual)
    setupPrice: 95000,
    setupPriceUsd: 70,
    monthlyPrice: 35000,
    monthlyPriceUsd: 25,
    // Modalidad Proyecto Completo
    fullPrice: 150000,
    fullPriceUsd: 110,
    deliveryDays: '5 a 7 días hábiles',
    includesHosting: true,
    hostingText: 'Incluye hosting cloud de alta velocidad, certificado SSL y soporte técnico.',
    scopeList: [
      'Diseño exclusivo adaptado a la identidad de marca',
      'Optimización 100% responsive (Smartphones, Tablets y PC)',
      'Botón flotante directo a WhatsApp para consultas inmediatas',
      'Formulario de contacto y enlaces a redes sociales',
      'Alta en buscadores (SEO básico) y velocidad optimizada'
    ],
    notesQuote: 'Modalidad de servicio: Subida de proyecto inicial + Abono mensual de hosting cloud, certificado SSL y soporte. Plazo de entrega estimado: 5 a 7 días hábiles.'
  },
  {
    id: 'catalogo-digital',
    name: 'Catálogo Digital Interactivo',
    tag: 'Comercio / Productos',
    icon: '📖',
    shortDesc: 'Catálogo online con fotos, categorías, precios actualizables y código QR.',
    fullDesc: 'Desarrollo de Catálogo Digital Web autoadministrable o con soporte de carga. Incluye buscador rápido, filtrado por categorías, fichas de producto con fotos/precios, diseño responsive optimizado para móviles y generación de código QR para cartas o vidrieras.',
    setupPrice: 120000,
    setupPriceUsd: 90,
    monthlyPrice: 45000,
    monthlyPriceUsd: 35,
    fullPrice: 200000,
    fullPriceUsd: 150,
    deliveryDays: '5 a 7 días hábiles',
    includesHosting: true,
    hostingText: 'Incluye hosting cloud, certificado SSL y actualización periódica de productos.',
    scopeList: [
      'Buscador instantáneo y filtro por categorías o marcas',
      'Fichas de productos con imágenes, descripción y precio claro',
      'Generación de Código QR imprimible para mostrador o folletería',
      'Diseño ultraligero y rápido para visualización en celulares',
      'Actualización asistida o panel para cambios de precios'
    ],
    notesQuote: 'Modalidad: Subida de proyecto (carga inicial y maquetación) + Abono mensual recurrente de mantenimiento y hosting. Incluye código QR listo para imprimir.'
  },
  {
    id: 'ecommerce-whatsapp',
    name: 'Ecommerce con Pedidos por WhatsApp',
    tag: 'Más Vendido',
    icon: '🛒',
    shortDesc: 'Tienda online con carrito de compras y pedido directo a WhatsApp sin comisiones.',
    fullDesc: 'Desarrollo de Tienda Online / Menú con Carrito de Compras dinámico. Los clientes seleccionan productos, eligen variantes y envían el pedido completo y calculado directo al WhatsApp del negocio sin comisiones por venta. Rápido, ágil y directo.',
    setupPrice: 150000,
    setupPriceUsd: 110,
    monthlyPrice: 50000,
    monthlyPriceUsd: 40,
    fullPrice: 260000,
    fullPriceUsd: 195,
    deliveryDays: '7 a 10 días hábiles',
    includesHosting: true,
    hostingText: 'Incluye infraestructura cloud, certificado SSL, soporte prioritario y mantenimiento.',
    scopeList: [
      'Carrito de compras interactivo con cálculo automático de totales',
      'Botón de finalización que genera el mensaje detallado en WhatsApp',
      'Sin comisiones por ventas ni intermediarios de cobro',
      'Gestión de variantes (talles, sabores, colores o adicionales)',
      'Diseño optimizado para compras rápidas desde el celular'
    ],
    notesQuote: 'Modalidad: Subida de proyecto + Abono mensual sin comisiones por transacción. Entrega estimada: 7 a 10 días hábiles. 50% anticipo para inicio.'
  },
  {
    id: 'ecommerce-tiendanube',
    name: 'Ecommerce Tienda Nube',
    tag: 'Plataforma Oficial',
    icon: '☁️',
    shortDesc: 'Diseño personalizado, pasarelas de pago y puesta en marcha de Tienda Nube.',
    fullDesc: 'Configuración profesional completa de Tienda Nube: personalización estética con identidad de marca, vinculación de medios de pago (Mercado Pago, transferencias con descuento), configuración de logística/envíos, carga de catálogo inicial y vinculación de dominio propio.',
    setupPrice: 130000,
    setupPriceUsd: 100,
    monthlyPrice: 40000,
    monthlyPriceUsd: 30,
    fullPrice: 220000,
    fullPriceUsd: 165,
    deliveryDays: '7 a 10 días hábiles',
    includesHosting: false,
    hostingText: 'El abono mensual cubre mantenimiento técnico, actualización de banners y soporte.',
    scopeList: [
      'Diseño y personalización visual alineada a la marca',
      'Integración oficial de pasarelas de pago (Mercado Pago, Modo, etc.)',
      'Configuración de métodos de envío y puntos de retiro',
      'Carga de catálogo inicial con variantes y stock',
      'Vinculación de dominio personalizado (.com / .com.ar)'
    ],
    notesQuote: 'Puesta en marcha integral de Tienda Nube llave en mano. Abono mensual opcional para soporte, diseño de banners y promociones.'
  },
  {
    id: 'software-personalizado',
    name: 'Software Personalizado / App Web',
    tag: 'Desarrollo a Medida',
    icon: '💻',
    shortDesc: 'Sistemas a medida: turnos, reservas, gestión de clientes o paneles de control.',
    fullDesc: 'Desarrollo de Software Web a Medida según la necesidad del cliente (sistemas de turnos online con recordatorios WhatsApp, control de stock, gestión de presupuestos o paneles de control). Base de datos en la nube y accesos por roles.',
    setupPrice: 240000,
    setupPriceUsd: 180,
    monthlyPrice: 75000,
    monthlyPriceUsd: 55,
    fullPrice: 450000,
    fullPriceUsd: 340,
    deliveryDays: '15 a 20 días hábiles',
    includesHosting: true,
    hostingText: 'Abono incluye base de datos en la nube, copias de seguridad y soporte prioritario.',
    scopeList: [
      'Desarrollo 100% a medida de la operativa del negocio',
      'Base de datos segura en la nube con backups periódicos',
      'Panel de administración con login seguro y métricas',
      'Notificaciones y alertas automáticas vía WhatsApp / Email',
      'Capacitación inicial de uso y soporte continuo'
    ],
    notesQuote: 'Modalidad: Desarrollo y subida inicial + Abono mensual de servidor, base de datos y soporte técnico continuo. Entrega en etapas.'
  },
  {
    id: 'excel-formulas',
    name: 'Excel Personalizado con Fórmulas',
    tag: 'Planillas & Automatización',
    icon: '📊',
    shortDesc: 'Planilla de cálculo a medida con fórmulas avanzadas, automatización de datos y reportes.',
    fullDesc: 'Diseño y armado de planillas de cálculo profesionales a medida en Microsoft Excel y Google Sheets. Incluye fórmulas automáticas matemáticas/contables, control de ingresos/egresos, inventario, presupuestos interactivos, validaciones de datos y paneles de resumen visual.',
    setupPrice: 40000,
    setupPriceUsd: 30,
    monthlyPrice: 40000,
    monthlyPriceUsd: 30,
    fullPrice: 40000,
    fullPriceUsd: 30,
    deliveryDays: '2 a 4 días hábiles',
    includesHosting: false,
    hostingText: 'Entrega de archivo digital (.xlsx o Google Sheets en Drive) listo para usar con instructivo.',
    scopeList: [
      'Estructura personalizada según la operatoria de tu negocio o actividad',
      'Fórmulas avanzadas y cálculo automático de subtotales, saldos y totales',
      'Validaciones de datos y formato condicional para evitar errores de carga',
      'Tablas dinámicas, resúmenes automáticos y gráficos de control',
      'Compatible 100% con Microsoft Excel y Google Sheets en la nube'
    ],
    notesQuote: 'Diseño y armado de Planilla Excel personalizada con fórmulas automáticas. Tarifa: $ 40.000. Plazo de entrega estimado: 2 a 4 días hábiles.'
  },
  {
    id: 'hosting-ssl',
    name: 'Hosting Cloud + Certificado SSL',
    tag: '20 USD Oficial',
    icon: '🔒',
    shortDesc: 'Alojamiento cloud de alta velocidad, certificado HTTPS y protección anti-caídas.',
    fullDesc: 'Servicio de Alojamiento Cloud Administrado de alta disponibilidad (Vercel / Cloudflare), Certificado de Seguridad SSL Oficial (HTTPS), configuración de registros DNS y protección permanente.',
    setupPrice: 0,
    setupPriceUsd: 0,
    monthlyPrice: 27000,
    monthlyPriceUsd: 20, // 20 USD oficial
    fullPrice: 27000,
    fullPriceUsd: 20,
    deliveryDays: 'Inmediato (24 hs)',
    includesHosting: true,
    hostingText: 'Servicio de infraestructura cloud administrado con certificado SSL oficial.',
    scopeList: [
      'Hosting en servidores Cloud de ultra alta velocidad',
      'Certificado de Seguridad SSL Oficial (Candado verde HTTPS)',
      'Configuración y vinculación de dominio (.com, .com.ar, etc.)',
      'Monitoreo de disponibilidad 24/7 y copias de seguridad',
      'Tarifa fija oficial: 20 USD mensuales'
    ],
    notesQuote: 'Servicio oficial de Hosting Cloud Administrado y Certificado SSL (Tarifa: 20 USD).'
  }
];

// Obtener catálogo (desde localStorage si se editó, o los defaults)
function getServiciosCatalog() {
  const saved = localStorage.getItem(STORAGE_KEYS_SERVICIOS);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Asegurar que servicios nuevos oficiales como excel-formulas aparezcan aunque haya caché anterior
        SERVICIOS_DEFAULT.forEach(def => {
          if (!parsed.some(s => s.id === def.id)) {
            parsed.push(def);
          }
        });
        return parsed;
      }
    } catch (e) {
      console.error('Error al cargar catálogo de servicios:', e);
    }
  }
  return [...SERVICIOS_DEFAULT];
}

// Guardar catálogo personalizado
function saveServiciosCatalog(list) {
  try {
    localStorage.setItem(STORAGE_KEYS_SERVICIOS, JSON.stringify(list));
    return true;
  } catch (e) {
    console.error('Error al guardar catálogo:', e);
    return false;
  }
}

// Restaurar valores originales
function resetServiciosCatalog() {
  try {
    localStorage.removeItem(STORAGE_KEYS_SERVICIOS);
    return [...SERVICIOS_DEFAULT];
  } catch (e) {
    console.error('Error al restaurar catálogo:', e);
    return [...SERVICIOS_DEFAULT];
  }
}

// Buscar servicio por ID
function getServicioById(id) {
  const list = getServiciosCatalog();
  return list.find(s => s.id === id) || null;
}

// Obtener ítems base de desarrollo (desde localStorage si se editaron, o defaults)
function getBaseItemsCatalog() {
  const saved = localStorage.getItem(STORAGE_KEYS_BASE_ITEMS);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        BASE_ITEMS_DEFAULT.forEach(def => {
          if (!parsed.some(item => item.id === def.id)) {
            parsed.push({ ...def });
          }
        });
        return parsed;
      }
    } catch (e) {
      console.error('Error al cargar ítems base:', e);
    }
  }
  return BASE_ITEMS_DEFAULT.map(item => ({ ...item }));
}

function saveBaseItemsCatalog(list) {
  try {
    localStorage.setItem(STORAGE_KEYS_BASE_ITEMS, JSON.stringify(list));
    return true;
  } catch (e) {
    console.error('Error al guardar ítems base:', e);
    return false;
  }
}

function resetBaseItemsCatalog() {
  try {
    localStorage.removeItem(STORAGE_KEYS_BASE_ITEMS);
    return BASE_ITEMS_DEFAULT.map(item => ({ ...item }));
  } catch (e) {
    console.error('Error al restaurar ítems base:', e);
    return BASE_ITEMS_DEFAULT.map(item => ({ ...item }));
  }
}

function getBaseItemById(id) {
  return getBaseItemsCatalog().find(item => item.id === id) || null;
}

function getTiendaNubeItems() {
  const tnService = getServicioById('ecommerce-tiendanube');
  return TIENDANUBE_ITEMS_DEFAULT.map(item => {
    if (item.id === 'tn-setup-base' && tnService) {
      return { ...item, price: Number(tnService.setupPrice) || item.price, priceUsd: Number(tnService.setupPriceUsd) || item.priceUsd };
    }
    if (item.id === 'tn-mensual' && tnService) {
      return { ...item, price: Number(tnService.monthlyPrice) || item.price, priceUsd: Number(tnService.monthlyPriceUsd) || item.priceUsd };
    }
    return { ...item };
  });
}

// Convierte entradas rápidas de precio: "40k" -> 40000, "130.5k" -> 130500, "130.000" -> 130000
function parseQuickPrice(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.max(0, raw) : 0;
  let str = String(raw ?? '').trim().toLowerCase().replace(/\$/g, '').replace(/usd/g, '').replace(/\s+/g, '');
  if (!str) return 0;

  const hasK = str.endsWith('k');
  if (hasK) {
    str = str.slice(0, -1).replace(',', '.');
    const num = parseFloat(str);
    return Number.isFinite(num) ? Math.max(0, Math.round(num * 1000)) : 0;
  }

  // Formato con miles argentinos tipo 130.000 o 1.250.000
  if (/^\d{1,3}(\.\d{3})+$/.test(str)) {
    str = str.replace(/\./g, '');
  } else {
    str = str.replace(',', '.');
  }

  const num = parseFloat(str);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

function formatShortPrice(amount, isUsd = false) {
  const n = Number(amount) || 0;
  if (isUsd) return `USD ${n}`;
  if (n >= 1000 && n % 1000 === 0) return `$${n / 1000}k`;
  if (n >= 1000 && n % 100 === 0) return `$${(n / 1000).toFixed(1)}k`;
  return `$${new Intl.NumberFormat('es-AR').format(n)}`;
}

// Exportar globalmente para todos los scripts
window.ServiciosData = {
  DEFAULT: SERVICIOS_DEFAULT,
  BASE_ITEMS_DEFAULT,
  TIENDANUBE_ITEMS_DEFAULT,
  getAll: getServiciosCatalog,
  saveAll: saveServiciosCatalog,
  reset: resetServiciosCatalog,
  getById: getServicioById,
  getBaseItems: getBaseItemsCatalog,
  saveBaseItems: saveBaseItemsCatalog,
  resetBaseItems: resetBaseItemsCatalog,
  getBaseItemById,
  getTiendaNubeItems,
  parseQuickPrice,
  formatShortPrice
};

