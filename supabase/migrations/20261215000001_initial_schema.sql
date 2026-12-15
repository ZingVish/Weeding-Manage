-- Initial Schema, Strict RLS Policies, and SECURITY DEFINER RPCs
-- Indian Wedding Management & Smart RSVP Web Application

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS events (
  id text PRIMARY KEY,
  name text NOT NULL,
  date date NOT NULL,
  time text NOT NULL,
  venue_name text NOT NULL,
  google_maps_url text NOT NULL DEFAULT '',
  dress_code text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code text UNIQUE NOT NULL,
  guest_name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  side text NOT NULL CHECK (side IN ('Groom', 'Bride')),
  category text NOT NULL CHECK (category IN ('Family', 'Friends', 'Colleagues', 'VIP')),
  max_pax integer NOT NULL DEFAULT 1 CHECK (max_pax >= 1),
  confirmed_pax integer NOT NULL DEFAULT 0 CHECK (confirmed_pax >= 0 AND confirmed_pax <= max_pax),
  allowed_events jsonb NOT NULL DEFAULT '[]'::jsonb,
  event_rsvps jsonb NOT NULL DEFAULT '{}'::jsonb,
  rsvp_status text NOT NULL DEFAULT 'Pending' CHECK (rsvp_status IN ('Pending', 'Confirmed', 'Declined')),
  arrival_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  hotel_room text NOT NULL DEFAULT '',
  shagun_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (shagun_amount >= 0),
  shagun_note text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_guests_invite_code_lower ON guests (lower(invite_code));

CREATE TABLE IF NOT EXISTS wishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_name text NOT NULL,
  invite_code text NOT NULL DEFAULT '',
  message text NOT NULL CHECK (char_length(btrim(message, E' \t\r\n')) > 0),
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('Catering', 'Decor', 'Photography', 'Venue', 'Clothing', 'Misc')),
  vendor_name text NOT NULL,
  total_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  paid_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  due_date date,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wedding_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  couple_names text NOT NULL DEFAULT 'Aarav & Ananya',
  wedding_date date NOT NULL DEFAULT '2027-01-31',
  venue_city text NOT NULL DEFAULT 'Udaipur, Rajasthan',
  photo_upload_url text NOT NULL DEFAULT 'https://drive.google.com',
  welcome_message text NOT NULL DEFAULT 'With the blessings of our families, we invite you to celebrate our union.',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_users (
  email text PRIMARY KEY CHECK (email = lower(trim(email))),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 2. Updated-At Trigger
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_events_updated_at ON events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_guests_updated_at ON guests;
CREATE TRIGGER trg_guests_updated_at
  BEFORE UPDATE ON guests
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_expenses_updated_at ON expenses;
CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_wedding_settings_updated_at ON wedding_settings;
CREATE TRIGGER trg_wedding_settings_updated_at
  BEFORE UPDATE ON wedding_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Admin Helper & Strict Row-Level Security (RLS)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    OR EXISTS (
      SELECT 1
      FROM admin_users
      WHERE email = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedding_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- guests RLS
DROP POLICY IF EXISTS guests_deny_anon_select ON guests;
CREATE POLICY guests_deny_anon_select ON guests
  FOR SELECT TO anon USING (false);

DROP POLICY IF EXISTS guests_admin_all ON guests;
CREATE POLICY guests_admin_all ON guests
  FOR ALL TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- expenses RLS
DROP POLICY IF EXISTS expenses_deny_anon_select ON expenses;
CREATE POLICY expenses_deny_anon_select ON expenses
  FOR SELECT TO anon USING (false);

DROP POLICY IF EXISTS expenses_admin_all ON expenses;
CREATE POLICY expenses_admin_all ON expenses
  FOR ALL TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- events RLS
DROP POLICY IF EXISTS events_deny_anon_select ON events;
CREATE POLICY events_deny_anon_select ON events
  FOR SELECT TO anon USING (false);

DROP POLICY IF EXISTS events_admin_all ON events;
CREATE POLICY events_admin_all ON events
  FOR ALL TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- wishes RLS
DROP POLICY IF EXISTS wishes_deny_anon_select ON wishes;
CREATE POLICY wishes_deny_anon_select ON wishes
  FOR SELECT TO anon USING (false);

DROP POLICY IF EXISTS wishes_admin_all ON wishes;
CREATE POLICY wishes_admin_all ON wishes
  FOR ALL TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- wedding_settings RLS
DROP POLICY IF EXISTS settings_anon_read ON wedding_settings;
CREATE POLICY settings_anon_read ON wedding_settings
  FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS settings_admin_all ON wedding_settings;
CREATE POLICY settings_admin_all ON wedding_settings
  FOR ALL TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- admin_users RLS (anon denied; authenticated admins read-only)
DROP POLICY IF EXISTS admin_users_admin_read ON admin_users;
CREATE POLICY admin_users_admin_read ON admin_users
  FOR SELECT TO authenticated
  USING (is_admin());

-- ---------------------------------------------------------------------------
-- 4. SECURITY DEFINER RPC Functions
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION get_invite_by_code(p_invite_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text;
  v_guest guests%ROWTYPE;
  v_guest_json jsonb;
  v_events jsonb;
  v_settings jsonb;
  v_wishes jsonb;
BEGIN
  IF p_invite_code IS NULL OR trim(p_invite_code) = '' THEN
    RETURN NULL;
  END IF;

  v_code := lower(trim(p_invite_code));

  SELECT *
  INTO v_guest
  FROM guests
  WHERE lower(invite_code) = v_code
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_guest_json := jsonb_build_object(
    'id', v_guest.id,
    'invite_code', v_guest.invite_code,
    'guest_name', v_guest.guest_name,
    'phone', v_guest.phone,
    'side', v_guest.side,
    'category', v_guest.category,
    'max_pax', v_guest.max_pax,
    'confirmed_pax', v_guest.confirmed_pax,
    'allowed_events', v_guest.allowed_events,
    'event_rsvps', v_guest.event_rsvps,
    'rsvp_status', v_guest.rsvp_status,
    'arrival_details', v_guest.arrival_details,
    'hotel_room', v_guest.hotel_room,
    'created_at', v_guest.created_at,
    'updated_at', v_guest.updated_at
  );

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', e.id,
        'name', e.name,
        'date', e.date,
        'time', e.time,
        'venue_name', e.venue_name,
        'google_maps_url', e.google_maps_url,
        'dress_code', e.dress_code,
        'description', e.description,
        'sort_order', e.sort_order
      )
      ORDER BY e.sort_order ASC, e.date ASC
    ),
    '[]'::jsonb
  )
  INTO v_events
  FROM events e
  WHERE e.id IN (
    SELECT jsonb_array_elements_text(v_guest.allowed_events)
  );

  SELECT jsonb_build_object(
    'id', ws.id,
    'couple_names', ws.couple_names,
    'wedding_date', ws.wedding_date,
    'venue_city', ws.venue_city,
    'photo_upload_url', ws.photo_upload_url,
    'welcome_message', ws.welcome_message
  )
  INTO v_settings
  FROM wedding_settings ws
  WHERE ws.id = 1;

  IF v_settings IS NULL THEN
    v_settings := jsonb_build_object(
      'id', 1,
      'couple_names', 'Aarav & Ananya',
      'wedding_date', '2027-01-31',
      'venue_city', 'Udaipur, Rajasthan',
      'photo_upload_url', 'https://drive.google.com',
      'welcome_message', 'With the blessings of our families, we invite you to celebrate our union.'
    );
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', w.id,
        'guest_name', w.guest_name,
        'message', w.message,
        'is_approved', w.is_approved,
        'created_at', w.created_at
      )
      ORDER BY w.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_wishes
  FROM (
    SELECT id, guest_name, message, is_approved, created_at
    FROM wishes
    WHERE is_approved = true
    ORDER BY created_at DESC
    LIMIT 50
  ) w;

  RETURN jsonb_build_object(
    'guest', v_guest_json,
    'events', v_events,
    'settings', v_settings,
    'wishes', v_wishes
  );
