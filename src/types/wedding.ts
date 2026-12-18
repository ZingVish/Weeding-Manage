export type WeddingSide = 'Groom' | 'Bride';

export type GuestCategory = 'Family' | 'Friends' | 'Colleagues' | 'VIP';

export type RsvpStatus = 'Pending' | 'Confirmed' | 'Declined';

export type ExpenseCategory =
  | 'Catering'
  | 'Decor'
  | 'Photography'
  | 'Venue'
  | 'Clothing'
  | 'Misc';

export type TravelMode = 'Flight' | 'Train' | 'Car' | 'Bus' | 'Other' | '';

export interface ArrivalDetails {
  is_outstation?: boolean;
  travel_mode?: TravelMode;
  arrival_datetime?: string;
  pickup_needed?: boolean;
  cab_coordinator_notes?: string;
}

export interface WeddingEvent {
  id: string;
  name: string;
  date: string;
  time: string;
  venue_name: string;
  google_maps_url: string;
  dress_code: string;
  description: string;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface GuestRecord {
  id: string;
  invite_code: string;
  guest_name: string;
  phone: string;
  side: WeddingSide;
  category: GuestCategory;
  max_pax: number;
  confirmed_pax: number;
  allowed_events: string[];
  event_rsvps: Record<string, boolean>;
  rsvp_status: RsvpStatus;
  arrival_details: ArrivalDetails;
  hotel_room: string;
  shagun_amount: number;
  shagun_note: string;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export type PublicGuestInvite = Omit<
  GuestRecord,
  'shagun_amount' | 'shagun_note' | 'notes'
>;

export interface WishRecord {
  id: string;
  guest_name: string;
  invite_code: string;
  message: string;
  is_approved: boolean;
  created_at: string;
}

export type PublicWish = Omit<WishRecord, 'invite_code'>;

export interface ExpenseRecord {
  id: string;
  category: ExpenseCategory;
  vendor_name: string;
  total_amount: number;
  paid_amount: number;
  due_date: string | null;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface CoordinatorContact {
  name: string;
  role: string;
  phone: string;
}

export interface StoryMilestone {
  year: string;
  title: string;
  description: string;
}

export interface GalleryPhoto {
  url: string;
  caption: string;
}

export type TaskStatus = 'Pending' | 'Done';

export interface WeddingTaskRecord {
  id: string;
  title: string;
  category: string;
  assignee: string;
  due_date: string | null;
  status: TaskStatus;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface WeddingSettings {
  id: number;
  couple_names: string;
  wedding_date: string;
  venue_city: string;
  photo_upload_url: string;
  welcome_message: string;
  shagun_upi_id?: string;
  shagun_payee_name?: string;
  shagun_note?: string;
  weather_tip?: string;
  coordinators?: CoordinatorContact[];
  couple_story?: StoryMilestone[];
  gallery_photos?: GalleryPhoto[];
  updated_at?: string;
}

export interface InviteBundle {
  guest: PublicGuestInvite;
  events: WeddingEvent[];
  settings: WeddingSettings;
  wishes: PublicWish[];
}

export interface RsvpSubmissionInput {
  rsvp_status: RsvpStatus;
  confirmed_pax: number;
  event_rsvps: Record<string, boolean>;
  arrival_details: ArrivalDetails;
}

export interface EventPlateCount {
  eventId: string;
  eventName: string;
  date: string;
  confirmedPax: number;
}

export interface AdminOverviewStats {
  totalInvitedPax: number;
  totalConfirmedPax: number;
  pendingRsvpsCount: number;
  confirmedGuestsCount: number;
  declinedGuestsCount: number;
  pickupRequestsCount: number;
  eventPlateCounts: EventPlateCount[];
}
