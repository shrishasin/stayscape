import {
  Coupon,
  FAQItem,
  PropertyCategory,
  PropertyCollection,
  Testimonial,
} from "@/types";

export const CATEGORY_LIST: {
  name: PropertyCategory;
  icon: string;
  tagline: string;
}[] = [
  { name: "Beachfront", icon: "Waves", tagline: "Steps from the sand" },
  { name: "Mountains", icon: "Mountain", tagline: "Misty peaks & valleys" },
  { name: "Cabins", icon: "Trees", tagline: "Timber retreats in nature" },
  { name: "Luxury stays", icon: "Sparkles", tagline: "Curated boutique opulence" },
  { name: "Countryside", icon: "Sun", tagline: "Rolling hills & calm" },
  { name: "Villas", icon: "Castle", tagline: "Private estates & courtyards" },
  { name: "Farm stays", icon: "Sprout", tagline: "Orchards & organic living" },
  { name: "Pool properties", icon: "Droplets", tagline: "Private infinity & plunge pools" },
  { name: "City apartments", icon: "Building2", tagline: "Design lofts downtown" },
  { name: "Unique stays", icon: "Compass", tagline: "Architectural gems & houseboats" },
];

export const COLLECTION_LIST: {
  name: PropertyCollection;
  subtitle: string;
  image: string;
}[] = [
  {
    name: "Weekend getaways",
    subtitle: "Quick escapes within easy reach",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Luxury escapes",
    subtitle: "Private chefs, infinity pools & heritage elegance",
    image:
      "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Romantic stays",
    subtitle: "Candlelit courtyards and secluded views",
    image:
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Nature retreats",
    subtitle: "Wake up to pine forests, rivers & birdsong",
    image:
      "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Budget-friendly stays",
    subtitle: "Thoughtful comfort without stretching your budget",
    image:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Workation-friendly stays",
    subtitle: "Ergonomic desks, fiber Wi-Fi & serene focus",
    image:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80",
  },
];

export const AMENITY_GROUPS: {
  group: string;
  items: string[];
}[] = [
  {
    group: "Essentials",
    items: [
      "Air conditioning",
      "Heating",
      "Fresh linens & towels",
      "Breakfast included",
      "Washer & dryer",
      "Iron & wardrobe",
    ],
  },
  {
    group: "Bathroom",
    items: [
      "Rain shower",
      "Bathtub / soaking tub",
      "Organic bath toiletries",
      "Hair dryer",
      "Hot water 24/7",
    ],
  },
  {
    group: "Bedroom",
    items: [
      "King-size orthopaedic bed",
      "Blackout curtains",
      "Extra pillows & throws",
      "Private balcony",
    ],
  },
  {
    group: "Kitchen",
    items: [
      "Kitchen",
      "Espresso & coffee maker",
      "Refrigerator & freezer",
      "Induction stove & oven",
      "Cookware & dining set",
    ],
  },
  {
    group: "Entertainment",
    items: [
      "Smart TV with streaming",
      "Marshall Bluetooth speaker",
      "Board games & library",
      "Indoor fireplace",
    ],
  },
  {
    group: "Outdoor",
    items: [
      "Swimming pool",
      "Beachfront",
      "Mountain view",
      "Private garden & patio",
      "Outdoor dining & BBQ",
      "Parking",
      "Pet-friendly",
    ],
  },
  {
    group: "Safety",
    items: [
      "24/7 gated security",
      "Smoke & CO alarms",
      "First-aid kit",
      "Fire extinguisher",
      "Smart keypad lock",
    ],
  },
  {
    group: "Internet and workspace",
    items: [
      "Free Wi-Fi",
      "Dedicated ergonomic workspace",
      "Power backup / inverter",
      "High-speed fiber (150+ Mbps)",
    ],
  },
];

export const FILTERABLE_AMENITIES: string[] = [
  "Free Wi-Fi",
  "Swimming pool",
  "Parking",
  "Kitchen",
  "Air conditioning",
  "Pet-friendly",
  "Breakfast included",
  "Beachfront",
  "Mountain view",
];

