/**
 * adArtem - Prototipo Navegable Vanilla JavaScript
 * Pantallas: Inicio -> Resultados «Madrid» -> Ficha de Galería
 * Sin dependencias externas.
 */

// Estado global de la aplicación
const AppState = {
  espacios: [],                    // Catálogo deduplicado cargado desde Supabase
  espaciosResultados: [],          // Mismo catálogo vivo de Supabase para Resultados
  disciplinasCatalogo: [],         // Catálogo real de public.disciplinas en Supabase
  origenResultados: 'pendiente',   // 'supabase' | 'respaldo'
  currentScreen: 'inicio',
  selectedCity: 'Madrid',          // 'Madrid' | 'Valencia' | 'todas'
  selectedDiscipline: '',          // '' = Todas | slug o nombre de disciplina
  selectedOpportunityType: 'todos',// 'todos' | 'galeria' | 'espacio-cultural' | 'convocatoria'
  searchQuery: '',                 // Búsqueda de texto libre
  activeTab: 'todos',              // 'todos' | 'galerias' | 'disciplinas' | 'convocatorias'
  selectedSpaceId: 'galeria-umbral',
  siguiendo: new Set(JSON.parse(localStorage.getItem('adartem_siguiendo') || '[]')),
  alertasPorCiudad: {},

  // FASE 3: Estado real de autenticación y perfil (Supabase Auth + public.perfiles)
  supabaseClient: null,
  session: null,
  user: null,
  perfil: null,
  perfilDisciplinasIds: new Set(),
  perfilDisciplinasDisponible: true,
  authReady: false,
  isRecoveryMode: false,
  pendingReturn: null,
  ultimoHashPublico: '#inicio',
  registroStep: 1,
  registroDisciplinasIds: new Set(),
  authBusy: {
    login: false,
    registro: false,
    recuperarRequest: false,
    recuperarReset: false,
    perfil: false,
    logout: false
  },

  // FASE 4: Estado real de guardados persistentes (Supabase public.guardados)
  guardados: [],
  guardadosEspacioIds: new Set(),
  guardadosConvocatoriaKeys: new Set(),
  guardadosCargando: false,
  guardadosError: '',
  guardadosCargados: false,
  guardadosEsquemaExtendido: true,
  guardadosTab: 'todos',
  guardandoKeys: new Set(),

  // FASE 5: Alertas personalizadas (frontend preparado para Supabase public.alertas)
  alertas: [],
  alertasCargando: false,
  alertasError: '',
  alertasCargadas: false,
  alertasBackendDisponible: true,
  alertaEditandoId: null,
  alertaFormAbierto: false,
  alertaPrefill: null,
  alertaBusy: false,
  alertaOperandoIds: new Set()
};

// Catálogo mínimo de respaldo por si falla la carga de public.disciplinas
const DISCIPLINAS_FALLBACK = [
  { id: 'd1111111-1111-1111-1111-111111111111', nombre: 'Escultura contemporánea', slug: 'escultura-contemporanea' },
  { id: 'd2222222-2222-2222-2222-222222222222', nombre: 'Ilustración y gráfica', slug: 'ilustracion-grafica' },
  { id: 'd3333333-3333-3333-3333-333333333333', nombre: 'Pintura de caballete', slug: 'pintura-caballete' }
];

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
  recuperarRetornoPendiente();
  const tieneCallbackAuth = detectarCallbackAuthEnURL();
  await cargarDatos();
  await inicializarSupabaseAuth();
  configurarEventosGlobales();
  configurarEventosAuth();
  configurarEventosGuardados();
  configurarEventosAlertas();
  actualizarDatalistCiudades();
  actualizarBotonesCuenta();
  actualizarBadgesGuardados();
  actualizarBadgesAlertas();
  if (!tieneCallbackAuth || AppState.isRecoveryMode || !tieneParametrosAuthEnURL()) {
    procesarRutaHash();
  }
  window.addEventListener('hashchange', procesarRutaHash);
});

/**
 * Utilidades de normalización y filtrado compartido (Inicio + Resultados + Ficha)
 */
