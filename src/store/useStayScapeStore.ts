"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  AppNotification,
  Booking,
  Conversation,
  Coupon,
  Destination,
  HostVerificationStatus,
  Message,
  PlatformSettings,
  Property,
  PropertyFilters,
  PropertyStatus,
  Review,
  SearchQuery,
  User,
  UserRole,
} from "@/types";

export const DEFAULT_SEARCH: SearchQuery = {
  destination: "",
  checkIn: "",
  checkOut: "",
  flexibleDates: false,
  guests: { adults: 2, children: 0, infants: 0, pets: 0 },
};

export const DEFAULT_FILTERS: PropertyFilters = {
  minPrice: 1000,
  maxPrice: 40000,
  propertyTypes: [],
  minRating: 0,
  bedrooms: 0,
  beds: 0,
  bathrooms: 0,
  guestCapacity: 0,
  amenities: [],
  instantBook: false,
  category: "",
  collection: "",
  sortBy: "recommended",
};

const DEFAULT_SETTINGS: PlatformSettings = {
  platformName: "StayScape",
  serviceFeePercent: 10,
  taxPercent: 12,
  hostCommissionPercent: 0,
  instantBookDefault: true,
  maintenanceMode: false,
  allowNewHostRegistrations: true,
};

interface StayScapeState {
  hasHydrated: boolean;
  isSyncing: boolean;
  hydrateFromBackend: (sessionUserId: string | null) => Promise<void>;

  currentUserId: string | null;
  users: User[];
  destinations: Destination[];
  properties: Property[];
  bookings: Booking[];
  reviews: Review[];
  notifications: AppNotification[];
  conversations: Conversation[];
  messages: Message[];
  coupons: Coupon[];

  wishlistIds: string[];
  compareIds: string[];
  recentlyViewedIds: string[];
  recentSearches: string[];
  newsletterEmails: string[];

  searchQuery: SearchQuery;
  filters: PropertyFilters;
  platformSettings: PlatformSettings;

  // Profile
  updateProfile: (
    userId: string,
    updates: Partial<User> & {
      currentPassword?: string;
      newPassword?: string;
    }
  ) => Promise<{ success: boolean; error?: string }>;

  // Search & Filter
  setSearchQuery: (partial: Partial<SearchQuery>) => void;
  setFilters: (partial: Partial<PropertyFilters>) => void;
  resetFilters: () => void;
  addRecentSearch: (term: string) => void;

  // Wishlist, Compare, Recently Viewed
  toggleWishlist: (propertyId: string) => Promise<boolean>;
  toggleCompare: (propertyId: string) => { added: boolean; error?: string };
  clearCompare: () => void;
  recordRecentlyViewed: (propertyId: string) => Promise<void>;

  // Reservations
  createBooking: (payload: {
    propertyId: string;
    checkIn: string;
    checkOut: string;
    guests: SearchQuery["guests"];
    couponCode?: string;
    specialRequests?: string;
    redeemPoints?: number;
  }) => Promise<{ success: boolean; booking?: Booking; error?: string }>;
  cancelBooking: (
    bookingId: string
  ) => Promise<{ success: boolean; error?: string }>;
  updateBookingStatus: (
    bookingId: string,
    action: "accept" | "reject" | "complete"
  ) => Promise<{ success: boolean; error?: string }>;

  // Host Property CRUD
  addProperty: (
    propertyData: Omit<Property, "id" | "rating" | "reviewCount" | "createdAt">
  ) => Promise<{ success: boolean; property?: Property; error?: string }>;
  updateProperty: (
    propertyId: string,
    updates: Partial<Property>
  ) => Promise<{ success: boolean; error?: string }>;
  deleteProperty: (
    propertyId: string
  ) => Promise<{ success: boolean; error?: string }>;
  togglePropertyActive: (
    propertyId: string
  ) => Promise<{ success: boolean; error?: string }>;
  toggleBlockedDate: (
    propertyId: string,
    dateStr: string
  ) => Promise<{ success: boolean; blocked?: boolean; error?: string }>;

  // Reviews
  submitReview: (payload: {
    propertyId: string;
    bookingId: string;
    cleanliness: number;
    location: number;
    communication: number;
    value: number;
    comment: string;
  }) => Promise<{ success: boolean; error?: string }>;
  respondToReview: (reviewId: string, text: string) => Promise<void>;
  reportReview: (reviewId: string, reason: string) => Promise<void>;
  deleteReview: (reviewId: string) => Promise<void>;
  dismissReviewReport: (reviewId: string) => Promise<void>;

  // Admin
  toggleUserStatus: (userId: string) => Promise<void>;
  changeUserRole: (userId: string, role: UserRole) => Promise<void>;
  updateHostVerification: (
    userId: string,
    status: HostVerificationStatus
  ) => Promise<void>;
  updatePropertyStatus: (
    propertyId: string,
    status: PropertyStatus
  ) => Promise<void>;
  updatePlatformSettings: (
    settings: Partial<PlatformSettings>
  ) => Promise<void>;

  // Notifications & Messaging
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  sendMessage: (
    receiverId: string,
    text: string,
    propertyId?: string
  ) => Promise<string | null>;
  markConversationRead: (conversationId: string) => Promise<void>;

