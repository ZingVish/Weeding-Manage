-- Add Digital Shagun (UPI Payment QR) settings to wedding_settings
-- Run this in Supabase Dashboard -> SQL Editor for existing databases.

ALTER TABLE wedding_settings
  ADD COLUMN IF NOT EXISTS shagun_upi_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shagun_payee_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shagun_note text NOT NULL DEFAULT 'Your blessings mean the world to us. If you wish to send a digital Shagun (Lifafa), scan the QR or pay via any UPI app.';

-- Update get_invite_by_code RPC to return the new Shagun UPI fields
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
    'shagun_note', ws.shagun_note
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
      'welcome_message', 'With the blessings of our families, we invite you to celebrate our union.',
      'shagun_upi_id', '',
      'shagun_payee_name', '',
      'shagun_note', 'Your blessings mean the world to us. If you wish to send a digital Shagun (Lifafa), scan the QR or pay via any UPI app.'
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