function normalizarTexto(valor) {
  return String(valor || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function escaparHTML(texto) {
  return String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function esGaleriaEspacio(espacio) {
  const tipoNorm = normalizarTexto(espacio.tipo);
  const subtipoNorm = normalizarTexto(espacio.subtipo);
  return tipoNorm.includes('galer') || subtipoNorm.includes('galer');
}

function deduplicarEspacios(lista) {
  const vistos = new Set();
  const resultado = [];
  (lista || []).forEach(espacio => {
    const clave = normalizarTexto(espacio.slug || espacio.id || `${espacio.nombre}-${espacio.ciudad}`);
    if (!clave || vistos.has(clave)) return;
    vistos.add(clave);
    resultado.push(espacio);
  });
  return resultado;
}

function obtenerCiudadesDisponibles(lista) {
  const base = lista || (AppState.espaciosResultados.length ? AppState.espaciosResultados : AppState.espacios);
  const mapa = new Map();
  base.forEach(e => {
    if (!e.ciudad) return;
    const norm = normalizarTexto(e.ciudad);
    if (!mapa.has(norm)) mapa.set(norm, e.ciudad.trim());
  });
  return [...mapa.values()].sort((a, b) => a.localeCompare(b, 'es'));
}

function obtenerCatalogoDisciplinas() {
  return (AppState.disciplinasCatalogo && AppState.disciplinasCatalogo.length)
    ? AppState.disciplinasCatalogo
    : DISCIPLINAS_FALLBACK;
}

function obtenerEtiquetaDisciplina(filtro) {
  if (!filtro) return '';
  const norm = normalizarTexto(filtro);
  const item = obtenerCatalogoDisciplinas().find(d =>
    normalizarTexto(d.slug) === norm || normalizarTexto(d.nombre) === norm
  );
  return item ? item.nombre : filtro;
}

function tokensDisciplina(valor) {
  const norm = normalizarTexto(valor);
  if (!norm) return [];
  if (norm.includes('escultur')) return ['escultur'];
  if (norm.includes('pintur')) return ['pintur'];
  if (norm.includes('ilustra') || norm.includes('grafic')) return ['ilustra', 'grafic'];
  if (norm.includes('ceramic')) return ['ceramic'];
  if (norm.includes('textil')) return ['textil'];
  return [norm];
}

function coincideDisciplina(espacio, filtroDisciplina) {
  if (!filtroDisciplina) return true;
  const filtroNorm = normalizarTexto(filtroDisciplina);
  const catalogoItem = obtenerCatalogoDisciplinas().find(d =>
    normalizarTexto(d.slug) === filtroNorm || normalizarTexto(d.nombre) === filtroNorm
  );
  const etiquetaFiltro = catalogoItem ? catalogoItem.nombre : filtroDisciplina;
  const etiquetaNorm = normalizarTexto(etiquetaFiltro);
  const tokens = tokensDisciplina(etiquetaFiltro);

  const listaDisciplinas = Array.isArray(espacio.disciplinas) ? espacio.disciplinas : [];
  return listaDisciplinas.some(d => {
    const dNorm = normalizarTexto(d);
    if (dNorm === etiquetaNorm || dNorm === filtroNorm) return true;
    if (dNorm.includes(etiquetaNorm) || etiquetaNorm.includes(dNorm)) return true;
    return tokens.some(tok => dNorm.includes(tok));
  });
}

function coincideTipoOportunidad(espacio, tipo) {
  if (!tipo || tipo === 'todos') return true;
  if (tipo === 'galeria') return esGaleriaEspacio(espacio);
  if (tipo === 'espacio-cultural') return !esGaleriaEspacio(espacio);
  if (tipo === 'convocatoria') return Boolean(espacio.convocatoria);
  return true;
}

function coincideTextoBusqueda(espacio, consulta) {
  const q = normalizarTexto(consulta);
  if (!q) return true;
  const terminos = q.split(/\s+/).filter(Boolean);
  const campos = [
    espacio.nombre,
    espacio.ciudad,
    espacio.zona,
    espacio.direccion,
    espacio.tipo,
    espacio.subtipo,
    espacio.estado,
    espacio.descripcion,
    ...(Array.isArray(espacio.disciplinas) ? espacio.disciplinas : []),
    espacio.convocatoria ? espacio.convocatoria.titulo : '',
    espacio.convocatoria ? espacio.convocatoria.descripcion : ''
  ].map(normalizarTexto).join(' ');

  return terminos.every(t => campos.includes(t));
}

const CIUDADES_ESPANA_RECONOCIDAS = [
  'Castellón de la Plana', 'Santiago de Compostela', 'San Sebastián', 'Las Palmas de Gran Canaria',
  'Palma de Mallorca', 'Santa Cruz de Tenerife', 'Alcalá de Henares', 'Jerez de la Frontera',
  'Madrid', 'Valencia', 'València', 'Barcelona', 'Sevilla', 'Zaragoza', 'Málaga', 'Murcia',
  'Palma', 'Bilbao', 'Alicante', 'Alacant', 'Córdoba', 'Valladolid', 'Vigo', 'Gijón',
  'A Coruña', 'Granada', 'Vitoria', 'Gasteiz', 'Elche', 'Oviedo', 'Pamplona', 'Santander',
  'Castellón', 'Castelló', 'Salamanca', 'Toledo', 'Tarragona', 'Girona', 'Lleida', 'Cádiz',
  'Almería', 'Huelva', 'Jaén', 'León', 'Burgos', 'Albacete', 'Logroño', 'Badajoz', 'Cáceres',
  'Ourense', 'Lugo', 'Pontevedra', 'Cuenca', 'Guadalajara', 'Segovia', 'Ávila', 'Soria',
  'Teruel', 'Huesca', 'Palencia', 'Zamora', 'Ciudad Real', 'Ceuta', 'Melilla', 'Alcoy', 'Reus'
];

function extraerCiudadDeConsulta(consulta) {
  const qNorm = normalizarTexto(consulta);
  if (!qNorm) return { ciudad: null, resto: '' };

  if (qNorm === 'todas' || qNorm === 'todas las ciudades') {
    return { ciudad: 'todas', resto: '' };
  }

  const ciudadesCatalogo = obtenerCiudadesDisponibles();
  const candidatas = [...ciudadesCatalogo, ...CIUDADES_ESPANA_RECONOCIDAS]
    .sort((a, b) => b.length - a.length);

  for (const ciudad of candidatas) {
    const cNorm = normalizarTexto(ciudad);
    const regex = new RegExp(`(^|\\s)${cNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`, 'i');
    if (regex.test(qNorm)) {
      const resto = qNorm.replace(regex, ' ').replace(/\s+/g, ' ').trim();
      return { ciudad, resto };
    }
  }
  return { ciudad: null, resto: (consulta || '').trim() };
}

function obtenerFuenteEspacios() {
  if (AppState.espaciosResultados && AppState.espaciosResultados.length) {
    return AppState.espaciosResultados;
  }
  return AppState.espacios || [];
}

function obtenerEspaciosFiltrados(opciones = {}) {
  const fuente = deduplicarEspacios(opciones.fuente || obtenerFuenteEspacios());
  const city = opciones.city !== undefined ? opciones.city : AppState.selectedCity;
  const disc = opciones.discipline !== undefined ? opciones.discipline : AppState.selectedDiscipline;
  const tipo = opciones.tipo !== undefined ? opciones.tipo : AppState.selectedOpportunityType;
  const q = opciones.query !== undefined ? opciones.query : AppState.searchQuery;

  const cityNorm = normalizarTexto(city);
  return fuente.filter(espacio => {
    if (cityNorm && cityNorm !== 'todas' && normalizarTexto(espacio.ciudad) !== cityNorm) {
      return false;
    }
    if (!coincideDisciplina(espacio, disc)) return false;
    if (!coincideTipoOportunidad(espacio, tipo)) return false;
    if (!coincideTextoBusqueda(espacio, q)) return false;
    return true;
  });
}

function tieneFiltrosActivos() {
  return Boolean(
    (AppState.searchQuery && AppState.searchQuery.trim()) ||
    AppState.selectedDiscipline ||
    (AppState.selectedOpportunityType && AppState.selectedOpportunityType !== 'todos') ||
    (AppState.selectedCity && normalizarTexto(AppState.selectedCity) === 'todas')
  );
}

function construirHashResultados(overrides = {}) {
  const params = new URLSearchParams();
  const city = overrides.city !== undefined ? overrides.city : AppState.selectedCity;
  const q = overrides.q !== undefined ? overrides.q : AppState.searchQuery;
  const disc = overrides.disc !== undefined ? overrides.disc : AppState.selectedDiscipline;
  const tipo = overrides.tipo !== undefined ? overrides.tipo : AppState.selectedOpportunityType;
  const tab = overrides.tab !== undefined ? overrides.tab : AppState.activeTab;

  if (city) params.set('city', city);
  if (q && q.trim()) params.set('q', q.trim());
  if (disc) params.set('disc', disc);
  if (tipo && tipo !== 'todos') params.set('tipo', tipo);
  if (tab) params.set('tab', tab);
  return `#resultados?${params.toString()}`;
}

function volverAResultados() {
  navegarA(construirHashResultados());
}

function limpiarFiltrosResultados() {
  AppState.searchQuery = '';
  AppState.selectedDiscipline = '';
  AppState.selectedOpportunityType = 'todos';
  AppState.activeTab = 'todos';
  const inputRes = document.getElementById('resultados-search-input');
  if (inputRes) inputRes.value = '';
  const inputIni = document.getElementById('inicio-search-input');
  if (inputIni) inputIni.value = '';
  navegarA(construirHashResultados());
}

function formatearPlazoConvocatoria(fechaCierre) {
  if (!fechaCierre) return { plazo: 'Convocatoria abierta', plazoTipo: 'abierto' };
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const cierre = new Date(`${fechaCierre}T00:00:00`);
  if (Number.isNaN(cierre.getTime())) return { plazo: 'Convocatoria abierta', plazoTipo: 'abierto' };
  const dias = Math.ceil((cierre - hoy) / (1000 * 60 * 60 * 24));
  if (dias < 0) return { plazo: `Cerró el ${fechaCierre}`, plazoTipo: 'abierto' };
  if (dias === 0) return { plazo: 'Cierra hoy', plazoTipo: 'urgente' };
  return { plazo: `Cierra en ${dias} días`, plazoTipo: dias <= 12 ? 'urgente' : 'abierto' };
}

/**
 * Carga los datos base para Inicio y Ficha desde Supabase (con fallback a datos/espacios.json)
 */
async function cargarDatos() {
  try {
    const datosSupabase = await obtenerEspaciosSupabase();
    AppState.espacios = datosSupabase;
    AppState.espaciosResultados = datosSupabase;
    AppState.origenResultados = 'supabase';
    console.info(`[adArtem] Datos globales cargados desde Supabase (${datosSupabase.length} espacios, ${AppState.disciplinasCatalogo.length} disciplinas)`);
  } catch (errorSupabase) {
    console.warn('[adArtem] Supabase no disponible en inicio, usando respaldo local:', errorSupabase.message);
    AppState.disciplinasCatalogo = DISCIPLINAS_FALLBACK;
    try {
      const respuesta = await fetch('datos/espacios.json');
      if (!respuesta.ok) throw new Error('Error de red al cargar JSON');
      const localData = deduplicarEspacios(await respuesta.json());
      AppState.espacios = localData;
      AppState.espaciosResultados = localData;
    } catch (error) {
      console.warn('[adArtem] Uso de datos fallback debido a restricciones locales o CORS:', error.message);
      const fb = deduplicarEspacios(ESPACIOS_FALLBACK);
      AppState.espacios = fb;
      AppState.espaciosResultados = fb;
    }
    AppState.origenResultados = 'respaldo';
  }
}

/**
 * Consulta las tablas públicas de Supabase vía API REST (PostgREST):
 * - espacios (catálogo principal)
 * - disciplinas (catálogo oficial de disciplinas)
 * - espacios_disciplinas (relaciones N:M para registros normalizados como Valencia)
 * - convocatorias (convocatorias normalizadas asociadas a espacio_id)
 */
async function obtenerEspaciosSupabase() {
  const config = window.CONFIG || window.SUPABASE_CONFIG || {};
  const url = (config.SUPABASE_URL || config.url || '').trim().replace(/\/+$/, '');
  const key = (config.SUPABASE_ANON_KEY || config.anonKey || '').trim();

  if (!url || !key) {
    throw new Error('Configuración de Supabase no definida o incompleta en config.js');
  }

  const headers = {
    'apikey': key,
    'Authorization': `Bearer ${key}`,
    'Content-Type': 'application/json'
  };

  const fetchTabla = async (tabla, obligatorio = false) => {
    const resp = await fetch(`${url}/rest/v1/${tabla}?select=*`, { method: 'GET', headers });
    if (!resp.ok) {
      if (obligatorio) {
        throw new Error(`Respuesta HTTP ${resp.status} de Supabase (${tabla}): ${resp.statusText}`);
      }
      console.warn(`[adArtem] No se pudo leer ${tabla} (HTTP ${resp.status})`);
      return [];
    }
    const json = await resp.json();
    return Array.isArray(json) ? json : [];
  };

  const [filasEspacios, filasDisciplinas, filasPuente, filasConvocatorias] = await Promise.all([
    fetchTabla('espacios', true),
    fetchTabla('disciplinas', false),
    fetchTabla('espacios_disciplinas', false),
    fetchTabla('convocatorias', false)
  ]);

  if (filasEspacios.length === 0) {
    throw new Error('La tabla espacios de Supabase no devolvió registros');
  }

  if (filasDisciplinas.length > 0) {
    AppState.disciplinasCatalogo = filasDisciplinas;
  } else {
    AppState.disciplinasCatalogo = DISCIPLINAS_FALLBACK;
  }

  // Indexar disciplinas por id y relaciones N:M por espacio_id
  const disciplinaPorId = new Map(AppState.disciplinasCatalogo.map(d => [d.id, d.nombre]));
  const disciplinasPorEspacio = new Map();
  filasPuente.forEach(rel => {
    const nombreDisc = disciplinaPorId.get(rel.disciplina_id);
    if (!nombreDisc) return;
    if (!disciplinasPorEspacio.has(rel.espacio_id)) {
      disciplinasPorEspacio.set(rel.espacio_id, []);
    }
    disciplinasPorEspacio.get(rel.espacio_id).push(nombreDisc);
  });

  // Indexar convocatorias abiertas por espacio_id
  const convocatoriaPorEspacio = new Map();
  filasConvocatorias.forEach(conv => {
    if (!conv || conv.estado === 'cerrada') return;
    if (!convocatoriaPorEspacio.has(conv.espacio_id)) {
      const { plazo, plazoTipo } = formatearPlazoConvocatoria(conv.fecha_cierre);
      convocatoriaPorEspacio.set(conv.espacio_id, {
        id: conv.id || null,
        titulo: conv.titulo,
        plazo,
        plazoTipo,
        fechaCierre: conv.fecha_cierre || null,
        descripcion: conv.descripcion || ''
      });
    }
  });

  const normalizados = filasEspacios.map((fila, idx) =>
    normalizarEspacioSupabase(
      fila,
      idx,
      disciplinasPorEspacio.get(fila.id) || [],
      convocatoriaPorEspacio.get(fila.id) || null
    )
  );

  return deduplicarEspacios(normalizados);
}

function validarRutaImagen(ruta) {
  const r = String(ruta || '').trim();
  return r ? r : null;
}

function manejarErrorImagen(imgEl) {
  if (!imgEl) return;
  imgEl.style.display = 'none';
  const parent = imgEl.parentElement;
  if (!parent) return;
  const placeholder = parent.querySelector('.media-placeholder, .media-placeholder-thumb');
  if (placeholder) placeholder.style.display = 'flex';
}

function renderizarMediaHTML(espacio, esMini = false) {
  const tieneImg = Boolean(espacio && espacio.imagen);
  const alt = espacio ? `${espacio.nombre} · ${espacio.ciudad}` : 'Espacio cultural en adArtem';
  const tipo = (espacio && (espacio.tipo || 'Espacio')) || 'Espacio';

  if (esMini) {
    return `
      ${tieneImg ? `<img src="${escaparHTML(espacio.imagen)}" alt="${escaparHTML(alt)}" class="auth-featured-card-img" loading="lazy" onerror="manejarErrorImagen(this);">` : ''}
      <div class="media-placeholder-thumb" style="display: ${tieneImg ? 'none' : 'flex'};" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="8.5" cy="8.5" r="1.5"></circle>
          <polyline points="21 15 16 10 5 21"></polyline>
        </svg>
        <span class="media-placeholder-text">Sin imagen</span>
      </div>
    `;
  }

  return `
    ${tieneImg ? `<img src="${escaparHTML(espacio.imagen)}" alt="${escaparHTML(alt)}" loading="lazy" onerror="manejarErrorImagen(this);">` : ''}
    <div class="media-placeholder" style="display: ${tieneImg ? 'none' : 'flex'};" aria-label="${escaparHTML(`${alt} (sin imagen disponible)`)}">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <circle cx="8.5" cy="8.5" r="1.5"></circle>
        <polyline points="21 15 16 10 5 21"></polyline>
      </svg>
      <span class="media-placeholder-text">${escaparHTML(tipo)} · Imagen no disponible</span>
    </div>
  `;
}

/**
 * Normaliza y enriquece una fila proveniente de la tabla 'espacios' de Supabase
 * respetando sus disciplinas, convocatorias e imagen reales (sin atribuir fotos ficticias).
 */
function normalizarEspacioSupabase(fila, idx, disciplinasRel = [], convocatoriaRel = null) {
  // Priorizar fila.slug para garantizar compatibilidad con identificadores semánticos y favoritos
  const idStr = fila.slug || (fila.id ? String(fila.id) : `supabase-espacio-${idx}`);
  const nombre = fila.nombre || `Espacio ${idx + 1}`;
  const ciudad = fila.ciudad || 'Madrid';
  const direccion = fila.direccion || `${ciudad}, España`;
  const zona = fila.zona || (direccion.includes(',') ? direccion.split(',').slice(-1)[0].trim() : ciudad);
  const esGaleria = (fila.tipo_espacio && fila.tipo_espacio.toLowerCase().includes('galer')) || false;
  const tipo = fila.tipo || (esGaleria ? 'Galería' : (fila.tipo_espacio || 'Espacio cultural'));

  // Usar disciplinas JSONB si existen; si no, las relaciones reales de espacios_disciplinas (nunca inventar)
  const disciplinasReales = Array.isArray(fila.disciplinas) && fila.disciplinas.length > 0
    ? fila.disciplinas
    : disciplinasRel;

  // Usar convocatoria JSONB si existe; si no, la de la tabla convocatorias (si existe)
  const convocatoriaReal = fila.convocatoria || convocatoriaRel || null;

  return {
    id: idStr,
    uuid: fila.id || null,
    slug: fila.slug || idStr,
    nombre: nombre,
    ciudad: ciudad,
    zona: zona,
    direccion: direccion,
    distancia: fila.distancia || `${(0.8 + (idx * 0.4)).toFixed(1).replace('.', ',')} km`,
    tipo: tipo,
    subtipo: fila.subtipo || fila.tipo_espacio || 'Arte contemporáneo',
    artistasRepresentados: fila.artistas_representados !== undefined && fila.artistas_representados !== null
      ? fila.artistas_representados
      : (fila.artistasRepresentados !== undefined ? fila.artistasRepresentados : 8),
    estado: fila.estado || (convocatoriaReal ? 'Convocatoria abierta' : 'Recibe nuevas propuestas'),
    estadoTipo: fila.estado_tipo || fila.estadoTipo || (convocatoriaReal && convocatoriaReal.plazoTipo === 'urgente' ? 'urgente' : 'abierto'),
    tiempoCierre: fila.tiempo_cierre !== undefined && fila.tiempo_cierre !== ''
      ? fila.tiempo_cierre
      : (fila.tiempoCierre || null),
    descripcion: fila.descripcion || 'Espacio expositivo y de difusión artística registrado en Supabase.',
    web_url: fila.web_url || '',
    imagen: validarRutaImagen(fila.imagen),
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
    documentacionRecomendada: fila.documentacion_recomendada || fila.documentacionRecomendada || 'Currículum artístico con formación y registro fotográfico en alta resolución.',
    disciplinas: disciplinasReales,
    convocatoria: convocatoriaReal,
    actividadReciente: fila.actividad_reciente || fila.actividadReciente || [
      'Exposición colectiva organizada este semestre',
      'Espacio verificado en el directorio de adArtem'
    ],
    similares: Array.isArray(fila.similares) ? fila.similares : [],
    origen: 'supabase'
  };
}

/**
 * Carga de datos exclusiva para la Pantalla Resultados desde Supabase (con respaldo).
 */
async function cargarEspaciosParaResultados() {
  try {
    const datosSupabase = await obtenerEspaciosSupabase();
    AppState.espacios = datosSupabase;
    AppState.espaciosResultados = datosSupabase;
    AppState.origenResultados = 'supabase';
    console.info(`[adArtem] Pantalla Resultados: Conectado a Supabase (${datosSupabase.length} espacios leídos)`);
  } catch (error) {
    console.warn('[adArtem] Pantalla Resultados: Usando respaldo datos/espacios.json. Motivo:', error.message);
    if (!AppState.espacios || AppState.espacios.length === 0) {
      await cargarDatos();
    }
    AppState.espaciosResultados = deduplicarEspacios(AppState.espacios.length ? AppState.espacios : ESPACIOS_FALLBACK);
    AppState.origenResultados = 'respaldo';
  }
}

/**
 * Enrutamiento basado en Hash para navegación fluida y persistencia de filtros
 */
async function procesarRutaHash() {
  const hash = window.location.hash || '#inicio';

  // No sobrescribir fragmentos de Supabase Auth mientras el SDK los procesa
  if (/(?:^|[#&])(access_token|refresh_token|error_code|error_description)=/i.test(hash)) {
    return;
  }

  const [ruta, paramsStr] = hash.slice(1).split('?');
  const params = new URLSearchParams(paramsStr || '');

  if (ruta === 'login') {
    if (AppState.user && !AppState.isRecoveryMode) {
      navegarA(AppState.pendingReturn ? AppState.pendingReturn.hash : '#perfil');
      return;
    }
    AppState.currentScreen = 'login';
    mostrarPantalla('screen-login');
    renderizarPantallaLogin();
  } else if (ruta === 'registro') {
    if (AppState.user && !AppState.isRecoveryMode) {
      navegarA('#perfil');
      return;
    }
    AppState.currentScreen = 'registro';
    mostrarPantalla('screen-registro');
    renderizarPantallaRegistro();
  } else if (ruta === 'recuperar') {
    AppState.currentScreen = 'recuperar';
    mostrarPantalla('screen-recuperar');
    renderizarPantallaRecuperar();
  } else if (ruta === 'perfil') {
    if (!AppState.user) {
      requerirAutenticacion({
        hash: '#perfil',
        actionType: 'perfil',
        actionLabel: 'acceder a tu perfil personal'
      });
      return;
    }
    AppState.currentScreen = 'perfil';
    mostrarPantalla('screen-perfil');
    await renderizarPantallaPerfil();
  } else if (ruta === 'guardados') {
    AppState.currentScreen = 'guardados';
    const tabParam = params.get('tab');
    if (tabParam && ['todos', 'galerias', 'convocatorias', 'espacios-culturales'].includes(tabParam)) {
      AppState.guardadosTab = tabParam;
    }
    mostrarPantalla('screen-guardados');
    await renderizarPantallaGuardados();
  } else if (ruta === 'alertas') {
    AppState.currentScreen = 'alertas';
    mostrarPantalla('screen-alertas');
    await renderizarPantallaAlertas();
  } else if (ruta === 'resultados') {
    AppState.currentScreen = 'resultados';
    if (params.has('city')) AppState.selectedCity = params.get('city') || 'Madrid';
    if (params.has('q')) {
      const qParam = params.get('q') || '';
      // Compatibilidad con enlaces antiguos tipo #resultados?q=Valencia sin parámetro city
      if (!params.has('city') && qParam) {
        const { ciudad, resto } = extraerCiudadDeConsulta(qParam);
        if (ciudad) {
          AppState.selectedCity = ciudad;
          AppState.searchQuery = resto;
        } else {
          AppState.searchQuery = qParam;
        }
      } else {
        AppState.searchQuery = qParam;
      }
    } else if (paramsStr && params.has('city')) {
      AppState.searchQuery = '';
    }
    if (params.has('disc')) {
      AppState.selectedDiscipline = params.get('disc') || '';
    } else if (paramsStr) {
      AppState.selectedDiscipline = '';
    }
    if (params.has('tipo')) {
      AppState.selectedOpportunityType = params.get('tipo') || 'todos';
    } else if (paramsStr) {
      AppState.selectedOpportunityType = 'todos';
    }
    if (params.has('tab')) AppState.activeTab = params.get('tab') || 'todos';

    AppState.ultimoHashPublico = construirHashResultados();
    mostrarPantalla('screen-resultados');
    await renderizarPantallaResultados();
  } else if (ruta === 'ficha') {
    AppState.currentScreen = 'ficha';
    const id = params.get('id') || AppState.selectedSpaceId || 'galeria-umbral';
    AppState.selectedSpaceId = id;
    AppState.ultimoHashPublico = `#ficha?id=${encodeURIComponent(id)}`;
    mostrarPantalla('screen-ficha');
    renderizarPantallaFicha(id);
  } else {
    AppState.currentScreen = 'inicio';
    if (params.has('city')) AppState.selectedCity = params.get('city') || 'Madrid';
    AppState.ultimoHashPublico = '#inicio';
    mostrarPantalla('screen-inicio');
    renderizarPantallaInicio();
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
}

function navegarA(hash) {
  if (window.location.hash === hash) {
    procesarRutaHash();
    return;
  }
  window.location.hash = hash;
}

function mostrarPantalla(idPantalla) {
  document.querySelectorAll('.screen-view').forEach(screen => {
    screen.classList.remove('active');
  });
  const objetivo = document.getElementById(idPantalla);
  if (objetivo) objetivo.classList.add('active');
}

function renderizarChipsCiudad(contenedor, onClickCiudad) {
  if (!contenedor) return;
  const ciudades = obtenerCiudadesDisponibles();
  const cityNorm = normalizarTexto(AppState.selectedCity);
  const opciones = [
    ...ciudades.map(c => ({ value: c, label: c })),
    { value: 'todas', label: 'Todas' }
  ];
  contenedor.innerHTML = opciones.map(op => {
    const activo = normalizarTexto(op.value) === cityNorm;
    return `<button type="button" class="chip ${activo ? 'active' : ''}" data-city="${escaparHTML(op.value)}">${escaparHTML(op.label)}</button>`;
  }).join('');

  contenedor.querySelectorAll('[data-city]').forEach(btn => {
    btn.addEventListener('click', () => onClickCiudad(btn.getAttribute('data-city')));
  });
}

function renderizarChipsDisciplina(contenedor, incluirTodas, onClickDisciplina, claseExtra = '') {
  if (!contenedor) return;
  const catalogo = obtenerCatalogoDisciplinas();
  const discNorm = normalizarTexto(AppState.selectedDiscipline);
  const items = incluirTodas
    ? [{ slug: '', nombre: 'Todas' }, ...catalogo]
    : catalogo;

  contenedor.innerHTML = items.map(d => {
    const activo = (!d.slug && !discNorm) ||
      (d.slug && (normalizarTexto(d.slug) === discNorm || normalizarTexto(d.nombre) === discNorm));
    return `<button type="button" class="chip ${claseExtra} ${activo ? 'active' : ''}" data-disc="${escaparHTML(d.slug)}">${escaparHTML(d.nombre)}</button>`;
  }).join('');

  contenedor.querySelectorAll('[data-disc]').forEach(btn => {
    btn.addEventListener('click', () => onClickDisciplina(btn.getAttribute('data-disc')));
  });
}

/**
 * Renderizado de Pantalla 1: INICIO
 * Diferenciada para Invitado (propuesta clara + buscador libre + tipos + acceso)
 * y Usuario autenticado (preferencias reales + actividad + oportunidades).
 */
function renderizarPantallaInicio() {
  const esTodas = normalizarTexto(AppState.selectedCity) === 'todas';
  const cityInput = document.getElementById('inicio-city-input');
  const cityClear = document.getElementById('inicio-city-clear');
  if (cityInput && document.activeElement !== cityInput) {
    cityInput.value = esTodas ? '' : (AppState.selectedCity || '');
  }
  if (cityClear && cityInput) {
    cityClear.classList.toggle('visible', cityInput.value.trim().length > 0);
  }

  const inputInicio = document.getElementById('inicio-search-input');
  const clearInicio = document.getElementById('inicio-search-clear');
  if (inputInicio && document.activeElement !== inputInicio) {
    inputInicio.value = AppState.searchQuery;
  }
  if (clearInicio && inputInicio) {
    clearInicio.classList.toggle('visible', inputInicio.value.trim().length > 0);
  }

  const tipoInicio = document.getElementById('inicio-tipo-select');
  if (tipoInicio) {
    tipoInicio.value = AppState.selectedOpportunityType || 'todos';
  }

  // Render chips rápidos de ciudades registradas + Todas
  renderizarChipsCiudad(document.getElementById('inicio-city-chips'), (city) => {
    AppState.selectedCity = city;
    renderizarPantallaInicio();
  });

  const autenticado = Boolean(AppState.user);
  const heroTitle = document.getElementById('inicio-hero-title');
  const heroSubtitle = document.getElementById('inicio-hero-subtitle');
  const guestView = document.getElementById('inicio-guest-view');
  const authView = document.getElementById('inicio-auth-view');

  if (guestView) guestView.style.display = autenticado ? 'none' : 'flex';
  if (authView) authView.style.display = autenticado ? 'flex' : 'none';

  if (!autenticado) {
    if (heroTitle) heroTitle.textContent = 'Encuentra oportunidades artísticas cerca de ti.';
    if (heroSubtitle) heroSubtitle.textContent = 'Explora galerías, convocatorias y espacios culturales en toda España sin necesidad de registrarte.';
    renderizarInicioInvitado();
    return;
  }

  // Home autenticada con saludo y preferencias reales (sin personalización ficticia)
  const nombreUsuario = (AppState.perfil && AppState.perfil.nombre_completo) ||
    (AppState.user && AppState.user.user_metadata && AppState.user.user_metadata.nombre_completo) || '';
  const primerNombre = nombreUsuario ? nombreUsuario.trim().split(/\s+/)[0] : '';

  if (heroTitle) {
    heroTitle.textContent = primerNombre ? `Hola, ${primerNombre}` : 'Tu espacio en adArtem';
  }
  if (heroSubtitle) {
    heroSubtitle.textContent = 'Explora oportunidades reales por ubicación, disciplina o tipo de espacio.';
  }

  renderizarBannerPreferenciasInicio();
  actualizarAccesosDirectosInicio();

  // Render chips de disciplinas reales desde public.disciplinas
  renderizarChipsDisciplina(
    document.getElementById('inicio-discipline-chips'),
    false,
    (discSlug) => {
      AppState.selectedDiscipline = AppState.selectedDiscipline === discSlug ? '' : discSlug;
      AppState.activeTab = 'todos';
      navegarA(construirHashResultados());
    },
    'chip-subtle'
  );

  // Obtener oportunidades de Inicio con el mismo motor que Resultados
  const espaciosCiudad = obtenerEspaciosFiltrados({
    city: AppState.selectedCity,
    discipline: '',
    tipo: 'todos',
    query: ''
  });

  const etiquetaCiudad = esTodas ? 'Todas las ciudades' : AppState.selectedCity;

  const subtituloUbicacion = document.getElementById('inicio-ubicacion-subtitulo');
  if (subtituloUbicacion) {
    subtituloUbicacion.textContent = esTodas ? 'Todas las ubicaciones' : `${etiquetaCiudad} y alrededores`;
  }

  const statGalerias = document.getElementById('inicio-stat-galerias');
  if (statGalerias) {
    statGalerias.textContent = String(espaciosCiudad.filter(esGaleriaEspacio).length);
  }
  const statEspacios = document.getElementById('inicio-stat-espacios');
  if (statEspacios) {
    statEspacios.textContent = String(espaciosCiudad.length);
  }
  const statConvocatorias = document.getElementById('inicio-stat-convocatorias');
  if (statConvocatorias) {
    statConvocatorias.textContent = String(espaciosCiudad.filter(e => Boolean(e.convocatoria)).length);
  }

  const tituloOp = document.getElementById('inicio-oportunidades-titulo');
  if (tituloOp) {
    tituloOp.textContent = esTodas ? 'Oportunidades destacadas' : `Oportunidades en ${etiquetaCiudad}`;
  }

  const verTodosLink = document.getElementById('inicio-ver-todos-link');
  if (verTodosLink) {
    verTodosLink.href = construirHashResultados({ tab: 'todos' });
    verTodosLink.textContent = `Ver todos (${espaciosCiudad.length}) →`;
  }

  const contenedorOportunidades = document.getElementById('inicio-oportunidades-lista');
  if (!contenedorOportunidades) return;

  if (espaciosCiudad.length === 0) {
    contenedorOportunidades.innerHTML = `
      <div class="empty-results-card">
        <div class="empty-results-title">Todavía no tenemos oportunidades registradas en ${escaparHTML(etiquetaCiudad)}.</div>
        <p class="empty-results-desc">Puedes cambiar de ciudad o explorar todos los espacios disponibles en la plataforma.</p>
        <div class="empty-results-actions">
          <button type="button" id="inicio-empty-cambiar" class="btn btn-secondary btn-sm">Cambiar ubicación</button>
          <button type="button" id="inicio-empty-todas" class="btn btn-primary btn-sm">Explorar otras ciudades</button>
        </div>
      </div>
    `;
    document.getElementById('inicio-empty-cambiar')?.addEventListener('click', () => {
      const inp = document.getElementById('inicio-city-input');
      if (inp) { inp.focus(); inp.select(); }
    });
    document.getElementById('inicio-empty-todas')?.addEventListener('click', () => {
      AppState.selectedCity = 'todas';
      renderizarPantallaInicio();
    });
    return;
  }

  const destacados = espaciosCiudad.slice(0, 3);
  contenedorOportunidades.innerHTML = destacados.map(espacio => crearTarjetaHTML(espacio)).join('');
  activarEventosTarjetas(contenedorOportunidades);
}

function actualizarAccesosDirectosInicio() {
  const guardadosEl = document.getElementById('inicio-shortcut-guardados-count');
  const alertasEl = document.getElementById('inicio-shortcut-alertas-count');
  if (guardadosEl) {
    guardadosEl.textContent = String(AppState.user ? (AppState.guardados || []).length : 0);
  }
  if (alertasEl) {
    const activas = AppState.user ? (AppState.alertas || []).filter(a => a.activa).length : 0;
    alertasEl.textContent = String(activas);
  }
}

function renderizarInicioInvitado() {
  const contenedor = document.getElementById('inicio-opportunity-types');
  const exploreAllLink = document.getElementById('inicio-guest-explore-all');
  const fuente = deduplicarEspacios(obtenerFuenteEspacios());

  if (exploreAllLink) {
    exploreAllLink.href = construirHashResultados({ city: AppState.selectedCity || 'todas', tab: 'todos' });
  }
  if (!contenedor) return;

  const totalGalerias = fuente.filter(esGaleriaEspacio).length;
  const totalEspaciosCult = fuente.filter(e => !esGaleriaEspacio(e)).length;
  const totalConvocatorias = fuente.filter(e => Boolean(e.convocatoria)).length;

  const tipos = [
    {
      id: 'galeria',
      tab: 'galerias',
      titulo: 'Galerías de arte',
      desc: 'Espacios expositivos comerciales e independientes que reciben dossiers.',
      count: totalGalerias
    },
    {
      id: 'convocatoria',
      tab: 'convocatorias',
      titulo: 'Convocatorias abiertas',
      desc: 'Premios, exposiciones colectivas y residencias con plazo activo.',
      count: totalConvocatorias
    },
    {
      id: 'espacio-cultural',
      tab: 'todos',
      titulo: 'Espacios culturales',
      desc: 'Centros creativos, talleres y laboratorios multidisciplinares.',
      count: totalEspaciosCult
    }
  ];

  contenedor.innerHTML = tipos.map(t => `
    <button type="button" class="opportunity-type-card" data-guest-type="${escaparHTML(t.id)}" data-guest-tab="${escaparHTML(t.tab)}">
      <div>
        <div class="opportunity-type-title">${escaparHTML(t.titulo)}</div>
        <div class="opportunity-type-desc">${escaparHTML(t.desc)}</div>
      </div>
      <div class="opportunity-type-right">
        <span class="badge badge-subtle">${t.count}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>
    </button>
  `).join('');

  contenedor.querySelectorAll('.opportunity-type-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const tipo = btn.getAttribute('data-guest-type') || 'todos';
      const tab = btn.getAttribute('data-guest-tab') || 'todos';
      const cityInput = document.getElementById('inicio-city-input');
      if (cityInput && cityInput.value.trim()) {
        AppState.selectedCity = cityInput.value.trim();
      } else if (!AppState.selectedCity) {
        AppState.selectedCity = 'todas';
      }
      AppState.selectedOpportunityType = tipo === 'convocatoria' ? 'todos' : tipo;
      AppState.activeTab = tab;
      navegarA(construirHashResultados());
    });
  });
}

function renderizarBannerPreferenciasInicio() {
  const banner = document.getElementById('inicio-prefs-banner');
  if (!banner) return;

  const ciudadPerfil = (AppState.perfil && AppState.perfil.ciudad_residencia) ? AppState.perfil.ciudad_residencia.trim() : '';
  const discIds = [...(AppState.perfilDisciplinasIds || [])];

  if (!ciudadPerfil && discIds.length === 0) {
    banner.innerHTML = `
      <div class="inicio-prefs-copy">
        <div class="inicio-prefs-title">Personaliza tus preferencias</div>
        <div class="inicio-prefs-desc">Todavía no has configurado tu ciudad ni tus disciplinas en tu perfil.</div>
      </div>
      <a href="#perfil" class="btn btn-secondary btn-sm">Configurar preferencias</a>
    `;
    return;
  }

  const pills = [];
  if (ciudadPerfil) {
    pills.push(`<span class="badge badge-subtle">${escaparHTML(ciudadPerfil)}</span>`);
  }
  discIds.forEach(id => {
    pills.push(`<span class="badge badge-subtle">${escaparHTML(obtenerNombreDisciplinaPorId(id))}</span>`);
  });

  banner.innerHTML = `
    <div class="inicio-prefs-copy">
      <div class="inicio-prefs-title">Tus preferencias del perfil</div>
      <div class="inicio-prefs-chips">${pills.join('')}</div>
    </div>
    <div class="inicio-prefs-actions">
      <a href="#perfil" class="inicio-inline-link">Editar</a>
      <button type="button" id="inicio-btn-usar-prefs" class="btn btn-primary btn-sm">Ver para mí</button>
    </div>
  `;

  document.getElementById('inicio-btn-usar-prefs')?.addEventListener('click', () => {
    if (ciudadPerfil) AppState.selectedCity = ciudadPerfil;
    if (discIds.length > 0) {
      const primera = obtenerCatalogoDisciplinas().find(d => d.id === discIds[0]);
      if (primera) AppState.selectedDiscipline = primera.slug;
    }
    AppState.activeTab = 'todos';
    navegarA(construirHashResultados());
  });
}

/**
 * Renderizado de Pantalla 2: RESULTADOS (Búsqueda + Ciudad + Disciplina + Tipo + Pestañas)
 */
async function renderizarPantallaResultados() {
  const inputResultados = document.getElementById('resultados-search-input');
  const clearResultados = document.getElementById('resultados-search-clear');
  if (inputResultados && document.activeElement !== inputResultados) {
    inputResultados.value = AppState.searchQuery;
  }
  if (clearResultados) {
    clearResultados.classList.toggle('visible', (AppState.searchQuery || '').trim().length > 0);
  }

  // Sincronizar selector de tipo de oportunidad
  const tipoSelect = document.getElementById('resultados-tipo-select');
  if (tipoSelect) {
    tipoSelect.value = AppState.selectedOpportunityType || 'todos';
  }

  // Actualizar pestañas activas
  document.querySelectorAll('.filter-tab').forEach(tab => {
    const tabName = tab.getAttribute('data-tab');
    tab.classList.toggle('active', tabName === AppState.activeTab);
  });

  const contenedorResultados = document.getElementById('resultados-lista-contenedor');
  const contadorTexto = document.getElementById('resultados-contador-texto');
  if (!contenedorResultados) return;

  if (!AppState.espaciosResultados || AppState.espaciosResultados.length === 0) {
    contenedorResultados.innerHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--text-muted); font-size: 14px;">
        Cargando espacios desde la base de datos...
      </div>
    `;
    await cargarEspaciosParaResultados();
  }

  // Sincronizar campo libre de ciudad en Resultados
  const cityInputRes = document.getElementById('resultados-city-input');
  const cityClearRes = document.getElementById('resultados-city-clear');
  const esTodasCiudad = normalizarTexto(AppState.selectedCity) === 'todas';
  if (cityInputRes && document.activeElement !== cityInputRes) {
    cityInputRes.value = esTodasCiudad ? '' : (AppState.selectedCity || '');
  }
  if (cityClearRes && cityInputRes) {
    cityClearRes.classList.toggle('visible', cityInputRes.value.trim().length > 0);
  }

  // Render chips dinámicos de ciudad y disciplina
  renderizarChipsCiudad(document.getElementById('resultados-city-chips'), (city) => {
    AppState.selectedCity = city;
    navegarA(construirHashResultados());
  });

  renderizarChipsDisciplina(document.getElementById('resultados-discipline-chips'), true, (discSlug) => {
    AppState.selectedDiscipline = discSlug;
    navegarA(construirHashResultados());
  });

  // Mostrar u ocultar botón de limpiar filtros
  const btnLimpiar = document.getElementById('btn-limpiar-filtros');
  if (btnLimpiar) {
    btnLimpiar.style.display = tieneFiltrosActivos() ? 'inline-block' : 'none';
  }

  // Actualizar bloque de cierre dinámicamente según la ciudad seleccionada
  const esTodas = normalizarTexto(AppState.selectedCity) === 'todas';
  const etiquetaCiudad = esTodas ? 'todas las ciudades' : AppState.selectedCity;
  const closingTitle = document.getElementById('resultados-closing-title');
  if (closingTitle) {
    closingTitle.textContent = esTodas
      ? 'Has explorado todos los espacios disponibles'
      : `Has explorado todos los espacios en ${AppState.selectedCity}`;
  }
  const btnCierreAlertas = document.getElementById('btn-cierre-alertas');
  if (btnCierreAlertas) {
    btnCierreAlertas.textContent = `Configurar alertas para ${etiquetaCiudad}`;
  }

  // Aplicar TODOS los filtros combinables de manera consistente
  const espaciosFiltrados = obtenerEspaciosFiltrados();

  const origenBadge = AppState.origenResultados === 'supabase'
    ? `<span class="badge badge-green" style="font-size: 11px;" title="Datos obtenidos en tiempo real desde Supabase">● Supabase (en vivo)</span>`
    : `<span class="badge badge-subtle" style="font-size: 11px;" title="Datos de respaldo desde datos/espacios.json">Respaldo local</span>`;

  const sufijosFiltro = [];
  if (AppState.selectedDiscipline) sufijosFiltro.push(obtenerEtiquetaDisciplina(AppState.selectedDiscipline));
  if (AppState.searchQuery && AppState.searchQuery.trim()) sufijosFiltro.push(`«${AppState.searchQuery.trim()}»`);
  const resumenFiltros = sufijosFiltro.length ? ` · ${escaparHTML(sufijosFiltro.join(' · '))}` : '';

  // Render según pestaña activa (manteniendo siempre ciudad, disciplina, tipo y texto)
  if (AppState.activeTab === 'todos') {
    const n = espaciosFiltrados.length;
    if (contadorTexto) {
      contadorTexto.innerHTML = `
        <span><strong>${n} ${n === 1 ? 'espacio' : 'espacios'}</strong> en ${escaparHTML(etiquetaCiudad)}${resumenFiltros}</span>
        ${origenBadge}
      `;
    }
    if (n === 0) {
      renderizarEstadoSinResultados(contenedorResultados, etiquetaCiudad);
      return;
    }
    contenedorResultados.innerHTML = `<div class="spaces-cards-list">${espaciosFiltrados.map(e => crearTarjetaHTML(e)).join('')}</div>`;
    activarEventosTarjetas(contenedorResultados);

  } else if (AppState.activeTab === 'galerias') {
    const galerias = espaciosFiltrados.filter(esGaleriaEspacio);
    const n = galerias.length;
    if (contadorTexto) {
      contadorTexto.innerHTML = `
        <span><strong>${n} ${n === 1 ? 'galería' : 'galerías'}</strong> en ${escaparHTML(etiquetaCiudad)}${resumenFiltros}</span>
        ${origenBadge}
      `;
    }
    if (n === 0) {
      renderizarEstadoSinResultados(contenedorResultados, etiquetaCiudad);
      return;
    }
    contenedorResultados.innerHTML = `<div class="spaces-cards-list">${galerias.map(e => crearTarjetaHTML(e)).join('')}</div>`;
    activarEventosTarjetas(contenedorResultados);

  } else if (AppState.activeTab === 'disciplinas') {
    renderizarVistaDisciplinas(contenedorResultados, contadorTexto, origenBadge, etiquetaCiudad);

  } else if (AppState.activeTab === 'convocatorias') {
    renderizarVistaConvocatorias(contenedorResultados, contadorTexto, espaciosFiltrados, origenBadge, etiquetaCiudad, resumenFiltros);
  }
}

function renderizarEstadoSinResultados(contenedor, etiquetaCiudad) {
  const esTodas = normalizarTexto(AppState.selectedCity) === 'todas';
  const espaciosEnCiudad = esTodas
    ? obtenerFuenteEspacios()
    : obtenerEspaciosFiltrados({ city: AppState.selectedCity, discipline: '', tipo: 'todos', query: '' });
  const ciudadSinRegistros = !esTodas && espaciosEnCiudad.length === 0;

  const partes = [];
  if (!esTodas) partes.push(`ciudad: ${AppState.selectedCity}`);
  if (AppState.selectedDiscipline) partes.push(`disciplina: ${obtenerEtiquetaDisciplina(AppState.selectedDiscipline)}`);
  if (AppState.selectedOpportunityType && AppState.selectedOpportunityType !== 'todos') {
    const etiquetasTipo = {
      galeria: 'Solo galerías',
      'espacio-cultural': 'Espacios culturales',
      convocatoria: 'Con convocatoria abierta'
    };
    partes.push(`tipo: ${etiquetasTipo[AppState.selectedOpportunityType] || AppState.selectedOpportunityType}`);
  }
  if (AppState.searchQuery && AppState.searchQuery.trim()) partes.push(`texto: «${AppState.searchQuery.trim()}»`);

  const titulo = ciudadSinRegistros
    ? `Todavía no tenemos oportunidades registradas en ${AppState.selectedCity}.`
    : 'No se encontraron resultados';
  const desc = ciudadSinRegistros
    ? 'Puedes cambiar de ubicación o explorar las oportunidades disponibles en otras ciudades de España.'
    : `No hay espacios que coincidan con los filtros actuales${partes.length ? ` (${escaparHTML(partes.join(', '))})` : ''}.`;

  contenedor.innerHTML = `
    <div class="empty-results-card">
      <div class="empty-results-title">${escaparHTML(titulo)}</div>
      <p class="empty-results-desc">${desc}</p>
      <div class="empty-results-actions">
        ${!ciudadSinRegistros ? `<button type="button" id="empty-btn-limpiar" class="btn btn-primary btn-sm">Limpiar filtros</button>` : ''}
        <button type="button" id="empty-btn-cambiar-ubicacion" class="btn btn-secondary btn-sm">Cambiar ubicación</button>
        ${!esTodas ? `<button type="button" id="empty-btn-todas-ciudades" class="btn ${ciudadSinRegistros ? 'btn-primary' : 'btn-secondary'} btn-sm">Explorar otras ciudades</button>` : ''}
      </div>
    </div>
  `;

  const btnClear = document.getElementById('empty-btn-limpiar');
  if (btnClear) btnClear.addEventListener('click', limpiarFiltrosResultados);

  const btnCambiar = document.getElementById('empty-btn-cambiar-ubicacion');
  if (btnCambiar) {
    btnCambiar.addEventListener('click', () => {
      const inputCiudad = document.getElementById('resultados-city-input');
      if (inputCiudad) {
        inputCiudad.focus();
        inputCiudad.select();
        inputCiudad.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  const btnTodas = document.getElementById('empty-btn-todas-ciudades');
  if (btnTodas) {
    btnTodas.addEventListener('click', () => {
      AppState.selectedCity = 'todas';
      navegarA(construirHashResultados());
    });
  }
}

/**
 * Render de Pestaña Disciplinas (catálogo real de public.disciplinas + conteo por ciudad/filtros activos)
 */
function renderizarVistaDisciplinas(contenedor, contador, origenBadge, etiquetaCiudad) {
  const baseSinDisciplina = obtenerEspaciosFiltrados({
    city: AppState.selectedCity,
    discipline: '',
    tipo: AppState.selectedOpportunityType,
    query: AppState.searchQuery
  });

  const catalogo = obtenerCatalogoDisciplinas();
  const discActivaNorm = normalizarTexto(AppState.selectedDiscipline);

  const itemsCatalogo = catalogo.map(disc => ({
    slug: disc.slug,
    nombre: disc.nombre,
    esCatalogo: true,
    count: baseSinDisciplina.filter(e => coincideDisciplina(e, disc.slug)).length
  }));

  if (contador) {
    contador.innerHTML = `
      <span><strong>${itemsCatalogo.length} disciplinas</strong> en ${escaparHTML(etiquetaCiudad)}</span>
      ${origenBadge || ''}
    `;
  }

  contenedor.innerHTML = `
    <div class="disciplines-grid">
      ${itemsCatalogo.map(item => {
        const activo = discActivaNorm && (normalizarTexto(item.slug) === discActivaNorm || normalizarTexto(item.nombre) === discActivaNorm);
        return `
          <div class="discipline-item-card ${activo ? 'active' : ''}" data-disciplina-slug="${escaparHTML(item.slug)}">
            <div>
              <div class="discipline-card-tag">Catálogo Supabase</div>
              <div class="discipline-item-title">${escaparHTML(item.nombre)}</div>
              <div class="discipline-item-count">${item.count} ${item.count === 1 ? 'espacio compatible' : 'espacios compatibles'} en ${escaparHTML(etiquetaCiudad)}</div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#716E67" stroke-width="2">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </div>
        `;
      }).join('')}
    </div>
  `;

  contenedor.querySelectorAll('.discipline-item-card').forEach(card => {
    card.addEventListener('click', () => {
      const slug = card.getAttribute('data-disciplina-slug');
      AppState.selectedDiscipline = slug;
      AppState.activeTab = 'todos';
      mostrarToast(`Filtrando por ${obtenerEtiquetaDisciplina(slug)} en ${etiquetaCiudad}`);
      navegarA(construirHashResultados());
    });
  });
}

/**
 * Render de Pestaña Convocatorias (solo de los espacios filtrados actuales)
 */
function renderizarVistaConvocatorias(contenedor, contador, listaEspacios, origenBadge, etiquetaCiudad, resumenFiltros) {
  const convocatorias = (listaEspacios || []).map(e => ({
    espacioId: e.id,
    espacioNombre: e.nombre,
    espacioCiudad: e.ciudad,
    convocatoria: e.convocatoria
  })).filter(item => item.convocatoria);

  if (contador) {
    const n = convocatorias.length;
    contador.innerHTML = `
      <span><strong>${n} ${n === 1 ? 'convocatoria abierta' : 'convocatorias abiertas'}</strong> en ${escaparHTML(etiquetaCiudad)}${resumenFiltros || ''}</span>
      ${origenBadge || ''}
    `;
  }

  if (convocatorias.length === 0) {
    renderizarEstadoSinResultados(contenedor, etiquetaCiudad);
    return;
  }

  contenedor.innerHTML = `
    <div class="calls-list">
      ${convocatorias.map(item => {
        const espObj = obtenerEspacioPorId(item.espacioId);
        const convGuardada = espObj ? estaConvocatoriaGuardada(espObj) : false;
        return `
        <div class="call-card" data-espacio-id="${escaparHTML(item.espacioId)}">
          <div class="call-card-badge-row">
            <span class="badge ${item.convocatoria.plazoTipo === 'urgente' ? 'badge-red' : 'badge-green'}">
              ${escaparHTML(item.convocatoria.plazo)}
            </span>
            <div class="call-card-header-actions">
              <span class="badge badge-subtle">${escaparHTML(item.espacioNombre)}</span>
              <button type="button" class="call-card-bookmark-btn ${convGuardada ? 'saved' : ''}" data-save-conv-espacio-id="${escaparHTML(item.espacioId)}" aria-label="${convGuardada ? 'Eliminar convocatoria guardada' : 'Guardar convocatoria'}" aria-pressed="${convGuardada}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="${convGuardada ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                </svg>
              </button>
            </div>
          </div>
          <div class="call-card-title">${escaparHTML(item.convocatoria.titulo)}</div>
          <div class="call-card-desc">${escaparHTML(item.convocatoria.descripcion)}</div>
          <div class="call-card-action">
            <span>Ver requisitos y postular</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </div>
        </div>
      `;
      }).join('')}
    </div>
  `;

  contenedor.querySelectorAll('.call-card').forEach(card => {
    card.addEventListener('click', (e) => {
      const btnConv = e.target.closest('[data-save-conv-espacio-id]');
      if (btnConv) {
        e.stopPropagation();
        toggleGuardadoConvocatoria(btnConv.getAttribute('data-save-conv-espacio-id'), btnConv);
        return;
      }
      const id = card.getAttribute('data-espacio-id');
      navegarA(`#ficha?id=${encodeURIComponent(id)}`);
    });
  });
}

