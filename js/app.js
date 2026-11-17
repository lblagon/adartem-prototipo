/**
 * adArtem - Prototipo Navegable Vanilla JavaScript
 * Pantallas: Inicio -> Resultados «Madrid» -> Ficha de Galería
 * Sin dependencias externas.
 */

// Estado global de la aplicación
const AppState = {
  espacios: [],                    // Datos de espacios (Inicio y Ficha)
  espaciosResultados: [],          // Datos exclusivos para la pantalla Resultados
  origenResultados: 'pendiente',   // 'supabase' | 'respaldo'
  currentScreen: 'inicio',
  searchQuery: 'Madrid',
  activeTab: 'todos',
  selectedSpaceId: 'galeria-umbral',
  favoritos: new Set(JSON.parse(localStorage.getItem('adartem_favoritos') || '["galeria-umbral"]')),
  siguiendo: new Set(JSON.parse(localStorage.getItem('adartem_siguiendo') || '[]')),
  alertasMadrid: false
};

// Datos de reserva integrados (garantiza funcionamiento en protocolo file:/// si fetch es bloqueado por CORS local)
const ESPACIOS_FALLBACK = [
  {
    id: "galeria-umbral",
    nombre: "Galería Umbral",
    ciudad: "Madrid",
    zona: "Justicia / Chueca",
    direccion: "C/ del Barquillo, 28, 28004 Madrid",
    distancia: "0,8 km",
    tipo: "Galería",
    subtipo: "Arte contemporáneo y emergente",
    artistasRepresentados: 14,
    estado: "Recibe nuevas propuestas",
    estadoTipo: "abierto",
    tiempoCierre: null,
    descripcion: "Espacio expositivo enfocado en creadores emergentes multidisciplinares, con especial atención a nuevas narrativas visuales y proyectos de sitio específico.",
    imagen: "img/galeria-umbral.svg",
    contacto: {
      responsable: "Elena Rivas",
      cargo: "Directora de Exposiciones y Comisariado",
      email: "contacto@galeriaumbral.es",
      telefono: "+34 912 345 678",
      web: "https://www.galeriaumbral.es",
      instagram: "@galeria_umbral"
    },
    interes: [
      "Trabaja habitualmente con artistas emergentes",
      "Recibe y valora nuevas propuestas de dossier",
      "Compatible con pintura, escultura y arte gráfico",
      "Actividad comercial reciente registrada en el mercado"
    ],
    requisitos: [
      "Portfolio en formato PDF (máximo 15 MB)",
      "Dossier artístico estructurado con ficha técnica",
      "Biografía breve (máximo 250 palabras)",
      "Statement artístico actualizado",
      "Selección representativa de máximo 10 obras",
      "Enlaces a web personal o perfil profesional de Instagram"
    ],
    documentacionRecomendada: "Como apoyo: Currículum artístico con formación, exposiciones individuales o colectivas y premios; registro fotográfico en alta resolución.",
    disciplinas: [
      "Pintura de caballete",
      "Escultura contemporánea",
      "Ilustración y dibujo",
      "Arte gráfico",
      "Arte textil"
    ],
    convocatoria: {
      titulo: "Exposición Colectiva «Horizontes Plásticos 2027»",
      plazo: "Cierra en 12 días",
      plazoTipo: "urgente",
      descripcion: "Convocatoria abierta para artistas residentes en España que trabajen sobre transformaciones materiales y espaciales."
    },
    actividadReciente: [
      "2 exposiciones colectivas organizadas este semestre",
      "2 nuevos artistas incorporados a la nómina estable",
      "Participación confirmada en feria nacional de arte contemporáneo",
      "Nueva convocatoria curatorial publicada esta semana"
    ],
    similares: ["espacio-croma", "galeria-nexo-arte", "estudio-prisma"]
  },
  {
    id: "espacio-croma",
    nombre: "Espacio Croma",
    ciudad: "Madrid",
    zona: "Lavapiés / Embajadores",
    direccion: "C/ de Argumosa, 17, 28012 Madrid",
    distancia: "1,4 km",
    tipo: "Espacio cultural",
    subtipo: "Laboratorio de experimentación visual",
    artistasRepresentados: 9,
    estado: "Recibe nuevas propuestas",
    estadoTipo: "abierto",
    tiempoCierre: null,
    descripcion: "Espacio híbrido entre sala de exposiciones, taller abierto y mediación artística centrado en pintura expandida, gráfica contemporánea y procesos colaborativos.",
    imagen: "img/espacio-croma.svg",
    contacto: {
      responsable: "Marcos Valera",
      cargo: "Coordinador Curatorial",
      email: "hola@espaciocroma.es",
      telefono: "+34 914 567 890",
      web: "https://www.espaciocroma.es",
      instagram: "@espaciocroma_madrid"
    },
    interes: [
      "Apuesta por proyectos procesuales y multidisciplinares",
      "Convocatorias periódicas para residencias de producción",
      "Disposición para primeras exposiciones individuales",
      "Comunidad activa de coleccionistas jóvenes"
    ],
    requisitos: [
      "Dossier digital con propuesta de proyecto",
      "Declaración de intenciones (Artist Statement)",
      "Presupuesto estimado de producción (si aplica)",
      "Muestras de obra reciente (últimos 2 años)"
    ],
    documentacionRecomendada: "Carta de motivación explicando por qué el proyecto encaja en la línea de investigación de Espacio Croma.",
    disciplinas: [
      "Pintura de caballete",
      "Arte textil",
      "Arte urbano",
      "Grabado y estampación",
      "Instalación"
    ],
    convocatoria: {
      titulo: "Residencia de Producción «Materia Abierta»",
      plazo: "Cierra en 18 días",
      plazoTipo: "abierto",
      descripcion: "Beca de estancia y producción de obra con dotación de espacio y exposición final."
    },
    actividadReciente: [
      "3 intervenciones site-specific producidas en 2026",
      "Adquisición colectiva de 4 obras de artistas locales",
      "Taller abierto con asistencia de comisarios independientes"
    ],
    similares: ["galeria-umbral", "taller-materia-viva", "estudio-prisma"]
  },
  {
    id: "galeria-nexo-arte",
    nombre: "Galería Nexo Arte",
    ciudad: "Madrid",
    zona: "Barrio de Salamanca",
    direccion: "C/ de Claudio Coello, 45, 28001 Madrid",
    distancia: "2,1 km",
    tipo: "Galería",
    subtipo: "Galería de arte contemporáneo consolidado",
    artistasRepresentados: 18,
    estado: "Convocatoria abierta",
    estadoTipo: "urgente",
    tiempoCierre: "Cierra en 8 días",
    descripcion: "Galería con trayectoria internacional orientada a escultura contemporánea, dibujo conceptual y pintura de gran formato, con presencia en ferias de Europa y América Latina.",
    imagen: "img/galeria-nexo.svg",
    contacto: {
      responsable: "Beatriz Mendoza",
      cargo: "Responsable de Adquisiciones",
      email: "b.mendoza@nexoarte.es",
      telefono: "+34 915 678 123",
      web: "https://www.nexoarte.es",
      instagram: "@nexoarte_galeria"
    },
    interes: [
      "Búsqueda activa de escultura contemporánea y modelado",
      "Proyección en ferias internacionales de primer nivel",
      "Red establecida con museos y fundaciones de arte",
      "Gestión de adquisiciones corporativas"
    ],
    requisitos: [
      "Catálogo profesional o dossier encuadernado en PDF",
      "Ficha técnica exhaustiva con dimensiones y pesos de obra tridimensional",
      "Historial de exposiciones en galerías o instituciones",
      "Precios orientativos de venta al público"
    ],
    documentacionRecomendada: "Cartas de recomendación de comisarios, críticos o docentes de instituciones artísticas reconocidas.",
    disciplinas: [
      "Escultura contemporánea",
      "Pintura de caballete",
      "Dibujo conceptual",
      "Fotografía contemporánea"
    ],
    convocatoria: {
      titulo: "Premio Nexo de Escultura y Espacio",
      plazo: "Cierra en 8 días",
      plazoTipo: "urgente",
      descripcion: "Premio adquisición dotado con exposición monográfica en la temporada 2027-2028."
    },
    actividadReciente: [
      "5 adquisiciones institucionales registradas en el último trimestre",
      "Participación en 2 ferias internacionales de escultura",
      "Edición de catálogo monográfico con distribución europea"
    ],
    similares: ["galeria-umbral", "galeria-agora", "estudio-prisma"]
  },
  {
    id: "estudio-prisma",
    nombre: "Estudio Prisma",
    ciudad: "Madrid",
    zona: "Carabanchel / San Isidro",
    direccion: "C/ de Nicolás Morales, 38, 28019 Madrid",
    distancia: "3,8 km",
    tipo: "Espacio cultural",
    subtipo: "Centro creativo y sala de proyectos",
    artistasRepresentados: 11,
    estado: "Recibe nuevas propuestas",
    estadoTipo: "abierto",
    tiempoCierre: null,
    descripcion: "Antigua nave industrial reacondicionada en el distrito creativo de Carabanchel. Fomenta el diálogo entre técnicas artesanales, arte digital y escultura experimental.",
    imagen: "img/estudio-prisma.svg",
    contacto: {
      responsable: "David Salgado",
      cargo: "Director de Programación",
      email: "proyectos@estudioprisma.org",
      telefono: "+34 918 901 234",
      web: "https://www.estudioprisma.org",
      instagram: "@estudioprisma_mad"
    },
    interes: [
      "Interés prioritario en arte textil, cerámica y nuevos materiales",
      "Espacio para montajes de gran formato y videoarte",
      "Visitas programadas con comisarios independientes",
      "Ambiente de colaboración interdisciplinar"
    ],
    requisitos: [
      "PDF con proyectos en curso o completados",
      "Memoria conceptual del cuerpo de obra",
      "Disponibilidad de obra original para visualización física previa",
      "Enlaces a material audiovisual en Vimeo o YouTube (si aplica)"
    ],
    documentacionRecomendada: "Video breve (máx. 2 min) explicando la técnica de trabajo y los procesos de investigación plástica.",
    disciplinas: [
      "Arte textil",
      "Cerámica",
      "Escultura contemporánea",
      "Arte digital",
      "Instalación"
    ],
    convocatoria: {
      titulo: "Beca Trama para Proyectos Textiles",
      plazo: "Cierra en 22 días",
      plazoTipo: "abierto",
      descripcion: "Convocatoria orientada a investigación en fibras naturales, tejeduría experimental y tapiz expandido."
    },
    actividadReciente: [
      "Open studio celebrado con más de 400 asistentes",
      "1 artista seleccionado para bienal de diseño y arte textil",
      "3 ventas registradas durante la semana del arte"
    ],
    similares: ["espacio-croma", "taller-materia-viva", "galeria-umbral"]
  },
  {
    id: "galeria-agora",
    nombre: "Galería Ágora",
    ciudad: "Madrid",
    zona: "Chamberí / Almagro",
    direccion: "C/ de Zurbano, 52, 28010 Madrid",
    distancia: "1,9 km",
    tipo: "Galería",
    subtipo: "Galería de dibujo, gráfica y pintura figurativa",
    artistasRepresentados: 16,
    estado: "Recibe nuevas propuestas",
    estadoTipo: "abierto",
    tiempoCierre: null,
    descripcion: "Galería especializada en poéticas de la figura humana, dibujo de precisión, grabado calcográfico y pintura figurativa contemporánea en diálogo con maestros modernos.",
    imagen: "img/galeria-agora.svg",
    contacto: {
      responsable: "Clara Osorio",
      cargo: "Comisaria y Relaciones con Artistas",
      email: "artistas@galeriaagora.es",
      telefono: "+34 913 890 456",
      web: "https://www.galeriaagora.es",
      instagram: "@galeria_agora_madrid"
    },
    interes: [
      "Especialistas en dibujo, ilustración y grabado tradicional",
      "Asesoramiento a colecciones privadas nacionales",
      "Ciclo de exposiciones individuales cada 6 semanas",
      "Edición de serigrafías y litografías en tiradas numeradas"
    ],
    requisitos: [
      "Portfolio en PDF con obras fechadas y descritas",
      "Detalle de técnicas y soportes (papel, lino, cobre, etc.)",
      "Texto explicativo de la trayectoria temática",
      "CV completo con formación académica y premios"
    ],
    documentacionRecomendada: "Catálogos impresos de exposiciones pasadas enviados digitalmente en formato PDF.",
    disciplinas: [
      "Dibujo e ilustración",
      "Pintura de caballete",
      "Grabado y estampación",
      "Fotografía contemporánea"
    ],
    convocatoria: {
      titulo: "Concurso Pigmento · Pintura Figurativa",
      plazo: "Cierra en 15 días",
      plazoTipo: "abierto",
      descripcion: "Certamen nacional para obras sobre lienzo o tabla con dotación de premio en metálico y exposición."
    },
    actividadReciente: [
      "Inauguración de exposición colectiva con 8 artistas",
      "Venta completa de edición gráfica de artista residente",
      "Publicación de reseña monográfica en revista de crítica de arte"
    ],
    similares: ["galeria-umbral", "galeria-nexo-arte", "taller-materia-viva"]
  },
  {
    id: "taller-materia-viva",
    nombre: "Taller Materia Viva",
    ciudad: "Madrid",
    zona: "Arganzuela / Delicias",
    direccion: "Paseo de las Delicias, 64, 28045 Madrid",
    distancia: "2,7 km",
    tipo: "Espacio cultural",
    subtipo: "Espacio de creación, escultura y cerámica",
    artistasRepresentados: 8,
    estado: "Convocatoria abierta",
    estadoTipo: "urgente",
    tiempoCierre: "Cierra en 6 días",
    descripcion: "Centro dedicado al trabajo matérico, cerámica contemporánea, modelado en barro, fundición en bronce y experimentación con esmaltes de alta temperatura.",
    imagen: "img/taller-materia.svg",
    contacto: {
      responsable: "Ignacio Durán",
      cargo: "Maestro de Taller y Coordinador",
      email: "contacto@materiavivataller.es",
      telefono: "+34 916 234 890",
      web: "https://www.materiavivataller.es",
      instagram: "@materia_viva_taller"
    },
    interes: [
      "Foco específico en cerámica artística y escultura",
      "Hornos de alta temperatura y maquinaria de modelado",
      "Exposiciones orientadas a coleccionistas de artes decorativas contemporáneas",
      "Encuentros profesionales con arquitectos e interioristas"
    ],
    requisitos: [
      "Dossier con fotos en ángulo de piezas volumétricas",
      "Descripción de pastas cerámicas, hornadas y acabados",
      "Dimensiones exactas y peso aproximado de cada pieza",
      "CV de formación en cerámica o artes plásticas"
    ],
    documentacionRecomendada: "Fotografías de detalle donde se aprecie la textura superficial y la investigación cromática de los esmaltes.",
    disciplinas: [
      "Cerámica",
      "Escultura contemporánea",
      "Instalación",
      "Arte textil"
    ],
    convocatoria: {
      titulo: "Premio Arcilla y Fuego 2027",
      plazo: "Cierra en 6 días",
      plazoTipo: "urgente",
      descripcion: "Selección de piezas cerámicas contemporáneas para exposición monográfica y venta directa."
    },
    actividadReciente: [
      "2 hornadas colectivas con artistas invitados finalizadas",
      "Venta de 6 esculturas cerámicas en muestra de primavera",
      "Nueva convocatoria para residencias de modelado publicada"
    ],
    similares: ["estudio-prisma", "espacio-croma", "galeria-nexo-arte"]
  }
];

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', async () => {
  await cargarDatos();
  configurarEventosGlobales();
  procesarRutaHash();
  window.addEventListener('hashchange', procesarRutaHash);
});