export const SEED_COUPONS: Coupon[] = [
  {
    code: "STAY15",
    description: "15% off on stays above ₹8,000 (up to ₹4,500)",
    discountType: "percent",
    value: 15,
    minSpend: 8000,
    maxDiscount: 4500,
    active: true,
  },
  {
    code: "WELCOME1000",
    description: "Flat ₹1,000 off your stay above ₹5,000",
    discountType: "flat",
    value: 1000,
    minSpend: 5000,
    active: true,
  },
  {
    code: "LUXE20",
    description: "20% off luxury villas & escapes above ₹20,000 (up to ₹8,000)",
    discountType: "percent",
    value: 20,
    minSpend: 20000,
    maxDiscount: 8000,
    active: true,
  },
  {
    code: "WORKATION10",
    description: "10% off on any booking above ₹4,000",
    discountType: "percent",
    value: 10,
    minSpend: 4000,
    maxDiscount: 3000,
    active: true,
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "test-1",
    guestName: "Meera Nair",
    guestAvatar:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80",
    guestLocation: "Bengaluru, India",
    rating: 5.0,
    review:
      "Every corner of Casa Solis in Assagao felt straight out of an architectural magazine. Our host arranged fresh poee bread every morning and the private pool was pristine.",
    propertyName: "Casa Solis Heritage Pool Villa",
    propertyId: "prop-1",
  },
  {
    id: "test-2",
    guestName: "Rohan Deshmukh",
    guestAvatar:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80",
    guestLocation: "Pune, India",
    rating: 4.9,
    review:
      "Booked the Cedar Mist A-Frame in Manali for a two-week workation. The 200 Mbps fiber held up through daily video calls while snow fell outside the glass gable.",
    propertyName: "Cedar Mist Glass A-Frame Cabin",
    propertyId: "prop-4",
  },
  {
    id: "test-3",
    guestName: "Elena Rostova",
    guestAvatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
    guestLocation: "Dubai, UAE",
    rating: 5.0,
    review:
      "StayScape made comparing three lake-view havelis in Udaipur effortless. Instant confirmation, transparent fee breakdown, and unforgettable rooftop sunsets.",
    propertyName: "Pichola Waters Heritage Haveli",
    propertyId: "prop-11",
  },
];

export const FAQ_ITEMS: FAQItem[] = [
  {
    id: "faq-1",
    category: "Booking & Stays",
    question: "How does Instant Book work vs. Request to Book?",
    answer:
      "Properties marked with Instant Book confirm your reservation immediately upon checkout without waiting for host approval. For Request to Book properties, the host reviews your dates and guest count and responds within 24 hours.",
  },
  {
    id: "faq-2",
    category: "Booking & Stays",
    question: "Can I modify my check-in dates or guest count after booking?",
    answer:
      "You can view your reservation details inside My Trips under your Guest Account. For date changes, reach out to your host directly via StayScape Messages or cancel within your policy window and rebook.",
  },
  {
    id: "faq-3",
    category: "Cancellations & Refunds",
    question: "What do Flexible, Moderate, and Strict cancellation policies mean?",
    answer:
      "Flexible allows a full refund up to 24 hours before check-in. Moderate provides a full refund up to 5 days prior. Strict offers a 50% refund up to 7 days before check-in.",
  },
  {
    id: "faq-4",
    category: "Payments & Pricing",
    question: "Why do weekend or peak-season rates differ from weekday rates?",
    answer:
      "Hosts on StayScape can configure dynamic weekend pricing (Friday & Saturday nights), seasonal multipliers for peak travel months, and special holiday rates. The checkout summary shows the exact breakdown before you confirm.",
  },
  {
    id: "faq-5",
    category: "Payments & Pricing",
    question: "How do StayScape coupon codes and reward points work?",
    answer:
      "Apply codes like STAY15 or WELCOME1000 directly on the checkout page. Completed trips also earn StayScape Reward Points (5% back in points value) that can be redeemed for instant discounts on future stays.",
  },
  {
    id: "faq-6",
    category: "Hosting on StayScape",
    question: "How do I list my property and start earning as a Host?",
    answer:
      "Sign in as a Host or click Become a Host to access our 9-step property wizard. Once submitted, our curation team reviews and approves listings so they appear immediately to guests worldwide.",
  },
  {
    id: "faq-7",
    category: "Safety & Trust",
    question: "Are hosts and listings verified on StayScape?",
    answer:
      "Yes. StayScape Administrators verify host identity applications and review every submitted property listing before it goes live in search results.",
  },
];
