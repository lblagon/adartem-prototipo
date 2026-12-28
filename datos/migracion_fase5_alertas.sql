-- ==============================================================================
-- adArtem · FASE 5: Alertas Personalizadas (Dependencia SQL para Luciano)
-- Proyecto Supabase: wdpuqylvtntkbbphfjxi
-- Idempotente y no destructivo
-- ==============================================================================
-- DEPENDENCIAS PREVIAS:
--   - Requiere auth.users y public.disciplinas existentes.
--   - Compatible con migracion_fase3_auth.sql y migracion_fase4_guardados.sql.
--
-- NOTA PARA LUCIANO:
--   El frontend de Fase 5 consume exactamente los nombres de tabla, columnas
--   y valores CHECK definidos aquí. Hasta que no se ejecute este script en el
--   SQL Editor de wdpuqylvtntkbbphfjxi, la app detectará HTTP 404 (PGRST205)
--   e informará honestamente de que las alertas están pendientes de backend.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- [A] TABLA public.alertas
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.alertas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ciudad text NOT NULL DEFAULT 'todas',
  disciplina_id uuid REFERENCES public.disciplinas(id) ON DELETE SET NULL,
  tipos_oportunidad text[] NOT NULL DEFAULT ARRAY['galeria', 'convocatoria', 'espacio-cultural']::text[],
  activa boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT alertas_ciudad_no_vacia_check
    CHECK (char_length(btrim(ciudad)) > 0),

  CONSTRAINT alertas_tipos_oportunidad_check
    CHECK (
      cardinality(tipos_oportunidad) >= 1
      AND tipos_oportunidad <@ ARRAY['galeria', 'convocatoria', 'espacio-cultural']::text[]
    )
);

-- Índices para consultas por usuario, FK y prevención de duplicados exactos
CREATE INDEX IF NOT EXISTS alertas_usuario_id_idx
  ON public.alertas (usuario_id);

CREATE INDEX IF NOT EXISTS alertas_disciplina_id_idx
  ON public.alertas (disciplina_id)
  WHERE disciplina_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS alertas_unique_regla_idx
  ON public.alertas (
    usuario_id,
    lower(btrim(ciudad)),
    COALESCE(disciplina_id, '00000000-0000-0000-0000-000000000000'::uuid),
    tipos_oportunidad
  );

-- ------------------------------------------------------------------------------
-- [B] TRIGGER updated_at AUTOMÁTICO (esquema privado no expuesto)
-- ------------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION private.set_updated_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS set_alertas_updated_at ON public.alertas;
CREATE TRIGGER set_alertas_updated_at
  BEFORE UPDATE ON public.alertas
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- ------------------------------------------------------------------------------
-- [C] PERMISOS DATA API Y POLÍTICAS RLS (mínimo privilegio)
-- ------------------------------------------------------------------------------
ALTER TABLE public.alertas ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.alertas FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alertas TO authenticated;

DROP POLICY IF EXISTS "Alertas propias: lectura" ON public.alertas;
CREATE POLICY "Alertas propias: lectura"
  ON public.alertas
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "Alertas propias: insercion" ON public.alertas;
CREATE POLICY "Alertas propias: insercion"
  ON public.alertas
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "Alertas propias: actualizacion" ON public.alertas;
CREATE POLICY "Alertas propias: actualizacion"
  ON public.alertas
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = usuario_id)
  WITH CHECK ((select auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "Alertas propias: eliminacion" ON public.alertas;
CREATE POLICY "Alertas propias: eliminacion"
  ON public.alertas
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = usuario_id);

-- ------------------------------------------------------------------------------
-- [D] VALIDACIÓN POST-EJECUCIÓN (solo lectura — ejecutar después)
-- ------------------------------------------------------------------------------
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'alertas'
-- ORDER BY ordinal_position;
--
-- SELECT policyname, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'alertas'
-- ORDER BY cmd, policyname;