  // Extras
  subscribeNewsletter: (email: string) => { alreadySubscribed: boolean };
}

export const useStayScapeStore = create<StayScapeState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      isSyncing: false,

      currentUserId: null,
      users: [],
      destinations: [],
      properties: [],
      bookings: [],
      reviews: [],
      notifications: [],
      conversations: [],
      messages: [],
      coupons: [],

      wishlistIds: [],
      compareIds: [],
      recentlyViewedIds: [],
      recentSearches: ["Goa", "Manali", "Udaipur"],
      newsletterEmails: [],

      searchQuery: DEFAULT_SEARCH,
      filters: DEFAULT_FILTERS,
      platformSettings: DEFAULT_SETTINGS,

      hydrateFromBackend: async (sessionUserId) => {
        set({ isSyncing: true });
        try {
          const res = await fetch("/api/bootstrap", { cache: "no-store" });
          if (!res.ok) {
            set({ hasHydrated: true, isSyncing: false });
            return;
          }
          const data = await res.json();
          set((state) => ({
            hasHydrated: true,
            isSyncing: false,
            currentUserId: data.currentUser?.id ?? sessionUserId ?? null,
            users: data.users || [],
            destinations: data.destinations || [],
            properties: data.properties || [],
            bookings: data.bookings || [],
            reviews: data.reviews || [],
            coupons: data.coupons || [],
            wishlistIds: data.currentUser
              ? data.wishlistIds || []
              : state.wishlistIds,
            recentlyViewedIds: data.currentUser
              ? data.recentlyViewedIds || []
              : state.recentlyViewedIds,
            notifications: data.notifications || [],
            conversations: data.conversations || [],
            messages: data.messages || [],
            platformSettings: data.platformSettings || state.platformSettings,
          }));
        } catch (err) {
          console.error("Bootstrap hydration failed:", err);
          set({ hasHydrated: true, isSyncing: false });
        }
      },

      updateProfile: async (userId, updates) => {
        const res = await fetch("/api/account/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Update failed" };
        }
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId ? { ...u, ...data.user } : u
          ),
        }));
        return { success: true };
      },

      setSearchQuery: (partial) =>
        set((state) => ({
          searchQuery: { ...state.searchQuery, ...partial },
        })),

      setFilters: (partial) =>
        set((state) => ({
          filters: { ...state.filters, ...partial },
        })),

      resetFilters: () => set({ filters: DEFAULT_FILTERS }),

      addRecentSearch: (term) => {
        const clean = term.trim();
        if (!clean) return;
        set((state) => ({
          recentSearches: [
            clean,
            ...state.recentSearches.filter(
              (item) => item.toLowerCase() !== clean.toLowerCase()
            ),
          ].slice(0, 5),
        }));
      },

      toggleWishlist: async (propertyId) => {
        const exists = get().wishlistIds.includes(propertyId);
        set((state) => ({
          wishlistIds: exists
            ? state.wishlistIds.filter((id) => id !== propertyId)
            : [propertyId, ...state.wishlistIds],
        }));

        if (get().currentUserId) {
          await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ propertyId }),
          }).catch(() => {});
        }
        return !exists;
      },

      toggleCompare: (propertyId) => {
        const current = get().compareIds;
        if (current.includes(propertyId)) {
          set({ compareIds: current.filter((id) => id !== propertyId) });
          return { added: false };
        }
        if (current.length >= 3) {
          return {
            added: false,
            error: "You can compare up to 3 properties at a time.",
          };
        }
        set({ compareIds: [...current, propertyId] });
        return { added: true };
      },

      clearCompare: () => set({ compareIds: [] }),

      recordRecentlyViewed: async (propertyId) => {
        set((state) => ({
          recentlyViewedIds: [
            propertyId,
            ...state.recentlyViewedIds.filter((id) => id !== propertyId),
          ].slice(0, 8),
        }));
        if (get().currentUserId) {
          await fetch("/api/recently-viewed", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ propertyId }),
          }).catch(() => {});
        }
      },

      createBooking: async (payload) => {
        const res = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return {
            success: false,
            error: data.error || "Could not create reservation",
          };
        }
        await get().hydrateFromBackend(get().currentUserId);
        return { success: true, booking: data.booking };
      },

      cancelBooking: async (bookingId) => {
        const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "cancel" }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Cancel failed" };
        }
        await get().hydrateFromBackend(get().currentUserId);
        return { success: true };
      },

      updateBookingStatus: async (bookingId, action) => {
        const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Action failed" };
        }
        await get().hydrateFromBackend(get().currentUserId);
        return { success: true };
      },

      addProperty: async (propertyData) => {
        const res = await fetch("/api/properties", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(propertyData),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Failed to publish" };
        }
        await get().hydrateFromBackend(get().currentUserId);
        return { success: true, property: data.property };
      },

      updateProperty: async (propertyId, updates) => {
        const res = await fetch(`/api/properties/${encodeURIComponent(propertyId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Update failed" };
        }
        set((state) => ({
          properties: state.properties.map((p) =>
            p.id === propertyId ? data.property : p
          ),
        }));
        return { success: true };
      },

      deleteProperty: async (propertyId) => {
        const res = await fetch(`/api/properties/${encodeURIComponent(propertyId)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Delete failed" };
        }
        set((state) => ({
          properties: state.properties.filter((p) => p.id !== propertyId),
          wishlistIds: state.wishlistIds.filter((id) => id !== propertyId),
          compareIds: state.compareIds.filter((id) => id !== propertyId),
        }));
        return { success: true };
      },

      togglePropertyActive: async (propertyId) => {
        const res = await fetch(`/api/properties/${encodeURIComponent(propertyId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toggleActive: true }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Toggle failed" };
        }
        set((state) => ({
          properties: state.properties.map((p) =>
            p.id === propertyId ? data.property : p
          ),
        }));
        return { success: true };
      },

      toggleBlockedDate: async (propertyId, dateStr) => {
        const res = await fetch(
          `/api/properties/${encodeURIComponent(propertyId)}/blocked-dates`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ date: dateStr }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Date update failed" };
        }
        set((state) => ({
          properties: state.properties.map((p) => {
            if (p.id !== propertyId) return p;
            return {
              ...p,
              blockedDates: data.blocked
                ? [...p.blockedDates, dateStr]
                : p.blockedDates.filter((d) => d !== dateStr),
            };
          }),
        }));
        return { success: true, blocked: data.blocked };
      },

      submitReview: async (payload) => {
        const res = await fetch("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Review failed" };
        }
        await get().hydrateFromBackend(get().currentUserId);
        return { success: true };
      },

      respondToReview: async (reviewId, text) => {
        const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reply", text }),
        });
        if (res.ok) {
          const data = await res.json();
          set((state) => ({
            reviews: state.reviews.map((r) =>
              r.id === reviewId ? data.review : r
            ),
          }));
        }
      },

      reportReview: async (reviewId, reason) => {
        const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "report", reason }),
        });
        if (res.ok) {
          await get().hydrateFromBackend(get().currentUserId);
        }
      },

      deleteReview: async (reviewId) => {
        const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          await get().hydrateFromBackend(get().currentUserId);
        }
      },

      dismissReviewReport: async (reviewId) => {
        const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "dismiss_report" }),
        });
        if (res.ok) {
          const data = await res.json();
          set((state) => ({
            reviews: state.reviews.map((r) =>
              r.id === reviewId ? data.review : r
            ),
          }));
        }
      },

      toggleUserStatus: async (userId) => {
        const res = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, toggleStatus: true }),
        });
        if (res.ok) {
          const data = await res.json();
          set((state) => ({
            users: state.users.map((u) => (u.id === userId ? data.user : u)),
          }));
        }
      },

      changeUserRole: async (userId, role) => {
        const res = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, role }),
        });
        if (res.ok) {
          const data = await res.json();
          set((state) => ({
            users: state.users.map((u) => (u.id === userId ? data.user : u)),
          }));
        }
      },

      updateHostVerification: async (userId, status) => {
        const res = await fetch("/api/admin/hosts", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, status }),
        });
        if (res.ok) {
          set((state) => ({
            users: state.users.map((u) =>
              u.id === userId ? { ...u, hostVerificationStatus: status } : u
            ),
          }));
        }
      },

      updatePropertyStatus: async (propertyId, status) => {
        await get().updateProperty(propertyId, { status });
      },

      updatePlatformSettings: async (settings) => {
        const res = await fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        });
        if (res.ok) {
          const data = await res.json();
          set({ platformSettings: data.platformSettings });
        }
      },

      markNotificationRead: async (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        }));
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        }).catch(() => {});
      },

      markAllNotificationsRead: async () => {
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        }));
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ markAll: true }),
        }).catch(() => {});
      },

      deleteNotification: async (id) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
        await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        }).catch(() => {});
      },

      sendMessage: async (receiverId, text, propertyId) => {
        const res = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ receiverId, text, propertyId }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        await get().hydrateFromBackend(get().currentUserId);
        return data.conversation?.id ?? null;
      },

      markConversationRead: async (conversationId) => {
        const uid = get().currentUserId;
        if (!uid) return;
        set((state) => ({
          messages: state.messages.map((m) =>
            m.conversationId === conversationId && m.receiverId === uid
              ? { ...m, read: true }
              : m
          ),
        }));
        await fetch("/api/conversations", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId }),
        }).catch(() => {});
      },

      subscribeNewsletter: (email) => {
        const clean = email.trim().toLowerCase();
        if (get().newsletterEmails.includes(clean)) {
          return { alreadySubscribed: true };
        }
        set((state) => ({
          newsletterEmails: [...state.newsletterEmails, clean],
        }));
        return { alreadySubscribed: false };
      },
    }),
    {
      name: "stayscape-ui-prefs-v2",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        wishlistIds: state.wishlistIds,
        compareIds: state.compareIds,
        recentlyViewedIds: state.recentlyViewedIds,
        recentSearches: state.recentSearches,
        newsletterEmails: state.newsletterEmails,
        searchQuery: state.searchQuery,
        filters: state.filters,
      }),
    }
  )
);
