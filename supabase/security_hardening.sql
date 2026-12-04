-- =============================================================================
-- Saffron & Ember Dining — Supabase Security Hardening
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor).
-- =============================================================================

-- 1. Schema & Sequence Privileges
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- =============================================================================
-- 2. Scoped RLS Policies on `bookings`
--    - Public booking form can INSERT new bookings.
--    - Staff/Admin dashboard can SELECT and DELETE bookings.
--    - No public UPDATE is permitted.
-- =============================================================================
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'bookings'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.bookings', pol.policyname);
  END LOOP;
END $$;

REVOKE ALL ON public.bookings FROM PUBLIC;
REVOKE UPDATE ON public.bookings FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.bookings TO anon, authenticated;

CREATE POLICY "Allow public booking creation"
  ON public.bookings
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(customer_name)) > 0
    AND char_length(trim(contact_info)) > 0
    AND party_size BETWEEN 1 AND 10
  );

CREATE POLICY "Allow reading bookings for dashboard"
  ON public.bookings
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow deleting bookings for dashboard"
  ON public.bookings
  FOR DELETE
  TO anon, authenticated
  USING (true);

-- =============================================================================
-- 3. Tightened RLS on `staff_members`
--    - Block all direct anon/authenticated SELECT, INSERT, UPDATE, DELETE calls.
--    - All staff lookups and mutations go strictly through SECURITY DEFINER RPCs.
-- =============================================================================
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'staff_members'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.staff_members', pol.policyname);
  END LOOP;
END $$;

REVOKE ALL ON public.staff_members FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 4. SECURITY DEFINER RPC Functions
-- =============================================================================

DROP FUNCTION IF EXISTS public.verify_worker_login(TEXT);
DROP FUNCTION IF EXISTS public.get_all_staff(TEXT);
DROP FUNCTION IF EXISTS public.add_staff_member(TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.remove_staff_member(TEXT, TEXT);

-- a) Verify a single Worker ID (case-insensitive, trimmed) and return only
--    worker_id, name, and role.
CREATE OR REPLACE FUNCTION public.verify_worker_login(p_worker_id TEXT)
RETURNS TABLE (
  worker_id TEXT,
  name TEXT,
  role TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_worker_id TEXT := UPPER(TRIM(COALESCE(p_worker_id, '')));
BEGIN
  IF v_worker_id = '' THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    s.worker_id::TEXT,
    s.name::TEXT,
    s.role::TEXT
  FROM public.staff_members AS s
  WHERE UPPER(TRIM(s.worker_id)) = v_worker_id
    AND s.is_active = true
  LIMIT 1;
END;
$$;

-- b) Return all active staff members only if p_caller_id is an active Manager.
CREATE OR REPLACE FUNCTION public.get_all_staff(p_caller_id TEXT)
RETURNS TABLE (
  worker_id TEXT,
  name TEXT,
  role TEXT,
  is_active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id TEXT := UPPER(TRIM(COALESCE(p_caller_id, '')));
  v_is_manager BOOLEAN := false;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_members AS s
    WHERE UPPER(TRIM(s.worker_id)) = v_caller_id
      AND s.is_active = true
      AND LOWER(TRIM(s.role)) = 'manager'
  ) INTO v_is_manager;

  IF NOT v_is_manager THEN
    RAISE EXCEPTION 'Unauthorized: Manager access required.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    s.worker_id::TEXT,
    s.name::TEXT,
    s.role::TEXT,
    s.is_active
  FROM public.staff_members AS s
  WHERE s.is_active = true
  ORDER BY s.worker_id ASC;
END;
$$;