/**
 * Renderizado de Pantalla 3: FICHA DE GALERÍA
 * Abre el registro exacto de Supabase y mantiene los filtros al regresar.
 */
function renderizarPantallaFicha(idEspacio) {
  const listaCompleta = deduplicarEspacios([...(AppState.espaciosResultados || []), ...(AppState.espacios || [])]);
  const espacio = listaCompleta.find(e => e.id === idEspacio || e.slug === idEspacio || e.uuid === idEspacio) || listaCompleta[0] || ESPACIOS_FALLBACK[0];
  if (!espacio) return;

  const esFavorito = estaEspacioGuardado(espacio);
  const convGuardada = estaConvocatoriaGuardada(espacio);
  const esSiguiendo = AppState.siguiendo.has(espacio.id);

  // Portada y navegación (imagen real o placeholder neutro sin fotos ficticias)
  const coverImg = document.getElementById('ficha-cover-img');
  const coverPlaceholder = document.getElementById('ficha-cover-placeholder');
  const placeholderLabel = document.getElementById('ficha-placeholder-label');
  if (coverImg && coverPlaceholder) {
    if (espacio.imagen) {
      coverImg.src = espacio.imagen;
      coverImg.alt = `${espacio.nombre} · ${espacio.ciudad}`;
      coverImg.style.display = 'block';
      coverPlaceholder.style.display = 'none';
    } else {
      coverImg.removeAttribute('src');
      coverImg.style.display = 'none';
      if (placeholderLabel) {
        placeholderLabel.textContent = `${espacio.tipo || 'Espacio'} · Imagen no disponible`;
      }
      coverPlaceholder.style.display = 'flex';
    }
  }

  const bookmarkBtn = document.getElementById('ficha-bookmark-float-btn');
  if (bookmarkBtn) {
    bookmarkBtn.classList.toggle('saved', esFavorito);
    bookmarkBtn.setAttribute('data-id', espacio.id);
    bookmarkBtn.setAttribute('aria-pressed', String(esFavorito));
    bookmarkBtn.setAttribute('aria-label', esFavorito ? 'Eliminar de guardados' : 'Guardar en favoritos');
    const icon = bookmarkBtn.querySelector('svg');
    if (icon) icon.setAttribute('fill', esFavorito ? 'currentColor' : 'none');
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

  // Botones de cabecera y barra inferior (sincronizados con public.guardados)
  const btnGuardarCabecera = document.getElementById('ficha-btn-guardar-header');
  if (btnGuardarCabecera) {
    btnGuardarCabecera.className = `btn btn-sm ${esFavorito ? 'btn-primary saved' : 'btn-secondary'}`;
    btnGuardarCabecera.textContent = esFavorito ? 'Guardado' : 'Guardar';
    btnGuardarCabecera.setAttribute('aria-pressed', String(esFavorito));
  }

  const btnGuardarBar = document.getElementById('ficha-bar-guardar');
  if (btnGuardarBar) {
    btnGuardarBar.className = `btn ${esFavorito ? 'btn-primary saved' : 'btn-secondary'}`;
    btnGuardarBar.textContent = esFavorito ? 'Guardado' : 'Guardar';
    btnGuardarBar.setAttribute('aria-pressed', String(esFavorito));
  }

  const btnGuardarConv = document.getElementById('ficha-btn-guardar-convocatoria');
  if (btnGuardarConv) {
    btnGuardarConv.className = `btn btn-sm ${convGuardada ? 'btn-primary saved' : 'btn-secondary'}`;
    btnGuardarConv.setAttribute('aria-pressed', String(convGuardada));
    btnGuardarConv.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="${convGuardada ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
      </svg>
      <span>${convGuardada ? 'Convocatoria guardada' : 'Guardar convocatoria'}</span>
    `;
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

  // Sección: Disciplinas (clic filtra en Resultados manteniendo la misma ciudad)
  const discRow = document.getElementById('ficha-disciplinas-chips');
  if (discRow && espacio.disciplinas) {
    if (espacio.disciplinas.length > 0) {
      discRow.innerHTML = espacio.disciplinas.map(d => `<button type="button" class="chip" data-ficha-disc="${escaparHTML(d)}">${escaparHTML(d)}</button>`).join('');
      discRow.querySelectorAll('[data-ficha-disc]').forEach(btn => {
        btn.addEventListener('click', () => {
          AppState.selectedCity = espacio.ciudad || AppState.selectedCity;
          AppState.selectedDiscipline = btn.getAttribute('data-ficha-disc');
          AppState.activeTab = 'todos';
          navegarA(construirHashResultados());
        });
      });
    } else {
      discRow.innerHTML = `<span class="badge badge-subtle">Sin disciplinas especificadas</span>`;
    }
  }

  // Sección: Convocatoria actual
  const callCard = document.getElementById('ficha-convocatoria-card');
  const sinConv = document.getElementById('ficha-sin-convocatoria');
  if (callCard && espacio.convocatoria) {
    callCard.style.display = 'block';
    if (sinConv) sinConv.style.display = 'none';
    const badgeConv = document.getElementById('ficha-convocatoria-badge');
    badgeConv.className = `badge ${espacio.convocatoria.plazoTipo === 'urgente' ? 'badge-red' : 'badge-green'}`;
    badgeConv.textContent = espacio.convocatoria.plazo;
    document.getElementById('ficha-convocatoria-titulo').textContent = espacio.convocatoria.titulo;
    document.getElementById('ficha-convocatoria-desc').textContent = espacio.convocatoria.descripcion;
  } else {
    if (callCard) callCard.style.display = 'none';
    if (sinConv) sinConv.style.display = 'block';
  }

  // Sección: Actividad Reciente
  const actList = document.getElementById('ficha-actividad-lista');
  if (actList && espacio.actividadReciente) {
    actList.innerHTML = espacio.actividadReciente.map(act => `
      <li class="activity-timeline-item">
        <span class="timeline-dot"></span>
        <span>${escaparHTML(act)}</span>
      </li>
    `).join('');
  }

  // Sección: Espacios Similares (estrictamente de la misma ciudad)
  const simTitulo = document.getElementById('ficha-similares-titulo');
  if (simTitulo) {
    simTitulo.textContent = `Galerías similares en ${espacio.ciudad}`;
  }
  const similarContainer = document.getElementById('ficha-similares-row');
  if (similarContainer) {
    const mismaCiudad = listaCompleta.filter(e =>
      e.id !== espacio.id && normalizarTexto(e.ciudad) === normalizarTexto(espacio.ciudad)
    );
    const similares = mismaCiudad.filter(e => (espacio.similares || []).includes(e.id));
    const listaAMostrar = similares.length ? similares : mismaCiudad.slice(0, 3);

    if (listaAMostrar.length === 0) {
      similarContainer.innerHTML = `<p class="muted-empty-inline">No hay otros espacios registrados en ${escaparHTML(espacio.ciudad)}.</p>`;
    } else {
      similarContainer.innerHTML = listaAMostrar.map(sim => `
        <div class="similar-space-card" data-id="${escaparHTML(sim.id)}">
          <div class="similar-space-card-name">${escaparHTML(sim.nombre)}</div>
          <div class="similar-space-card-sub">${escaparHTML(sim.zona)}</div>
          <div style="margin-top: 6px;">
            <span class="badge badge-subtle" style="font-size: 11px;">${escaparHTML((sim.subtipo || sim.tipo).split(' ')[0])}</span>
          </div>
        </div>
      `).join('');

      similarContainer.querySelectorAll('.similar-space-card').forEach(card => {
        card.addEventListener('click', () => {
          const simId = card.getAttribute('data-id');
          navegarA(`#ficha?id=${encodeURIComponent(simId)}`);
        });
      });
    }
  }
}

/**
 * Plantilla HTML para una Tarjeta de Espacio (Reusable)
 */
function crearTarjetaHTML(espacio) {
  const esFavorito = estaEspacioGuardado(espacio);
  const badgeEstadoClase = espacio.estadoTipo === 'urgente' ? 'badge-red' : 'badge-green';

  return `
    <article class="space-card" data-id="${escaparHTML(espacio.id)}">
      <div class="space-card-media">
        ${renderizarMediaHTML(espacio, false)}
        <button type="button" class="space-card-bookmark-btn ${esFavorito ? 'saved' : ''}" data-id="${escaparHTML(espacio.id)}" data-save-espacio-btn="${escaparHTML(espacio.id)}" aria-label="${esFavorito ? 'Eliminar de guardados' : 'Guardar oportunidad'}" aria-pressed="${esFavorito}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="${esFavorito ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>
      </div>
      <div class="space-card-content">
        <div class="space-card-header">
          <h2 class="space-card-name">${escaparHTML(espacio.nombre)}</h2>
          <span class="space-card-distance">${escaparHTML(espacio.distancia)}</span>
        </div>
        <div class="space-card-zone">${escaparHTML(espacio.ciudad)} · ${escaparHTML(espacio.zona)}</div>
        <div class="space-card-tags">
          <span class="badge ${badgeEstadoClase}">${escaparHTML(espacio.tiempoCierre || espacio.estado)}</span>
          <span class="badge badge-subtle">${escaparHTML((espacio.subtipo || espacio.tipo).split(' ')[0])}</span>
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
      const btn = e.target.closest('.space-card-bookmark-btn');
      if (btn) {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        toggleGuardadoEspacio(id, btn);
        return;
      }

      const id = card.getAttribute('data-id');
      navegarA(`#ficha?id=${encodeURIComponent(id)}`);
    });
  });
}

function obtenerEspacioPorId(id) {
  const listaCompleta = deduplicarEspacios([...(AppState.espaciosResultados || []), ...(AppState.espacios || [])]);
  return listaCompleta.find(e => e.id === id || e.slug === id || e.uuid === id) || null;
}

/**
 * Compatibilidad: delega en el servicio real de Supabase public.guardados (FASE 4)
 */
function toggleFavorito(id, triggerEl = null) {
  return toggleGuardadoEspacio(id, triggerEl);
}

/**
 * Conmutar seguimiento de galería (requiere sesión iniciada; sin persistencia DB en Fase 3)
 */
