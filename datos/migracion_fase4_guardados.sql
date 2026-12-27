-- ==============================================================================
-- adArtem · FASE 4: Guardados y Favoritos Persistentes
-- Proyecto Supabase: wdpuqylvtntkbbphfjxi
-- Idempotente y no destructivo: reutiliza public.guardados sin eliminar datos
-- ==============================================================================
-- ESTADO ACTUAL VERIFICADO EN public.guardados:
--   Columnas existentes: id, usuario_id, espacio_id, created_at
--   RLS activo para anon: SELECT -> [], INSERT -> 401 (42501), PATCH/DELETE -> []
--
-- INSTRUCCIONES:
-- 1. Ejecuta la sección [A] para inspeccionar columnas, FKs y políticas actuales.
-- 2. Ejecuta las secciones [B], [C] y [D] para habilitar el guardado de
--    espacios (galerías y espacios culturales) y convocatorias sin duplicados,
--    con integridad referencial y políticas RLS estrictas.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- [A] INSPECCIÓN PREVIA (solo lectura)
-- ------------------------------------------------------------------------------
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'guardados'
-- ORDER BY ordinal_position;
--
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'public.guardados'::regclass;
--
-- SELECT indexname, indexdef
-- FROM pg_indexes
-- WHERE schemaname = 'public' AND tablename = 'guardados';
--
-- SELECT policyname, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'guardados'
-- ORDER BY policyname;

-- ------------------------------------------------------------------------------
-- [B] AMPLIACIÓN MÍNIMA DE public.guardados (sin borrar registros existentes)
-- ------------------------------------------------------------------------------
-- Permite distinguir si el registro guarda el espacio (galería o espacio cultural,
-- clasificado dinámicamente desde public.espacios) o una convocatoria asociada.
ALTER TABLE public.guardados
  ADD COLUMN IF NOT EXISTS tipo_oportunidad text NOT NULL DEFAULT 'espacio',
  ADD COLUMN IF NOT EXISTS convocatoria_id uuid;

-- Restricción de valores válidos y coherencia entre tipo_oportunidad y convocatoria_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.guardados'::regclass
      AND conname = 'guardados_tipo_oportunidad_check'
  ) THEN
    ALTER TABLE public.guardados
      ADD CONSTRAINT guardados_tipo_oportunidad_check
      CHECK (tipo_oportunidad IN ('espacio', 'convocatoria'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.guardados'::regclass
      AND conname = 'guardados_tipo_convocatoria_coherencia_check'
  ) THEN
    ALTER TABLE public.guardados
      ADD CONSTRAINT guardados_tipo_convocatoria_coherencia_check
      CHECK (
        (tipo_oportunidad = 'espacio' AND convocatoria_id IS NULL)
        OR tipo_oportunidad = 'convocatoria'
      );
  END IF;
END
$$;

-- Garantizar FK usuario_id -> auth.users(id) ON DELETE CASCADE si no existía
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    WHERE c.conrelid = 'public.guardados'::regclass
      AND c.contype = 'f'
      AND c.confrelid IN ('auth.users'::regclass, 'public.perfiles'::regclass)
  ) THEN
    ALTER TABLE public.guardados
      ADD CONSTRAINT guardados_usuario_id_fkey
      FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END
$$;

-- Garantizar FK espacio_id -> public.espacios(id) ON DELETE CASCADE si no existía
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    WHERE c.conrelid = 'public.guardados'::regclass
      AND c.contype = 'f'
      AND c.confrelid = 'public.espacios'::regclass
  ) THEN
    ALTER TABLE public.guardados
      ADD CONSTRAINT guardados_espacio_id_fkey
      FOREIGN KEY (espacio_id) REFERENCES public.espacios(id) ON DELETE CASCADE;
  END IF;
END
$$;

-- Garantizar FK convocatoria_id -> public.convocatorias(id) ON DELETE CASCADE
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    WHERE c.conrelid = 'public.guardados'::regclass
      AND c.contype = 'f'
      AND c.confrelid = 'public.convocatorias'::regclass
  ) THEN
    ALTER TABLE public.guardados
      ADD CONSTRAINT guardados_convocatoria_id_fkey
      FOREIGN KEY (convocatoria_id) REFERENCES public.convocatorias(id) ON DELETE CASCADE;
  END IF;
END
$$;

-- Si existiera una restricción UNIQUE antigua sobre (usuario_id, espacio_id)
-- en cualquier orden de columnas, reemplazarla por índices únicos parciales
-- (se conserva la protección total contra duplicados).
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.guardados'::regclass
      AND contype = 'u'
      AND pg_get_constraintdef(oid) IN (
        'UNIQUE (usuario_id, espacio_id)',
        'UNIQUE (espacio_id, usuario_id)'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.guardados DROP CONSTRAINT %I', r.conname);
  END LOOP;
END
$$;

-- Evitar duplicados de espacios (galerías y espacios culturales)
CREATE UNIQUE INDEX IF NOT EXISTS guardados_unique_espacio_idx
  ON public.guardados (usuario_id, espacio_id)
  WHERE tipo_oportunidad = 'espacio';

-- Evitar duplicados de convocatorias (soporta UUID normalizado y convocatoria JSONB)
CREATE UNIQUE INDEX IF NOT EXISTS guardados_unique_convocatoria_idx
  ON public.guardados (
    usuario_id,
    espacio_id,
    COALESCE(convocatoria_id, '00000000-0000-0000-0000-000000000000'::uuid)
  )
  WHERE tipo_oportunidad = 'convocatoria';

-- Índices para consultas por usuario, FKs y rendimiento RLS
CREATE INDEX IF NOT EXISTS guardados_usuario_id_idx
  ON public.guardados (usuario_id);

CREATE INDEX IF NOT EXISTS guardados_espacio_id_idx
  ON public.guardados (espacio_id);

CREATE INDEX IF NOT EXISTS guardados_convocatoria_id_idx
  ON public.guardados (convocatoria_id)
  WHERE convocatoria_id IS NOT NULL;

-- ------------------------------------------------------------------------------
-- [C] PERMISOS DATA API (mínimo privilegio)
-- ------------------------------------------------------------------------------
ALTER TABLE public.guardados ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.guardados FROM anon;
REVOKE UPDATE ON public.guardados FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.guardados TO authenticated;

-- ------------------------------------------------------------------------------
-- [D] POLÍTICAS RLS (TO authenticated + (select auth.uid()) = usuario_id)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Guardados propios: lectura" ON public.guardados;
CREATE POLICY "Guardados propios: lectura"
  ON public.guardados
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "Guardados propios: insercion" ON public.guardados;
CREATE POLICY "Guardados propios: insercion"
  ON public.guardados
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "Guardados propios: eliminacion" ON public.guardados;
CREATE POLICY "Guardados propios: eliminacion"
  ON public.guardados
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = usuario_id);

-- No se habilita UPDATE sobre public.guardados desde el cliente:
-- un guardado solo se crea o se elimina, evitando reasignaciones ajenas.
DROP POLICY IF EXISTS "Guardados propios: actualizacion" ON public.guardados;
