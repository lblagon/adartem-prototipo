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
  favoritos: new Set(JSON.parse(localStorage.getItem('adartem_favoritos') || '["galeria-umbral"]')),
  siguiendo: new Set(JSON.parse(localStorage.getItem('adartem_siguiendo') || '[]')),
  alertasPorCiudad: {}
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
  await cargarDatos();
  configurarEventosGlobales();
  procesarRutaHash();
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

function extraerCiudadDeConsulta(consulta) {
  const qNorm = normalizarTexto(consulta);
  if (!qNorm) return { ciudad: null, resto: '' };

  if (qNorm === 'todas' || qNorm === 'todas las ciudades') {
    return { ciudad: 'todas', resto: '' };
  }

  const ciudades = obtenerCiudadesDisponibles();
  for (const ciudad of ciudades) {
    const cNorm = normalizarTexto(ciudad);
    const regex = new RegExp(`(^|\\s)${cNorm}(\\s|$)`, 'i');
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
        titulo: conv.titulo,
        plazo,
        plazoTipo,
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

/**
 * Normaliza y enriquece una fila proveniente de la tabla 'espacios' de Supabase
 * respetando sus disciplinas y convocatorias reales (JSONB o tablas relacionadas).
 */
function normalizarEspacioSupabase(fila, idx, disciplinasRel = [], convocatoriaRel = null) {
  const imagenes = [
    'img/galeria-umbral.svg',
    'img/espacio-croma.svg',
    'img/galeria-nexo.svg',
    'img/estudio-prisma.svg',
    'img/galeria-agora.svg',
    'img/taller-materia.svg'
  ];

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
  const [ruta, paramsStr] = hash.slice(1).split('?');
  const params = new URLSearchParams(paramsStr || '');

  if (ruta === 'resultados') {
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

    mostrarPantalla('screen-resultados');
    await renderizarPantallaResultados();
  } else if (ruta === 'ficha') {
    AppState.currentScreen = 'ficha';
    const id = params.get('id') || AppState.selectedSpaceId || 'galeria-umbral';
    AppState.selectedSpaceId = id;
    mostrarPantalla('screen-ficha');
    renderizarPantallaFicha(id);
  } else {
    AppState.currentScreen = 'inicio';
    if (params.has('city')) AppState.selectedCity = params.get('city') || 'Madrid';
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
 * Renderizado de Pantalla 1: INICIO (mismos criterios de ciudad y filtros que Resultados)
 */
function renderizarPantallaInicio() {
  const inputInicio = document.getElementById('inicio-search-input');
  const clearInicio = document.getElementById('inicio-search-clear');
  if (inputInicio && document.activeElement !== inputInicio) {
    inputInicio.value = AppState.searchQuery;
  }
  if (clearInicio && inputInicio) {
    clearInicio.classList.toggle('visible', inputInicio.value.trim().length > 0);
  }

  // Render chips de ciudad (sincronizados con Resultados)
  renderizarChipsCiudad(document.getElementById('inicio-city-chips'), (city) => {
    AppState.selectedCity = city;
    renderizarPantallaInicio();
  });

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

  const esTodas = normalizarTexto(AppState.selectedCity) === 'todas';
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
        <div class="empty-results-title">Sin espacios en ${escaparHTML(etiquetaCiudad)}</div>
        <p class="empty-results-desc">Prueba seleccionando otra ciudad para explorar galerías y convocatorias disponibles.</p>
      </div>
    `;
    return;
  }

  const destacados = espaciosCiudad.slice(0, 2);
  contenedorOportunidades.innerHTML = destacados.map(espacio => crearTarjetaHTML(espacio)).join('');
  activarEventosTarjetas(contenedorOportunidades);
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
    const keyAlerta = normalizarTexto(AppState.selectedCity || 'todas');
    const activa = Boolean(AppState.alertasPorCiudad[keyAlerta]);
    btnCierreAlertas.textContent = activa
      ? `Alertas activas para ${etiquetaCiudad} ✓`
      : `Activar alertas para ${etiquetaCiudad}`;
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

  contenedor.innerHTML = `
    <div class="empty-results-card">
      <div class="empty-results-title">No se encontraron resultados</div>
      <p class="empty-results-desc">
        No hay espacios que coincidan con los filtros actuales${partes.length ? ` (${escaparHTML(partes.join(', '))})` : ''}.
      </p>
      <div class="empty-results-actions">
        <button type="button" id="empty-btn-limpiar" class="btn btn-primary btn-sm">Limpiar filtros</button>
        ${!esTodas ? `<button type="button" id="empty-btn-todas-ciudades" class="btn btn-secondary btn-sm">Buscar en todas las ciudades</button>` : ''}
      </div>
    </div>
  `;

  const btnClear = document.getElementById('empty-btn-limpiar');
  if (btnClear) btnClear.addEventListener('click', limpiarFiltrosResultados);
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
      ${convocatorias.map(item => `
        <div class="call-card" data-espacio-id="${escaparHTML(item.espacioId)}">
          <div class="call-card-badge-row">
            <span class="badge ${item.convocatoria.plazoTipo === 'urgente' ? 'badge-red' : 'badge-green'}">
              ${escaparHTML(item.convocatoria.plazo)}
            </span>
            <span class="badge badge-subtle">${escaparHTML(item.espacioNombre)}</span>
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
      `).join('')}
    </div>
  `;

  contenedor.querySelectorAll('.call-card').forEach(card => {
    card.addEventListener('click', () => {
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
  // 1. Buscador en Pantalla Inicio (detecta ciudad o texto libre)
  const searchFormInicio = document.getElementById('inicio-search-form');
  const searchInputInicio = document.getElementById('inicio-search-input');
  const searchClearInicio = document.getElementById('inicio-search-clear');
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
      const raw = searchInputInicio.value.trim();
      const { ciudad, resto } = extraerCiudadDeConsulta(raw);
      if (ciudad) AppState.selectedCity = ciudad;
      AppState.searchQuery = ciudad ? resto : raw;
      AppState.activeTab = 'todos';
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
      const keyAlerta = normalizarTexto(AppState.selectedCity || 'todas');
      const etiqueta = keyAlerta === 'todas' ? 'todas las ciudades' : AppState.selectedCity;
      AppState.alertasPorCiudad[keyAlerta] = !AppState.alertasPorCiudad[keyAlerta];
      mostrarToast(AppState.alertasPorCiudad[keyAlerta] ? `✓ Alertas activadas para ${etiqueta}` : `Alertas desactivadas para ${etiqueta}`);
      btnCierreAlertas.textContent = AppState.alertasPorCiudad[keyAlerta]
        ? `Alertas activas para ${etiqueta} ✓`
        : `Activar alertas para ${etiqueta}`;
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