function toggleSeguir(id) {
  if (!AppState.user) {
    const espacio = obtenerEspacioPorId(id);
    requerirAutenticacion({
      hash: `#ficha?id=${encodeURIComponent(id)}`,
      actionType: 'seguir',
      actionLabel: espacio ? `seguir a «${espacio.nombre}»` : 'seguir este espacio',
      spaceId: id
    });
    return false;
  }

  if (AppState.siguiendo.has(id)) {
    AppState.siguiendo.delete(id);
    mostrarToast('Has dejado de seguir esta galería');
  } else {
    AppState.siguiendo.add(id);
    mostrarToast('Ahora sigues esta galería (local; persistencia en Fase 4)');
  }
  localStorage.setItem('adartem_siguiendo', JSON.stringify([...AppState.siguiendo]));
  return true;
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
  // 1. Buscador unificado en Pantalla Inicio (ubicación libre + texto + tipo)
  const searchFormInicio = document.getElementById('inicio-search-form');
  const cityInputInicio = document.getElementById('inicio-city-input');
  const cityClearInicio = document.getElementById('inicio-city-clear');
  const searchInputInicio = document.getElementById('inicio-search-input');
  const searchClearInicio = document.getElementById('inicio-search-clear');
  const tipoSelectInicio = document.getElementById('inicio-tipo-select');

  if (cityInputInicio) {
    cityInputInicio.addEventListener('input', () => {
      if (cityClearInicio) {
        cityClearInicio.classList.toggle('visible', cityInputInicio.value.trim().length > 0);
      }
    });
    if (cityClearInicio) {
      cityClearInicio.addEventListener('click', () => {
        cityInputInicio.value = '';
        AppState.selectedCity = 'todas';
        cityClearInicio.classList.remove('visible');
        renderizarPantallaInicio();
        cityInputInicio.focus();
      });
    }
  }

  if (tipoSelectInicio) {
    tipoSelectInicio.addEventListener('change', () => {
      AppState.selectedOpportunityType = tipoSelectInicio.value || 'todos';
    });
  }

  if (searchFormInicio && searchInputInicio) {
    searchInputInicio.addEventListener('input', () => {
      if (searchClearInicio) {
        searchClearInicio.classList.toggle('visible', searchInputInicio.value.trim().length > 0);
      }
    });
    if (searchClearInicio) {
      searchClearInicio.addEventListener('click', () => {
        searchInputInicio.value = '';
        AppState.searchQuery = '';
        searchClearInicio.classList.remove('visible');
        searchInputInicio.focus();
      });
    }
    searchFormInicio.addEventListener('submit', (e) => {
      e.preventDefault();
      const cityRaw = cityInputInicio ? cityInputInicio.value.trim() : '';
      const raw = searchInputInicio.value.trim();
      const tipoVal = tipoSelectInicio ? (tipoSelectInicio.value || 'todos') : 'todos';

      if (cityRaw) {
        AppState.selectedCity = normalizarTexto(cityRaw) === 'todas' || normalizarTexto(cityRaw) === 'todas las ciudades'
          ? 'todas'
          : cityRaw;
        AppState.searchQuery = raw;
      } else {
        const { ciudad, resto } = extraerCiudadDeConsulta(raw);
        if (ciudad) {
          AppState.selectedCity = ciudad;
          AppState.searchQuery = resto;
        } else {
          AppState.selectedCity = 'todas';
          AppState.searchQuery = raw;
        }
      }

      AppState.selectedOpportunityType = tipoVal;
      AppState.activeTab = tipoVal === 'convocatoria' ? 'convocatorias' : 'todos';
      navegarA(construirHashResultados());
    });
  }

  // 2. Filtro de ciudad libre + Buscador en Pantalla Resultados
  const cityFormResultados = document.getElementById('resultados-city-form');
  const cityInputResultados = document.getElementById('resultados-city-input');
  const cityClearResultados = document.getElementById('resultados-city-clear');
  if (cityFormResultados && cityInputResultados) {
    cityInputResultados.addEventListener('input', () => {
      if (cityClearResultados) {
        cityClearResultados.classList.toggle('visible', cityInputResultados.value.trim().length > 0);
      }
    });
    if (cityClearResultados) {
      cityClearResultados.addEventListener('click', () => {
        cityInputResultados.value = '';
        AppState.selectedCity = 'todas';
        cityClearResultados.classList.remove('visible');
        navegarA(construirHashResultados());
      });
    }
    cityFormResultados.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = cityInputResultados.value.trim();
      AppState.selectedCity = (!val || normalizarTexto(val) === 'todas' || normalizarTexto(val) === 'todas las ciudades')
        ? 'todas'
        : val;
      navegarA(construirHashResultados());
    });
  }

  // 2. Buscador en Pantalla Resultados (filtrado en vivo + submit)
  const searchFormResultados = document.getElementById('resultados-search-form');
  const searchInputResultados = document.getElementById('resultados-search-input');
  const searchClearResultados = document.getElementById('resultados-search-clear');
  if (searchFormResultados && searchInputResultados) {
    searchInputResultados.addEventListener('input', () => {
      const val = searchInputResultados.value;
      if (searchClearResultados) {
        searchClearResultados.classList.toggle('visible', val.trim().length > 0);
      }
      AppState.searchQuery = val;
      if (AppState.currentScreen === 'resultados') {
        renderizarPantallaResultados();
      }
    });
    if (searchClearResultados) {
      searchClearResultados.addEventListener('click', () => {
        searchInputResultados.value = '';
        AppState.searchQuery = '';
        searchClearResultados.classList.remove('visible');
        navegarA(construirHashResultados());
        searchInputResultados.focus();
      });
    }
    searchFormResultados.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = searchInputResultados.value.trim();
      const { ciudad, resto } = extraerCiudadDeConsulta(raw);
      if (ciudad) {
        AppState.selectedCity = ciudad;
        AppState.searchQuery = resto;
      } else {
        AppState.searchQuery = raw;
      }
      navegarA(construirHashResultados());
    });
  }

  // 3. Selector de Tipo de oportunidad
  const tipoSelect = document.getElementById('resultados-tipo-select');
  if (tipoSelect) {
    tipoSelect.addEventListener('change', () => {
      AppState.selectedOpportunityType = tipoSelect.value || 'todos';
      navegarA(construirHashResultados());
    });
  }

  // 4. Botón Limpiar filtros
  const btnLimpiarFiltros = document.getElementById('btn-limpiar-filtros');
  if (btnLimpiarFiltros) {
    btnLimpiarFiltros.addEventListener('click', limpiarFiltrosResultados);
  }

  // 5. Pestañas de Filtro en Resultados (mantienen ciudad, disciplina, tipo y texto)
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.getAttribute('data-tab');
      AppState.activeTab = tabName;
      navegarA(construirHashResultados({ tab: tabName }));
    });
  });

  // 6. Botones de Cierre de Resultados (mantienen la ciudad actual)
  const btnCierreConvocatorias = document.getElementById('btn-cierre-convocatorias');
  if (btnCierreConvocatorias) {
    btnCierreConvocatorias.addEventListener('click', () => {
      AppState.activeTab = 'convocatorias';
      navegarA(construirHashResultados({ tab: 'convocatorias' }));
    });
  }

  const btnCierreDisciplinas = document.getElementById('btn-cierre-disciplinas');
  if (btnCierreDisciplinas) {
    btnCierreDisciplinas.addEventListener('click', () => {
      AppState.activeTab = 'disciplinas';
      navegarA(construirHashResultados({ tab: 'disciplinas' }));
    });
  }

  const btnCierreAlertas = document.getElementById('btn-cierre-alertas');
  if (btnCierreAlertas) {
    btnCierreAlertas.addEventListener('click', () => {
      const prefill = obtenerPrefillDesdeFiltrosActuales();
      const etiqueta = prefill.ciudad === 'todas' ? 'todas las ciudades' : prefill.ciudad;
      AppState.alertaPrefill = prefill;
      if (!AppState.user) {
        requerirAutenticacion({
          hash: '#alertas',
          actionType: 'alertas',
          actionLabel: `configurar alertas en ${etiqueta}`
        });
        return;
      }
      AppState.alertaFormAbierto = true;
      navegarA('#alertas');
    });
  }

  // 6. Botones de guardado y seguimiento en Ficha (sincronizados con public.guardados)
  const btnBookmarkFloat = document.getElementById('ficha-bookmark-float-btn');
  if (btnBookmarkFloat) {
    btnBookmarkFloat.addEventListener('click', () => {
      toggleGuardadoEspacio(AppState.selectedSpaceId, btnBookmarkFloat);
    });
  }

  const btnGuardarCabecera = document.getElementById('ficha-btn-guardar-header');
  if (btnGuardarCabecera) {
    btnGuardarCabecera.addEventListener('click', () => {
      toggleGuardadoEspacio(AppState.selectedSpaceId, btnGuardarCabecera);
    });
  }

  const btnSeguirHeader = document.getElementById('ficha-btn-seguir-header');
  if (btnSeguirHeader) {
    btnSeguirHeader.addEventListener('click', () => {
      if (!toggleSeguir(AppState.selectedSpaceId)) return;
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
      toggleGuardadoEspacio(AppState.selectedSpaceId, btnBarraGuardar);
    });
  }

  const btnGuardarConvocatoria = document.getElementById('ficha-btn-guardar-convocatoria');
  if (btnGuardarConvocatoria) {
    btnGuardarConvocatoria.addEventListener('click', () => {
      toggleGuardadoConvocatoria(AppState.selectedSpaceId, btnGuardarConvocatoria);
    });
  }

  const btnBarraAlertas = document.getElementById('ficha-bar-alertas');
  if (btnBarraAlertas) {
    btnBarraAlertas.addEventListener('click', () => {
      const espacio = obtenerEspacioPorId(AppState.selectedSpaceId);
      const tipos = ['convocatoria'];
      if (espacio) {
        tipos.unshift(esGaleriaEspacio(espacio) ? 'galeria' : 'espacio-cultural');
      } else {
        tipos.unshift('galeria', 'espacio-cultural');
      }
      AppState.alertaPrefill = {
        ciudad: (espacio && espacio.ciudad) || AppState.selectedCity || 'todas',
        disciplinaId: '',
        tiposOportunidad: [...new Set(tipos)]
      };
      if (!AppState.user) {
        requerirAutenticacion({
          hash: '#alertas',
          actionType: 'alertas',
          actionLabel: espacio ? `crear alerta para «${espacio.nombre}»` : 'configurar alertas personalizadas',
          spaceId: AppState.selectedSpaceId
        });
        return;
      }
      AppState.alertaFormAbierto = true;
      navegarA('#alertas');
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
  const espacio = listaCompleta.find(e => e.id === AppState.selectedSpaceId || e.slug === AppState.selectedSpaceId || e.uuid === AppState.selectedSpaceId) || listaCompleta[0] || ESPACIOS_FALLBACK[0];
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
  const espacio = listaCompleta.find(e => e.id === AppState.selectedSpaceId || e.slug === AppState.selectedSpaceId || e.uuid === AppState.selectedSpaceId) || listaCompleta[0] || ESPACIOS_FALLBACK[0];
  if (!espacio || !espacio.convocatoria) return;

  const modalOverlay = document.getElementById('modal-overlay');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');

  const convGuardada = estaConvocatoriaGuardada(espacio);
  modalTitle.textContent = espacio.convocatoria.titulo;
  modalBody.innerHTML = `
    <div style="margin-bottom: 12px;">
      <span class="badge ${espacio.convocatoria.plazoTipo === 'urgente' ? 'badge-red' : 'badge-green'}">
        ${escaparHTML(espacio.convocatoria.plazo)}
      </span>
    </div>
    <p style="font-size: 14px; color: var(--text-main); margin-bottom: 14px; line-height: 1.5;">
      ${escaparHTML(espacio.convocatoria.descripcion)}
    </p>
    <div class="recommended-docs-box" style="margin-bottom: 18px;">
      <strong>Plazo límite de recepción de material:</strong> Documentación en PDF y ficha técnica enviada a <a href="mailto:${escaparHTML(espacio.contacto.email)}">${escaparHTML(espacio.contacto.email)}</a>.
    </div>
    <div style="display: flex; flex-direction: column; gap: 10px;">
      <button type="button" class="btn btn-primary" style="width: 100%;" onclick="document.getElementById('modal-overlay').classList.remove('active'); abrirModalContacto();">
        Postular con mi Portfolio
      </button>
      <button type="button" id="modal-btn-guardar-convocatoria" class="btn ${convGuardada ? 'btn-primary saved' : 'btn-secondary'}" style="width: 100%;">
        ${convGuardada ? 'Convocatoria guardada' : 'Guardar convocatoria'}
      </button>
    </div>
  `;
  const btnModalGuardar = document.getElementById('modal-btn-guardar-convocatoria');
  if (btnModalGuardar) {
    btnModalGuardar.addEventListener('click', async () => {
      await toggleGuardadoConvocatoria(espacio.id, btnModalGuardar);
      const ahoraGuardada = estaConvocatoriaGuardada(espacio);
      btnModalGuardar.className = `btn ${ahoraGuardada ? 'btn-primary saved' : 'btn-secondary'}`;
      btnModalGuardar.textContent = ahoraGuardada ? 'Convocatoria guardada' : 'Guardar convocatoria';
    });
  }
  modalOverlay.classList.add('active');
}


// ==============================================================================
// FASE 3: Autenticación real con Supabase Auth y gestión de public.perfiles
// ==============================================================================

const CLAVE_RETORNO_PENDIENTE = 'adartem_pending_return';
const AVATAR_SVG_INVITADO = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
    <circle cx="12" cy="7" r="4"></circle>
  </svg>
`;

/**
 * Inicializa el cliente oficial @supabase/supabase-js solo con URL y anon key pública
 */
async function inicializarSupabaseAuth() {
  const config = window.CONFIG || {};
  const url = (config.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (config.SUPABASE_ANON_KEY || '').trim();

  if (!url || !key || !window.supabase || typeof window.supabase.createClient !== 'function') {
    console.warn('[adArtem Auth] SDK de Supabase o configuración pública no disponibles.');
    AppState.authReady = true;
    return;
  }

  AppState.supabaseClient = window.supabase.createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'adartem_supabase_auth'
    }
  });

  // Escuchar cambios de sesión y evento PASSWORD_RECOVERY antes de leer la sesión inicial
  AppState.supabaseClient.auth.onAuthStateChange(async (event, session) => {
    AppState.session = session || null;
    AppState.user = session ? session.user : null;

    if (event === 'PASSWORD_RECOVERY') {
      AppState.isRecoveryMode = true;
      limpiarParametrosAuthEnURL('#recuperar');
      actualizarBotonesCuenta();
      AppState.currentScreen = 'recuperar';
      mostrarPantalla('screen-recuperar');
      renderizarPantallaRecuperar();
      return;
    }

    if (event === 'SIGNED_OUT') {
      AppState.perfil = null;
      AppState.perfilDisciplinasIds = new Set();
      AppState.isRecoveryMode = false;
      limpiarEstadoGuardados();
      limpiarEstadoAlertas();
      actualizarBotonesCuenta();
      sincronizarBotonesGuardado();
      actualizarBadgesAlertas();
      return;
    }

    if (AppState.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION')) {
      // Limpiar posibles tokens residuales tras confirmación de correo
      if (tieneParametrosAuthEnURL()) {
        const destinoLimpio = AppState.isRecoveryMode ? '#recuperar' : (AppState.pendingReturn ? AppState.pendingReturn.hash : '#perfil');
        limpiarParametrosAuthEnURL(destinoLimpio);
      }
      await Promise.all([
        cargarPerfilUsuario(AppState.user),
        cargarGuardadosUsuario(event === 'SIGNED_IN'),
        obtenerAlertas(event === 'SIGNED_IN')
      ]);
      actualizarBotonesCuenta();
      sincronizarBotonesGuardado();
      actualizarBadgesAlertas();
      if (AppState.currentScreen === 'perfil') {
        poblarFormularioPerfil();
      }
      if (AppState.currentScreen === 'guardados') {
        renderizarPantallaGuardados();
      }
      if (AppState.currentScreen === 'alertas') {
        renderizarPantallaAlertas();
      }
    }
  });

  try {
    const { data, error } = await AppState.supabaseClient.auth.getSession();
    if (error) {
      console.warn('[adArtem Auth] No se pudo recuperar la sesión activa.');
    } else if (data && data.session) {
      AppState.session = data.session;
      AppState.user = data.session.user;
      await Promise.all([
        cargarPerfilUsuario(AppState.user),
        cargarGuardadosUsuario(true),
        obtenerAlertas(true)
      ]);
    }
  } catch (err) {
    console.warn('[adArtem Auth] Error inesperado al recuperar la sesión.');
  }

  AppState.authReady = true;
  actualizarBotonesCuenta();
  sincronizarBotonesGuardado();
  actualizarBadgesAlertas();

  // Si llegamos desde un enlace de confirmación de correo con sesión ya activa
  if (tieneParametrosAuthEnURL() && AppState.user && !AppState.isRecoveryMode) {
    limpiarParametrosAuthEnURL('#perfil');
    procesarRutaHash();
  } else if (tieneParametrosAuthEnURL() && !AppState.user && !AppState.isRecoveryMode) {
    const esError = /(?:error_code|error_description|error)=/i.test(`${window.location.hash}${window.location.search}`);
    limpiarParametrosAuthEnURL(esError ? '#login' : '#inicio');
    await procesarRutaHash();
    if (esError) {
      mostrarFeedbackAuth('login-feedback', 'error', 'El enlace de verificación o recuperación ha caducado o no es válido. Solicita uno nuevo.');
    }
  }
}

function tieneParametrosAuthEnURL() {
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  return /(?:access_token|refresh_token|error_code|error_description|type=recovery|type=signup)=?/i.test(hash) ||
         /(?:code|error_code|error_description|type=recovery)=/i.test(search);
}

function detectarCallbackAuthEnURL() {
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  if (/type=recovery/i.test(hash) || /type=recovery/i.test(search)) {
    AppState.isRecoveryMode = true;
    return true;
  }
  return tieneParametrosAuthEnURL();
}

function limpiarParametrosAuthEnURL(hashDestino = '#inicio') {
  try {
    const base = window.location.pathname || '/';
    window.history.replaceState(null, document.title, `${base}${hashDestino}`);
  } catch (e) {
    // Fallback silencioso si history.replaceState no está disponible
  }
}

/**
 * Validaciones de formulario reutilizables
 */
function validarFormatoEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

function validarFortalezaPassword(password) {
  const p = String(password || '');
  if (p.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(p) || !/\d/.test(p)) {
    return 'Incluye al menos una letra y un número.';
  }
  return '';
}

function traducirErrorAuth(error) {
  const msg = String((error && error.message) || '').toLowerCase();
  if (!msg) return 'Ha ocurrido un error. Inténtalo de nuevo en unos momentos.';
  if (msg.includes('invalid login credentials')) {
    return 'El correo o la contraseña no son correctos.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Tu correo aún no está confirmado. Revisa tu bandeja de entrada para activar la cuenta.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('email rate')) {
    return 'Se han realizado demasiados intentos seguidos. Espera un minuto y vuelve a intentarlo.';
  }
  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return 'La contraseña no cumple los requisitos mínimos de seguridad (mínimo 8 caracteres, letra y número).';
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return 'Introduce una dirección de correo electrónico válida.';
  }
  if (msg.includes('same password') || msg.includes('new password should be different')) {
    return 'La nueva contraseña debe ser diferente de la anterior.';
  }
  if (msg.includes('network') || msg.includes('failed to fetch')) {
    return 'No hay conexión con el servicio de autenticación. Comprueba tu red e inténtalo de nuevo.';
  }
  if (msg.includes('signup is disabled')) {
    return 'El registro de nuevas cuentas está deshabilitado temporalmente.';
  }
  if (msg.includes('expired') || msg.includes('otp_expired')) {
    return 'El enlace ha caducado o ya no es válido. Solicita uno nuevo.';
  }
  return 'No se pudo completar la operación. Revisa los datos e inténtalo de nuevo.';
}

/**
 * Helpers de UI para estados de carga, error y éxito
 */
function mostrarFeedbackAuth(idElemento, tipo, mensaje) {
  const el = document.getElementById(idElemento);
  if (!el) return;
  if (!mensaje) {
    el.style.display = 'none';
    el.textContent = '';
    el.className = 'auth-notice';
    return;
  }
  const claseTipo = tipo === 'error'
    ? 'auth-notice-error'
    : (tipo === 'success' ? 'auth-notice-success' : 'auth-notice-info');
  el.className = `auth-notice ${claseTipo}`;
  el.textContent = mensaje;
  el.style.display = 'block';
}

function establecerErrorCampo(idInput, idError, mensaje) {
  const input = document.getElementById(idInput);
  const errEl = document.getElementById(idError);
  if (input) input.classList.toggle('input-error', Boolean(mensaje));
  if (errEl) errEl.textContent = mensaje || '';
}

function limpiarErroresFormulario(pares) {
  pares.forEach(([idInput, idError]) => establecerErrorCampo(idInput, idError, ''));
}

function establecerCargaBoton(idBoton, cargando, textoCargando, textoNormal) {
  const btn = document.getElementById(idBoton);
  if (!btn) return;
  btn.disabled = Boolean(cargando);
  if (cargando) {
    btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span class="btn-label">${escaparHTML(textoCargando)}</span>`;
  } else {
    btn.innerHTML = `<span class="btn-label">${escaparHTML(textoNormal)}</span>`;
  }
}

function obtenerIniciales(nombre, email) {
  const limpio = String(nombre || '').trim();
  if (limpio) {
    const partes = limpio.split(/\s+/).filter(Boolean);
    if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
    return limpio.slice(0, 2).toUpperCase();
  }
  const mailBase = String(email || '').split('@')[0] || 'AA';
  return mailBase.slice(0, 2).toUpperCase();
}

function actualizarBotonesCuenta() {
  const triggers = document.querySelectorAll('[data-account-trigger]');
  const autenticado = Boolean(AppState.user);
  const nombre = (AppState.perfil && AppState.perfil.nombre_completo) ||
    (AppState.user && AppState.user.user_metadata && AppState.user.user_metadata.nombre_completo) || '';
  const email = (AppState.user && AppState.user.email) || '';
  const iniciales = autenticado ? obtenerIniciales(nombre, email) : '';
  const primerNombre = nombre ? nombre.trim().split(/\s+/)[0] : '';

  triggers.forEach(btn => {
    const avatar = btn.querySelector('[data-account-avatar]');
    const label = btn.querySelector('[data-account-label]');
    if (avatar) {
      avatar.classList.toggle('authenticated', autenticado);
      avatar.innerHTML = autenticado ? escaparHTML(iniciales) : AVATAR_SVG_INVITADO;
    }
    if (label) {
      label.textContent = autenticado ? (primerNombre || 'Mi perfil') : 'Entrar';
    }
    btn.setAttribute('aria-label', autenticado ? `Mi perfil (${nombre || email})` : 'Iniciar sesión o crear cuenta');
  });
}

function actualizarDatalistCiudades() {
  const dl = document.getElementById('adartem-ciudades-datalist');
  if (!dl) return;
  const ciudades = obtenerCiudadesDisponibles();
  if (!ciudades.length) return;
  dl.innerHTML = ciudades.map(c => `<option value="${escaparHTML(c)}"></option>`).join('');
}

/**
 * Retorno al destino original después de autenticarse
 */
function guardarRetornoPendiente(destino) {
  if (!destino || !destino.hash) return;
  AppState.pendingReturn = destino;
  try {
    sessionStorage.setItem(CLAVE_RETORNO_PENDIENTE, JSON.stringify(destino));
  } catch (e) {
    // Fallback en memoria si sessionStorage está bloqueado
  }
}

function recuperarRetornoPendiente() {
  try {
    const raw = sessionStorage.getItem(CLAVE_RETORNO_PENDIENTE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.hash === 'string') {
        AppState.pendingReturn = parsed;
      }
    }
  } catch (e) {
    AppState.pendingReturn = null;
  }
}

function limpiarRetornoPendiente() {
  AppState.pendingReturn = null;
  try {
    sessionStorage.removeItem(CLAVE_RETORNO_PENDIENTE);
  } catch (e) {
    // Silencioso
  }
}

function requerirAutenticacion(opciones = {}) {
  const hashDestino = opciones.hash || AppState.ultimoHashPublico || '#inicio';
  guardarRetornoPendiente({
    hash: hashDestino,
    actionType: opciones.actionType || 'accion',
    actionLabel: opciones.actionLabel || 'continuar con esta acción',
    spaceId: opciones.spaceId || null,
    spaceUuid: opciones.spaceUuid || null,
    tipoOportunidad: opciones.tipoOportunidad || null,
    convocatoriaId: opciones.convocatoriaId || null
  });
  navegarA('#login');
}

async function completarRetornoAutenticacion() {
  const retorno = AppState.pendingReturn;
  limpiarRetornoPendiente();

  if (AppState.user) {
    await cargarGuardadosUsuario(true);
  }

  if (retorno && (retorno.actionType === 'guardar' || retorno.actionType === 'guardar_convocatoria')) {
    const espacio = obtenerEspacioPorId(retorno.spaceId || retorno.spaceUuid);
    if (espacio) {
      const esConv = retorno.actionType === 'guardar_convocatoria' || retorno.tipoOportunidad === 'convocatoria';
      const convId = esConv ? (retorno.convocatoriaId || (espacio.convocatoria && espacio.convocatoria.id) || null) : null;
      const res = await guardarOportunidadSupabase({
        espacio,
        tipoOportunidad: esConv ? 'convocatoria' : 'espacio',
        convocatoriaId: convId,
        silencioso: true
      });
      if (res && res.ok) {
        mostrarToast(res.duplicado
          ? `Sesión iniciada. «${esConv ? (espacio.convocatoria ? espacio.convocatoria.titulo : espacio.nombre) : espacio.nombre}» ya estaba guardado.`
          : `Sesión iniciada y ${esConv ? 'convocatoria guardada' : `«${espacio.nombre}» guardado`}.`
        );
      } else if (res && res.errorMsg) {
        mostrarToast(res.errorMsg);
      }
    }
    const hashDestino = (retorno.hash && !['#login', '#registro', '#recuperar'].includes(retorno.hash))
      ? retorno.hash
      : (espacio ? `#ficha?id=${encodeURIComponent(espacio.id)}` : '#guardados');
    sincronizarBotonesGuardado();
    navegarA(hashDestino);
    return;
  }

  if (retorno && retorno.hash && !['#login', '#registro', '#recuperar'].includes(retorno.hash)) {
    if (retorno.actionType === 'alertas') {
      AppState.alertaFormAbierto = true;
      mostrarToast('Sesión iniciada. Configura tu alerta personalizada.');
    } else if (retorno.actionType === 'seguir') {
      mostrarToast('Sesión iniciada. Has vuelto a tu destino.');
    } else {
      mostrarToast('Sesión iniciada correctamente.');
    }
    navegarA(retorno.hash);
    return;
  }

  mostrarToast('Sesión iniciada correctamente.');
  navegarA('#perfil');
}

/**
 * Carga y sincronización real de public.perfiles (+ public.perfiles_disciplinas si existe)
 */