/**
 * Carga los datos base para Inicio y Ficha desde datos/espacios.json
 */
async function cargarDatos() {
  try {
    const respuesta = await fetch('datos/espacios.json');
    if (!respuesta.ok) throw new Error('Error de red al cargar JSON');
    AppState.espacios = await respuesta.json();
  } catch (error) {
    console.warn('[adArtem] Uso de datos fallback debido a restricciones locales o CORS:', error.message);
    AppState.espacios = ESPACIOS_FALLBACK;
  }
}

/**
 * Consulta la tabla 'espacios' de Supabase vía API REST (PostgREST)
 * utilizando la URL y la clave pública (anon key) leídas desde config.js.
 * NO incluye claves en el código ni modifica datos.
 */
async function obtenerEspaciosSupabase() {
  const config = window.CONFIG || window.SUPABASE_CONFIG || {};
  const url = (config.SUPABASE_URL || config.url || '').trim().replace(/\/+$/, '');
  const key = (config.SUPABASE_ANON_KEY || config.anonKey || '').trim();

  // Si no hay configuración válida, lanzar error para activar el respaldo
  if (!url || !key) {
    throw new Error('Configuración de Supabase no definida o incompleta en config.js');
  }

  // Petición REST segura de solo lectura a la tabla 'espacios'
  const endpoint = `${url}/rest/v1/espacios?select=*`;
  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      'apikey': key,
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`Respuesta HTTP ${response.status} de Supabase: ${response.statusText}`);
  }

  const filas = await response.json();
  if (!Array.isArray(filas) || filas.length === 0) {
    throw new Error('La tabla espacios de Supabase no devolvió registros');
  }

  // Normalizar las filas de Supabase para integrarlas con el diseño de las tarjetas
  return filas.map((fila, idx) => normalizarEspacioSupabase(fila, idx));
}

