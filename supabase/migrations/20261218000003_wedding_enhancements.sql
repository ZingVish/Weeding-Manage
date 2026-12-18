-- Wedding Enhancements Migration:
-- #1 Coordinators Contact Card, #4 Weather Tip, #5 Couple Story & Gallery, #8 Wedding Checklist Tasks
-- Run this in Supabase Dashboard -> SQL Editor.

ALTER TABLE wedding_settings
  ADD COLUMN IF NOT EXISTS weather_tip text NOT NULL DEFAULT 'Late January evenings can be pleasantly cool — please carry a light shawl or jacket for outdoor ceremonies.',
  ADD COLUMN IF NOT EXISTS coordinators jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS couple_story jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS gallery_photos jsonb NOT NULL DEFAULT '[]'::jsonb;

-- #8 Wedding Checklist & Task Assigner
CREATE TABLE IF NOT EXISTS wedding_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) > 0),
  category text NOT NULL DEFAULT 'General',
  assignee text NOT NULL DEFAULT '',
  due_date date,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Done')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_wedding_tasks_updated_at ON wedding_tasks;
CREATE TRIGGER trg_wedding_tasks_updated_at
  BEFORE UPDATE ON wedding_tasks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE wedding_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS wedding_tasks_deny_anon_select ON wedding_tasks;
CREATE POLICY wedding_tasks_deny_anon_select ON wedding_tasks
  FOR SELECT TO anon USING (false);

DROP POLICY IF EXISTS wedding_tasks_admin_all ON wedding_tasks;
CREATE POLICY wedding_tasks_admin_all ON wedding_tasks
  FOR ALL TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE wedding_tasks TO authenticated;

-- Update get_invite_by_code RPC to return weather_tip, coordinators, couple_story, and gallery_photos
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
    'welcome_message', ws.welcome_message,
    'shagun_upi_id', ws.shagun_upi_id,
    'shagun_payee_name', ws.shagun_payee_name,
    'shagun_note', ws.shagun_note,
    'weather_tip', ws.weather_tip,
    'coordinators', ws.coordinators,
    'couple_story', ws.couple_story,
    'gallery_photos', ws.gallery_photos
  )
  INTO v_settings
  FROM wedding_settings ws
  WHERE ws.id = 1;

  IF v_settings IS NULL THEN
    v_settings := jsonb_build_object(
      'id', 1,
      'couple_names', 'Our Wedding',
      'wedding_date', '2027-01-31',
      'venue_city', '',
      'photo_upload_url', '',
      'welcome_message', 'With the blessings of our families, we invite you to celebrate our union.',
      'shagun_upi_id', '',
      'shagun_payee_name', '',
      'shagun_note', '',
      'weather_tip', '',
      'coordinators', '[]'::jsonb,
      'couple_story', '[]'::jsonb,
      'gallery_photos', '[]'::jsonb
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
