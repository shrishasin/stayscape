export type UserRole = "guest" | "host" | "admin";

export type UserStatus = "active" | "suspended";

export type HostVerificationStatus = "verified" | "pending" | "rejected";

export interface ReferralRecord {
  id: string;
  referredName: string;
  date: string;
  rewardPoints: number;
  status: "completed" | "pending";
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  avatar: string;
  role: UserRole;
  status: UserStatus;
  address: string;
  about: string;
  joinedAt: string;
  rewardPoints: number;
  referralCode: string;
  referrals: ReferralRecord[];
  isSuperhost?: boolean;
  hostVerificationStatus?: HostVerificationStatus;
  hostingSince?: string;
  responseRate?: number;
  responseTime?: string;
}

export type PropertyCategory =
  | "Beachfront"
  | "Mountains"
  | "Cabins"
  | "Luxury stays"
  | "Countryside"
  | "Villas"
  | "Farm stays"
  | "Pool properties"
  | "City apartments"
  | "Unique stays";

export type PropertyType = "Entire home" | "Private room" | "Shared room";

export type PropertyStructure =
  | "Apartment"
  | "Villa"
  | "House"
  | "Cottage"
  | "Cabin"
  | "Farm stay"
  | "Other";

export type PropertyCollection =
  | "Weekend getaways"
  | "Luxury escapes"
  | "Romantic stays"
  | "Nature retreats"
  | "Budget-friendly stays"
  | "Workation-friendly stays";

export type PropertyStatus =
  | "approved"
  | "pending"
  | "rejected"
  | "suspended"
  | "inactive";

export type CancellationPolicy = "Flexible" | "Moderate" | "Strict";

export interface PropertyLocation {
  country: string;
  state: string;
  city: string;
  address: string;
  postalCode: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
}

export interface Property {
  id: string;
  hostId: string;
  title: string;
  shortDescription: string;
  description: string;
  category: PropertyCategory;
  propertyType: PropertyType;
  structure: PropertyStructure;
  collections: PropertyCollection[];
  location: PropertyLocation;
  images: string[];
  coverImage: string;
  pricePerNight: number;
  weekendPrice: number;
  seasonalMultiplier?: number;
  specialDates?: Record<string, number>;
  cleaningFee: number;
  maxGuests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  minStay: number;
  maxStay: number;
  amenities: string[];
  instantBook: boolean;
  cancellationPolicy: CancellationPolicy;
  houseRules: string[];
  checkInTime: string;
  checkOutTime: string;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  status: PropertyStatus;
  blockedDates: string[];
  createdAt: string;
}

export interface Destination {
  id: string;
  name: string;
  state: string;
  country: string;
  tagline: string;
  image: string;
  startingPrice: number;
  mapX: number;
  mapY: number;
}

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "completed"
  | "cancelled";

export interface GuestCount {
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

export interface PriceBreakdown {
  nights: number;
  weekdayNights: number;
  weekendNights: number;
  baseNightlyTotal: number;
  weekendSurcharge: number;
  seasonalAdjustment: number;
  subtotal: number;
  cleaningFee: number;
  serviceFee: number;
  taxes: number;
  discount: number;
  total: number;
}

export interface Booking {
  id: string;
  propertyId: string;
  guestId: string;
  hostId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: GuestCount;
  priceBreakdown: PriceBreakdown;
  couponCode?: string;
  status: BookingStatus;
  specialRequests?: string;
  createdAt: string;
  cancelledAt?: string;
}

export interface Review {
  id: string;
  propertyId: string;
  bookingId: string;
  guestId: string;
  guestName: string;
  guestAvatar: string;
  overallRating: number;
  cleanliness: number;
  location: number;
  communication: number;
  value: number;
  comment: string;
  createdAt: string;
  hostResponse?: {
    text: string;
    respondedAt: string;
  };
  reported?: boolean;
  reportReason?: string;
}

export type NotificationType =
  | "booking_confirmed"
  | "booking_request"
  | "booking_cancelled"
  | "payment_success"
  | "new_message"
  | "review_received"
  | "property_approved"
  | "property_rejected";

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  propertyId?: string;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface Conversation {
  id: string;
  participantIds: [string, string];
  propertyId?: string;
  lastMessageAt: string;
}

export interface Coupon {
  code: string;
  description: string;
  discountType: "percent" | "flat";
  value: number;
  minSpend: number;
  maxDiscount?: number;
  active: boolean;
}

export interface Testimonial {
  id: string;
  guestName: string;
  guestAvatar: string;
  guestLocation: string;
  rating: number;
  review: string;
  propertyName: string;
  propertyId: string;
}

export interface FAQItem {
  id: string;
  category:
    | "Booking & Stays"
    | "Cancellations & Refunds"
    | "Payments & Pricing"
    | "Hosting on StayScape"
    | "Safety & Trust";
  question: string;
  answer: string;
}

export type SortOption =
  | "recommended"
  | "price_asc"
  | "price_desc"
  | "rating_desc"
  | "reviews_desc";

export interface SearchQuery {
  destination: string;
  checkIn: string;
  checkOut: string;
  flexibleDates: boolean;
  guests: GuestCount;
}

export interface PropertyFilters {
  minPrice: number;
  maxPrice: number;
  propertyTypes: PropertyType[];
  minRating: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  guestCapacity: number;
  amenities: string[];
  instantBook: boolean;
  category: PropertyCategory | "";
  collection: PropertyCollection | "";
  sortBy: SortOption;
}

export interface PlatformSettings {
  platformName: string;
  serviceFeePercent: number;
  taxPercent: number;
  hostCommissionPercent: number;
  instantBookDefault: boolean;
  maintenanceMode: boolean;
  allowNewHostRegistrations: boolean;
}