/**
 * Normaliza y enriquece una fila proveniente de la tabla 'espacios' de Supabase
 */
function normalizarEspacioSupabase(fila, idx) {
  const imagenes = [
    'img/galeria-umbral.svg',
    'img/espacio-croma.svg',
    'img/galeria-nexo.svg',
    'img/estudio-prisma.svg',
    'img/galeria-agora.svg',
    'img/taller-materia.svg'
  ];

  const idStr = fila.id ? String(fila.id) : `supabase-espacio-${idx}`;
  const nombre = fila.nombre || `Espacio ${idx + 1}`;
  const ciudad = fila.ciudad || 'Madrid';
  const direccion = fila.direccion || `${ciudad}, España`;
  const zona = direccion.includes(',') ? direccion.split(',')[1].trim() : ciudad;
  const esGaleria = (fila.tipo_espacio && fila.tipo_espacio.toLowerCase().includes('galer')) || false;
  const tipo = esGaleria ? 'Galería' : (fila.tipo_espacio || 'Espacio cultural');

  return {
    id: idStr,
    nombre: nombre,
    ciudad: ciudad,
    zona: zona,
    direccion: direccion,
    distancia: fila.distancia || `${(0.8 + (idx * 0.4)).toFixed(1).replace('.', ',')} km`,
    tipo: tipo,
    subtipo: fila.tipo_espacio || 'Arte contemporáneo',
    artistasRepresentados: fila.artistasRepresentados || fila.artistas_representados || (8 + (idx * 2)),
    estado: fila.estado || (idx % 2 === 0 ? 'Recibe nuevas propuestas' : 'Convocatoria abierta'),
    estadoTipo: fila.estadoTipo || (idx % 2 === 0 ? 'abierto' : 'urgente'),
    tiempoCierre: fila.tiempoCierre || (idx % 2 === 1 ? 'Cierra en 10 días' : null),
    descripcion: fila.descripcion || 'Espacio expositivo y de difusión artística registrado en Supabase.',
    web_url: fila.web_url || '',
    imagen: fila.imagen || imagenes[idx % imagenes.length],
    contacto: fila.contacto || {
      responsable: 'Coordinación de Exposiciones',
      cargo: 'Responsable Curatorial',
      email: 'contacto@espacio.art',
      telefono: '+34 912 000 000',
      web: fila.web_url || 'https://adartem.art',
      instagram: '@adartem_espacio'
    },
    interes: fila.interes || [
      'Trabaja habitualmente con artistas emergentes',
      'Recibe y valora nuevas propuestas de dossier',
      'Compatible con proyectos multidisciplinares',
      'Actividad reciente registrada en la plataforma'
    ],
    requisitos: fila.requisitos || [
      'Portfolio en formato PDF (máximo 15 MB)',
      'Dossier artístico estructurado con ficha técnica',
      'Biografía breve (máximo 250 palabras)',
      'Statement artístico actualizado'
    ],
    documentacionRecomendada: fila.documentacionRecomendada || 'Currículum artístico con formación y registro fotográfico en alta resolución.',
    disciplinas: fila.disciplinas || ['Pintura de caballete', 'Escultura contemporánea', 'Ilustración y gráfica', 'Arte textil'],
    convocatoria: fila.convocatoria || {
      titulo: `Convocatoria Abierta · ${nombre}`,
      plazo: 'Cierra en 14 días',
      plazoTipo: 'abierto',
      descripcion: 'Recepción de propuestas inéditas y proyectos de obra para próxima exhibición.'
    },
    actividadReciente: fila.actividadReciente || [
      'Exposición colectiva organizada este semestre',
      'Nueva convocatoria curatorial publicada'
    ],
    similares: fila.similares || [],
    origen: 'supabase'
  };
}