async function cargarPerfilUsuario(user) {
  if (!AppState.supabaseClient || !user) return null;

  try {
    const { data, error } = await AppState.supabaseClient
      .from('perfiles')
      .select('id, email, nombre_completo, ciudad_residencia, biografia, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      console.warn('[adArtem Perfil] Error al leer public.perfiles:', error.code || error.message);
      return null;
    }

    let perfilActual = data;

    // Respaldo: si el trigger on_auth_user_created aún no está instalado, crear fila propia al primer login
    if (!perfilActual) {
      const meta = user.user_metadata || {};
      const emailSeguro = (user.email || '').trim() || `${user.id}@adartem.local`;
      const nombreSeguro = (meta.nombre_completo || '').trim() || (emailSeguro.includes('@') ? emailSeguro.split('@')[0] : 'Artista adArtem');
      const nuevoPerfil = {
        id: user.id,
        email: emailSeguro,
        nombre_completo: nombreSeguro,
        ciudad_residencia: (meta.ciudad_residencia || '').trim() || null,
        biografia: (meta.biografia || '').trim() || null
      };

      const { data: creado, error: errInsert } = await AppState.supabaseClient
        .from('perfiles')
        .upsert(nuevoPerfil, { onConflict: 'id' })
        .select('id, email, nombre_completo, ciudad_residencia, biografia, created_at')
        .single();

      if (errInsert) {
        console.warn('[adArtem Perfil] No se pudo inicializar el perfil:', errInsert.code || errInsert.message);
      } else {
        perfilActual = creado;
      }
    }

    AppState.perfil = perfilActual || {
      id: user.id,
      email: user.email || '',
      nombre_completo: (user.user_metadata && user.user_metadata.nombre_completo) || '',
      ciudad_residencia: (user.user_metadata && user.user_metadata.ciudad_residencia) || '',
      biografia: (user.user_metadata && user.user_metadata.biografia) || ''
    };

    // Cargar disciplinas del perfil si la tabla puente está creada en Supabase
    await cargarDisciplinasPerfil(user.id);
    return AppState.perfil;
  } catch (err) {
    console.warn('[adArtem Perfil] Error inesperado al cargar perfil.');
    return null;
  }
}

async function cargarDisciplinasPerfil(perfilId) {
  if (!AppState.supabaseClient || !perfilId) return;
  try {
    const { data, error } = await AppState.supabaseClient
      .from('perfiles_disciplinas')
      .select('disciplina_id')
      .eq('perfil_id', perfilId);

    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (error.code === '42P01' || error.code === 'PGRST205' || msg.includes('perfiles_disciplinas') || msg.includes('could not find')) {
        AppState.perfilDisciplinasDisponible = false;
      }
      return;
    }

    AppState.perfilDisciplinasDisponible = true;
    AppState.perfilDisciplinasIds = new Set((data || []).map(row => row.disciplina_id));
  } catch (err) {
    AppState.perfilDisciplinasDisponible = false;
  }
}

async function sincronizarDisciplinasPerfil(perfilId, idsDeseadosSet) {
  if (!AppState.supabaseClient || !perfilId || !AppState.perfilDisciplinasDisponible) {
    return { ok: false, pendienteMigracion: true };
  }

  const deseados = new Set([...(idsDeseadosSet || [])].map(String));
  const actuales = new Set([...(AppState.perfilDisciplinasIds || [])].map(String));
  const aInsertar = [...deseados].filter(id => !actuales.has(id));
  const aEliminar = [...actuales].filter(id => !deseados.has(id));

  if (aEliminar.length > 0) {
    const { error: errDel } = await AppState.supabaseClient
      .from('perfiles_disciplinas')
      .delete()
      .eq('perfil_id', perfilId)
      .in('disciplina_id', aEliminar);
    if (errDel) return { ok: false, error: errDel };
  }

  if (aInsertar.length > 0) {
    const filas = aInsertar.map(disciplina_id => ({ perfil_id: perfilId, disciplina_id }));
    const { error: errIns } = await AppState.supabaseClient
      .from('perfiles_disciplinas')
      .upsert(filas, { onConflict: 'perfil_id,disciplina_id', ignoreDuplicates: true });
    if (errIns) {
      await cargarDisciplinasPerfil(perfilId);
      return { ok: false, error: errIns };
    }
  }

  await cargarDisciplinasPerfil(perfilId);
  return { ok: true };
}

/**
 * Renderizado de pantallas de Autenticación y Perfil
 */
function renderizarPantallaLogin() {
  limpiarErroresFormulario([
    ['login-email', 'login-email-error'],
    ['login-password', 'login-password-error']
  ]);
  mostrarFeedbackAuth('login-feedback', null, '');

  const banner = document.getElementById('login-return-banner');
  if (banner) {
    if (AppState.pendingReturn && AppState.pendingReturn.actionLabel) {
      banner.textContent = `Inicia sesión para ${AppState.pendingReturn.actionLabel}. Al entrar volverás automáticamente al punto donde estabas.`;
      banner.style.display = 'block';
    } else {
      banner.style.display = 'none';
    }
  }

  // Galería destacada real desde Supabase (Figma 128:625)
  const featuredSection = document.getElementById('login-featured-section');
  const featuredCard = document.getElementById('login-featured-card');
  const destacado = (AppState.espacios || [])[0];
  if (featuredSection && featuredCard && destacado) {
    featuredSection.style.display = 'flex';
    featuredCard.innerHTML = `
      ${renderizarMediaHTML(destacado, true)}
      <div class="auth-featured-card-info">
        <div class="auth-featured-card-name">${escaparHTML(destacado.nombre)}</div>
        <div class="auth-featured-card-meta">${escaparHTML(destacado.ciudad)} · ${escaparHTML(destacado.subtipo || destacado.tipo)}</div>
        <div class="auth-featured-card-desc">Espacios que esperan conocer tu obra.</div>
      </div>
    `;
    const abrirDestacado = () => navegarA(`#ficha?id=${encodeURIComponent(destacado.id)}`);
    featuredCard.onclick = abrirDestacado;
    featuredCard.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrirDestacado();
      }
    };
  } else if (featuredSection) {
    featuredSection.style.display = 'none';
  }
}

function renderizarPantallaRegistro() {
  mostrarFeedbackAuth('registro-feedback', null, '');
  const form = document.getElementById('registro-form');
  const successPanel = document.getElementById('registro-success-panel');
  const footerSwitch = document.getElementById('registro-footer-login');
  if (form) form.style.display = 'flex';
  if (successPanel) successPanel.style.display = 'none';
  if (footerSwitch) footerSwitch.style.display = 'flex';

  actualizarVistaPasoRegistro(AppState.registroStep);
  renderizarCheckboxesDisciplina(
    document.getElementById('registro-disciplinas-list'),
    AppState.registroDisciplinasIds
  );
}

function actualizarVistaPasoRegistro(paso) {
  AppState.registroStep = paso === 2 ? 2 : 1;
  const step1 = document.getElementById('registro-step-1');
  const step2 = document.getElementById('registro-step-2');
  const title = document.getElementById('registro-title');
  const subtitle = document.getElementById('registro-subtitle');
  const footerSwitch = document.getElementById('registro-footer-login');

  if (step1) step1.classList.toggle('active', AppState.registroStep === 1);
  if (step2) step2.classList.toggle('active', AppState.registroStep === 2);
  if (title) {
    title.textContent = AppState.registroStep === 1 ? 'Regístrate' : 'Preferencias';
  }
  if (subtitle) {
    subtitle.textContent = AppState.registroStep === 1
      ? 'Dale un nuevo lugar a tu arte. Crea tu cuenta y descubre oportunidades cerca de ti.'
      : 'Configura tus intereses para recibir recomendaciones relevantes en tu perfil.';
  }
  if (footerSwitch) {
    footerSwitch.style.display = AppState.registroStep === 1 ? 'flex' : 'none';
  }
}

function renderizarPantallaRecuperar() {
  mostrarFeedbackAuth('recuperar-feedback', null, '');
  limpiarErroresFormulario([
    ['recuperar-email', 'recuperar-email-error'],
    ['recuperar-new-password', 'recuperar-new-password-error'],
    ['recuperar-confirm-password', 'recuperar-confirm-password-error']
  ]);

  const title = document.getElementById('recuperar-title');
  const subtitle = document.getElementById('recuperar-subtitle');
  const requestForm = document.getElementById('recuperar-request-form');
  const resetForm = document.getElementById('recuperar-reset-form');
  const donePanel = document.getElementById('recuperar-done-panel');

  if (donePanel) donePanel.style.display = 'none';

  if (AppState.isRecoveryMode) {
    if (title) title.textContent = 'Nueva contraseña';
    if (subtitle) subtitle.textContent = 'Introduce tu nueva contraseña segura para volver a acceder a adArtem.';
    if (requestForm) requestForm.style.display = 'none';
    if (resetForm) resetForm.style.display = 'flex';
  } else {
    if (title) title.textContent = 'Recuperar contraseña';
    if (subtitle) subtitle.textContent = 'Introduce tu correo electrónico y te enviaremos instrucciones para restablecer el acceso.';
    if (requestForm) requestForm.style.display = 'flex';
    if (resetForm) resetForm.style.display = 'none';
  }
}

async function renderizarPantallaPerfil() {
  mostrarFeedbackAuth('perfil-feedback', null, '');
  limpiarErroresFormulario([['perfil-nombre', 'perfil-nombre-error']]);

  if (AppState.user) {
    await cargarPerfilUsuario(AppState.user);
  }
  poblarFormularioPerfil();
  actualizarBotonesCuenta();
}

function poblarFormularioPerfil() {
  if (!AppState.user) return;
  const perfil = AppState.perfil || {};
  const email = perfil.email || AppState.user.email || '';
  const nombre = perfil.nombre_completo || '';
  const ciudad = perfil.ciudad_residencia || '';
  const bio = perfil.biografia || '';

  const avatar = document.getElementById('perfil-avatar-large');
  if (avatar) avatar.textContent = obtenerIniciales(nombre, email);

  const displayName = document.getElementById('perfil-display-name');
  if (displayName) displayName.textContent = nombre || 'Artista en adArtem';

  const displayEmail = document.getElementById('perfil-display-email');
  if (displayEmail) displayEmail.textContent = email;

  const emailBadge = document.getElementById('perfil-email-status-badge');
  if (emailBadge) {
    const confirmado = Boolean(AppState.user.email_confirmed_at);
    emailBadge.textContent = confirmado ? 'Correo verificado' : 'Pendiente de verificar';
    emailBadge.className = `badge ${confirmado ? 'badge-subtle' : 'badge-gold'}`;
  }

  const ciudadBadge = document.getElementById('perfil-ciudad-badge');
  if (ciudadBadge) {
    if (ciudad) {
      ciudadBadge.textContent = ciudad;
      ciudadBadge.style.display = 'inline-flex';
    } else {
      ciudadBadge.style.display = 'none';
    }
  }

  const inputNombre = document.getElementById('perfil-nombre');
  const inputCiudad = document.getElementById('perfil-ciudad');
  const inputBio = document.getElementById('perfil-bio');
  const inputEmail = document.getElementById('perfil-email-readonly');

  if (inputNombre) inputNombre.value = nombre;
  if (inputCiudad) inputCiudad.value = ciudad;
  if (inputBio) inputBio.value = bio;
  if (inputEmail) inputEmail.value = email;

  // Pasar copia independiente para no mutar AppState.perfilDisciplinasIds antes de guardar en Supabase
  renderizarCheckboxesDisciplina(
    document.getElementById('perfil-disciplinas-list'),
    new Set(AppState.perfilDisciplinasIds)
  );

  const notaDisc = document.getElementById('perfil-disciplinas-note');
  if (notaDisc) {
    if (!AppState.perfilDisciplinasDisponible) {
      notaDisc.textContent = 'Nota: ejecuta datos/migracion_fase3_auth.sql en Supabase para guardar tus disciplinas en public.perfiles_disciplinas.';
      notaDisc.style.display = 'block';
    } else {
      notaDisc.textContent = '';
      notaDisc.style.display = 'none';
    }
  }

  renderizarResumenAlertasEnPerfil();
}

function alternarEdicionPerfil(mostrar) {
  const panel = document.getElementById('perfil-edit-section');
  const btn = document.getElementById('perfil-toggle-edit-btn');
  if (!panel || !btn) return;
  const abrir = typeof mostrar === 'boolean' ? mostrar : panel.style.display === 'none';
  panel.style.display = abrir ? 'block' : 'none';
  btn.setAttribute('aria-expanded', String(abrir));
  if (abrir) {
    const inputNombre = document.getElementById('perfil-nombre');
    if (inputNombre) inputNombre.focus();
  }
}

function renderizarCheckboxesDisciplina(contenedor, setSeleccionadas) {
  if (!contenedor) return;
  const catalogo = obtenerCatalogoDisciplinas();
  contenedor.innerHTML = catalogo.map(disc => {
    const activo = setSeleccionadas.has(disc.id);
    return `
      <label class="prefs-checkbox-row">
        <input type="checkbox" class="auth-checkbox" data-disc-id="${escaparHTML(disc.id)}" ${activo ? 'checked' : ''}>
        <span>${escaparHTML(disc.nombre)}</span>
      </label>
    `;
  }).join('');

  contenedor.querySelectorAll('[data-disc-id]').forEach(checkbox => {
    checkbox.addEventListener('change', () => {
      const id = checkbox.getAttribute('data-disc-id');
      if (checkbox.checked) {
        setSeleccionadas.add(id);
      } else {
        setSeleccionadas.delete(id);
      }
    });
  });
}

/**
 * Handlers de formularios Auth y Perfil
 */
function validarPaso1Registro() {
  const nombre = (document.getElementById('registro-nombre').value || '').trim();
  const email = (document.getElementById('registro-email').value || '').trim();
  const password = document.getElementById('registro-password').value || '';
  const confirm = document.getElementById('registro-password-confirm').value || '';
  const terminos = document.getElementById('registro-terminos');

  let valido = true;
  limpiarErroresFormulario([
    ['registro-nombre', 'registro-nombre-error'],
    ['registro-email', 'registro-email-error'],
    ['registro-password', 'registro-password-error'],
    ['registro-password-confirm', 'registro-password-confirm-error'],
    ['registro-terminos', 'registro-terminos-error']
  ]);

  if (!nombre) {
    establecerErrorCampo('registro-nombre', 'registro-nombre-error', 'Introduce tu nombre y apellidos.');
    valido = false;
  }

  if (!email) {
    establecerErrorCampo('registro-email', 'registro-email-error', 'Introduce tu correo electrónico.');
    valido = false;
  } else if (!validarFormatoEmail(email)) {
    establecerErrorCampo('registro-email', 'registro-email-error', 'El formato del correo no es válido.');
    valido = false;
  }

  const errPass = validarFortalezaPassword(password);
  if (!password) {
    establecerErrorCampo('registro-password', 'registro-password-error', 'Crea una contraseña segura.');
    valido = false;
  } else if (errPass) {
    establecerErrorCampo('registro-password', 'registro-password-error', errPass);
    valido = false;
  }

  if (!confirm) {
    establecerErrorCampo('registro-password-confirm', 'registro-password-confirm-error', 'Confirma tu contraseña.');
    valido = false;
  } else if (password !== confirm) {
    establecerErrorCampo('registro-password-confirm', 'registro-password-confirm-error', 'Las contraseñas no coinciden.');
    valido = false;
  }

  if (terminos && !terminos.checked) {
    establecerErrorCampo('registro-terminos', 'registro-terminos-error', 'Debes aceptar los términos de uso y la política de privacidad.');
    valido = false;
  }

  return valido;
}

async function manejarLogin(e) {
  e.preventDefault();
  if (AppState.authBusy.login) return;

  mostrarFeedbackAuth('login-feedback', null, '');
  limpiarErroresFormulario([
    ['login-email', 'login-email-error'],
    ['login-password', 'login-password-error']
  ]);

  const email = (document.getElementById('login-email').value || '').trim();
  const password = document.getElementById('login-password').value || '';

  let valido = true;
  if (!email) {
    establecerErrorCampo('login-email', 'login-email-error', 'Introduce tu correo electrónico.');
    valido = false;
  } else if (!validarFormatoEmail(email)) {
    establecerErrorCampo('login-email', 'login-email-error', 'El formato del correo no es válido.');
    valido = false;
  }
  if (!password) {
    establecerErrorCampo('login-password', 'login-password-error', 'Introduce tu contraseña.');
    valido = false;
  }
  if (!valido) return;

  if (!AppState.supabaseClient) {
    mostrarFeedbackAuth('login-feedback', 'error', 'No se pudo inicializar la conexión con Supabase Auth.');
    return;
  }

  AppState.authBusy.login = true;
  establecerCargaBoton('login-submit-btn', true, 'Entrando...', 'Iniciar sesión');

  try {
    const { data, error } = await AppState.supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      mostrarFeedbackAuth('login-feedback', 'error', traducirErrorAuth(error));
      return;
    }

    if (data && data.session) {
      AppState.session = data.session;
      AppState.user = data.session.user;
      await cargarPerfilUsuario(AppState.user);
      actualizarBotonesCuenta();
      const inputPass = document.getElementById('login-password');
      if (inputPass) inputPass.value = '';
      await completarRetornoAutenticacion();
    }
  } catch (err) {
    mostrarFeedbackAuth('login-feedback', 'error', 'Error de conexión. Inténtalo de nuevo.');
  } finally {
    AppState.authBusy.login = false;
    establecerCargaBoton('login-submit-btn', false, 'Entrando...', 'Iniciar sesión');
  }
}

async function manejarRegistro(e) {
  e.preventDefault();
  if (AppState.authBusy.registro) return;

  mostrarFeedbackAuth('registro-feedback', null, '');

  if (AppState.registroStep === 1) {
    if (validarPaso1Registro()) {
      actualizarVistaPasoRegistro(2);
    }
    return;
  }

  // Revalidar paso 1 en silencio por si se alteró
  if (!validarPaso1Registro()) {
    actualizarVistaPasoRegistro(1);
    return;
  }

  limpiarErroresFormulario([
    ['registro-ciudad', 'registro-ciudad-error']
  ]);

  const email = (document.getElementById('registro-email').value || '').trim();
  const password = document.getElementById('registro-password').value || '';
  const nombre = (document.getElementById('registro-nombre').value || '').trim();
  const ciudad = (document.getElementById('registro-ciudad').value || '').trim();
  const bio = (document.getElementById('registro-bio').value || '').trim();

  if (!ciudad) {
    establecerErrorCampo('registro-ciudad', 'registro-ciudad-error', 'Indica tu ciudad o ubicación.');
    return;
  }

  if (!AppState.supabaseClient) {
    mostrarFeedbackAuth('registro-feedback', 'error', 'No se pudo inicializar la conexión con Supabase Auth.');
    return;
  }

  AppState.authBusy.registro = true;
  establecerCargaBoton('registro-submit-btn', true, 'Creando cuenta...', 'Aceptar preferencias');

  try {
    const emailRedirectTo = `${window.location.origin}/#perfil`;
    const { data, error } = await AppState.supabaseClient.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo,
        data: {
          nombre_completo: nombre,
          ciudad_residencia: ciudad,
          biografia: bio
        }
      }
    });

    if (error) {
      mostrarFeedbackAuth('registro-feedback', 'error', traducirErrorAuth(error));
      return;
    }

    // Caso A: sesión creada inmediatamente (si mailer_autoconfirm estuviera activo)
    if (data && data.session) {
      AppState.session = data.session;
      AppState.user = data.session.user;
      await cargarPerfilUsuario(AppState.user);
      if (AppState.registroDisciplinasIds.size > 0 && AppState.perfilDisciplinasDisponible) {
        await sincronizarDisciplinasPerfil(AppState.user.id, AppState.registroDisciplinasIds);
      }
      actualizarBotonesCuenta();
      limpiarFormularioRegistro();
      await completarRetornoAutenticacion();
      return;
    }

    // Caso B: confirmación de correo requerida (o correo ya existente sin enumeración)
    const form = document.getElementById('registro-form');
    const successPanel = document.getElementById('registro-success-panel');
    const footerSwitch = document.getElementById('registro-footer-login');
    const successTitle = document.getElementById('registro-success-title');
    const successText = document.getElementById('registro-success-text');

    if (form) form.style.display = 'none';
    if (footerSwitch) footerSwitch.style.display = 'none';
    if (successPanel) successPanel.style.display = 'flex';
    if (successTitle) successTitle.textContent = 'Revisa tu correo electrónico';
    if (successText) {
      successText.textContent = `Si ${email} no estaba registrado previamente, hemos enviado un enlace de confirmación. Ábrelo para activar tu cuenta y volver a iniciar sesión.`;
    }
    limpiarFormularioRegistro();
  } catch (err) {
    mostrarFeedbackAuth('registro-feedback', 'error', 'Error de conexión al crear la cuenta. Inténtalo de nuevo.');
  } finally {
    AppState.authBusy.registro = false;
    establecerCargaBoton('registro-submit-btn', false, 'Creando cuenta...', 'Aceptar preferencias');
  }
}

function limpiarFormularioRegistro() {
  const form = document.getElementById('registro-form');
  if (form) form.reset();
  AppState.registroStep = 1;
  AppState.registroDisciplinasIds = new Set();
}

async function manejarSolicitudRecuperacion(e) {
  e.preventDefault();
  if (AppState.authBusy.recuperarRequest) return;

  mostrarFeedbackAuth('recuperar-feedback', null, '');
  limpiarErroresFormulario([['recuperar-email', 'recuperar-email-error']]);

  const email = (document.getElementById('recuperar-email').value || '').trim();
  if (!email) {
    establecerErrorCampo('recuperar-email', 'recuperar-email-error', 'Introduce tu correo electrónico.');
    return;
  }
  if (!validarFormatoEmail(email)) {
    establecerErrorCampo('recuperar-email', 'recuperar-email-error', 'El formato del correo no es válido.');
    return;
  }

  if (!AppState.supabaseClient) {
    mostrarFeedbackAuth('recuperar-feedback', 'error', 'No se pudo inicializar la conexión con Supabase Auth.');
    return;
  }

  AppState.authBusy.recuperarRequest = true;
  establecerCargaBoton('recuperar-request-btn', true, 'Enviando...', 'Enviar instrucciones');

  try {
    const redirectTo = `${window.location.origin}/#recuperar`;
    const { error } = await AppState.supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (msg.includes('rate limit') || msg.includes('too many requests')) {
        mostrarFeedbackAuth('recuperar-feedback', 'error', traducirErrorAuth(error));
        return;
      }
      if (msg.includes('network') || msg.includes('failed to fetch')) {
        mostrarFeedbackAuth('recuperar-feedback', 'error', traducirErrorAuth(error));
        return;
      }
    }

    // Respuesta neutra para no revelar si el correo existe en el sistema
    mostrarFeedbackAuth(
      'recuperar-feedback',
      'success',
      'Si existe una cuenta asociada a ese correo, recibirás instrucciones para restablecer tu contraseña. Revisa también tu carpeta de spam.'
    );
  } catch (err) {
    mostrarFeedbackAuth('recuperar-feedback', 'error', 'Error de conexión. Inténtalo de nuevo.');
  } finally {
    AppState.authBusy.recuperarRequest = false;
    establecerCargaBoton('recuperar-request-btn', false, 'Enviando...', 'Enviar instrucciones');
  }
}