-- c) Add a new staff member (or reactivate an inactive one) only if p_caller_id
--    is an active Manager.
CREATE OR REPLACE FUNCTION public.add_staff_member(
  p_caller_id TEXT,
  p_worker_id TEXT,
  p_name TEXT,
  p_role TEXT
)
RETURNS TABLE (
  worker_id TEXT,
  name TEXT,
  role TEXT,
  is_active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id TEXT := UPPER(TRIM(COALESCE(p_caller_id, '')));
  v_worker_id TEXT := UPPER(TRIM(COALESCE(p_worker_id, '')));
  v_name TEXT := TRIM(COALESCE(p_name, ''));
  v_role TEXT := CASE
    WHEN LOWER(TRIM(COALESCE(p_role, ''))) = 'manager' THEN 'Manager'
    ELSE 'Staff'
  END;
  v_is_manager BOOLEAN := false;
  v_existing_active BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_members AS s
    WHERE UPPER(TRIM(s.worker_id)) = v_caller_id
      AND s.is_active = true
      AND LOWER(TRIM(s.role)) = 'manager'
  ) INTO v_is_manager;

  IF NOT v_is_manager THEN
    RAISE EXCEPTION 'Unauthorized: Manager access required.'
      USING ERRCODE = '42501';
  END IF;

  IF v_worker_id = '' OR v_name = '' THEN
    RAISE EXCEPTION 'Worker ID and Name are required.'
      USING ERRCODE = '22023';
  END IF;

  SELECT s.is_active
  INTO v_existing_active
  FROM public.staff_members AS s
  WHERE UPPER(TRIM(s.worker_id)) = v_worker_id
  LIMIT 1;

  IF FOUND THEN
    IF v_existing_active THEN
      RAISE EXCEPTION 'Worker ID "%" already exists.', v_worker_id
        USING ERRCODE = '23505';
    ELSE
      UPDATE public.staff_members AS s
      SET
        worker_id = v_worker_id,
        name = v_name,
        role = v_role,
        is_active = true
      WHERE UPPER(TRIM(s.worker_id)) = v_worker_id;
    END IF;
  ELSE
    INSERT INTO public.staff_members (worker_id, name, role, is_active)
    VALUES (v_worker_id, v_name, v_role, true);
  END IF;

  RETURN QUERY
  SELECT
    s.worker_id::TEXT,
    s.name::TEXT,
    s.role::TEXT,
    s.is_active
  FROM public.staff_members AS s
  WHERE UPPER(TRIM(s.worker_id)) = v_worker_id
  LIMIT 1;
END;
$$;

-- d) Remove a staff member only if p_caller_id is an active Manager, blocking
--    deletion of OWNER-001 and self-deletion.
CREATE OR REPLACE FUNCTION public.remove_staff_member(
  p_caller_id TEXT,
  p_target_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id TEXT := UPPER(TRIM(COALESCE(p_caller_id, '')));
  v_target_id TEXT := UPPER(TRIM(COALESCE(p_target_id, '')));
  v_is_manager BOOLEAN := false;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_members AS s
    WHERE UPPER(TRIM(s.worker_id)) = v_caller_id
      AND s.is_active = true
      AND LOWER(TRIM(s.role)) = 'manager'
  ) INTO v_is_manager;

  IF NOT v_is_manager THEN
    RAISE EXCEPTION 'Unauthorized: Manager access required.'
      USING ERRCODE = '42501';
  END IF;

  IF v_target_id = '' THEN
    RAISE EXCEPTION 'Target Worker ID is required.'
      USING ERRCODE = '22023';
  END IF;

  IF v_target_id = 'OWNER-001' THEN
    RAISE EXCEPTION 'Cannot remove primary owner account (OWNER-001).'
      USING ERRCODE = '42501';
  END IF;

  IF v_target_id = v_caller_id THEN
    RAISE EXCEPTION 'You cannot remove your own active Worker ID.'
      USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.staff_members AS s
  WHERE UPPER(TRIM(s.worker_id)) = v_target_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Worker ID "%" was not found.', v_target_id
      USING ERRCODE = 'P0002';
  END IF;

  RETURN true;
END;
$$;

-- Restrict RPC execution explicitly to anon and authenticated roles
REVOKE ALL ON FUNCTION public.verify_worker_login(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_all_staff(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.add_staff_member(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.remove_staff_member(TEXT, TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.verify_worker_login(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_staff(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_staff_member(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.remove_staff_member(TEXT, TEXT) TO anon, authenticated;