/**
 * Carga de datos exclusiva para la Pantalla Resultados:
 * 1. Intenta leer de Supabase (URL y anon key desde config.js).
 * 2. Si falla la conexión o falta config, usa datos/espacios.json como respaldo.
 */
async function cargarEspaciosParaResultados() {
  try {
    const datosSupabase = await obtenerEspaciosSupabase();
    AppState.espaciosResultados = datosSupabase;
    AppState.origenResultados = 'supabase';
    console.info(`[adArtem] Pantalla Resultados: Conectado a Supabase (${datosSupabase.length} espacios leídos)`);
  } catch (error) {
    console.warn('[adArtem] Pantalla Resultados: Usando respaldo datos/espacios.json. Motivo:', error.message);
    if (!AppState.espacios || AppState.espacios.length === 0) {
      await cargarDatos();
    }
    AppState.espaciosResultados = AppState.espacios.length ? AppState.espacios : ESPACIOS_FALLBACK;
    AppState.origenResultados = 'respaldo';
  }
}

/**
 * Enrutamiento basado en Hash para navegación fluida
 */
async function procesarRutaHash() {
  const hash = window.location.hash || '#inicio';
  const [ruta, paramsStr] = hash.slice(1).split('?');
  const params = new URLSearchParams(paramsStr || '');

  if (ruta === 'resultados') {
    AppState.currentScreen = 'resultados';
    if (params.has('q')) AppState.searchQuery = params.get('q');
    if (params.has('tab')) AppState.activeTab = params.get('tab');
    mostrarPantalla('screen-resultados');
    await renderizarPantallaResultados();
  } else if (ruta === 'ficha') {
    AppState.currentScreen = 'ficha';
    const id = params.get('id') || 'galeria-umbral';
    AppState.selectedSpaceId = id;
    mostrarPantalla('screen-ficha');
    renderizarPantallaFicha(id);
  } else {
    AppState.currentScreen = 'inicio';
    mostrarPantalla('screen-inicio');
    renderizarPantallaInicio();
  }

  // Scroll arriba en cada cambio de vista
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function navegarA(hash) {
  window.location.hash = hash;
}

function mostrarPantalla(idPantalla) {
  document.querySelectorAll('.screen-view').forEach(screen => {
    screen.classList.remove('active');
  });
  const objetivo = document.getElementById(idPantalla);
  if (objetivo) objetivo.classList.add('active');
}

/**
 * Renderizado de Pantalla 1: INICIO (Mantiene lectura local original)
 */
function renderizarPantallaInicio() {
  const contenedorOportunidades = document.getElementById('inicio-oportunidades-lista');
  if (!contenedorOportunidades || !AppState.espacios.length) return;

  // Tomamos los 2 primeros espacios para mostrarlos como destacados
  const destacados = AppState.espacios.slice(0, 2);
  contenedorOportunidades.innerHTML = destacados.map(espacio => crearTarjetaHTML(espacio)).join('');
  activarEventosTarjetas(contenedorOportunidades);
}

/**
 * Renderizado de Pantalla 2: RESULTADOS «MADRID»
 * Lee desde la tabla 'espacios' de Supabase (con respaldo transparente en datos/espacios.json)
 */
async function renderizarPantallaResultados() {
  const inputResultados = document.getElementById('resultados-search-input');
  if (inputResultados) inputResultados.value = AppState.searchQuery;

  // Actualizar clases de pestañas activas
  document.querySelectorAll('.filter-tab').forEach(tab => {
    const tabName = tab.getAttribute('data-tab');
    if (tabName === AppState.activeTab) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  const contenedorResultados = document.getElementById('resultados-lista-contenedor');
  const contadorTexto = document.getElementById('resultados-contador-texto');
  if (!contenedorResultados) return;

  // Carga específica para Resultados desde Supabase (con respaldo)
  if (!AppState.espaciosResultados || AppState.espaciosResultados.length === 0) {
    contenedorResultados.innerHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--text-muted); font-size: 14px;">
        Cargando espacios desde la base de datos...
      </div>
    `;
    await cargarEspaciosParaResultados();
  }

  const espacios = AppState.espaciosResultados;
  
  // Distintivo de origen de datos (Supabase en vivo o Respaldo local)
  const origenBadge = AppState.origenResultados === 'supabase'
    ? `<span class="badge badge-green" style="font-size: 11px;" title="Datos obtenidos en tiempo real de la tabla espacios de Supabase">● Supabase (en vivo)</span>`
    : `<span class="badge badge-subtle" style="font-size: 11px;" title="Datos de respaldo desde datos/espacios.json">Respaldo local</span>`;

  // Render según pestaña activa
  if (AppState.activeTab === 'todos') {
    if (contadorTexto) {
      contadorTexto.innerHTML = `
        <span><strong>${espacios.length} espacios</strong> en ${AppState.searchQuery || 'Madrid'}</span>
        ${origenBadge}
      `;
    }
    contenedorResultados.innerHTML = `<div class="spaces-cards-list">${espacios.map(e => crearTarjetaHTML(e)).join('')}</div>`;
    activarEventosTarjetas(contenedorResultados);

  } else if (AppState.activeTab === 'galerias') {
    const galerias = espacios.filter(e => e.tipo === 'Galería' || (e.subtipo && e.subtipo.toLowerCase().includes('galer')));
    if (contadorTexto) {
      contadorTexto.innerHTML = `
        <span><strong>${galerias.length} galerías</strong> en ${AppState.searchQuery || 'Madrid'}</span>
        ${origenBadge}
      `;
    }
    contenedorResultados.innerHTML = `<div class="spaces-cards-list">${galerias.map(e => crearTarjetaHTML(e)).join('')}</div>`;
    activarEventosTarjetas(contenedorResultados);

  } else if (AppState.activeTab === 'disciplinas') {
    renderizarVistaDisciplinas(contenedorResultados, contadorTexto, espacios, origenBadge);

  } else if (AppState.activeTab === 'convocatorias') {
    renderizarVistaConvocatorias(contenedorResultados, contadorTexto, espacios, origenBadge);
  }
}

/**
 * Render de Pestaña Disciplinas
 */
function renderizarVistaDisciplinas(contenedor, contador, listaEspacios, origenBadge) {
  const espacios = listaEspacios || AppState.espaciosResultados || AppState.espacios;
  const conteoDisciplinas = {};
  espacios.forEach(espacio => {
    (espacio.disciplinas || []).forEach(d => {
      conteoDisciplinas[d] = (conteoDisciplinas[d] || 0) + 1;
    });
  });

  const disciplinasLista = Object.entries(conteoDisciplinas).sort((a, b) => b[1] - a[1]);
  if (contador) {
    contador.innerHTML = `
      <span><strong>${disciplinasLista.length} disciplinas plásticas</strong> activas</span>
      ${origenBadge || ''}
    `;
  }

  contenedor.innerHTML = `
    <div class="disciplines-grid">
      ${disciplinasLista.map(([nombre, cant]) => `
        <div class="discipline-item-card" data-disciplina="${nombre}">
          <div>
            <div class="discipline-item-title">${nombre}</div>
            <div class="discipline-item-count">${cant} ${cant === 1 ? 'espacio afín' : 'espacios afines'}</div>
          </div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#716E67" stroke-width="2">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </div>
      `).join('')}
    </div>
  `;

  // Clic en disciplina filtra a 'todos' mostrando alerta temática
  contenedor.querySelectorAll('.discipline-item-card').forEach(card => {
    card.addEventListener('click', () => {
      const disc = card.getAttribute('data-disciplina');
      mostrarToast(`Filtrando por disciplina: ${disc}`);
      AppState.activeTab = 'todos';
      navegarA(`#resultados?q=Madrid&tab=todos`);
    });
  });
}

