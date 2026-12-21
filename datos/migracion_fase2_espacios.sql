-- ==============================================================================
-- adArtem · FASE 2: Ampliación de public.espacios, políticas RLS e importación
-- Generado automáticamente desde datos/espacios.json
-- Idempotente: seguro para re-ejecutar con ON CONFLICT (slug) DO UPDATE
-- ==============================================================================

-- 1. Alteración no destructiva de public.espacios
ALTER TABLE public.espacios
  ADD COLUMN IF NOT EXISTS slug text UNIQUE,
  ADD COLUMN IF NOT EXISTS zona text,
  ADD COLUMN IF NOT EXISTS distancia text,
  ADD COLUMN IF NOT EXISTS subtipo text,
  ADD COLUMN IF NOT EXISTS estado text DEFAULT 'Recibe nuevas propuestas',
  ADD COLUMN IF NOT EXISTS estado_tipo text DEFAULT 'abierto',
  ADD COLUMN IF NOT EXISTS tiempo_cierre text,
  ADD COLUMN IF NOT EXISTS artistas_representados integer DEFAULT 8,
  ADD COLUMN IF NOT EXISTS imagen text,
  ADD COLUMN IF NOT EXISTS contacto jsonb,
  ADD COLUMN IF NOT EXISTS requisitos jsonb,
  ADD COLUMN IF NOT EXISTS interes jsonb,
  ADD COLUMN IF NOT EXISTS documentacion_recomendada text,
  ADD COLUMN IF NOT EXISTS disciplinas jsonb,
  ADD COLUMN IF NOT EXISTS convocatoria jsonb,
  ADD COLUMN IF NOT EXISTS actividad_reciente jsonb,
  ADD COLUMN IF NOT EXISTS similares jsonb;