async function manejarCambioPassword(e) {
  e.preventDefault();
  if (AppState.authBusy.recuperarReset) return;

  mostrarFeedbackAuth('recuperar-feedback', null, '');
  limpiarErroresFormulario([
    ['recuperar-new-password', 'recuperar-new-password-error'],
    ['recuperar-confirm-password', 'recuperar-confirm-password-error']
  ]);

  const newPassword = document.getElementById('recuperar-new-password').value || '';
  const confirmPassword = document.getElementById('recuperar-confirm-password').value || '';

  let valido = true;
  const errPass = validarFortalezaPassword(newPassword);
  if (!newPassword) {
    establecerErrorCampo('recuperar-new-password', 'recuperar-new-password-error', 'Introduce tu nueva contraseña.');
    valido = false;
  } else if (errPass) {
    establecerErrorCampo('recuperar-new-password', 'recuperar-new-password-error', errPass);
    valido = false;
  }

  if (!confirmPassword) {
    establecerErrorCampo('recuperar-confirm-password', 'recuperar-confirm-password-error', 'Confirma tu nueva contraseña.');
    valido = false;
  } else if (newPassword !== confirmPassword) {
    establecerErrorCampo('recuperar-confirm-password', 'recuperar-confirm-password-error', 'Las contraseñas no coinciden.');
    valido = false;
  }
  if (!valido) return;

  if (!AppState.supabaseClient) {
    mostrarFeedbackAuth('recuperar-feedback', 'error', 'No se pudo inicializar la conexión con Supabase Auth.');
    return;
  }

  AppState.authBusy.recuperarReset = true;
  establecerCargaBoton('recuperar-reset-btn', true, 'Guardando...', 'Guardar nueva contraseña');

  try {
    const { error } = await AppState.supabaseClient.auth.updateUser({ password: newPassword });
    if (error) {
      mostrarFeedbackAuth('recuperar-feedback', 'error', traducirErrorAuth(error));
      return;
    }

    AppState.isRecoveryMode = false;
    await AppState.supabaseClient.auth.signOut();
    AppState.session = null;
    AppState.user = null;
    AppState.perfil = null;
    actualizarBotonesCuenta();

    const resetForm = document.getElementById('recuperar-reset-form');
    const donePanel = document.getElementById('recuperar-done-panel');
    if (resetForm) {
      resetForm.reset();
      resetForm.style.display = 'none';
    }
    if (donePanel) donePanel.style.display = 'flex';
  } catch (err) {
    mostrarFeedbackAuth('recuperar-feedback', 'error', 'Error de conexión al actualizar la contraseña.');
  } finally {
    AppState.authBusy.recuperarReset = false;
    establecerCargaBoton('recuperar-reset-btn', false, 'Guardando...', 'Guardar nueva contraseña');
  }
}

async function manejarGuardarPerfil(e) {
  e.preventDefault();
  if (AppState.authBusy.perfil || !AppState.user) return;

  mostrarFeedbackAuth('perfil-feedback', null, '');
  limpiarErroresFormulario([['perfil-nombre', 'perfil-nombre-error']]);

  const nombre = (document.getElementById('perfil-nombre').value || '').trim();
  const ciudad = (document.getElementById('perfil-ciudad').value || '').trim();
  const bio = (document.getElementById('perfil-bio').value || '').trim();

  if (!nombre) {
    establecerErrorCampo('perfil-nombre', 'perfil-nombre-error', 'El nombre completo es obligatorio.');
    return;
  }

  AppState.authBusy.perfil = true;
  establecerCargaBoton('perfil-save-btn', true, 'Guardando...', 'Guardar cambios');

  try {
    const emailSeguro = (AppState.user.email || '').trim() || (AppState.perfil && AppState.perfil.email) || `${AppState.user.id}@adartem.local`;
    const { data, error } = await AppState.supabaseClient
      .from('perfiles')
      .upsert(
        {
          id: AppState.user.id,
          email: emailSeguro,
          nombre_completo: nombre,
          ciudad_residencia: ciudad || null,
          biografia: bio || null
        },
        { onConflict: 'id' }
      )
      .select('id, email, nombre_completo, ciudad_residencia, biografia, created_at')
      .single();

    if (error) {
      mostrarFeedbackAuth('perfil-feedback', 'error', 'No se pudieron guardar los cambios en tu perfil. Comprueba los permisos RLS en Supabase.');
      return;
    }

    AppState.perfil = data;
    let avisoDisciplinas = '';
    const checkboxesPerfil = document.querySelectorAll('#perfil-disciplinas-list input[data-disc-id]:checked');
    const idsDisciplinasSeleccionadas = new Set(
      [...checkboxesPerfil]
        .map(cb => cb.getAttribute('data-disc-id'))
        .filter(Boolean)
    );
    if (AppState.perfilDisciplinasDisponible) {
      const resDisc = await sincronizarDisciplinasPerfil(AppState.user.id, idsDisciplinasSeleccionadas);
      if (!resDisc.ok && !resDisc.pendienteMigracion) {
        avisoDisciplinas = ' (no se pudieron sincronizar las disciplinas).';
      }
    } else {
      avisoDisciplinas = ' (las disciplinas requieren ejecutar migracion_fase3_auth.sql).';
    }

    poblarFormularioPerfil();
    actualizarBotonesCuenta();
    alternarEdicionPerfil(false);
    mostrarFeedbackAuth('perfil-feedback', 'success', `Cambios guardados correctamente en tu perfil${avisoDisciplinas}`);
    mostrarToast('Perfil actualizado en Supabase');
  } catch (err) {
    mostrarFeedbackAuth('perfil-feedback', 'error', 'Error de conexión al guardar tu perfil.');
  } finally {
    AppState.authBusy.perfil = false;
    establecerCargaBoton('perfil-save-btn', false, 'Guardando...', 'Guardar cambios');
  }
}

async function manejarCerrarSesion() {
  if (AppState.authBusy.logout) return;
  AppState.authBusy.logout = true;
  establecerCargaBoton('perfil-logout-btn', true, 'Cerrando sesión...', 'Cerrar sesión');

  try {
    if (AppState.supabaseClient) {
      await AppState.supabaseClient.auth.signOut();
    }
    AppState.session = null;
    AppState.user = null;
    AppState.perfil = null;
    AppState.perfilDisciplinasIds = new Set();
    AppState.isRecoveryMode = false;
    limpiarEstadoGuardados();
    limpiarEstadoAlertas();
    limpiarRetornoPendiente();
    actualizarBotonesCuenta();
    sincronizarBotonesGuardado();
    actualizarBadgesAlertas();
    mostrarToast('Sesión cerrada correctamente');
    navegarA('#inicio');
  } catch (err) {
    mostrarToast('No se pudo cerrar la sesión. Inténtalo de nuevo.');
  } finally {
    AppState.authBusy.logout = false;
    establecerCargaBoton('perfil-logout-btn', false, 'Cerrando sesión...', 'Cerrar sesión');
  }
}

/**
 * Enlace de eventos de todas las pantallas de Autenticación y Perfil
 */
function configurarEventosAuth() {
  // Botones de cuenta en cabeceras públicas
  document.querySelectorAll('[data-account-trigger]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (AppState.user) {
        navegarA('#perfil');
      } else {
        requerirAutenticacion({
          hash: '#perfil',
          actionType: 'perfil',
          actionLabel: 'acceder a tu perfil personal'
        });
      }
    });
  });

  // Botones Mostrar / Ocultar contraseña (iconos ojo Figma)
  document.querySelectorAll('[data-toggle-password]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      const esPassword = input.type === 'password';
      input.type = esPassword ? 'text' : 'password';
      const iconEyeOff = btn.querySelector('.icon-eye-off');
      const iconEye = btn.querySelector('.icon-eye');
      if (iconEyeOff) iconEyeOff.style.display = esPassword ? 'none' : 'block';
      if (iconEye) iconEye.style.display = esPassword ? 'block' : 'none';
      btn.setAttribute('aria-pressed', String(esPassword));
      btn.setAttribute('aria-label', esPassword ? 'Ocultar contraseña' : 'Mostrar contraseña');
    });
  });

  // Navegación Login
  const loginBackBtn = document.getElementById('login-back-btn');
  if (loginBackBtn) {
    loginBackBtn.addEventListener('click', () => {
      navegarA(AppState.ultimoHashPublico || '#inicio');
    });
  }
  const loginToRegistroBtn = document.getElementById('login-to-registro-btn');
  if (loginToRegistroBtn) {
    loginToRegistroBtn.addEventListener('click', (e) => {
      e.preventDefault();
      navegarA('#registro');
    });
  }
  const loginForm = document.getElementById('login-form');
  if (loginForm) loginForm.addEventListener('submit', manejarLogin);

  // Navegación Registro (2 pasos conservando datos)
  const registroBackBtn = document.getElementById('registro-back-btn');
  if (registroBackBtn) {
    registroBackBtn.addEventListener('click', () => {
      if (AppState.registroStep === 2) {
        actualizarVistaPasoRegistro(1);
      } else {
        navegarA('#login');
      }
    });
  }
  const registroNextBtn = document.getElementById('registro-next-btn');
  if (registroNextBtn) {
    registroNextBtn.addEventListener('click', () => {
      mostrarFeedbackAuth('registro-feedback', null, '');
      if (validarPaso1Registro()) {
        actualizarVistaPasoRegistro(2);
      }
    });
  }
  const registroPrevBtn = document.getElementById('registro-prev-btn');
  if (registroPrevBtn) {
    registroPrevBtn.addEventListener('click', () => {
      mostrarFeedbackAuth('registro-feedback', null, '');
      actualizarVistaPasoRegistro(1);
    });
  }
  const registroSuccessLoginBtn = document.getElementById('registro-success-login-btn');
  if (registroSuccessLoginBtn) {
    registroSuccessLoginBtn.addEventListener('click', () => navegarA('#login'));
  }
  const registroForm = document.getElementById('registro-form');
  if (registroForm) registroForm.addEventListener('submit', manejarRegistro);

  // Navegación Recuperación de contraseña
  const recuperarBackBtn = document.getElementById('recuperar-back-btn');
  if (recuperarBackBtn) {
    recuperarBackBtn.addEventListener('click', () => {
      AppState.isRecoveryMode = false;
      navegarA('#login');
    });
  }
  const recuperarRequestForm = document.getElementById('recuperar-request-form');
  if (recuperarRequestForm) recuperarRequestForm.addEventListener('submit', manejarSolicitudRecuperacion);
  const recuperarResetForm = document.getElementById('recuperar-reset-form');
  if (recuperarResetForm) recuperarResetForm.addEventListener('submit', manejarCambioPassword);
  const recuperarGoLoginBtn = document.getElementById('recuperar-go-login-btn');
  if (recuperarGoLoginBtn) {
    recuperarGoLoginBtn.addEventListener('click', () => {
      AppState.isRecoveryMode = false;
      navegarA('#login');
    });
  }

  // Navegación y acciones Perfil (Figma 147:811)
  const perfilBackBtn = document.getElementById('perfil-back-btn');
  if (perfilBackBtn) {
    perfilBackBtn.addEventListener('click', () => {
      navegarA('#inicio');
    });
  }
  const perfilToggleEditBtn = document.getElementById('perfil-toggle-edit-btn');
  if (perfilToggleEditBtn) {
    perfilToggleEditBtn.addEventListener('click', () => alternarEdicionPerfil());
  }
  const perfilCancelEditBtn = document.getElementById('perfil-cancel-edit-btn');
  if (perfilCancelEditBtn) {
    perfilCancelEditBtn.addEventListener('click', () => {
      poblarFormularioPerfil();
      alternarEdicionPerfil(false);
    });
  }
  const perfilForm = document.getElementById('perfil-form');
  if (perfilForm) perfilForm.addEventListener('submit', manejarGuardarPerfil);
  const perfilLogoutBtn = document.getElementById('perfil-logout-btn');
  if (perfilLogoutBtn) perfilLogoutBtn.addEventListener('click', manejarCerrarSesion);
}


// ==============================================================================
// FASE 4: Guardados y Favoritos Persistentes (Supabase public.guardados)
// ==============================================================================

function limpiarEstadoGuardados() {
  AppState.guardados = [];
  AppState.guardadosEspacioIds = new Set();
  AppState.guardadosConvocatoriaKeys = new Set();
  AppState.guardadosCargando = false;
  AppState.guardadosError = '';
  AppState.guardadosCargados = false;
  AppState.guardandoKeys = new Set();
}

function claveConvocatoriaGuardada(espacioUuid, convocatoriaId) {
  return `${String(espacioUuid || '')}::${String(convocatoriaId || '')}`;
}

function indexarGuardados(filas) {
  AppState.guardados = Array.isArray(filas) ? filas : [];
  AppState.guardadosEspacioIds = new Set();
  AppState.guardadosConvocatoriaKeys = new Set();

  AppState.guardados.forEach(fila => {
    if (!fila || !fila.espacio_id) return;
    const tipo = fila.tipo_oportunidad || 'espacio';
    if (tipo === 'convocatoria') {
      AppState.guardadosConvocatoriaKeys.add(
        claveConvocatoriaGuardada(fila.espacio_id, fila.convocatoria_id)
      );
    } else {
      AppState.guardadosEspacioIds.add(String(fila.espacio_id));
    }
  });
}

function obtenerEspacioPorUuid(uuid) {
  if (!uuid) return null;
  const lista = deduplicarEspacios([...(AppState.espaciosResultados || []), ...(AppState.espacios || [])]);
  return lista.find(e => e.uuid === uuid || e.id === uuid || e.slug === uuid) || null;
}

function estaEspacioGuardado(espacio) {
  if (!AppState.user || !espacio) return false;
  const uuid = espacio.uuid || espacio.id;
  return Boolean(uuid && AppState.guardadosEspacioIds.has(String(uuid)));
}

function estaConvocatoriaGuardada(espacio) {
  if (!AppState.user || !espacio || !espacio.convocatoria) return false;
  const uuid = espacio.uuid || espacio.id;
  const convId = espacio.convocatoria.id || null;
  return Boolean(uuid && AppState.guardadosConvocatoriaKeys.has(claveConvocatoriaGuardada(uuid, convId)));
}

function clasificarGuardado(fila) {
  const tipo = fila.tipo_oportunidad || 'espacio';
  if (tipo === 'convocatoria') return 'convocatorias';
  const espacio = obtenerEspacioPorUuid(fila.espacio_id);
  if (espacio && esGaleriaEspacio(espacio)) return 'galerias';
  return 'espacios-culturales';
}

function contarGuardadosPorCategoria() {
  const conteos = { todos: 0, galerias: 0, convocatorias: 0, 'espacios-culturales': 0 };
  if (!AppState.user) return conteos;

  (AppState.guardados || []).forEach(fila => {
    const cat = clasificarGuardado(fila);
    conteos.todos++;
    conteos[cat] = (conteos[cat] || 0) + 1;
  });
  return conteos;
}

/**
 * Carga real de los guardados del usuario autenticado desde public.guardados
 */
async function cargarGuardadosUsuario(forzar = false) {
  if (!AppState.supabaseClient || !AppState.user) {
    limpiarEstadoGuardados();
    return;
  }
  if (AppState.guardadosCargando && !forzar) return;

  AppState.guardadosCargando = true;
  AppState.guardadosError = '';

  try {
    let resultado = await AppState.supabaseClient
      .from('guardados')
      .select('id, usuario_id, espacio_id, tipo_oportunidad, convocatoria_id, created_at')
      .eq('usuario_id', AppState.user.id)
      .order('created_at', { ascending: false });

    // Compatibilidad automática si public.guardados aún tiene el esquema base de 4 columnas
    if (resultado.error) {
      const msg = String(resultado.error.message || '').toLowerCase();
      if (
        resultado.error.code === '42703' ||
        resultado.error.code === 'PGRST204' ||
        msg.includes('tipo_oportunidad') ||
        msg.includes('convocatoria_id')
      ) {
        AppState.guardadosEsquemaExtendido = false;
        resultado = await AppState.supabaseClient
          .from('guardados')
          .select('id, usuario_id, espacio_id, created_at')
          .eq('usuario_id', AppState.user.id)
          .order('created_at', { ascending: false });
      }
    } else {
      AppState.guardadosEsquemaExtendido = true;
    }

    if (resultado.error) {
      console.warn('[adArtem Guardados] Error al leer public.guardados:', resultado.error.code || resultado.error.message);
      AppState.guardadosError = 'No se pudieron cargar tus oportunidades guardadas. Comprueba tu conexión o las políticas RLS de public.guardados.';
      AppState.guardadosCargados = false;
      return;
    }

    const normalizados = (resultado.data || []).map(fila => ({
      id: fila.id,
      usuario_id: fila.usuario_id,
      espacio_id: fila.espacio_id,
      tipo_oportunidad: fila.tipo_oportunidad || 'espacio',
      convocatoria_id: fila.convocatoria_id || null,
      created_at: fila.created_at || null
    }));

    indexarGuardados(normalizados);
    AppState.guardadosCargados = true;
  } catch (err) {
    console.warn('[adArtem Guardados] Error de red al consultar public.guardados.');
    AppState.guardadosError = 'Error de conexión al consultar tus guardados. Inténtalo de nuevo.';
    AppState.guardadosCargados = false;
  } finally {
    AppState.guardadosCargando = false;
    actualizarBadgesGuardados();
  }
}

/**
 * Inserta un guardado en public.guardados evitando duplicados
 */
async function guardarOportunidadSupabase({ espacio, tipoOportunidad = 'espacio', convocatoriaId = null, silencioso = false }) {
  if (!AppState.supabaseClient || !AppState.user) {
    return { ok: false, requiereAuth: true };
  }
  if (!espacio || !espacio.uuid) {
    return { ok: false, errorMsg: 'No se pudo identificar esta oportunidad en Supabase.' };
  }

  const esConv = tipoOportunidad === 'convocatoria';
  if (esConv && !AppState.guardadosEsquemaExtendido) {
    const aviso = 'Para guardar convocatorias por separado ejecuta datos/migracion_fase4_guardados.sql en Supabase.';
    if (!silencioso) mostrarToast(aviso);
    return { ok: false, pendienteMigracion: true, errorMsg: aviso };
  }

  // Prevención local de duplicados
  if (esConv && AppState.guardadosConvocatoriaKeys.has(claveConvocatoriaGuardada(espacio.uuid, convocatoriaId))) {
    return { ok: true, duplicado: true };
  }
  if (!esConv && AppState.guardadosEspacioIds.has(String(espacio.uuid))) {
    return { ok: true, duplicado: true };
  }

  const payload = AppState.guardadosEsquemaExtendido
    ? {
        usuario_id: AppState.user.id,
        espacio_id: espacio.uuid,
        tipo_oportunidad: esConv ? 'convocatoria' : 'espacio',
        convocatoria_id: esConv ? (convocatoriaId || null) : null
      }
    : {
        usuario_id: AppState.user.id,
        espacio_id: espacio.uuid
      };

  const selectCols = AppState.guardadosEsquemaExtendido
    ? 'id, usuario_id, espacio_id, tipo_oportunidad, convocatoria_id, created_at'
    : 'id, usuario_id, espacio_id, created_at';

  try {
    const { data, error } = await AppState.supabaseClient
      .from('guardados')
      .insert(payload)
      .select(selectCols)
      .single();

    if (error) {
      // Código Postgres 23505: restricción UNIQUE (ya estaba guardado)
      if (error.code === '23505') {
        await cargarGuardadosUsuario(true);
        return { ok: true, duplicado: true };
      }
      const msg = String(error.message || '').toLowerCase();
      if (error.code === '23503' || msg.includes('foreign key')) {
        return { ok: false, errorMsg: 'La oportunidad seleccionada ya no está disponible en la base de datos.' };
      }
      console.warn('[adArtem Guardados] Error al insertar en public.guardados:', error.code || error.message);
      return { ok: false, errorMsg: 'No se pudo guardar en Supabase. Revisa tu sesión o las políticas RLS.' };
    }

    const filaNueva = {
      id: data.id,
      usuario_id: data.usuario_id,
      espacio_id: data.espacio_id,
      tipo_oportunidad: data.tipo_oportunidad || 'espacio',
      convocatoria_id: data.convocatoria_id || null,
      created_at: data.created_at || new Date().toISOString()
    };

    AppState.guardados.unshift(filaNueva);
    indexarGuardados(AppState.guardados);
    if (!silencioso) {
      mostrarToast(esConv ? 'Convocatoria guardada en tu cuenta' : `«${espacio.nombre}» guardado en tu cuenta`);
    }
    return { ok: true, row: filaNueva };
  } catch (err) {
    return { ok: false, errorMsg: 'Error de conexión al guardar la oportunidad.' };
  }
}

/**
 * Elimina un guardado en public.guardados (solo del usuario autenticado)
 */
async function eliminarGuardadoSupabase({ espacio, tipoOportunidad = 'espacio', convocatoriaId = null, guardadoRowId = null, silencioso = false }) {
  if (!AppState.supabaseClient || !AppState.user) {
    return { ok: false, requiereAuth: true };
  }

  try {
    let query = AppState.supabaseClient
      .from('guardados')
      .delete()
      .eq('usuario_id', AppState.user.id);

    if (guardadoRowId) {
      query = query.eq('id', guardadoRowId);
    } else if (espacio && espacio.uuid) {
      query = query.eq('espacio_id', espacio.uuid);
      if (AppState.guardadosEsquemaExtendido) {
        query = query.eq('tipo_oportunidad', tipoOportunidad);
        if (tipoOportunidad === 'convocatoria') {
          query = convocatoriaId
            ? query.eq('convocatoria_id', convocatoriaId)
            : query.is('convocatoria_id', null);
        }
      }
    } else {
      return { ok: false, errorMsg: 'No se encontró el guardado a eliminar.' };
    }

    const { error } = await query;
    if (error) {
      console.warn('[adArtem Guardados] Error al eliminar de public.guardados:', error.code || error.message);
      return { ok: false, errorMsg: 'No se pudo eliminar el guardado. Inténtalo de nuevo.' };
    }

    AppState.guardados = AppState.guardados.filter(fila => {
      if (guardadoRowId) return fila.id !== guardadoRowId;
      if (espacio && espacio.uuid) {
        if (String(fila.espacio_id) !== String(espacio.uuid)) return true;
        const tipoFila = fila.tipo_oportunidad || 'espacio';
        if (tipoFila !== tipoOportunidad) return true;
        if (tipoOportunidad === 'convocatoria') {
          return String(fila.convocatoria_id || '') !== String(convocatoriaId || '');
        }
        return false;
      }
      return true;
    });

    indexarGuardados(AppState.guardados);
    if (!silencioso) {
      mostrarToast(tipoOportunidad === 'convocatoria' ? 'Convocatoria eliminada de Guardados' : 'Eliminado de tus guardados');
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, errorMsg: 'Error de conexión al eliminar el guardado.' };
  }
}

function marcarErrorTemporalBoton(btn) {
  if (!btn) return;
  btn.classList.add('is-save-error');
  setTimeout(() => btn.classList.remove('is-save-error'), 1800);
}

/**
 * Conmuta el guardado de una galería o espacio cultural (con estado de carga y sincronización global)
 */
async function toggleGuardadoEspacio(idEspacio, triggerEl = null) {
  const espacio = obtenerEspacioPorId(idEspacio);
  if (!espacio) return false;

  if (!AppState.user) {
    const destino = AppState.currentScreen === 'ficha'
      ? `#ficha?id=${encodeURIComponent(espacio.id)}`
      : (AppState.currentScreen === 'resultados' ? construirHashResultados() : '#inicio');
    requerirAutenticacion({
      hash: destino,
      actionType: 'guardar',
      actionLabel: `guardar «${espacio.nombre}»`,
      spaceId: espacio.id,
      spaceUuid: espacio.uuid,
      tipoOportunidad: 'espacio'
    });
    return false;
  }

  const keyOp = `espacio:${espacio.uuid || espacio.id}`;
  if (AppState.guardandoKeys.has(keyOp)) return false;

  const estabaGuardado = estaEspacioGuardado(espacio);
  AppState.guardandoKeys.add(keyOp);
  if (triggerEl) {
    triggerEl.classList.add('is-saving');
    triggerEl.disabled = true;
  }

  try {
    const res = estabaGuardado
      ? await eliminarGuardadoSupabase({ espacio, tipoOportunidad: 'espacio' })
      : await guardarOportunidadSupabase({ espacio, tipoOportunidad: 'espacio' });

    if (!res.ok) {
      mostrarToast(res.errorMsg || 'Error al actualizar el guardado.');
      marcarErrorTemporalBoton(triggerEl);
      return false;
    }

    sincronizarBotonesGuardado();
    if (AppState.currentScreen === 'guardados') {
      renderizarListaGuardados();
    }
    return true;
  } finally {
    AppState.guardandoKeys.delete(keyOp);
    if (triggerEl) {
      triggerEl.classList.remove('is-saving');
      triggerEl.disabled = false;
    }
  }
}

/**
 * Conmuta el guardado de una convocatoria asociada a un espacio
 */