/**
 * Render de Pestaña Convocatorias
 */
function renderizarVistaConvocatorias(contenedor, contador, listaEspacios, origenBadge) {
  const espacios = listaEspacios || AppState.espaciosResultados || AppState.espacios;
  const convocatorias = espacios.map(e => ({
    espacioId: e.id,
    espacioNombre: e.nombre,
    convocatoria: e.convocatoria
  })).filter(item => item.convocatoria);

  if (contador) {
    contador.innerHTML = `
      <span><strong>${convocatorias.length} convocatorias abiertas</strong></span>
      ${origenBadge || ''}
    `;
  }

  contenedor.innerHTML = `
    <div class="calls-list">
      ${convocatorias.map(item => `
        <div class="call-card" data-espacio-id="${item.espacioId}">
          <div class="call-card-badge-row">
            <span class="badge ${item.convocatoria.plazoTipo === 'urgente' ? 'badge-red' : 'badge-green'}">
              ${item.convocatoria.plazo}
            </span>
            <span class="badge badge-subtle">${item.espacioNombre}</span>
          </div>
          <div class="call-card-title">${item.convocatoria.titulo}</div>
          <div class="call-card-desc">${item.convocatoria.descripcion}</div>
          <div class="call-card-action">
            <span>Ver requisitos y postular</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  contenedor.querySelectorAll('.call-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-espacio-id');
      navegarA(`#ficha?id=${id}`);
    });
  });
}

