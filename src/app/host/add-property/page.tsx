"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Upload,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { HostShell } from "@/components/dashboard/HostShell";
import { SafeImage } from "@/components/common/SafeImage";
import { AMENITY_GROUPS, CATEGORY_LIST } from "@/data/amenities";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import {
  CancellationPolicy,
  PropertyCategory,
  PropertyStructure,
  PropertyType,
} from "@/types";
import { formatCurrency } from "@/utils/format";

const STEPS = [
  "Property type",
  "Location",
  "Accommodation",
  "Amenities",
  "Photos",
  "Description",
  "Pricing",
  "House rules",
  "Preview & publish",
];

const SAMPLE_PHOTOS = [
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1000&q=80",
];

export default function AddPropertyWizardPage() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const addProperty = useStayScapeStore((s) => s.addProperty);

  const [step, setStep] = useState(0);

  // Form state across 9 steps
  const [structure, setStructure] = useState<PropertyStructure>("Villa");
  const [propertyType, setPropertyType] = useState<PropertyType>("Entire home");
  const [category, setCategory] = useState<PropertyCategory>("Villas");

  const [country, setCountry] = useState("India");
  const [stateName, setStateName] = useState("Goa");
  const [city, setCity] = useState("Goa");
  const [address, setAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const [maxGuests, setMaxGuests] = useState(4);
  const [bedrooms, setBedrooms] = useState(2);
  const [beds, setBeds] = useState(2);
  const [bathrooms, setBathrooms] = useState(2);

  const [amenities, setAmenities] = useState<string[]>([
    "Free Wi-Fi",
    "Air conditioning",
    "Kitchen",
    "Parking",
  ]);

  const [photos, setPhotos] = useState<string[]>([
    SAMPLE_PHOTOS[0],
    SAMPLE_PHOTOS[2],
  ]);
  const [coverIndex, setCoverIndex] = useState(0);

  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");

  const [pricePerNight, setPricePerNight] = useState(8500);
  const [weekendPrice, setWeekendPrice] = useState(10200);
  const [cleaningFee, setCleaningFee] = useState(1000);
  const [minStay, setMinStay] = useState(1);
  const [maxStay, setMaxStay] = useState(30);

  const [instantBook, setInstantBook] = useState(true);
  const [cancellationPolicy, setCancellationPolicy] =
    useState<CancellationPolicy>("Moderate");
  const [checkInTime, setCheckInTime] = useState("2:00 PM");
  const [checkOutTime, setCheckOutTime] = useState("11:00 AM");
  const [houseRulesText, setHouseRulesText] = useState(
    "No loud music after 10:30 PM\nNo smoking indoors\nCheck-in with valid government ID"
  );

  const validateCurrentStep = () => {
    if (step === 1) {
      if (!country.trim() || !stateName.trim() || !city.trim() || !address.trim()) {
        toast.error("Please fill in country, state, city, and street address.");
        return false;
      }
    }
    if (step === 4 && photos.length === 0) {
      toast.error("Please add at least 1 property photo.");
      return false;
    }
    if (step === 5) {
      if (title.trim().length < 5) {
        toast.error("Property title must be at least 5 characters.");
        return false;
      }
      if (shortDescription.trim().length < 10) {
        toast.error("Please write a brief short description.");
        return false;
      }
    }
    if (step === 6 && pricePerNight < 500) {
      toast.error("Nightly price must be at least ₹500.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const uploadedUrls: string[] = [];
    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "stayscape/properties");
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || `Failed to upload ${file.name}`);
      } else if (data.url) {
        uploadedUrls.push(data.url);
      }
    }

    if (uploadedUrls.length > 0) {
      setPhotos((prev) => [...prev, ...uploadedUrls]);
      toast.success(`${uploadedUrls.length} image(s) uploaded to Cloudinary`);
    }
  };

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handlePublish = async () => {
    if (!user) return;
    const coverImage = photos[coverIndex] || photos[0] || SAMPLE_PHOTOS[0];
    const res = await addProperty({
      hostId: user.id,
      title: title.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim() || shortDescription.trim(),
      category,
      propertyType,
      structure,
      collections: ["Weekend getaways"],
      location: {
        country: country.trim(),
        state: stateName.trim(),
        city: city.trim(),
        address: address.trim(),
        postalCode: postalCode.trim() || "400001",
        lat: 15.5,
        lng: 73.8,
        mapX: 35 + Math.floor(Math.random() * 25),
        mapY: 35 + Math.floor(Math.random() * 35),
      },
      images: photos,
      coverImage,
      pricePerNight,
      weekendPrice: Math.max(pricePerNight, weekendPrice),
      cleaningFee,
      maxGuests,
      bedrooms,
      beds,
      bathrooms,
      minStay,
      maxStay,
      amenities,
      instantBook,
      cancellationPolicy,
      houseRules: houseRulesText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
      checkInTime,
      checkOutTime,
      isFeatured: true,
      status: "approved",
      blockedDates: [],
    });

    if (!res.success || !res.property) {
      toast.error(res.error || "Could not publish listing");
      return;
    }

    toast.success(`Published "${res.property.title}" to PostgreSQL!`);
    router.push(`/property/${res.property.id}`);
  };

  const progress = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <HostShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#174C3C]">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#252525]">
            List Your Property on StayScape
          </h1>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#E8E6E1]">
            <div
              className="h-full rounded-full bg-[#174C3C] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => idx < step && setStep(idx)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium ${
                  idx === step
                    ? "bg-[#174C3C] text-white"
                    : idx < step
                      ? "bg-[#174C3C]/10 text-[#174C3C]"
                      : "bg-white border border-[#E8E6E1] text-[#777777]"
                }`}
              >
                {idx + 1}. {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#E8E6E1] bg-white p-6 sm:p-8 shadow-xs">
          {/* STEP 1 */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold">
                  Which structure best describes your place?
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(
                    [
                      "Apartment",
                      "Villa",
                      "House",
                      "Cottage",
                      "Cabin",
                      "Farm stay",
                      "Other",
                    ] as PropertyStructure[]
                  ).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStructure(s)}
                      className={`rounded-2xl border p-4 text-sm font-semibold transition ${
                        structure === s
                          ? "border-[#174C3C] bg-[#174C3C] text-white"
                          : "border-[#E8E6E1] bg-[#FAF9F6] text-[#252525]"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Guest Privacy Type
                  </label>
                  <select
                    value={propertyType}
                    onChange={(e) =>
                      setPropertyType(e.target.value as PropertyType)
                    }
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  >
                    <option value="Entire home">Entire home</option>
                    <option value="Private room">Private room</option>
                    <option value="Shared room">Shared room</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Discovery Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as PropertyCategory)
                    }
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  >
                    {CATEGORY_LIST.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Where is it located?</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Country *
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    State / Province *
                  </label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. 24 Palm Grove Lane, Siolim"
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="403517"
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Accommodation details</h2>
              <div className="divide-y divide-[#E8E6E1]">
                {(
                  [
                    {
                      label: "Maximum Guests",
                      val: maxGuests,
                      set: setMaxGuests,
                      min: 1,
                    },
                    { label: "Bedrooms", val: bedrooms, set: setBedrooms, min: 1 },
                    { label: "Beds", val: beds, set: setBeds, min: 1 },
                    {
                      label: "Bathrooms",
                      val: bathrooms,
                      set: setBathrooms,
                      min: 1,
                    },
                  ] as const
                ).map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between py-4"
                  >
                    <span className="text-sm font-medium text-[#252525]">
                      {row.label}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          row.set(Math.max(row.min, row.val - 1))
                        }
                        className="h-9 w-9 rounded-full border border-[#E8E6E1] font-bold"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">
                        {row.val}
                      </span>
                      <button
                        type="button"
                        onClick={() => row.set(Math.min(20, row.val + 1))}
                        className="h-9 w-9 rounded-full border border-[#E8E6E1] font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold">
                Select amenities guests can enjoy
              </h2>
              <div className="space-y-5">
                {AMENITY_GROUPS.map((g) => (
                  <div key={g.group}>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#174C3C] mb-2">
                      {g.group}
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {g.items.map((item) => {
                        const checked = amenities.includes(item);
                        return (
                          <label
                            key={item}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                              checked
                                ? "border-[#174C3C] bg-[#174C3C]/8 text-[#174C3C]"
                                : "border-[#E8E6E1] bg-[#FAF9F6]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAmenity(item)}
                              className="h-4 w-4 accent-[#174C3C]"
                            />
                            {item}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5 */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold">Property photos</h2>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#174C3C]/30 bg-[#FAF9F6] p-8 text-center transition hover:border-[#174C3C]">
                <Upload className="h-7 w-7 text-[#174C3C]" />
                <p className="mt-2 text-sm font-semibold text-[#252525]">
                  Upload photos from your device
                </p>
                <p className="text-xs text-[#777777]">
                  PNG, JPG supported (stored locally in demo mode)
                </p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <div>
                <p className="text-xs font-semibold text-[#777777] mb-2">
                  Or click to add curated architectural sample photos:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_PHOTOS.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() =>
                        !photos.includes(url) && setPhotos([...photos, url])
                      }
                      className="rounded-xl border border-[#E8E6E1] px-3 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                    >
                      + Sample Photo {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((img, i) => (
                  <div
                    key={i}
                    className="relative aspect-4/3 overflow-hidden rounded-xl border border-[#E8E6E1]"
                  >
                    <SafeImage
                      src={img}
                      alt={`Uploaded ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setCoverIndex(i)}
                        className={`rounded-md px-2 py-1 text-[10px] font-semibold ${
                          coverIndex === i
                            ? "bg-[#174C3C] text-white"
                            : "bg-white/90 text-[#252525]"
                        }`}
                      >
                        {coverIndex === i ? "Cover Photo" : "Set Cover"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotos(photos.filter((_, idx) => idx !== i));
                          if (coverIndex >= photos.length - 1) setCoverIndex(0);
                        }}
                        className="rounded-md bg-red-600 p-1 text-white"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 6 */}
          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">
                Describe your property
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Property Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Banyan Shade Courtyard Villa"
                  className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Short Description (shown in previews) *
                </label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Sunlit 2BR heritage courtyard stay with private plunge pool."
                  className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Full Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell guests about the architecture, neighborhood vibe, workspace, and hospitality..."
                  className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {/* STEP 7 */}
          {step === 6 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Pricing & Stay Limits</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nightly Base Price (₹)
                  </label>
                  <input
                    type="number"
                    value={pricePerNight}
                    onChange={(e) => setPricePerNight(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Weekend Price (Fri/Sat) (₹)
                  </label>
                  <input
                    type="number"
                    value={weekendPrice}
                    onChange={(e) => setWeekendPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Cleaning Fee (₹)
                  </label>
                  <input
                    type="number"
                    value={cleaningFee}
                    onChange={(e) => setCleaningFee(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Min Stay (nights)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={minStay}
                      onChange={(e) => setMinStay(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Max Stay
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={maxStay}
                      onChange={(e) => setMaxStay(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 8 */}
          {step === 7 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">
                House Rules & Booking Settings
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Check-in Time
                  </label>
                  <input
                    type="text"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Check-out Time
                  </label>
                  <input
                    type="text"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Cancellation Policy
                  </label>
                  <select
                    value={cancellationPolicy}
                    onChange={(e) =>
                      setCancellationPolicy(
                        e.target.value as CancellationPolicy
                      )
                    }
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
                  >
                    <option value="Flexible">Flexible</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Strict">Strict</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center justify-between rounded-2xl border border-[#E8E6E1] bg-[#FAF9F6] p-4">
                <div>
                  <p className="text-sm font-semibold">Enable Instant Book</p>
                  <p className="text-xs text-[#777777]">
                    Guests can confirm available dates immediately
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={instantBook}
                  onChange={(e) => setInstantBook(e.target.checked)}
                  className="h-4 w-4 accent-[#174C3C]"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  House Rules (one per line)
                </label>
                <textarea
                  rows={4}
                  value={houseRulesText}
                  onChange={(e) => setHouseRulesText(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] p-3 text-sm"
                />
              </div>
            </div>
          )}

          {/* STEP 9 */}
          {step === 8 && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-[#174C3C]">
                <Sparkles className="h-5 w-5" />
                <h2 className="text-lg font-semibold">
                  Preview & Publish Listing
                </h2>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E8E6E1] bg-[#FAF9F6]">
                <div className="h-56 w-full">
                  <SafeImage
                    src={photos[coverIndex] || photos[0] || SAMPLE_PHOTOS[0]}
                    alt={title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#174C3C]/10 px-2.5 py-0.5 text-xs font-semibold text-[#174C3C]">
                      {category} · {structure}
                    </span>
                    <span className="text-base font-bold text-[#174C3C]">
                      {formatCurrency(pricePerNight)}/night
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-[#252525]">
                    {title || "Untitled Stay"}
                  </h3>
                  <p className="text-xs text-[#777777]">
                    {address}, {city}, {stateName}, {country}
                  </p>
                  <p className="text-sm text-[#252525]/85">
                    {shortDescription}
                  </p>
                  <p className="text-xs text-[#777777]">
                    Up to {maxGuests} guests · {bedrooms} bedrooms · {beds} beds ·{" "}
                    {bathrooms} baths · {amenities.length} amenities
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Footer */}
          <div className="mt-8 flex items-center justify-between border-t border-[#E8E6E1] pt-5">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E6E1] px-4 py-2.5 text-xs font-semibold text-[#252525] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#174C3C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#113a2e]"
              >
                Next Step
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePublish}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E99B5B] px-6 py-2.5 text-xs font-bold text-[#252525] shadow-sm hover:bg-[#e58c44]"
              >
                <Check className="h-4 w-4" />
                Publish Listing Now
              </button>
            )}
          </div>
        </div>
      </div>
    </HostShell>
  );
}