async function toggleGuardadoConvocatoria(idEspacio, triggerEl = null) {
  const espacio = obtenerEspacioPorId(idEspacio);
  if (!espacio || !espacio.convocatoria) return false;

  const convId = espacio.convocatoria.id || null;
  if (!AppState.user) {
    const destino = AppState.currentScreen === 'ficha'
      ? `#ficha?id=${encodeURIComponent(espacio.id)}`
      : (AppState.currentScreen === 'resultados' ? construirHashResultados() : '#inicio');
    requerirAutenticacion({
      hash: destino,
      actionType: 'guardar_convocatoria',
      actionLabel: `guardar la convocatoria «${espacio.convocatoria.titulo}»`,
      spaceId: espacio.id,
      spaceUuid: espacio.uuid,
      tipoOportunidad: 'convocatoria',
      convocatoriaId: convId
    });
    return false;
  }

  const keyOp = `conv:${espacio.uuid || espacio.id}:${convId || ''}`;
  if (AppState.guardandoKeys.has(keyOp)) return false;

  const estabaGuardada = estaConvocatoriaGuardada(espacio);
  AppState.guardandoKeys.add(keyOp);
  if (triggerEl) {
    triggerEl.classList.add('is-saving');
    triggerEl.disabled = true;
  }

  try {
    const res = estabaGuardada
      ? await eliminarGuardadoSupabase({ espacio, tipoOportunidad: 'convocatoria', convocatoriaId: convId })
      : await guardarOportunidadSupabase({ espacio, tipoOportunidad: 'convocatoria', convocatoriaId: convId });

    if (!res.ok) {
      mostrarToast(res.errorMsg || 'Error al actualizar la convocatoria.');
      marcarErrorTemporalBoton(triggerEl);
      return false;
    }

    sincronizarBotonesGuardado();
    if (AppState.currentScreen === 'guardados') {
      renderizarListaGuardados();
    }
    return true;
  } finally {
    AppState.guardandoKeys.delete(keyOp);
    if (triggerEl) {
      triggerEl.classList.remove('is-saving');
      triggerEl.disabled = false;
    }
  }
}

/**
 * Sincroniza el estado visual de TODOS los botones de guardado y contadores
 */
function actualizarBadgesGuardados() {
  const conteos = contarGuardadosPorCategoria();

  document.querySelectorAll('[data-guardados-badge]').forEach(el => {
    if (AppState.user && conteos.todos > 0) {
      el.textContent = conteos.todos > 99 ? '99+' : String(conteos.todos);
      el.style.display = 'inline-block';
    } else {
      el.textContent = '';
      el.style.display = 'none';
    }
  });

  const totalEl = document.getElementById('perfil-guardados-total');
  const cTodos = document.getElementById('perfil-count-todos');
  const cGal = document.getElementById('perfil-count-galerias');
  const cConv = document.getElementById('perfil-count-convocatorias');
  const cEsp = document.getElementById('perfil-count-espacios');
  if (totalEl) totalEl.textContent = String(conteos.todos);
  if (cTodos) cTodos.textContent = `${conteos.todos} ${conteos.todos === 1 ? 'oportunidad' : 'oportunidades'}`;
  if (cGal) cGal.textContent = `${conteos.galerias} ${conteos.galerias === 1 ? 'galería' : 'galerías'}`;
  if (cConv) cConv.textContent = `${conteos.convocatorias} ${conteos.convocatorias === 1 ? 'convocatoria' : 'convocatorias'}`;
  if (cEsp) cEsp.textContent = `${conteos['espacios-culturales']} ${conteos['espacios-culturales'] === 1 ? 'espacio' : 'espacios'}`;
  actualizarAccesosDirectosInicio();
}

function sincronizarBotonesGuardado() {
  // Tarjetas de Inicio y Resultados
  document.querySelectorAll('[data-save-espacio-btn]').forEach(btn => {
    const id = btn.getAttribute('data-save-espacio-btn');
    const esp = obtenerEspacioPorId(id);
    const saved = esp ? estaEspacioGuardado(esp) : false;
    btn.classList.toggle('saved', saved);
    btn.setAttribute('aria-pressed', String(saved));
    btn.setAttribute('aria-label', saved ? 'Eliminar de guardados' : 'Guardar oportunidad');
    const icon = btn.querySelector('svg');
    if (icon) icon.setAttribute('fill', saved ? 'currentColor' : 'none');
  });

  // Botones de guardar convocatoria en pestaña Convocatorias
  document.querySelectorAll('[data-save-conv-espacio-id]').forEach(btn => {
    const id = btn.getAttribute('data-save-conv-espacio-id');
    const esp = obtenerEspacioPorId(id);
    const saved = esp ? estaConvocatoriaGuardada(esp) : false;
    btn.classList.toggle('saved', saved);
    btn.setAttribute('aria-pressed', String(saved));
    btn.setAttribute('aria-label', saved ? 'Eliminar convocatoria guardada' : 'Guardar convocatoria');
    const icon = btn.querySelector('svg');
    if (icon) icon.setAttribute('fill', saved ? 'currentColor' : 'none');
  });

  // Si estamos viendo la ficha actual, sincronizar todos sus botones
  if (AppState.selectedSpaceId) {
    const espFicha = obtenerEspacioPorId(AppState.selectedSpaceId);
    if (espFicha) {
      const saved = estaEspacioGuardado(espFicha);
      const convSaved = estaConvocatoriaGuardada(espFicha);

      const floatBtn = document.getElementById('ficha-bookmark-float-btn');
      if (floatBtn) {
        floatBtn.classList.toggle('saved', saved);
        floatBtn.setAttribute('aria-pressed', String(saved));
        const icon = floatBtn.querySelector('svg');
        if (icon) icon.setAttribute('fill', saved ? 'currentColor' : 'none');
      }

      const headerBtn = document.getElementById('ficha-btn-guardar-header');
      if (headerBtn) {
        headerBtn.className = `btn btn-sm ${saved ? 'btn-primary saved' : 'btn-secondary'}`;
        headerBtn.textContent = saved ? 'Guardado' : 'Guardar';
        headerBtn.setAttribute('aria-pressed', String(saved));
      }

      const barBtn = document.getElementById('ficha-bar-guardar');
      if (barBtn) {
        barBtn.className = `btn ${saved ? 'btn-primary saved' : 'btn-secondary'}`;
        barBtn.textContent = saved ? 'Guardado' : 'Guardar';
        barBtn.setAttribute('aria-pressed', String(saved));
      }

      const convBtn = document.getElementById('ficha-btn-guardar-convocatoria');
      if (convBtn) {
        convBtn.className = `btn btn-sm ${convSaved ? 'btn-primary saved' : 'btn-secondary'}`;
        convBtn.setAttribute('aria-pressed', String(convSaved));
        convBtn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="${convSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
          <span>${convSaved ? 'Convocatoria guardada' : 'Guardar convocatoria'}</span>
        `;
      }
    }
  }

  actualizarBadgesGuardados();
}

/**
 * Renderizado de la pantalla Guardados con los 5 estados requeridos:
 * Sin sesión, Cargando, Error (+ reintentar), Sin guardados, Con guardados
 */
async function renderizarPantallaGuardados() {
  document.querySelectorAll('.guardados-tab').forEach(tab => {
    tab.classList.toggle('active', tab.getAttribute('data-guardados-tab') === AppState.guardadosTab);
  });

  const contenedor = document.getElementById('guardados-contenido');
  const metaBar = document.getElementById('guardados-meta-bar');
  const schemaNote = document.getElementById('guardados-schema-note');
  if (!contenedor) return;

  if (schemaNote) schemaNote.style.display = 'none';

  // Estado: SIN SESIÓN
  if (!AppState.user) {
    if (metaBar) metaBar.style.display = 'none';
    contenedor.innerHTML = `
      <div class="guardados-state-card">
        <div class="guardados-state-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
        </div>
        <h2>Inicia sesión para ver tus guardados</h2>
        <p>Conserva tus galerías, convocatorias y espacios culturales favoritos vinculados a tu cuenta de adArtem.</p>
        <div class="guardados-state-actions">
          <button type="button" id="guardados-btn-login" class="btn btn-primary btn-block auth-btn-pill">Iniciar sesión</button>
          <button type="button" id="guardados-btn-registro" class="btn btn-secondary btn-block auth-btn-pill">Crear cuenta gratis</button>
        </div>
      </div>
    `;
    const btnLogin = document.getElementById('guardados-btn-login');
    const btnReg = document.getElementById('guardados-btn-registro');
    if (btnLogin) {
      btnLogin.addEventListener('click', () => {
        guardarRetornoPendiente({ hash: '#guardados', actionType: 'guardados', actionLabel: 'acceder a tus guardados' });
        navegarA('#login');
      });
    }
    if (btnReg) {
      btnReg.addEventListener('click', () => {
        guardarRetornoPendiente({ hash: '#guardados', actionType: 'guardados', actionLabel: 'acceder a tus guardados' });
        navegarA('#registro');
      });
    }
    return;
  }

  // Estado: CARGANDO
  if (metaBar) metaBar.style.display = 'none';
  contenedor.innerHTML = `
    <div class="guardados-state-card">
      <div class="guardados-spinner" aria-hidden="true"></div>
      <p>Cargando tus oportunidades guardadas...</p>
    </div>
  `;

  await cargarGuardadosUsuario(true);
  renderizarListaGuardados();
}

function renderizarListaGuardados() {
  const contenedor = document.getElementById('guardados-contenido');
  const metaBar = document.getElementById('guardados-meta-bar');
  const contador = document.getElementById('guardados-contador-texto');
  const schemaNote = document.getElementById('guardados-schema-note');
  if (!contenedor) return;

  if (!AppState.user) return;

  if (schemaNote) {
    if (!AppState.guardadosEsquemaExtendido) {
      schemaNote.textContent = 'Nota: public.guardados funciona con el esquema base (galerías y espacios culturales). Ejecuta datos/migracion_fase4_guardados.sql en Supabase para guardar también convocatorias por separado.';
      schemaNote.style.display = 'block';
    } else {
      schemaNote.style.display = 'none';
    }
  }

  // Estado: ERROR
  if (AppState.guardadosError) {
    if (metaBar) metaBar.style.display = 'none';
    contenedor.innerHTML = `
      <div class="guardados-state-card">
        <div class="guardados-state-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--badge-red)" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <h2>Error al cargar guardados</h2>
        <p>${escaparHTML(AppState.guardadosError)}</p>
        <div class="guardados-state-actions">
          <button type="button" id="guardados-btn-reintentar" class="btn btn-primary btn-block auth-btn-pill">Reintentar</button>
        </div>
      </div>
    `;
    const btnRetry = document.getElementById('guardados-btn-reintentar');
    if (btnRetry) btnRetry.addEventListener('click', () => renderizarPantallaGuardados());
    return;
  }

  const tabActiva = AppState.guardadosTab || 'todos';
  const filtrados = (AppState.guardados || []).filter(fila => {
    if (tabActiva === 'todos') return true;
    return clasificarGuardado(fila) === tabActiva;
  });

  // Estado: SIN GUARDADOS
  if (filtrados.length === 0) {
    if (metaBar) metaBar.style.display = 'none';
    const etiquetasTab = {
      todos: '',
      galerias: ' en Galerías',
      convocatorias: ' en Convocatorias',
      'espacios-culturales': ' en Espacios culturales'
    };
    contenedor.innerHTML = `
      <div class="guardados-state-card">
        <div class="guardados-state-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
        </div>
        <h2>Todavía no has guardado oportunidades${escaparHTML(etiquetasTab[tabActiva] || '')}.</h2>
        <p>Pulsa el icono de guardado en cualquier galería, convocatoria o espacio cultural para conservarlo aquí.</p>
        <div class="guardados-state-actions">
          <button type="button" id="guardados-btn-explorar" class="btn btn-primary btn-block auth-btn-pill">Explorar oportunidades</button>
        </div>
      </div>
    `;
    const btnExplorar = document.getElementById('guardados-btn-explorar');
    if (btnExplorar) {
      btnExplorar.addEventListener('click', () => navegarA(construirHashResultados()));
    }
    return;
  }

  // Estado: CON GUARDADOS
  if (metaBar && contador) {
    const n = filtrados.length;
    contador.innerHTML = `<strong>${n} ${n === 1 ? 'oportunidad guardada' : 'oportunidades guardadas'}</strong>`;
    metaBar.style.display = 'flex';
  }

  contenedor.innerHTML = filtrados.map(fila => {
    const espacio = obtenerEspacioPorUuid(fila.espacio_id);
    if (!espacio) {
      return `
        <article class="guardado-card" data-guardado-row-id="${escaparHTML(fila.id)}">
          <div class="guardado-card-body">
            <div class="guardado-card-top">
              <span class="badge badge-subtle">Oportunidad</span>
            </div>
            <div class="guardado-card-title">Registro no disponible en el catálogo actual</div>
            <div class="guardado-card-footer">
              <span class="badge badge-green">Guardado</span>
              <button type="button" class="guardado-remove-btn" data-remove-guardado-id="${escaparHTML(fila.id)}">Eliminar</button>
            </div>
          </div>
        </article>
      `;
    }

    const esConv = fila.tipo_oportunidad === 'convocatoria' && espacio.convocatoria;
    const cat = clasificarGuardado(fila);
    const tipoLabel = esConv ? 'Convocatoria' : (cat === 'galerias' ? 'Galería' : 'Espacio cultural');
    const titulo = esConv ? espacio.convocatoria.titulo : espacio.nombre;
    const subtitulo = esConv
      ? `${espacio.nombre} · ${espacio.ciudad}`
      : `${espacio.ciudad}${espacio.zona ? ` · ${espacio.zona}` : ''}`;
    const disciplinas = Array.isArray(espacio.disciplinas) ? espacio.disciplinas.slice(0, 3) : [];

    return `
      <article class="guardado-card" data-open-ficha-id="${escaparHTML(espacio.id)}" data-guardado-row-id="${escaparHTML(fila.id)}">
        <div class="guardado-card-media">
          ${renderizarMediaHTML(espacio, false)}
        </div>
        <div class="guardado-card-body">
          <div class="guardado-card-top">
            <span class="badge ${esConv ? 'badge-red' : 'badge-subtle'}">${escaparHTML(tipoLabel)}</span>
            ${esConv && espacio.convocatoria.plazo ? `<span class="badge badge-subtle">${escaparHTML(espacio.convocatoria.plazo)}</span>` : ''}
          </div>
          <h2 class="guardado-card-title">${escaparHTML(titulo)}</h2>
          <div class="guardado-card-meta">${escaparHTML(subtitulo)}</div>
          ${disciplinas.length > 0 ? `
            <div class="guardado-card-disciplines">
              ${disciplinas.map(d => `<span class="badge badge-subtle">${escaparHTML(d)}</span>`).join('')}
            </div>
          ` : ''}
          <div class="guardado-card-footer">
            <span class="badge badge-green">Guardado</span>
            <button type="button" class="guardado-remove-btn" data-remove-guardado-id="${escaparHTML(fila.id)}" data-remove-tipo="${escaparHTML(fila.tipo_oportunidad || 'espacio')}" data-remove-espacio-id="${escaparHTML(espacio.id)}">
              Quitar
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  contenedor.querySelectorAll('.guardado-card').forEach(card => {
    card.addEventListener('click', async (e) => {
      const btnRemove = e.target.closest('[data-remove-guardado-id]');
      if (btnRemove) {
        e.stopPropagation();
        const rowId = btnRemove.getAttribute('data-remove-guardado-id');
        const tipo = btnRemove.getAttribute('data-remove-tipo') || 'espacio';
        btnRemove.disabled = true;
        btnRemove.classList.add('is-saving');
        const res = await eliminarGuardadoSupabase({
          guardadoRowId: rowId,
          tipoOportunidad: tipo
        });
        if (!res.ok) {
          mostrarToast(res.errorMsg || 'No se pudo eliminar el guardado.');
          btnRemove.disabled = false;
          btnRemove.classList.remove('is-saving');
          return;
        }
        sincronizarBotonesGuardado();
        renderizarListaGuardados();
        return;
      }

      const fichaId = card.getAttribute('data-open-ficha-id');
      if (fichaId) {
        navegarA(`#ficha?id=${encodeURIComponent(fichaId)}`);
      }
    });
  });
}

function configurarEventosGuardados() {
  document.querySelectorAll('[data-guardados-trigger]').forEach(btn => {
    btn.addEventListener('click', () => navegarA('#guardados'));
  });

  const backBtn = document.getElementById('guardados-back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => navegarA('#inicio'));
  }

  document.querySelectorAll('.guardados-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.getAttribute('data-guardados-tab');
      AppState.guardadosTab = tabName || 'todos';
      navegarA(`#guardados?tab=${encodeURIComponent(AppState.guardadosTab)}`);
    });
  });

  document.querySelectorAll('[data-open-guardados-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-open-guardados-tab') || 'todos';
      AppState.guardadosTab = tabName;
      navegarA(`#guardados?tab=${encodeURIComponent(tabName)}`);
    });
  });
}


// ==============================================================================
// FASE 5: Frontend de Alertas Personalizadas (preparado para public.alertas)
// ==============================================================================

const TIPOS_OPORTUNIDAD_ALERTA = [
  { value: 'galeria', label: 'Galerías' },
  { value: 'convocatoria', label: 'Convocatorias' },
  { value: 'espacio-cultural', label: 'Espacios culturales' }
];

function limpiarEstadoAlertas() {
  AppState.alertas = [];
  AppState.alertasCargando = false;
  AppState.alertasError = '';
  AppState.alertasCargadas = false;
  AppState.alertaEditandoId = null;
  AppState.alertaFormAbierto = false;
  AppState.alertaBusy = false;
  AppState.alertaOperandoIds = new Set();
}

function esErrorTablaAlertasPendiente(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return code === '42P01' || code === 'PGRST205' || msg.includes('public.alertas') || msg.includes('could not find the table');
}

function normalizarTiposAlerta(tipos) {
  const orden = ['galeria', 'convocatoria', 'espacio-cultural'];
  const set = new Set(Array.isArray(tipos) ? tipos : []);
  return orden.filter(t => set.has(t));
}

function obtenerNombreDisciplinaPorId(disciplinaId) {
  if (!disciplinaId) return 'Todas las disciplinas';
  const item = obtenerCatalogoDisciplinas().find(d => d.id === disciplinaId || d.slug === disciplinaId);
  return item ? item.nombre : 'Disciplina seleccionada';
}

function obtenerIdDisciplinaDesdeFiltro(filtro) {
  if (!filtro) return '';
  const norm = normalizarTexto(filtro);
  const item = obtenerCatalogoDisciplinas().find(d =>
    normalizarTexto(d.id) === norm || normalizarTexto(d.slug) === norm || normalizarTexto(d.nombre) === norm
  );
  return item ? item.id : '';
}

function obtenerPrefillDesdeFiltrosActuales() {
  const tipos = [];
  if (AppState.selectedOpportunityType === 'galeria') tipos.push('galeria');
  else if (AppState.selectedOpportunityType === 'espacio-cultural') tipos.push('espacio-cultural');
  else if (AppState.selectedOpportunityType === 'convocatoria') tipos.push('convocatoria');
  else tipos.push('galeria', 'convocatoria', 'espacio-cultural');

  return {
    ciudad: AppState.selectedCity || 'todas',
    disciplinaId: obtenerIdDisciplinaDesdeFiltro(AppState.selectedDiscipline),
    tiposOportunidad: tipos
  };
}

/**
 * 1. obtenerAlertas() — Consulta real en public.alertas (sin simulación localStorage)
 */
async function obtenerAlertas(forzar = false) {
  if (!AppState.supabaseClient || !AppState.user) {
    limpiarEstadoAlertas();
    return { ok: false, requiereAuth: true, data: [] };
  }
  if (AppState.alertasCargando && !forzar) {
    return { ok: true, data: AppState.alertas };
  }

  AppState.alertasCargando = true;
  AppState.alertasError = '';

  try {
    const { data, error } = await AppState.supabaseClient
      .from('alertas')
      .select('id, usuario_id, ciudad, disciplina_id, tipos_oportunidad, activa, created_at, updated_at')
      .eq('usuario_id', AppState.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      if (esErrorTablaAlertasPendiente(error)) {
        AppState.alertasBackendDisponible = false;
        AppState.alertasCargadas = false;
        AppState.alertasError = 'La tabla public.alertas aún no existe en Supabase (migración pendiente de ejecutar por Luciano: datos/migracion_fase5_alertas.sql).';
        return { ok: false, pendienteMigracion: true, errorMsg: AppState.alertasError };
      }
      AppState.alertasError = 'No se pudieron obtener tus alertas desde Supabase. Inténtalo de nuevo.';
      return { ok: false, errorMsg: AppState.alertasError };
    }

    AppState.alertasBackendDisponible = true;
    AppState.alertas = (data || []).map(fila => ({
      id: fila.id,
      usuario_id: fila.usuario_id,
      ciudad: fila.ciudad || 'todas',
      disciplina_id: fila.disciplina_id || null,
      tipos_oportunidad: normalizarTiposAlerta(fila.tipos_oportunidad),
      activa: fila.activa !== false,
      created_at: fila.created_at || null,
      updated_at: fila.updated_at || null
    }));
    AppState.alertasCargadas = true;
    return { ok: true, data: AppState.alertas };
  } catch (err) {
    AppState.alertasError = 'Error de conexión al consultar tus alertas.';
    return { ok: false, errorMsg: AppState.alertasError };
  } finally {
    AppState.alertasCargando = false;
    actualizarBadgesAlertas();
    renderizarResumenAlertasEnPerfil();
  }
}

/**
 * 2. crearAlerta() — Inserta nueva regla de alerta en public.alertas
 */
async function crearAlerta({ ciudad, disciplinaId = null, tiposOportunidad = [], activa = true }) {
  if (!AppState.supabaseClient || !AppState.user) {
    return { ok: false, requiereAuth: true, errorMsg: 'Debes iniciar sesión para crear alertas.' };
  }
  if (!AppState.alertasBackendDisponible) {
    return {
      ok: false,
      pendienteMigracion: true,
      errorMsg: 'No se puede guardar la alerta todavía: falta ejecutar datos/migracion_fase5_alertas.sql en Supabase.'
    };
  }

  const tipos = normalizarTiposAlerta(tiposOportunidad);
  const payload = {
    usuario_id: AppState.user.id,
    ciudad: String(ciudad || 'todas').trim() || 'todas',
    disciplina_id: disciplinaId || null,
    tipos_oportunidad: tipos,
    activa: Boolean(activa)
  };

  try {
    const { data, error } = await AppState.supabaseClient
      .from('alertas')
      .insert(payload)
      .select('id, usuario_id, ciudad, disciplina_id, tipos_oportunidad, activa, created_at, updated_at')
      .single();

    if (error) {
      if (esErrorTablaAlertasPendiente(error)) {
        AppState.alertasBackendDisponible = false;
        return {
          ok: false,
          pendienteMigracion: true,
          errorMsg: 'No se puede guardar la alerta todavía: public.alertas está pendiente de migración en Supabase.'
        };
      }
      if (error.code === '23505') {
        return { ok: false, errorMsg: 'Ya tienes una alerta idéntica configurada con esos mismos filtros.' };
      }
      return { ok: false, errorMsg: 'No se pudo guardar la alerta en Supabase. Revisa los permisos RLS.' };
    }

    AppState.alertas.unshift(data);
    actualizarBadgesAlertas();
    renderizarResumenAlertasEnPerfil();
    return { ok: true, data };
  } catch (err) {
    return { ok: false, errorMsg: 'Error de conexión al crear la alerta.' };
  }
}

/**
 * 3. actualizarAlerta() — Edita filtros de una alerta existente en public.alertas
 */