/**
 * Renderizado de Pantalla 3: FICHA DE GALERÍA (La Fiambrera Style)
 * Localiza el espacio tanto en los resultados de Supabase como en el catálogo local
 */
function renderizarPantallaFicha(idEspacio) {
  const listaCompleta = [...(AppState.espaciosResultados || []), ...(AppState.espacios || [])];
  const espacio = listaCompleta.find(e => e.id === idEspacio) || listaCompleta[0] || ESPACIOS_FALLBACK[0];
  if (!espacio) return;

  const esFavorito = AppState.favoritos.has(espacio.id);
  const esSiguiendo = AppState.siguiendo.has(espacio.id);

  // Portada y navegación
  const coverImg = document.getElementById('ficha-cover-img');
  if (coverImg) coverImg.src = espacio.imagen;

  const bookmarkBtn = document.getElementById('ficha-bookmark-float-btn');
  if (bookmarkBtn) {
    bookmarkBtn.classList.toggle('saved', esFavorito);
    bookmarkBtn.setAttribute('data-id', espacio.id);
  }

  // Identidad
  document.getElementById('ficha-nombre').textContent = espacio.nombre;
  document.getElementById('ficha-direccion').textContent = espacio.direccion;
  document.getElementById('ficha-distancia').textContent = `A ${espacio.distancia} de ti`;

  const badgeEstado = document.getElementById('ficha-badge-estado');
  if (badgeEstado) {
    badgeEstado.className = `badge ${espacio.estadoTipo === 'urgente' ? 'badge-red' : 'badge-green'}`;
    badgeEstado.textContent = espacio.tiempoCierre || espacio.estado;
  }

  // Botones de cabecera
  const btnGuardarCabecera = document.getElementById('ficha-btn-guardar-header');
  if (btnGuardarCabecera) {
    btnGuardarCabecera.className = `btn btn-sm ${esFavorito ? 'btn-primary' : 'btn-secondary'}`;
    btnGuardarCabecera.textContent = esFavorito ? 'En favoritos' : 'Guardar';
  }

  const btnSeguir = document.getElementById('ficha-btn-seguir-header');
  if (btnSeguir) {
    btnSeguir.className = `btn btn-sm ${esSiguiendo ? 'btn-primary' : 'btn-secondary'}`;
    btnSeguir.textContent = esSiguiendo ? 'Siguiendo' : 'Seguir galería';
  }

  // Sección: ¿Por qué puede interesarte?
  const whyContainer = document.getElementById('ficha-why-cards');
  if (whyContainer && espacio.interes) {
    whyContainer.innerHTML = espacio.interes.map(punto => `
      <div class="why-check-card">
        <div class="why-check-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <div class="why-check-text">${punto}</div>
      </div>
    `).join('');
  }

  // Sección: Contacto Profesional
  if (espacio.contacto) {
    document.getElementById('ficha-contacto-responsable').textContent = espacio.contacto.responsable || 'Dirección Curatorial';
    document.getElementById('ficha-contacto-cargo').textContent = espacio.contacto.cargo || 'Responsable de Exposiciones';
    
    const linkEmail = document.getElementById('ficha-link-email');
    linkEmail.textContent = espacio.contacto.email || 'contacto@espacio.art';
    linkEmail.href = `mailto:${espacio.contacto.email || 'contacto@espacio.art'}`;

    const linkTel = document.getElementById('ficha-link-tel');
    linkTel.textContent = espacio.contacto.telefono || '+34 912 000 000';
    linkTel.href = `tel:${(espacio.contacto.telefono || '').replace(/\s+/g, '')}`;

    const linkWeb = document.getElementById('ficha-link-web');
    linkWeb.href = espacio.contacto.web || espacio.web_url || '#';

    const linkInsta = document.getElementById('ficha-link-instagram');
    linkInsta.textContent = espacio.contacto.instagram || '@espacio_arte';
    linkInsta.href = `https://instagram.com/${(espacio.contacto.instagram || 'adartem').replace('@', '')}`;
  }

  // Sección: Requisitos de presentación
  const reqList = document.getElementById('ficha-requisitos-lista');
  if (reqList && espacio.requisitos) {
    reqList.innerHTML = espacio.requisitos.map(r => `<li>${r}</li>`).join('');
  }
  document.getElementById('ficha-doc-recomendada').textContent = espacio.documentacionRecomendada || 'Dossier y CV actualizado en formato digital.';

  // Sección: Disciplinas
  const discRow = document.getElementById('ficha-disciplinas-chips');
  if (discRow && espacio.disciplinas) {
    discRow.innerHTML = espacio.disciplinas.map(d => `<span class="chip">${d}</span>`).join('');
  }

  // Sección: Convocatoria actual
  const callCard = document.getElementById('ficha-convocatoria-card');
  if (callCard && espacio.convocatoria) {
    callCard.style.display = 'block';
    document.getElementById('ficha-convocatoria-badge').textContent = espacio.convocatoria.plazo;
    document.getElementById('ficha-convocatoria-titulo').textContent = espacio.convocatoria.titulo;
    document.getElementById('ficha-convocatoria-desc').textContent = espacio.convocatoria.descripcion;
  } else if (callCard) {
    callCard.style.display = 'none';
  }

  // Sección: Actividad Reciente
  const actList = document.getElementById('ficha-actividad-lista');
  if (actList && espacio.actividadReciente) {
    actList.innerHTML = espacio.actividadReciente.map(act => `
      <li class="activity-timeline-item">
        <span class="timeline-dot"></span>
        <span>${act}</span>
      </li>
    `).join('');
  }

  // Sección: Espacios Similares
  const similarContainer = document.getElementById('ficha-similares-row');
  if (similarContainer) {
    const similares = listaCompleta.filter(e => (espacio.similares || []).includes(e.id) && e.id !== espacio.id);
    const listaAMostrar = similares.length ? similares : listaCompleta.filter(e => e.id !== espacio.id).slice(0, 3);
    
    similarContainer.innerHTML = listaAMostrar.map(sim => `
      <div class="similar-space-card" data-id="${sim.id}">
        <div class="similar-space-card-name">${sim.nombre}</div>
        <div class="similar-space-card-sub">${sim.zona}</div>
        <div style="margin-top: 6px;">
          <span class="badge badge-subtle" style="font-size: 11px;">${(sim.subtipo || sim.tipo).split(' ')[0]}</span>
        </div>
      </div>
    `).join('');

    similarContainer.querySelectorAll('.similar-space-card').forEach(card => {
      card.addEventListener('click', () => {
        const simId = card.getAttribute('data-id');
        navegarA(`#ficha?id=${simId}`);
      });
    });
  }
}

