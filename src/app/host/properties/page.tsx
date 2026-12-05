"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Eye,
  Edit3,
  Trash2,
  Power,
  Image as ImageIcon,
  CalendarDays,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { HostShell } from "@/components/dashboard/HostShell";
import { StatusBadge, EmptyState } from "@/components/common/StatusBadge";
import { ConfirmDialog, Modal } from "@/components/common/Modal";
import { SafeImage } from "@/components/common/SafeImage";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { Property } from "@/types";
import { formatCurrency } from "@/utils/format";

export default function HostPropertiesPage() {
  const { user } = useCurrentUser();
  const properties = useStayScapeStore((s) => s.properties);
  const togglePropertyActive = useStayScapeStore((s) => s.togglePropertyActive);
  const deleteProperty = useStayScapeStore((s) => s.deleteProperty);
  const updateProperty = useStayScapeStore((s) => s.updateProperty);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingProp, setEditingProp] = useState<Property | null>(null);
  const [photosProp, setPhotosProp] = useState<Property | null>(null);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");

  // Edit form fields
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState(0);
  const [editWeekend, setEditWeekend] = useState(0);
  const [editShort, setEditShort] = useState("");

  const hostProps = user
    ? properties.filter((p) => p.hostId === user.id)
    : [];

  const openEditModal = (prop: Property) => {
    setEditingProp(prop);
    setEditTitle(prop.title);
    setEditPrice(prop.pricePerNight);
    setEditWeekend(prop.weekendPrice);
    setEditShort(prop.shortDescription);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProp) return;
    const res = await updateProperty(editingProp.id, {
      title: editTitle,
      pricePerNight: editPrice,
      weekendPrice: editWeekend,
      shortDescription: editShort,
    });
    if (res.success) {
      setEditingProp(null);
      toast.success("Listing updated");
    } else {
      toast.error(res.error || "Failed to update listing");
    }
  };

  const handleAddPhotoUrl = async () => {
    if (!photosProp || !newPhotoUrl.trim()) return;
    const updated = [...photosProp.images, newPhotoUrl.trim()];
    const res = await updateProperty(photosProp.id, { images: updated });
    if (res.success) {
      setPhotosProp({ ...photosProp, images: updated });
      setNewPhotoUrl("");
      toast.success("Photo added to listing");
    } else {
      toast.error(res.error || "Could not add photo");
    }
  };

  const handleCloudinaryPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!photosProp || !e.target.files?.length) return;
    const file = e.target.files[0];
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "stayscape/properties");
    const uploadRes = await fetch("/api/uploads", { method: "POST", body: fd });
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok || !uploadData.url) {
      toast.error(uploadData.error || "Cloudinary upload failed");
      return;
    }
    const updated = [...photosProp.images, uploadData.url as string];
    const res = await updateProperty(photosProp.id, { images: updated });
    if (res.success) {
      setPhotosProp({ ...photosProp, images: updated });
      toast.success("Uploaded photo to Cloudinary");
    }
  };

  return (
    <HostShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              My Properties ({hostProps.length})
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Manage listings, pricing, photos, and live visibility on StayScape.
            </p>
          </div>
          <Link
            href="/host/add-property"
            className="inline-flex items-center gap-2 rounded-xl bg-[#174C3C] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Property
          </Link>
        </div>

        {hostProps.length === 0 ? (
          <EmptyState
            icon={<Plus className="h-6 w-6" />}
            title="No properties listed yet"
            description="Create your first StayScape listing using our guided 9-step wizard."
            action={
              <Link
                href="/host/add-property"
                className="rounded-xl bg-[#174C3C] px-5 py-2.5 text-xs font-semibold text-white"
              >
                Launch Listing Wizard
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {hostProps.map((prop) => (
              <div
                key={prop.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white shadow-2xs"
              >
                <div className="relative h-48 w-full">
                  <SafeImage
                    src={prop.coverImage}
                    alt={prop.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute right-3 top-3">
                    <StatusBadge status={prop.status} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-semibold text-[#252525]">
                        {prop.title}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold">
                        <Star className="h-3.5 w-3.5 fill-[#E99B5B] text-[#E99B5B]" />
                        {prop.rating > 0 ? prop.rating.toFixed(1) : "New"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#777777]">
                      {prop.location.city}, {prop.location.country} ·{" "}
                      {prop.bedrooms} bd · Up to {prop.maxGuests} guests
                    </p>
                    <p className="mt-2 text-sm font-bold text-[#174C3C]">
                      {formatCurrency(prop.pricePerNight)}/night{" "}
                      <span className="text-xs font-normal text-[#777777]">
                        (Weekend: {formatCurrency(prop.weekendPrice)})
                      </span>
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E8E6E1] pt-4">
                    <Link
                      href={`/property/${prop.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E8E6E1] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditModal(prop)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E8E6E1] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotosProp(prop)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E8E6E1] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Photos
                    </button>
                    <Link
                      href="/host/calendar"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E8E6E1] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      Availability
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await togglePropertyActive(prop.id);
                        if (res.success) {
                          toast.success(
                            prop.status === "approved"
                              ? "Listing deactivated"
                              : "Listing activated"
                          );
                        } else {
                          toast.error(res.error || "Failed to toggle status");
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E8E6E1] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {prop.status === "approved" ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(prop.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Property Modal */}
      <Modal
        isOpen={Boolean(editingProp)}
        onClose={() => setEditingProp(null)}
        title="Edit Property Details"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Title</label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6E1] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Nightly Price (₹)
              </label>
              <input
                type="number"
                value={editPrice}
                onChange={(e) => setEditPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E8E6E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Weekend Price (₹)
              </label>
              <input
                type="number"
                value={editWeekend}
                onChange={(e) => setEditWeekend(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E8E6E1] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Short Description
            </label>
            <textarea
              rows={3}
              value={editShort}
              onChange={(e) => setEditShort(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6E1] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingProp(null)}
              className="rounded-xl border border-[#E8E6E1] px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Photos Modal */}
      <Modal
        isOpen={Boolean(photosProp)}
        onClose={() => setPhotosProp(null)}
        title="Manage Property Photos"
        subtitle={photosProp?.title}
      >
        {photosProp && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photosProp.images.map((img, i) => (
                <div
                  key={i}
                  className="group relative aspect-4/3 overflow-hidden rounded-xl border border-[#E8E6E1]"
                >
                  <SafeImage
                    src={img}
                    alt={`Photo ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        updateProperty(photosProp.id, { coverImage: img });
                        setPhotosProp({ ...photosProp, coverImage: img });
                        toast.success("Cover photo updated");
                      }}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        photosProp.coverImage === img
                          ? "bg-[#174C3C] text-white"
                          : "bg-white/90 text-[#252525]"
                      }`}
                    >
                      {photosProp.coverImage === img ? "Cover" : "Set cover"}
                    </button>
                    {photosProp.images.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = photosProp.images.filter(
                            (_, idx) => idx !== i
                          );
                          updateProperty(photosProp.id, {
                            images: next,
                            coverImage: next[0],
                          });
                          setPhotosProp({
                            ...photosProp,
                            images: next,
                            coverImage: next[0],
                          });
                        }}
                        className="rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] text-white"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-[#E8E6E1] pt-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#174C3C] px-3.5 py-2 text-xs font-semibold text-[#174C3C] hover:bg-[#174C3C]/5">
                Upload Image via Cloudinary
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCloudinaryPhotoUpload}
                  className="hidden"
                />
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="flex-1 rounded-xl border border-[#E8E6E1] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
                >
                  Add Photo
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            const res = await deleteProperty(deleteId);
            if (res.success) toast.success("Property deleted");
            else toast.error(res.error || "Could not delete property");
          }
        }}
        title="Delete this property?"
        description="This will remove the listing from StayScape search results and wishlists."
        confirmLabel="Delete Property"
      />
    </HostShell>
  );
}