async function actualizarAlerta(alertaId, { ciudad, disciplinaId = null, tiposOportunidad = [] }) {
  if (!AppState.supabaseClient || !AppState.user) {
    return { ok: false, requiereAuth: true, errorMsg: 'Debes iniciar sesión para editar alertas.' };
  }
  if (!AppState.alertasBackendDisponible) {
    return {
      ok: false,
      pendienteMigracion: true,
      errorMsg: 'No se puede actualizar la alerta: falta ejecutar datos/migracion_fase5_alertas.sql en Supabase.'
    };
  }

  const tipos = normalizarTiposAlerta(tiposOportunidad);
  const payload = {
    ciudad: String(ciudad || 'todas').trim() || 'todas',
    disciplina_id: disciplinaId || null,
    tipos_oportunidad: tipos
  };

  try {
    const { data, error } = await AppState.supabaseClient
      .from('alertas')
      .update(payload)
      .eq('id', alertaId)
      .eq('usuario_id', AppState.user.id)
      .select('id, usuario_id, ciudad, disciplina_id, tipos_oportunidad, activa, created_at, updated_at')
      .single();

    if (error) {
      if (esErrorTablaAlertasPendiente(error)) {
        AppState.alertasBackendDisponible = false;
        return { ok: false, pendienteMigracion: true, errorMsg: 'public.alertas está pendiente de migración en Supabase.' };
      }
      if (error.code === '23505') {
        return { ok: false, errorMsg: 'Ya existe otra alerta configurada con esa misma combinación.' };
      }
      return { ok: false, errorMsg: 'No se pudo actualizar la alerta en Supabase.' };
    }

    AppState.alertas = AppState.alertas.map(a => (a.id === alertaId ? data : a));
    actualizarBadgesAlertas();
    renderizarResumenAlertasEnPerfil();
    return { ok: true, data };
  } catch (err) {
    return { ok: false, errorMsg: 'Error de conexión al actualizar la alerta.' };
  }
}

/**
 * 4. eliminarAlerta() — Elimina una alerta del usuario autenticado en public.alertas
 */
async function eliminarAlerta(alertaId) {
  if (!AppState.supabaseClient || !AppState.user) {
    return { ok: false, requiereAuth: true, errorMsg: 'Debes iniciar sesión para eliminar alertas.' };
  }
  if (!AppState.alertasBackendDisponible) {
    return { ok: false, pendienteMigracion: true, errorMsg: 'public.alertas está pendiente de migración en Supabase.' };
  }

  try {
    const { error } = await AppState.supabaseClient
      .from('alertas')
      .delete()
      .eq('id', alertaId)
      .eq('usuario_id', AppState.user.id);

    if (error) {
      if (esErrorTablaAlertasPendiente(error)) {
        AppState.alertasBackendDisponible = false;
      }
      return { ok: false, errorMsg: 'No se pudo eliminar la alerta en Supabase.' };
    }

    AppState.alertas = AppState.alertas.filter(a => a.id !== alertaId);
    actualizarBadgesAlertas();
    renderizarResumenAlertasEnPerfil();
    return { ok: true };
  } catch (err) {
    return { ok: false, errorMsg: 'Error de conexión al eliminar la alerta.' };
  }
}

/**
 * 5. cambiarEstadoAlerta() — Activa o desactiva una alerta existente en public.alertas
 */
async function cambiarEstadoAlerta(alertaId, activa) {
  if (!AppState.supabaseClient || !AppState.user) {
    return { ok: false, requiereAuth: true, errorMsg: 'Debes iniciar sesión para cambiar el estado.' };
  }
  if (!AppState.alertasBackendDisponible) {
    return { ok: false, pendienteMigracion: true, errorMsg: 'public.alertas está pendiente de migración en Supabase.' };
  }

  try {
    const { data, error } = await AppState.supabaseClient
      .from('alertas')
      .update({ activa: Boolean(activa) })
      .eq('id', alertaId)
      .eq('usuario_id', AppState.user.id)
      .select('id, usuario_id, ciudad, disciplina_id, tipos_oportunidad, activa, created_at, updated_at')
      .single();

    if (error) {
      if (esErrorTablaAlertasPendiente(error)) {
        AppState.alertasBackendDisponible = false;
      }
      return { ok: false, errorMsg: 'No se pudo cambiar el estado de la alerta en Supabase.' };
    }

    AppState.alertas = AppState.alertas.map(a => (a.id === alertaId ? data : a));
    actualizarBadgesAlertas();
    renderizarResumenAlertasEnPerfil();
    return { ok: true, data };
  } catch (err) {
    return { ok: false, errorMsg: 'Error de conexión al cambiar el estado de la alerta.' };
  }
}

/**
 * Poblado dinámico de selects del formulario solo con datos reales del catálogo
 */
function poblarOpcionesFormularioAlerta() {
  const selectCiudad = document.getElementById('alerta-ciudad');
  const selectDisciplina = document.getElementById('alerta-disciplina');

  if (selectCiudad) {
    const ciudades = obtenerCiudadesDisponibles();
    selectCiudad.innerHTML = [
      `<option value="todas">Todas las ciudades</option>`,
      ...ciudades.map(c => `<option value="${escaparHTML(c)}">${escaparHTML(c)}</option>`)
    ].join('');
  }

  if (selectDisciplina) {
    const disciplinas = obtenerCatalogoDisciplinas();
    selectDisciplina.innerHTML = [
      `<option value="">Todas las disciplinas</option>`,
      ...disciplinas.map(d => `<option value="${escaparHTML(d.id)}">${escaparHTML(d.nombre)}</option>`)
    ].join('');
  }
}

function abrirFormularioAlerta(alertaExistente = null, prefill = null) {
  const wrapper = document.getElementById('alertas-form-card');
  const title = document.getElementById('alerta-form-title');
  const submitBtn = document.getElementById('alerta-form-submit-btn');
  const selectCiudad = document.getElementById('alerta-ciudad');
  const selectDisciplina = document.getElementById('alerta-disciplina');

  poblarOpcionesFormularioAlerta();
  limpiarErroresFormulario([
    ['alerta-ciudad', 'alerta-ciudad-error'],
    ['alerta-disciplina', 'alerta-disciplina-error'],
    ['alerta-tipos-list', 'alerta-tipos-error']
  ]);
  mostrarFeedbackAuth('alertas-feedback', null, '');

  AppState.alertaFormAbierto = true;
  AppState.alertaEditandoId = alertaExistente ? alertaExistente.id : null;

  if (title) title.textContent = alertaExistente ? 'Editar alerta' : 'Nueva alerta';
  if (submitBtn) {
    const label = submitBtn.querySelector('.btn-label');
    if (label) label.textContent = alertaExistente ? 'Guardar cambios' : 'Guardar alerta';
  }

  const datos = alertaExistente || prefill || {
    ciudad: AppState.selectedCity || 'todas',
    disciplinaId: '',
    tiposOportunidad: ['galeria', 'convocatoria', 'espacio-cultural']
  };

  if (selectCiudad) {
    const ciudadObj = datos.ciudad || 'todas';
    const opciones = [...selectCiudad.options].map(o => o.value);
    selectCiudad.value = opciones.includes(ciudadObj) ? ciudadObj : 'todas';
  }

  if (selectDisciplina) {
    const discVal = alertaExistente ? (alertaExistente.disciplina_id || '') : (datos.disciplinaId || '');
    const opcionesD = [...selectDisciplina.options].map(o => o.value);
    selectDisciplina.value = opcionesD.includes(discVal) ? discVal : '';
  }

  const tiposActivos = new Set(
    alertaExistente
      ? normalizarTiposAlerta(alertaExistente.tipos_oportunidad)
      : normalizarTiposAlerta(datos.tiposOportunidad || ['galeria', 'convocatoria', 'espacio-cultural'])
  );
  document.querySelectorAll('input[name="alerta-tipo"]').forEach(cb => {
    cb.checked = tiposActivos.has(cb.value);
  });

  if (wrapper) wrapper.style.display = 'block';
}

function cerrarFormularioAlerta() {
  const wrapper = document.getElementById('alertas-form-card');
  AppState.alertaFormAbierto = false;
  AppState.alertaEditandoId = null;
  AppState.alertaPrefill = null;
  if (wrapper) wrapper.style.display = 'none';
}

async function manejarGuardarAlerta(e) {
  e.preventDefault();
  if (AppState.alertaBusy) return;

  mostrarFeedbackAuth('alertas-feedback', null, '');
  limpiarErroresFormulario([
    ['alerta-ciudad', 'alerta-ciudad-error'],
    ['alerta-disciplina', 'alerta-disciplina-error'],
    ['alerta-tipos-list', 'alerta-tipos-error']
  ]);

  const ciudad = (document.getElementById('alerta-ciudad')?.value || '').trim();
  const disciplinaId = (document.getElementById('alerta-disciplina')?.value || '').trim() || null;
  const tiposSeleccionados = [...document.querySelectorAll('input[name="alerta-tipo"]:checked')]
    .map(cb => cb.value);

  // Estado: FORMULARIO INCOMPLETO
  let valido = true;
  if (!ciudad) {
    establecerErrorCampo('alerta-ciudad', 'alerta-ciudad-error', 'Selecciona una ciudad o «Todas las ciudades».');
    valido = false;
  }
  if (tiposSeleccionados.length === 0) {
    establecerErrorCampo('alerta-tipos-list', 'alerta-tipos-error', 'Selecciona al menos un tipo de oportunidad (galerías, convocatorias o espacios culturales).');
    valido = false;
  }
  if (!valido) {
    mostrarFeedbackAuth('alertas-feedback', 'error', 'Completa los campos requeridos antes de guardar la alerta.');
    return;
  }

  const editId = AppState.alertaEditandoId;
  const textoBtnNormal = editId ? 'Guardar cambios' : 'Guardar alerta';
  AppState.alertaBusy = true;
  establecerCargaBoton('alerta-form-submit-btn', true, 'Guardando...', textoBtnNormal);

  try {
    const res = editId
      ? await actualizarAlerta(editId, { ciudad, disciplinaId, tiposOportunidad: tiposSeleccionados })
      : await crearAlerta({ ciudad, disciplinaId, tiposOportunidad: tiposSeleccionados, activa: true });

    if (!res.ok) {
      mostrarFeedbackAuth('alertas-feedback', res.pendienteMigracion ? 'info' : 'error', res.errorMsg || 'No se pudo completar la operación.');
      if (res.pendienteMigracion) {
        mostrarAvisoBackendAlertas(true);
      }
      return;
    }

    cerrarFormularioAlerta();
    mostrarFeedbackAuth(
      'alertas-feedback',
      'success',
      editId ? 'Alerta actualizada correctamente.' : 'Alerta configurada correctamente.'
    );
    mostrarToast(editId ? 'Alerta actualizada' : 'Alerta configurada');
    renderizarListaAlertas();
  } finally {
    AppState.alertaBusy = false;
    establecerCargaBoton('alerta-form-submit-btn', false, 'Guardando...', textoBtnNormal);
  }
}

function mostrarAvisoBackendAlertas(visible) {
  const notice = document.getElementById('alertas-backend-notice');
  if (!notice) return;
  if (visible) {
    notice.textContent = 'Dependencia SQL pendiente (Luciano): falta ejecutar datos/migracion_fase5_alertas.sql en Supabase para activar el guardado real en public.alertas.';
    notice.style.display = 'block';
  } else {
    notice.style.display = 'none';
    notice.textContent = '';
  }
}

async function renderizarPantallaAlertas() {
  const contenedor = document.getElementById('alertas-contenido');
  const metaBar = document.getElementById('alertas-meta-bar');
  const btnNueva = document.getElementById('alertas-btn-nueva');
  if (!contenedor) return;

  mostrarFeedbackAuth('alertas-feedback', null, '');
  mostrarAvisoBackendAlertas(false);

  // Estado: SIN SESIÓN
  if (!AppState.user) {
    if (btnNueva) btnNueva.style.display = 'none';
    if (metaBar) metaBar.style.display = 'none';
    cerrarFormularioAlerta();
    contenedor.innerHTML = `
      <div class="guardados-state-card">
        <div class="guardados-state-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
        </div>
        <h2>Inicia sesión para gestionar tus alertas</h2>
        <p>Configura avisos personalizados por ciudad, disciplina y tipo de oportunidad vinculados a tu cuenta.</p>
        <div class="guardados-state-actions">
          <button type="button" id="alertas-btn-login" class="btn btn-primary btn-block auth-btn-pill">Iniciar sesión</button>
          <button type="button" id="alertas-btn-registro" class="btn btn-secondary btn-block auth-btn-pill">Crear cuenta gratis</button>
        </div>
      </div>
    `;
    const btnL = document.getElementById('alertas-btn-login');
    const btnR = document.getElementById('alertas-btn-registro');
    if (btnL) {
      btnL.addEventListener('click', () => {
        guardarRetornoPendiente({ hash: '#alertas', actionType: 'alertas', actionLabel: 'gestionar tus alertas personalizadas' });
        navegarA('#login');
      });
    }
    if (btnR) {
      btnR.addEventListener('click', () => {
        guardarRetornoPendiente({ hash: '#alertas', actionType: 'alertas', actionLabel: 'gestionar tus alertas personalizadas' });
        navegarA('#registro');
      });
    }
    return;
  }

  if (btnNueva) btnNueva.style.display = 'inline-flex';

  // Si llegamos con prefill desde Resultados o Ficha, abrir el formulario preparado
  if (AppState.alertaFormAbierto || AppState.alertaPrefill) {
    abrirFormularioAlerta(null, AppState.alertaPrefill);
    AppState.alertaPrefill = null;
  }

  // Estado: CARGANDO
  if (metaBar) metaBar.style.display = 'none';
  contenedor.innerHTML = `
    <div class="guardados-state-card">
      <div class="guardados-spinner" aria-hidden="true"></div>
      <p>Cargando tus alertas personalizadas...</p>
    </div>
  `;

  await obtenerAlertas(true);
  renderizarListaAlertas();
}

function renderizarListaAlertas() {
  const contenedor = document.getElementById('alertas-contenido');
  const metaBar = document.getElementById('alertas-meta-bar');
  const contador = document.getElementById('alertas-contador-texto');
  const origenBadge = document.getElementById('alertas-origen-badge');
  if (!contenedor || !AppState.user) return;

  mostrarAvisoBackendAlertas(!AppState.alertasBackendDisponible);

  // Estado: ERROR
  if (AppState.alertasError) {
    if (metaBar) metaBar.style.display = 'none';
    contenedor.innerHTML = `
      <div class="guardados-state-card">
        <div class="guardados-state-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--badge-red)" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <h2>${AppState.alertasBackendDisponible ? 'Error al cargar alertas' : 'Backend de alertas pendiente'}</h2>
        <p>${escaparHTML(AppState.alertasError)}</p>
        <div class="guardados-state-actions">
          <button type="button" id="alertas-btn-reintentar" class="btn btn-primary btn-block auth-btn-pill">Reintentar</button>
        </div>
      </div>
    `;
    const btnRetry = document.getElementById('alertas-btn-reintentar');
    if (btnRetry) btnRetry.addEventListener('click', () => renderizarPantallaAlertas());
    return;
  }

  // Estado: SIN ALERTAS
  if (!AppState.alertas || AppState.alertas.length === 0) {
    if (metaBar) metaBar.style.display = 'none';
    contenedor.innerHTML = `
      <div class="guardados-state-card">
        <div class="guardados-state-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
        </div>
        <h2>Todavía no tienes alertas configuradas.</h2>
        <p>Crea una alerta combinando ciudad, disciplina y tipo de oportunidad para recibir novedades relevantes.</p>
        <div class="guardados-state-actions">
          <button type="button" id="alertas-btn-crear-vacia" class="btn btn-primary btn-block auth-btn-pill">Crear mi primera alerta</button>
        </div>
      </div>
    `;
    const btnVacia = document.getElementById('alertas-btn-crear-vacia');
    if (btnVacia) {
      btnVacia.addEventListener('click', () => {
        abrirFormularioAlerta(null, obtenerPrefillDesdeFiltrosActuales());
        document.getElementById('alertas-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    return;
  }

  // Estado: CON ALERTAS (configuradas / desactivadas)
  const activasCount = AppState.alertas.filter(a => a.activa).length;
  if (metaBar && contador) {
    const total = AppState.alertas.length;
    contador.innerHTML = `<strong>${total} ${total === 1 ? 'alerta' : 'alertas'}</strong> · ${activasCount} ${activasCount === 1 ? 'activa' : 'activas'}`;
    if (origenBadge) origenBadge.textContent = '● Supabase';
    metaBar.style.display = 'flex';
  }

  const etiquetaTipo = (val) => {
    const item = TIPOS_OPORTUNIDAD_ALERTA.find(t => t.value === val);
    return item ? item.label : val;
  };

  contenedor.innerHTML = AppState.alertas.map(alerta => {
    const activa = Boolean(alerta.activa);
    const ciudadTexto = (!alerta.ciudad || normalizarTexto(alerta.ciudad) === 'todas')
      ? 'Todas las ciudades'
      : alerta.ciudad;
    const discTexto = obtenerNombreDisciplinaPorId(alerta.disciplina_id);
    const tipos = normalizarTiposAlerta(alerta.tipos_oportunidad);

    return `
      <article class="alerta-card ${activa ? '' : 'is-inactive'}" data-alerta-id="${escaparHTML(alerta.id)}">
        <div class="alerta-card-header">
          <div class="alerta-card-title-row">
            <span class="alerta-card-bell" aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
            </span>
            <div>
              <div class="alerta-card-city">${escaparHTML(ciudadTexto)}</div>
              <div class="alerta-card-disc">${escaparHTML(discTexto)}</div>
            </div>
          </div>
          <button type="button" class="alerta-toggle-pill ${activa ? '' : 'is-paused'}" data-alerta-toggle="${escaparHTML(alerta.id)}" aria-pressed="${activa}">
            ${activa ? 'Desactivar' : 'Activar'}
          </button>
        </div>

        <div class="alerta-tags-row">
          ${tipos.map(t => `<span class="badge badge-subtle">${escaparHTML(etiquetaTipo(t))}</span>`).join('')}
        </div>

        <div class="alerta-card-footer">
          <span class="badge ${activa ? 'badge-green' : 'badge-subtle'}">
            ${activa ? 'Alerta configurada' : 'Alerta desactivada'}
          </span>
          <div class="alerta-card-actions">
            <button type="button" class="alerta-action-btn" data-alerta-edit="${escaparHTML(alerta.id)}">Editar</button>
            <button type="button" class="alerta-action-btn alerta-action-btn-danger" data-alerta-delete="${escaparHTML(alerta.id)}">Eliminar</button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  contenedor.querySelectorAll('[data-alerta-toggle]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-alerta-toggle');
      const alerta = AppState.alertas.find(a => a.id === id);
      if (!alerta || AppState.alertaOperandoIds.has(id)) return;

      AppState.alertaOperandoIds.add(id);
      btn.disabled = true;
      btn.classList.add('is-saving');
      try {
        const res = await cambiarEstadoAlerta(id, !alerta.activa);
        if (!res.ok) {
          mostrarFeedbackAuth('alertas-feedback', 'error', res.errorMsg || 'No se pudo cambiar el estado.');
          return;
        }
        mostrarToast(!alerta.activa ? 'Alerta activada' : 'Alerta desactivada');
        renderizarListaAlertas();
      } finally {
        AppState.alertaOperandoIds.delete(id);
      }
    });
  });

  contenedor.querySelectorAll('[data-alerta-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-alerta-edit');
      const alerta = AppState.alertas.find(a => a.id === id);
      if (!alerta) return;
      abrirFormularioAlerta(alerta);
      document.getElementById('alertas-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  contenedor.querySelectorAll('[data-alerta-delete]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-alerta-delete');
      if (!id || AppState.alertaOperandoIds.has(id)) return;

      AppState.alertaOperandoIds.add(id);
      btn.disabled = true;
      btn.classList.add('is-saving');
      try {
        const res = await eliminarAlerta(id);
        if (!res.ok) {
          mostrarFeedbackAuth('alertas-feedback', 'error', res.errorMsg || 'No se pudo eliminar la alerta.');
          return;
        }
        if (AppState.alertaEditandoId === id) {
          cerrarFormularioAlerta();
        }
        mostrarToast('Alerta eliminada');
        renderizarListaAlertas();
      } finally {
        AppState.alertaOperandoIds.delete(id);
      }
    });
  });
}

/**
 * Sincroniza el resumen de Alertas activas dentro de Mi cuenta (Figma 225:96)
 */
function renderizarResumenAlertasEnPerfil() {
  const countEl = document.getElementById('perfil-alertas-count');
  const listaEl = document.getElementById('perfil-alertas-lista');
  if (!listaEl) return;

  const activas = (AppState.alertas || []).filter(a => a.activa);
  if (countEl) countEl.textContent = String(activas.length);

  if (!AppState.alertasBackendDisponible) {
    listaEl.innerHTML = `
      <button type="button" class="account-collection-link" data-open-alertas-perfil>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>
        <div class="account-collection-meta">
          <div class="account-list-title">Configurar alertas personalizadas</div>
          <div class="account-list-sub">Pendiente de migración SQL (public.alertas)</div>
        </div>
        <svg class="account-collection-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </button>
    `;
  } else if (activas.length === 0) {
    listaEl.innerHTML = `
      <button type="button" class="account-collection-link" data-open-alertas-perfil>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>
        <div class="account-collection-meta">
          <div class="account-list-title">Sin alertas activas</div>
          <div class="account-list-sub">Pulsa para crear una alerta personalizada</div>
        </div>
        <svg class="account-collection-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </button>
    `;
  } else {
    listaEl.innerHTML = `
      ${activas.slice(0, 3).map(alerta => {
        const ciudadTxt = (!alerta.ciudad || normalizarTexto(alerta.ciudad) === 'todas') ? 'Todas las ciudades' : alerta.ciudad;
        const discTxt = obtenerNombreDisciplinaPorId(alerta.disciplina_id);
        return `
          <div class="account-alert-preview-row">
            <div class="account-alert-preview-left">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              <div>
                <div class="account-list-title">${escaparHTML(ciudadTxt)}</div>
                <div class="account-list-sub">${escaparHTML(discTxt)}</div>
              </div>
            </div>
            <button type="button" class="alerta-toggle-pill" data-perfil-alerta-desactivar="${escaparHTML(alerta.id)}">
              Desactivar
            </button>
          </div>
        `;
      }).join('')}
      <button type="button" class="account-collection-link" data-open-alertas-perfil>
        <div class="account-collection-meta">
          <div class="account-list-title">Ver y gestionar todas las alertas</div>
        </div>
        <svg class="account-collection-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </button>
    `;

    listaEl.querySelectorAll('[data-perfil-alerta-desactivar]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-perfil-alerta-desactivar');
        btn.disabled = true;
        const res = await cambiarEstadoAlerta(id, false);
        if (!res.ok) {
          mostrarToast(res.errorMsg || 'No se pudo desactivar la alerta.');
          btn.disabled = false;
        } else {
          mostrarToast('Alerta desactivada');
        }
      });
    });
  }

  listaEl.querySelectorAll('[data-open-alertas-perfil]').forEach(btn => {
    btn.addEventListener('click', () => navegarA('#alertas'));
  });
}

function actualizarBadgesAlertas() {
  const activas = AppState.user ? (AppState.alertas || []).filter(a => a.activa).length : 0;
  document.querySelectorAll('[data-alertas-badge]').forEach(el => {
    if (activas > 0) {
      el.textContent = activas > 99 ? '99+' : String(activas);
      el.style.display = 'inline-block';
    } else {
      el.textContent = '';
      el.style.display = 'none';
    }
  });
  actualizarAccesosDirectosInicio();
}

function configurarEventosAlertas() {
  document.querySelectorAll('[data-alertas-trigger]').forEach(btn => {
    btn.addEventListener('click', () => navegarA('#alertas'));
  });

  const backBtn = document.getElementById('alertas-back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => navegarA('#inicio'));
  }

  const btnNueva = document.getElementById('alertas-btn-nueva');
  if (btnNueva) {
    btnNueva.addEventListener('click', () => {
      abrirFormularioAlerta(null, obtenerPrefillDesdeFiltrosActuales());
      document.getElementById('alertas-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const closeBtn = document.getElementById('alerta-form-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', cerrarFormularioAlerta);

  const cancelBtn = document.getElementById('alerta-form-cancel-btn');
  if (cancelBtn) cancelBtn.addEventListener('click', cerrarFormularioAlerta);

  const form = document.getElementById('alerta-form');
  if (form) form.addEventListener('submit', manejarGuardarAlerta);
}
