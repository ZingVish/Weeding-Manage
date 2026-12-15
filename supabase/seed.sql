-- Seed Data for Indian Wedding Management & Smart RSVP Web Application
-- Replace 'admin@example.com' below with your actual Supabase Auth admin email before running in production.

INSERT INTO admin_users (email)
VALUES ('admin@example.com')
ON CONFLICT (email) DO NOTHING;

INSERT INTO wedding_settings (
  id,
  couple_names,
  wedding_date,
  venue_city,
  photo_upload_url,
  welcome_message
)
VALUES (
  1,
  'Aarav & Ananya',
  '2027-01-31',
  'Udaipur, Rajasthan',
  'https://drive.google.com/drive/folders/sample-wedding-photos',
  'With the blessings of Smt. & Shri Deshmukh and Smt. & Shri Malhotra, we joyfully invite you to celebrate our wedding festivities in the City of Lakes.'
)
ON CONFLICT (id) DO UPDATE SET
  couple_names = EXCLUDED.couple_names,
  wedding_date = EXCLUDED.wedding_date,
  venue_city = EXCLUDED.venue_city,
  photo_upload_url = EXCLUDED.photo_upload_url,
  welcome_message = EXCLUDED.welcome_message;

-- 4 Royal Indian Wedding Events across Jan 30 - Jan 31, 2027
INSERT INTO events (
  id,
  name,
  date,
  time,
  venue_name,
  google_maps_url,
  dress_code,
  description,
  sort_order
)
VALUES
  (
    'haldi',
    'Haldi Ceremony',
    '2027-01-30',
    '10:00 AM',
    'Courtyard Lawns, Heritage Palace',
    'https://maps.google.com/?q=Udaipur+Heritage+Palace+Courtyard',
    'Yellow & Floral',
    'A sunlit morning of turmeric blessings, folk melodies, and joyful marigold showers.',
    1
  ),
  (
    'sangeet',
    'Sangeet Night',
    '2027-01-30',
    '07:30 PM',
    'Darbar Hall, Royal Udaipur Resort',
    'https://maps.google.com/?q=Udaipur+Darbar+Hall',
    'Indo-Western Glam',
    'An evening of choreographed family dances, live dhol beats, and festive cocktails under the stars.',
    2
  ),
  (
    'wedding',
    'Shaadi / Wedding',
    '2027-01-31',
    '11:00 AM',
    'Royal Pavilion, Lake Pichola',
    'https://maps.google.com/?q=Lake+Pichola+Royal+Pavilion+Udaipur',
    'Traditional Indian Ethnic',
    'Baraat welcome at 10:30 AM followed by the sacred Pheras by the lake.',
    3
  ),
  (
    'reception',
    'Grand Reception',
    '2027-01-31',
    '07:30 PM',
    'Crystal Ballroom, Taj Lake Palace',
    'https://maps.google.com/?q=Taj+Lake+Palace+Udaipur',
    'Formal Indian / Black Tie',
    'A regal evening dinner and toast celebrating the newlyweds.',
    4
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  date = EXCLUDED.date,
  time = EXCLUDED.time,
  venue_name = EXCLUDED.venue_name,
  google_maps_url = EXCLUDED.google_maps_url,
  dress_code = EXCLUDED.dress_code,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;

-- 5 Sample Guests with differing Reception & Event access permissions
INSERT INTO guests (
  invite_code,
  guest_name,
  phone,
  side,
  category,
  max_pax,
  confirmed_pax,
  allowed_events,
  event_rsvps,
  rsvp_status,
  arrival_details,
  hotel_room,
  shagun_amount,
  shagun_note,
  notes
)
VALUES
  (
    'sharma-family',
    'Rajesh & Sunita Sharma',
    '+919876543210',
    'Groom',
    'Family',
    4,
    4,
    '["haldi","sangeet","wedding","reception"]'::jsonb,
    '{"haldi":true,"sangeet":true,"wedding":true,"reception":true}'::jsonb,
    'Confirmed',
    '{"is_outstation":true,"travel_mode":"Flight","arrival_datetime":"2027-01-29T16:30","pickup_needed":true,"cab_coordinator_notes":"Innova Crysta assigned - Driver Vikram (+91 98290 11223)"}'::jsonb,
    'Taj Lake Palace - Room 204',
    11000,
    'Silver coin & Rs. 11,000 lifafa',
    'Groom''s maternal uncle & family'
  ),
  (
    'kapoor-friends',
    'Rohan & Meera Kapoor',
    '+919811122334',
    'Bride',
    'Friends',
    2,
    0,
    '["sangeet","wedding","reception"]'::jsonb,
    '{}'::jsonb,
    'Pending',
    '{}'::jsonb,
    '',
    0,
    '',
    'College friends of Ananya - no Haldi invite'
  ),
  (
    'verma-colleagues',
    'Vikram Verma',
    '+919900112233',
    'Groom',
    'Colleagues',
    2,
    0,
    '["wedding"]'::jsonb,
    '{}'::jsonb,
    'Pending',
    '{}'::jsonb,
    '',
    0,
    '',
    'Office team - Wedding ceremony only (no Reception)'
  ),
  (
    'mehta-vip',
    'Hon. Arvind Mehta & Family',
    '+919820098200',
    'Bride',
    'VIP',
    3,
    3,
    '["haldi","sangeet","wedding","reception"]'::jsonb,
    '{"haldi":true,"sangeet":true,"wedding":true,"reception":true}'::jsonb,
    'Confirmed',
    '{"is_outstation":true,"travel_mode":"Train","arrival_datetime":"2027-01-30T07:15","pickup_needed":true,"cab_coordinator_notes":""}'::jsonb,
    'Oberoi Udaivilas - Suite 108',
    21000,
    'Rs. 21,000 + Pashmina Shawl',
    'VIP family friend - priority airport/station pickup'
  ),
  (
    'singh-relatives',
    'Harpreet Singh & Family',
    '+919765432109',
    'Groom',
    'Family',
    5,
    4,
    '["haldi","sangeet","wedding"]'::jsonb,
    '{"haldi":true,"sangeet":true,"wedding":true}'::jsonb,
    'Confirmed',
    '{"is_outstation":false,"travel_mode":"","arrival_datetime":"","pickup_needed":false}'::jsonb,
    'Heritage Palace - Rooms 12 & 14',
    5100,
    'Rs. 5,100 lifafa',
    'Invited to Haldi, Sangeet & Wedding (no Reception)'
  )
ON CONFLICT (invite_code) DO UPDATE SET
  guest_name = EXCLUDED.guest_name,
  phone = EXCLUDED.phone,
  side = EXCLUDED.side,
  category = EXCLUDED.category,
  max_pax = EXCLUDED.max_pax,
  confirmed_pax = EXCLUDED.confirmed_pax,
  allowed_events = EXCLUDED.allowed_events,
  event_rsvps = EXCLUDED.event_rsvps,
  rsvp_status = EXCLUDED.rsvp_status,
  arrival_details = EXCLUDED.arrival_details,
  hotel_room = EXCLUDED.hotel_room,
  shagun_amount = EXCLUDED.shagun_amount,
  shagun_note = EXCLUDED.shagun_note,
  notes = EXCLUDED.notes;

-- Sample Wishes (3 approved + 1 pending moderation)
INSERT INTO wishes (guest_name, invite_code, message, is_approved)
SELECT * FROM (
  VALUES
    (
      'Rajesh & Sunita Sharma',
      'sharma-family',
      'Wishing Aarav and Ananya a lifetime filled with love, laughter, and endless blessings!',
      true
    ),
    (
      'Hon. Arvind Mehta',
      'mehta-vip',
      'May your journey together in Udaipur mark the start of the happiest chapter of your lives.',
      true
    ),
    (
      'Harpreet Singh',
      'singh-relatives',
      'Heartiest congratulations to both families! Cannot wait to dance at the Sangeet!',
      true
    ),
    (
      'Rohan Kapoor',
      'kapoor-friends',
      'Counting down the days to Udaipur — see you on the dance floor!',
      false
    )
) AS v(guest_name, invite_code, message, is_approved)
WHERE NOT EXISTS (SELECT 1 FROM wishes);

-- 4 Sample Vendor Expenses
INSERT INTO expenses (category, vendor_name, total_amount, paid_amount, due_date, notes)
SELECT * FROM (
  VALUES
    ('Catering', 'Royal Mewar Hospitality', 850000::numeric, 400000::numeric, '2027-01-20'::date, 'Includes Haldi lunch, Sangeet gala & Wedding feast'),
    ('Decor', 'Marigold & Velvet Designs', 450000::numeric, 200000::numeric, '2027-01-25'::date, 'Mandap floral architecture & fairy lights'),
    ('Photography', 'Lens & Legacy Studios', 320000::numeric, 150000::numeric, '2027-01-28'::date, 'Candid + drone + same-day edit reel'),
    ('Venue', 'Lake Pichola Heritage Resort', 1200000::numeric, 600000::numeric, '2027-01-15'::date, 'Block booking for 35 rooms & Courtyard Lawns')
) AS v(category, vendor_name, total_amount, paid_amount, due_date, notes)
WHERE NOT EXISTS (SELECT 1 FROM expenses);