-- 2. Asegurar RLS activo y crear políticas de lectura pública (anon + authenticated)
ALTER TABLE public.espacios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disciplinas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.convocatorias ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura pública de espacios" ON public.espacios;
CREATE POLICY "Lectura pública de espacios"
  ON public.espacios
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Lectura pública de disciplinas" ON public.disciplinas;
CREATE POLICY "Lectura pública de disciplinas"
  ON public.disciplinas
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Lectura pública de convocatorias" ON public.convocatorias;
CREATE POLICY "Lectura pública de convocatorias"
  ON public.convocatorias
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 3. Upsert de los 6 espacios desde datos/espacios.json
INSERT INTO public.espacios (
  slug, nombre, tipo_espacio, ciudad, zona, direccion, distancia, subtipo,
  estado, estado_tipo, tiempo_cierre, artistas_representados, descripcion,
  web_url, imagen, contacto, requisitos, interes, documentacion_recomendada,
  disciplinas, convocatoria, actividad_reciente, similares
) VALUES
  ('galeria-umbral', 'Galería Umbral', 'Galería', 'Madrid', 'Justicia / Chueca', 'C/ del Barquillo, 28, 28004 Madrid', '0,8 km', 'Arte contemporáneo y emergente', 'Recibe nuevas propuestas', 'abierto', NULL, 14, 'Espacio expositivo enfocado en creadores emergentes multidisciplinares, con especial atención a nuevas narrativas visuales y proyectos de sitio específico.', 'https://www.galeriaumbral.es', 'img/galeria-umbral.svg', '{"responsable": "Elena Rivas", "cargo": "Directora de Exposiciones y Comisariado", "email": "contacto@galeriaumbral.es", "telefono": "+34 912 345 678", "web": "https://www.galeriaumbral.es", "instagram": "@galeria_umbral"}'::jsonb, '["Portfolio en formato PDF (máximo 15 MB)", "Dossier artístico estructurado con ficha técnica", "Biografía breve (máximo 250 palabras)", "Statement artístico actualizado", "Selección representativa de máximo 10 obras", "Enlaces a web personal o perfil profesional de Instagram"]'::jsonb, '["Trabaja habitualmente con artistas emergentes", "Recibe y valora nuevas propuestas de dossier", "Compatible con pintura, escultura y arte gráfico", "Actividad comercial reciente registrada en el mercado"]'::jsonb, 'Como apoyo: Currículum artístico con formación, exposiciones individuales o colectivas y premios; registro fotográfico en alta resolución.', '["Pintura de caballete", "Escultura contemporánea", "Ilustración y dibujo", "Arte gráfico", "Arte textil"]'::jsonb, '{"titulo": "Exposición Colectiva «Horizontes Plásticos 2027»", "plazo": "Cierra en 12 días", "plazoTipo": "urgente", "descripcion": "Convocatoria abierta para artistas residentes en España que trabajen sobre transformaciones materiales y espaciales."}'::jsonb, '["2 exposiciones colectivas organizadas este semestre", "2 nuevos artistas incorporados a la nómina estable", "Participación confirmada en feria nacional de arte contemporáneo", "Nueva convocatoria curatorial publicada esta semana"]'::jsonb, '["espacio-croma", "galeria-nexo-arte", "estudio-prisma"]'::jsonb),
  ('espacio-croma', 'Espacio Croma', 'Espacio cultural', 'Madrid', 'Lavapiés / Embajadores', 'C/ de Argumosa, 17, 28012 Madrid', '1,4 km', 'Laboratorio de experimentación visual', 'Recibe nuevas propuestas', 'abierto', NULL, 9, 'Espacio híbrido entre sala de exposiciones, taller abierto y mediación artística centrado en pintura expandida, gráfica contemporánea y procesos colaborativos.', 'https://www.espaciocroma.es', 'img/espacio-croma.svg', '{"responsable": "Marcos Valera", "cargo": "Coordinador Curatorial", "email": "hola@espaciocroma.es", "telefono": "+34 914 567 890", "web": "https://www.espaciocroma.es", "instagram": "@espaciocroma_madrid"}'::jsonb, '["Dossier digital con propuesta de proyecto", "Declaración de intenciones (Artist Statement)", "Presupuesto estimado de producción (si aplica)", "Muestras de obra reciente (últimos 2 años)"]'::jsonb, '["Apuesta por proyectos procesuales y multidisciplinares", "Convocatorias periódicas para residencias de producción", "Disposición para primeras exposiciones individuales", "Comunidad activa de coleccionistas jóvenes"]'::jsonb, 'Carta de motivación explicando por qué el proyecto encaja en la línea de investigación de Espacio Croma.', '["Pintura de caballete", "Arte textil", "Arte urbano", "Grabado y estampación", "Instalación"]'::jsonb, '{"titulo": "Residencia de Producción «Materia Abierta»", "plazo": "Cierra en 18 días", "plazoTipo": "abierto", "descripcion": "Beca de estancia y producción de obra con dotación de espacio y exposición final."}'::jsonb, '["3 intervenciones site-specific producidas en 2026", "Adquisición colectiva de 4 obras de artistas locales", "Taller abierto con asistencia de comisarios independientes"]'::jsonb, '["galeria-umbral", "taller-materia-viva", "estudio-prisma"]'::jsonb),
  ('galeria-nexo-arte', 'Galería Nexo Arte', 'Galería', 'Madrid', 'Barrio de Salamanca', 'C/ de Claudio Coello, 45, 28001 Madrid', '2,1 km', 'Galería de arte contemporáneo consolidado', 'Convocatoria abierta', 'urgente', 'Cierra en 8 días', 18, 'Galería con trayectoria internacional orientada a escultura contemporánea, dibujo conceptual y pintura de gran formato, con presencia en ferias de Europa y América Latina.', 'https://www.nexoarte.es', 'img/galeria-nexo.svg', '{"responsable": "Beatriz Mendoza", "cargo": "Responsable de Adquisiciones", "email": "b.mendoza@nexoarte.es", "telefono": "+34 915 678 123", "web": "https://www.nexoarte.es", "instagram": "@nexoarte_galeria"}'::jsonb, '["Catálogo profesional o dossier encuadernado en PDF", "Ficha técnica exhaustiva con dimensiones y pesos de obra tridimensional", "Historial de exposiciones en galerías o instituciones", "Precios orientativos de venta al público"]'::jsonb, '["Búsqueda activa de escultura contemporánea y modelado", "Proyección en ferias internacionales de primer nivel", "Red establecida con museos y fundaciones de arte", "Gestión de adquisiciones corporativas"]'::jsonb, 'Cartas de recomendación de comisarios, críticos o docentes de instituciones artísticas reconocidas.', '["Escultura contemporánea", "Pintura de caballete", "Dibujo conceptual", "Fotografía contemporánea"]'::jsonb, '{"titulo": "Premio Nexo de Escultura y Espacio", "plazo": "Cierra en 8 días", "plazoTipo": "urgente", "descripcion": "Premio adquisición dotado con exposición monográfica en la temporada 2027-2028."}'::jsonb, '["5 adquisiciones institucionales registradas en el último trimestre", "Participación en 2 ferias internacionales de escultura", "Edición de catálogo monográfico con distribución europea"]'::jsonb, '["galeria-umbral", "galeria-agora", "estudio-prisma"]'::jsonb),
  ('estudio-prisma', 'Estudio Prisma', 'Espacio cultural', 'Madrid', 'Carabanchel / San Isidro', 'C/ de Nicolás Morales, 38, 28019 Madrid', '3,8 km', 'Centro creativo y sala de proyectos', 'Recibe nuevas propuestas', 'abierto', NULL, 11, 'Antigua nave industrial reacondicionada en el distrito creativo de Carabanchel. Fomenta el diálogo entre técnicas artesanales, arte digital y escultura experimental.', 'https://www.estudioprisma.org', 'img/estudio-prisma.svg', '{"responsable": "David Salgado", "cargo": "Director de Programación", "email": "proyectos@estudioprisma.org", "telefono": "+34 918 901 234", "web": "https://www.estudioprisma.org", "instagram": "@estudioprisma_mad"}'::jsonb, '["PDF con proyectos en curso o completados", "Memoria conceptual del cuerpo de obra", "Disponibilidad de obra original para visualización física previa", "Enlaces a material audiovisual en Vimeo o YouTube (si aplica)"]'::jsonb, '["Interés prioritario en arte textil, cerámica y nuevos materiales", "Espacio para montajes de gran formato y videoarte", "Visitas programadas con comisarios independientes", "Ambiente de colaboración interdisciplinar"]'::jsonb, 'Video breve (máx. 2 min) explicando la técnica de trabajo y los procesos de investigación plástica.', '["Arte textil", "Cerámica", "Escultura contemporánea", "Arte digital", "Instalación"]'::jsonb, '{"titulo": "Beca Trama para Proyectos Textiles", "plazo": "Cierra en 22 días", "plazoTipo": "abierto", "descripcion": "Convocatoria orientada a investigación en fibras naturales, tejeduría experimental y tapiz expandido."}'::jsonb, '["Open studio celebrado con más de 400 asistentes", "1 artista seleccionado para bienal de diseño y arte textil", "3 ventas registradas durante la semana del arte"]'::jsonb, '["espacio-croma", "taller-materia-viva", "galeria-umbral"]'::jsonb),
  ('galeria-agora', 'Galería Ágora', 'Galería', 'Madrid', 'Chamberí / Almagro', 'C/ de Zurbano, 52, 28010 Madrid', '1,9 km', 'Galería de dibujo, gráfica y pintura figurativa', 'Recibe nuevas propuestas', 'abierto', NULL, 16, 'Galería especializada en poéticas de la figura humana, dibujo de precisión, grabado calcográfico y pintura figurativa contemporánea en diálogo con maestros modernos.', 'https://www.galeriaagora.es', 'img/galeria-agora.svg', '{"responsable": "Clara Osorio", "cargo": "Comisaria y Relaciones con Artistas", "email": "artistas@galeriaagora.es", "telefono": "+34 913 890 456", "web": "https://www.galeriaagora.es", "instagram": "@galeria_agora_madrid"}'::jsonb, '["Portfolio en PDF con obras fechadas y descritas", "Detalle de técnicas y soportes (papel, lino, cobre, etc.)", "Texto explicativo de la trayectoria temática", "CV completo con formación académica y premios"]'::jsonb, '["Especialistas en dibujo, ilustración y grabado tradicional", "Asesoramiento a colecciones privadas nacionales", "Ciclo de exposiciones individuales cada 6 semanas", "Edición de serigrafías y litografías en tiradas numeradas"]'::jsonb, 'Catálogos impresos de exposiciones pasadas enviados digitalmente en formato PDF.', '["Dibujo e ilustración", "Pintura de caballete", "Grabado y estampación", "Fotografía contemporánea"]'::jsonb, '{"titulo": "Concurso Pigmento · Pintura Figurativa", "plazo": "Cierra en 15 días", "plazoTipo": "abierto", "descripcion": "Certamen nacional para obras sobre lienzo o tabla con dotación de premio en metálico y exposición."}'::jsonb, '["Inauguración de exposición colectiva con 8 artistas", "Venta completa de edición gráfica de artista residente", "Publicación de reseña monográfica en revista de crítica de arte"]'::jsonb, '["galeria-umbral", "galeria-nexo-arte", "taller-materia-viva"]'::jsonb),
  ('taller-materia-viva', 'Taller Materia Viva', 'Espacio cultural', 'Madrid', 'Arganzuela / Delicias', 'Paseo de las Delicias, 64, 28045 Madrid', '2,7 km', 'Espacio de creación, escultura y cerámica', 'Convocatoria abierta', 'urgente', 'Cierra en 6 días', 8, 'Centro dedicado al trabajo matérico, cerámica contemporánea, modelado en barro, fundición en bronce y experimentación con esmaltes de alta temperatura.', 'https://www.materiavivataller.es', 'img/taller-materia.svg', '{"responsable": "Ignacio Durán", "cargo": "Maestro de Taller y Coordinador", "email": "contacto@materiavivataller.es", "telefono": "+34 916 234 890", "web": "https://www.materiavivataller.es", "instagram": "@materia_viva_taller"}'::jsonb, '["Dossier con fotos en ángulo de piezas volumétricas", "Descripción de pastas cerámicas, hornadas y acabados", "Dimensiones exactas y peso aproximado de cada pieza", "CV de formación en cerámica o artes plásticas"]'::jsonb, '["Foco específico en cerámica artística y escultura", "Hornos de alta temperatura y maquinaria de modelado", "Exposiciones orientadas a coleccionistas de artes decorativas contemporáneas", "Encuentros profesionales con arquitectos e interioristas"]'::jsonb, 'Fotografías de detalle donde se aprecie la textura superficial y la investigación cromática de los esmaltes.', '["Cerámica", "Escultura contemporánea", "Instalación", "Arte textil"]'::jsonb, '{"titulo": "Premio Arcilla y Fuego 2027", "plazo": "Cierra en 6 días", "plazoTipo": "urgente", "descripcion": "Selección de piezas cerámicas contemporáneas para exposición monográfica y venta directa."}'::jsonb, '["2 hornadas colectivas con artistas invitados finalizadas", "Venta de 6 esculturas cerámicas en muestra de primavera", "Nueva convocatoria para residencias de modelado publicada"]'::jsonb, '["estudio-prisma", "espacio-croma", "galeria-nexo-arte"]'::jsonb)
ON CONFLICT (slug) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  tipo_espacio = EXCLUDED.tipo_espacio,
  ciudad = EXCLUDED.ciudad,
  zona = EXCLUDED.zona,
  direccion = EXCLUDED.direccion,
  distancia = EXCLUDED.distancia,
  subtipo = EXCLUDED.subtipo,
  estado = EXCLUDED.estado,
  estado_tipo = EXCLUDED.estado_tipo,
  tiempo_cierre = EXCLUDED.tiempo_cierre,
  artistas_representados = EXCLUDED.artistas_representados,
  descripcion = EXCLUDED.descripcion,
  web_url = EXCLUDED.web_url,
  imagen = EXCLUDED.imagen,
  contacto = EXCLUDED.contacto,
  requisitos = EXCLUDED.requisitos,
  interes = EXCLUDED.interes,
  documentacion_recomendada = EXCLUDED.documentacion_recomendada,
  disciplinas = EXCLUDED.disciplinas,
  convocatoria = EXCLUDED.convocatoria,
  actividad_reciente = EXCLUDED.actividad_reciente,
  similares = EXCLUDED.similares;
