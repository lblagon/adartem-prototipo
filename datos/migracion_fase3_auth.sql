-- ==============================================================================
-- adArtem · FASE 3: Autenticación, Perfiles y Políticas RLS
-- Proyecto Supabase: wdpuqylvtntkbbphfjxi
-- Idempotente y no destructivo: seguro para ejecutar en Supabase SQL Editor
-- ==============================================================================
-- INSTRUCCIONES:
-- 1. Ejecuta primero la sección [A] para inspeccionar el estado actual.
-- 2. Revisa y ejecuta las secciones [B], [C] y [D] para asegurar FK, tabla
--    puente perfiles_disciplinas, trigger de creación automática y políticas RLS.
-- 3. En el Dashboard de Supabase (Authentication -> URL Configuration):
--    - Site URL: http://localhost:8080
--    - Redirect URLs:
--        http://localhost:8080/**
--        http://127.0.0.1:8080/**
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- [A] INSPECCIÓN PREVIA (solo lectura — puedes ejecutarlo por separado)
-- ------------------------------------------------------------------------------
-- Columnas actuales de public.perfiles:
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'perfiles'
-- ORDER BY ordinal_position;
--
-- Claves foráneas actuales de public.perfiles:
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'public.perfiles'::regclass;
--
-- Políticas RLS actuales en tablas relevantes:
-- SELECT tablename, policyname, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public'
--   AND tablename IN ('perfiles', 'perfiles_disciplinas', 'espacios', 'disciplinas', 'espacios_disciplinas', 'convocatorias')
-- ORDER BY tablename, policyname;
--
-- Triggers actuales sobre auth.users:
-- SELECT trigger_name, event_manipulation, action_statement
-- FROM information_schema.triggers
-- WHERE event_object_schema = 'auth' AND event_object_table = 'users';

-- ------------------------------------------------------------------------------
-- [B] ESTRUCTURA MÍNIMA Y RELACIONES (idempotente, sin eliminar datos)
-- ------------------------------------------------------------------------------
-- Columnas ya verificadas vía API en public.perfiles:
--   id, email, nombre_completo, biografia, ciudad_residencia, created_at
--
-- Asegurar que public.perfiles existe solo si no estuviera creada:
CREATE TABLE IF NOT EXISTS public.perfiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  nombre_completo text,
  ciudad_residencia text,
  biografia text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Asegurar columnas mínimas si faltase alguna (sin alterar las existentes):
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS nombre_completo text,
  ADD COLUMN IF NOT EXISTS ciudad_residencia text,
  ADD COLUMN IF NOT EXISTS biografia text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- Asegurar FK perfiles.id -> auth.users(id) ON DELETE CASCADE si no existía:
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    WHERE c.conrelid = 'public.perfiles'::regclass
      AND c.contype = 'f'
      AND c.confrelid = 'auth.users'::regclass
  ) THEN
    ALTER TABLE public.perfiles
      ADD CONSTRAINT perfiles_id_fkey
      FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END
$$;

-- Relación N:M de disciplinas artísticas del perfil
-- Reutiliza el mismo patrón normalizado que public.espacios_disciplinas:
CREATE TABLE IF NOT EXISTS public.perfiles_disciplinas (
  perfil_id uuid NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
  disciplina_id uuid NOT NULL REFERENCES public.disciplinas(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (perfil_id, disciplina_id)
);

CREATE INDEX IF NOT EXISTS perfiles_disciplinas_disciplina_id_idx
  ON public.perfiles_disciplinas (disciplina_id);

-- ------------------------------------------------------------------------------
-- [C] TRIGGER AUTOMÁTICO: creación de perfil al registrarse en auth.users
-- ------------------------------------------------------------------------------
-- Se coloca en un esquema privado (no expuesto por Data API) y se revoca
-- la ejecución directa a PUBLIC, anon y authenticated.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.perfiles (id, email, nombre_completo, ciudad_residencia, biografia)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(
      NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'nombre_completo', '')), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Artista'
    ),
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'ciudad_residencia', '')), ''),
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'biografia', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_user();

-- ------------------------------------------------------------------------------
-- [D] PERMISOS DATA API Y POLÍTICAS RLS (mínimo privilegio)
-- ------------------------------------------------------------------------------
-- Tablas privadas de usuario: solo el propio usuario autenticado con auth.uid()
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles_disciplinas ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.perfiles FROM anon;
REVOKE ALL ON public.perfiles_disciplinas FROM anon;
REVOKE DELETE ON public.perfiles FROM authenticated;
REVOKE UPDATE ON public.perfiles_disciplinas FROM authenticated;

GRANT SELECT, INSERT, UPDATE ON public.perfiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.perfiles_disciplinas TO authenticated;

-- Políticas de public.perfiles (TO authenticated + (select auth.uid()) = id)
DROP POLICY IF EXISTS "Perfil propio: lectura" ON public.perfiles;
CREATE POLICY "Perfil propio: lectura"
  ON public.perfiles
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Perfil propio: insercion" ON public.perfiles;
CREATE POLICY "Perfil propio: insercion"
  ON public.perfiles
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Perfil propio: actualizacion" ON public.perfiles;
CREATE POLICY "Perfil propio: actualizacion"
  ON public.perfiles
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- Políticas de public.perfiles_disciplinas
DROP POLICY IF EXISTS "Disciplinas de perfil propio: lectura" ON public.perfiles_disciplinas;
CREATE POLICY "Disciplinas de perfil propio: lectura"
  ON public.perfiles_disciplinas
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = perfil_id);

DROP POLICY IF EXISTS "Disciplinas de perfil propio: insercion" ON public.perfiles_disciplinas;
CREATE POLICY "Disciplinas de perfil propio: insercion"
  ON public.perfiles_disciplinas
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = perfil_id);

DROP POLICY IF EXISTS "Disciplinas de perfil propio: eliminacion" ON public.perfiles_disciplinas;
CREATE POLICY "Disciplinas de perfil propio: eliminacion"
  ON public.perfiles_disciplinas
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = perfil_id);

-- Verificar que las tablas públicas mantienen RLS y lectura pública:
ALTER TABLE public.espacios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disciplinas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.espacios_disciplinas ENABLE ROW LEVEL SECURITY;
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

DROP POLICY IF EXISTS "Lectura pública de espacios_disciplinas" ON public.espacios_disciplinas;
CREATE POLICY "Lectura pública de espacios_disciplinas"
  ON public.espacios_disciplinas
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Lectura pública de convocatorias" ON public.convocatorias;
CREATE POLICY "Lectura pública de convocatorias"
  ON public.convocatorias
  FOR SELECT
  TO anon, authenticated
  USING (true);