END;
$$;

CREATE OR REPLACE FUNCTION submit_guest_rsvp(
  p_invite_code text,
  p_rsvp_status text,
  p_confirmed_pax integer,
  p_event_rsvps jsonb,
  p_arrival_details jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text;
  v_guest guests%ROWTYPE;
  v_key text;
  v_sanitized_events jsonb := '{}'::jsonb;
  v_has_attending_event boolean := false;
  v_final_pax integer;
  v_is_outstation boolean;
  v_travel_mode text;
  v_arrival_datetime text;
  v_pickup_needed boolean;
  v_merged_arrival jsonb;
  v_updated guests%ROWTYPE;
BEGIN
  IF p_invite_code IS NULL OR trim(p_invite_code) = '' THEN
    RAISE EXCEPTION 'invite_code is required';
  END IF;

  IF p_confirmed_pax IS NULL THEN
    RAISE EXCEPTION 'confirmed_pax is required';
  END IF;

  IF p_event_rsvps IS NULL OR jsonb_typeof(p_event_rsvps) <> 'object' THEN
    RAISE EXCEPTION 'event_rsvps must be a JSON object';
  END IF;

  IF p_arrival_details IS NULL OR jsonb_typeof(p_arrival_details) <> 'object' THEN
    RAISE EXCEPTION 'arrival_details must be a JSON object';
  END IF;

  IF p_rsvp_status IS NULL OR p_rsvp_status NOT IN ('Confirmed', 'Declined', 'Pending') THEN
    RAISE EXCEPTION 'invalid rsvp_status';
  END IF;

  v_code := lower(trim(p_invite_code));

  SELECT *
  INTO v_guest
  FROM guests
  WHERE lower(invite_code) = v_code
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invite not found';
  END IF;

  IF p_confirmed_pax < 0 OR p_confirmed_pax > v_guest.max_pax THEN
    RAISE EXCEPTION 'confirmed_pax out of allowed range (0..%)', v_guest.max_pax;
  END IF;

  FOR v_key IN SELECT jsonb_object_keys(p_event_rsvps)
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements_text(v_guest.allowed_events) AS ae(val)
      WHERE ae.val = v_key
    ) THEN
      RAISE EXCEPTION 'uninvited event in rsvp: %', v_key;
    END IF;
    IF jsonb_typeof(p_event_rsvps -> v_key) <> 'boolean' THEN
      RAISE EXCEPTION 'event_rsvps value for % must be boolean', v_key;
    END IF;
  END LOOP;

  FOR v_key IN SELECT jsonb_array_elements_text(v_guest.allowed_events)
  LOOP
    IF p_rsvp_status = 'Declined' THEN
      v_sanitized_events := v_sanitized_events || jsonb_build_object(v_key, false);
    ELSE
      IF p_event_rsvps ? v_key AND (p_event_rsvps ->> v_key)::boolean THEN
        v_sanitized_events := v_sanitized_events || jsonb_build_object(v_key, true);
        v_has_attending_event := true;
      ELSE
        v_sanitized_events := v_sanitized_events || jsonb_build_object(v_key, false);
      END IF;
    END IF;
  END LOOP;

  IF p_rsvp_status = 'Confirmed' THEN
    IF p_confirmed_pax < 1 THEN
      RAISE EXCEPTION 'confirmed_pax must be at least 1 when Confirmed';
    END IF;
    IF NOT v_has_attending_event THEN
      RAISE EXCEPTION 'at least one allowed event must be selected when Confirmed';
    END IF;
    v_final_pax := p_confirmed_pax;
  ELSIF p_rsvp_status = 'Declined' THEN
    v_final_pax := 0;
  ELSE
    v_final_pax := p_confirmed_pax;
  END IF;

  IF p_arrival_details ? 'is_outstation' AND jsonb_typeof(p_arrival_details -> 'is_outstation') <> 'boolean' THEN
    RAISE EXCEPTION 'arrival_details.is_outstation must be boolean';
  END IF;
  IF p_arrival_details ? 'pickup_needed' AND jsonb_typeof(p_arrival_details -> 'pickup_needed') <> 'boolean' THEN
    RAISE EXCEPTION 'arrival_details.pickup_needed must be boolean';
  END IF;

  v_is_outstation := CASE
    WHEN p_arrival_details ? 'is_outstation' THEN (p_arrival_details ->> 'is_outstation')::boolean
    ELSE false
  END;
  v_travel_mode := CASE
    WHEN v_is_outstation THEN coalesce(trim(p_arrival_details ->> 'travel_mode'), '')
    ELSE ''
  END;
  v_arrival_datetime := CASE
    WHEN v_is_outstation THEN coalesce(trim(p_arrival_details ->> 'arrival_datetime'), '')
    ELSE ''
  END;
  v_pickup_needed := CASE
    WHEN p_rsvp_status = 'Declined' OR NOT v_is_outstation THEN false
    WHEN p_arrival_details ? 'pickup_needed' THEN (p_arrival_details ->> 'pickup_needed')::boolean
    ELSE false
  END;

  v_merged_arrival := coalesce(v_guest.arrival_details, '{}'::jsonb) || jsonb_build_object(
    'is_outstation', v_is_outstation,
    'travel_mode', v_travel_mode,
    'arrival_datetime', v_arrival_datetime,
    'pickup_needed', v_pickup_needed
  );

  UPDATE guests
  SET
    rsvp_status = p_rsvp_status,
    confirmed_pax = v_final_pax,
    event_rsvps = v_sanitized_events,
    arrival_details = v_merged_arrival
  WHERE id = v_guest.id
  RETURNING * INTO v_updated;

  RETURN jsonb_build_object(
    'id', v_updated.id,
    'invite_code', v_updated.invite_code,
    'guest_name', v_updated.guest_name,
    'phone', v_updated.phone,
    'side', v_updated.side,
    'category', v_updated.category,
    'max_pax', v_updated.max_pax,
    'confirmed_pax', v_updated.confirmed_pax,
    'allowed_events', v_updated.allowed_events,
    'event_rsvps', v_updated.event_rsvps,
    'rsvp_status', v_updated.rsvp_status,
    'arrival_details', v_updated.arrival_details,
    'hotel_room', v_updated.hotel_room,
    'created_at', v_updated.created_at,
    'updated_at', v_updated.updated_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION submit_guest_wish(
  p_invite_code text,
  p_guest_name text,
  p_message text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text;
  v_clean_name text;
  v_clean_message text;
  v_wish wishes%ROWTYPE;
BEGIN
  IF p_invite_code IS NULL OR trim(p_invite_code) = '' THEN
    RAISE EXCEPTION 'invite_code is required';
  END IF;

  v_code := lower(trim(p_invite_code));
  IF NOT EXISTS (SELECT 1 FROM guests WHERE lower(invite_code) = v_code) THEN
    RAISE EXCEPTION 'invalid invite_code';
  END IF;

  v_clean_name := btrim(coalesce(p_guest_name, ''), E' \t\r\n');
  IF v_clean_name = '' THEN
    RAISE EXCEPTION 'guest_name is required';
  END IF;

  v_clean_message := btrim(coalesce(p_message, ''), E' \t\r\n');
  IF char_length(v_clean_message) < 1 OR char_length(v_clean_message) > 500 THEN
    RAISE EXCEPTION 'message must be between 1 and 500 characters';
  END IF;

  INSERT INTO wishes (guest_name, invite_code, message, is_approved)
  VALUES (v_clean_name, v_code, v_clean_message, false)
  RETURNING * INTO v_wish;

  RETURN jsonb_build_object(
    'id', v_wish.id,
    'guest_name', v_wish.guest_name,
    'message', v_wish.message,
    'is_approved', v_wish.is_approved,
    'created_at', v_wish.created_at
  );
END;
$$;

-- Explicit table & schema grants (RLS policies above still enforce strict access control)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE events, guests, wishes, expenses, wedding_settings TO authenticated;
GRANT SELECT ON TABLE admin_users TO authenticated;
GRANT SELECT ON TABLE wedding_settings TO anon;

GRANT EXECUTE ON FUNCTION get_invite_by_code(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION submit_guest_rsvp(text, text, integer, jsonb, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION submit_guest_wish(text, text, text) TO anon, authenticated;