/**
 * Plantilla HTML para una Tarjeta de Espacio (Reusable)
 */
function crearTarjetaHTML(espacio) {
  const esFavorito = AppState.favoritos.has(espacio.id);
  const badgeEstadoClase = espacio.estadoTipo === 'urgente' ? 'badge-red' : 'badge-green';

  return `
    <article class="space-card" data-id="${espacio.id}">
      <div class="space-card-media">
        <img src="${espacio.imagen}" alt="${espacio.nombre}" loading="lazy">
        <button class="space-card-bookmark-btn ${esFavorito ? 'saved' : ''}" data-id="${espacio.id}" aria-label="Guardar galería">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="${esFavorito ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>
      </div>
      <div class="space-card-content">
        <div class="space-card-header">
          <h2 class="space-card-name">${espacio.nombre}</h2>
          <span class="space-card-distance">${espacio.distancia}</span>
        </div>
        <div class="space-card-zone">${espacio.ciudad} · ${espacio.zona}</div>
        <div class="space-card-tags">
          <span class="badge ${badgeEstadoClase}">${espacio.tiempoCierre || espacio.estado}</span>
          <span class="badge badge-subtle">${(espacio.subtipo || espacio.tipo).split(' ')[0]}</span>
        </div>
        <div class="space-card-footer">
          <span>${espacio.artistasRepresentados} artistas representados</span>
          <span style="font-weight: 600; color: #000000;">Ver ficha →</span>
        </div>
      </div>
    </article>
  `;
}

/**
 * Delegación de eventos para tarjetas generadas dinámicamente
 */
function activarEventosTarjetas(contenedor) {
  contenedor.querySelectorAll('.space-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.space-card-bookmark-btn')) {
        const btn = e.target.closest('.space-card-bookmark-btn');
        const id = btn.getAttribute('data-id');
        toggleFavorito(id);
        btn.classList.toggle('saved', AppState.favoritos.has(id));
        const icon = btn.querySelector('svg');
        if (icon) {
          icon.setAttribute('fill', AppState.favoritos.has(id) ? 'currentColor' : 'none');
        }
        return;
      }

      const id = card.getAttribute('data-id');
      navegarA(`#ficha?id=${id}`);
    });
  });
}

/**
 * Conmutar estado de favorito y persistir
 */
function toggleFavorito(id) {
  if (AppState.favoritos.has(id)) {
    AppState.favoritos.delete(id);
    mostrarToast('Eliminado de tus colecciones');
  } else {
    AppState.favoritos.add(id);
    mostrarToast('Guardado en «Galerías interesantes»');
  }
  localStorage.setItem('adartem_favoritos', JSON.stringify([...AppState.favoritos]));
}

/**
 * Conmutar seguimiento de galería
 */
function toggleSeguir(id) {
  if (AppState.siguiendo.has(id)) {
    AppState.siguiendo.delete(id);
    mostrarToast('Has dejado de seguir esta galería');
  } else {
    AppState.siguiendo.add(id);
    mostrarToast('Ahora sigues las novedades de esta galería');
  }
  localStorage.setItem('adartem_siguiendo', JSON.stringify([...AppState.siguiendo]));
}

/**
 * Toast de Feedback Flotante
 */
function mostrarToast(mensaje) {
  let toast = document.getElementById('adartem-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'adartem-toast';
    toast.className = 'toast-notification';
    document.body.appendChild(toast);
  }
  toast.textContent = mensaje;
  toast.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2400);
}

/**
 * Configuración de Eventos de la Interfaz
 */
