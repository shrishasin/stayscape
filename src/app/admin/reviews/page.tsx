"use client";

import { useMemo, useState } from "react";
import { Flag, Star, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { ConfirmDialog } from "@/components/common/Modal";
import { SafeImage } from "@/components/common/SafeImage";
import { useStayScapeStore } from "@/store/useStayScapeStore";

export default function AdminReviewsPage() {
  const reviews = useStayScapeStore((s) => s.reviews);
  const properties = useStayScapeStore((s) => s.properties);
  const deleteReview = useStayScapeStore((s) => s.deleteReview);
  const dismissReviewReport = useStayScapeStore((s) => s.dismissReviewReport);

  const [onlyReported, setOnlyReported] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return reviews.filter((r) => (!onlyReported ? true : Boolean(r.reported)));
  }, [reviews, onlyReported]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Review Moderation ({filtered.length})
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Inspect flagged reviews, dismiss false flags, or remove policy
              violations.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOnlyReported(false)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                !onlyReported
                  ? "bg-[#174C3C] text-white"
                  : "border border-[#E8E6E1] bg-white"
              }`}
            >
              All Reviews ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyReported(true)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                onlyReported
                  ? "bg-red-600 text-white"
                  : "border border-[#E8E6E1] bg-white text-red-600"
              }`}
            >
              Reported ({reviews.filter((r) => r.reported).length})
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {filtered.map((rev) => {
            const prop = properties.find((p) => p.id === rev.propertyId);
            return (
              <div
                key={rev.id}
                className={`rounded-2xl border p-5 ${
                  rev.reported
                    ? "border-red-200 bg-red-50/40"
                    : "border-[#E8E6E1] bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <SafeImage
                      src={rev.guestAvatar}
                      alt={rev.guestName}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#252525]">
                          {rev.guestName}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E8E6E1] px-2 py-0.5 text-xs font-semibold">
                          <Star className="h-3 w-3 fill-[#E99B5B] text-[#E99B5B]" />
                          {rev.overallRating}
                        </span>
                        {rev.reported && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                            <Flag className="h-3 w-3" />
                            Reported
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#777777]">
                        Property: <strong>{prop?.title || rev.propertyId}</strong>{" "}
                        · {rev.createdAt}
                      </p>
                      <p className="mt-2 text-sm text-[#252525]">
                        {rev.comment}
                      </p>
                      {rev.reportReason && (
                        <p className="mt-2 text-xs font-medium text-red-700">
                          Report reason: {rev.reportReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {rev.reported && (
                      <button
                        type="button"
                        onClick={() => {
                          dismissReviewReport(rev.id);
                          toast.success("Report dismissed");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E8E6E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#174C3C]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Keep Review
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteId(rev.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteReview(deleteId);
            toast.success("Review removed and property rating recalculated");
          }
        }}
        title="Remove this review?"
        description="The review will be permanently deleted and the property's average rating will update automatically."
        confirmLabel="Remove Review"
      />
    </AdminShell>
  );
}