function configurarEventosGlobales() {
  // 1. Buscador en Pantalla Inicio
  const searchFormInicio = document.getElementById('inicio-search-form');
  const searchInputInicio = document.getElementById('inicio-search-input');
  if (searchFormInicio && searchInputInicio) {
    searchFormInicio.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = searchInputInicio.value.trim() || 'Madrid';
      navegarA(`#resultados?q=${encodeURIComponent(query)}&tab=todos`);
    });
  }

  // 2. Chips rápidos de búsqueda en Inicio
  document.querySelectorAll('.chip-search-trigger').forEach(chip => {
    chip.addEventListener('click', () => {
      const q = chip.getAttribute('data-query') || 'Madrid';
      navegarA(`#resultados?q=${encodeURIComponent(q)}&tab=todos`);
    });
  });

  // 3. Buscador en Pantalla Resultados
  const searchFormResultados = document.getElementById('resultados-search-form');
  const searchInputResultados = document.getElementById('resultados-search-input');
  if (searchFormResultados && searchInputResultados) {
    searchFormResultados.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = searchInputResultados.value.trim() || 'Madrid';
      AppState.searchQuery = query;
      navegarA(`#resultados?q=${encodeURIComponent(query)}&tab=${AppState.activeTab}`);
    });
  }

  // 4. Pestañas de Filtro en Resultados
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.getAttribute('data-tab');
      AppState.activeTab = tabName;
      navegarA(`#resultados?q=${encodeURIComponent(AppState.searchQuery)}&tab=${tabName}`);
    });
  });

  // 5. Botones de Cierre de Resultados (Figma 181:240)
  const btnCierreConvocatorias = document.getElementById('btn-cierre-convocatorias');
  if (btnCierreConvocatorias) {
    btnCierreConvocatorias.addEventListener('click', () => {
      AppState.activeTab = 'convocatorias';
      navegarA(`#resultados?q=Madrid&tab=convocatorias`);
    });
  }

  const btnCierreDisciplinas = document.getElementById('btn-cierre-disciplinas');
  if (btnCierreDisciplinas) {
    btnCierreDisciplinas.addEventListener('click', () => {
      AppState.activeTab = 'disciplinas';
      navegarA(`#resultados?q=Madrid&tab=disciplinas`);
    });
  }

  const btnCierreAlertas = document.getElementById('btn-cierre-alertas');
  if (btnCierreAlertas) {
    btnCierreAlertas.addEventListener('click', () => {
      AppState.alertasMadrid = !AppState.alertasMadrid;
      mostrarToast(AppState.alertasMadrid ? '✓ Alertas activadas para Madrid' : 'Alertas desactivadas para Madrid');
      btnCierreAlertas.textContent = AppState.alertasMadrid ? 'Alertas activas para Madrid ✓' : 'Activar alertas para Madrid';
    });
  }

  // 6. Botones flotantes de Ficha
  const btnBookmarkFloat = document.getElementById('ficha-bookmark-float-btn');
  if (btnBookmarkFloat) {
    btnBookmarkFloat.addEventListener('click', () => {
      toggleFavorito(AppState.selectedSpaceId);
      renderizarPantallaFicha(AppState.selectedSpaceId);
    });
  }

  const btnGuardarCabecera = document.getElementById('ficha-btn-guardar-header');
  if (btnGuardarCabecera) {
    btnGuardarCabecera.addEventListener('click', () => {
      toggleFavorito(AppState.selectedSpaceId);
      renderizarPantallaFicha(AppState.selectedSpaceId);
    });
  }

  const btnSeguirHeader = document.getElementById('ficha-btn-seguir-header');
  if (btnSeguirHeader) {
    btnSeguirHeader.addEventListener('click', () => {
      toggleSeguir(AppState.selectedSpaceId);
      renderizarPantallaFicha(AppState.selectedSpaceId);
    });
  }

  const btnBarraContactar = document.getElementById('ficha-bar-contactar');
  if (btnBarraContactar) {
    btnBarraContactar.addEventListener('click', abrirModalContacto);
  }

  const btnBarraGuardar = document.getElementById('ficha-bar-guardar');
  if (btnBarraGuardar) {
    btnBarraGuardar.addEventListener('click', () => {
      toggleFavorito(AppState.selectedSpaceId);
      renderizarPantallaFicha(AppState.selectedSpaceId);
    });
  }

  const btnBarraAlertas = document.getElementById('ficha-bar-alertas');
  if (btnBarraAlertas) {
    btnBarraAlertas.addEventListener('click', () => {
      mostrarToast('Alertas activadas para este espacio');
    });
  }

  const btnVerConvocatoria = document.getElementById('ficha-btn-ver-convocatoria');
  if (btnVerConvocatoria) {
    btnVerConvocatoria.addEventListener('click', abrirModalConvocatoria);
  }

  // 7. Modales
  const modalOverlay = document.getElementById('modal-overlay');
  const modalClose = document.getElementById('modal-close-btn');
  if (modalClose && modalOverlay) {
    modalClose.addEventListener('click', () => modalOverlay.classList.remove('active'));
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.classList.remove('active');
    });
  }
}

/**
 * Modal de Contacto Profesional
 */
function abrirModalContacto() {
  const listaCompleta = [...(AppState.espaciosResultados || []), ...(AppState.espacios || [])];
  const espacio = listaCompleta.find(e => e.id === AppState.selectedSpaceId) || listaCompleta[0] || ESPACIOS_FALLBACK[0];
  if (!espacio) return;

  const modalOverlay = document.getElementById('modal-overlay');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');

  modalTitle.textContent = `Contactar con ${espacio.nombre}`;
  modalBody.innerHTML = `
    <p style="font-size: 14px; color: var(--text-muted); margin-bottom: 16px;">
      Presenta tu propuesta artística siguiendo las pautas curatoriales de este espacio.
    </p>
    <div style="display: flex; flex-direction: column; gap: 10px;">
      <a href="mailto:${espacio.contacto.email}?subject=Propuesta artística - Dossier de obra" class="btn btn-primary" style="width: 100%;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
          <polyline points="22,6 12,13 2,6"></polyline>
        </svg>
        <span>Enviar email con Portfolio (${espacio.contacto.email})</span>
      </a>
      <a href="tel:${(espacio.contacto.telefono || '').replace(/\s+/g, '')}" class="btn btn-secondary" style="width: 100%;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
        </svg>
        <span>Llamar al ${espacio.contacto.telefono || 'teléfono de galería'}</span>
      </a>
    </div>
  `;
  modalOverlay.classList.add('active');
}

/**
 * Modal de Convocatoria Actual
 */
function abrirModalConvocatoria() {
  const listaCompleta = [...(AppState.espaciosResultados || []), ...(AppState.espacios || [])];
  const espacio = listaCompleta.find(e => e.id === AppState.selectedSpaceId) || listaCompleta[0] || ESPACIOS_FALLBACK[0];
  if (!espacio || !espacio.convocatoria) return;

  const modalOverlay = document.getElementById('modal-overlay');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');

  modalTitle.textContent = espacio.convocatoria.titulo;
  modalBody.innerHTML = `
    <div style="margin-bottom: 12px;">
      <span class="badge ${espacio.convocatoria.plazoTipo === 'urgente' ? 'badge-red' : 'badge-green'}">
        ${espacio.convocatoria.plazo}
      </span>
    </div>
    <p style="font-size: 14px; color: var(--text-main); margin-bottom: 14px; line-height: 1.5;">
      ${espacio.convocatoria.descripcion}
    </p>
    <div class="recommended-docs-box" style="margin-bottom: 18px;">
      <strong>Plazo límite de recepción de material:</strong> Documentación en PDF y ficha técnica enviada a <a href="mailto:${espacio.contacto.email}">${espacio.contacto.email}</a>.
    </div>
    <button class="btn btn-primary" style="width: 100%;" onclick="document.getElementById('modal-overlay').classList.remove('active'); abrirModalContacto();">
      Postular con mi Portfolio
    </button>
  `;
  modalOverlay.classList.add('active');
}
