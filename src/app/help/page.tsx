"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Search,
  ChevronDown,
  HelpCircle,
  Send,
  ShieldCheck,
  FileText,
  Info,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { FAQ_ITEMS } from "@/data/amenities";
import { FAQItem } from "@/types";

const contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Enter a valid email"),
  category: z.string().min(1),
  bookingId: z.string().optional(),
  message: z.string().min(10, "Please describe your question (min 10 chars)"),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function HelpCentrePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("All");
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { category: "Booking & Stays" },
  });

  const categories = [
    "All",
    "Booking & Stays",
    "Cancellations & Refunds",
    "Payments & Pricing",
    "Hosting on StayScape",
    "Safety & Trust",
  ];

  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.filter(
      (f: FAQItem) => selectedCat === "All" || f.category === selectedCat
    ).filter((f) =>
      `${f.question} ${f.answer}`
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase())
    );
  }, [selectedCat, searchTerm]);

  const onSubmitSupport = async (data: ContactFormValues) => {
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const payload = await res.json();
    if (!res.ok) {
      toast.error(payload.error || "Could not submit support request");
      return;
    }
    setSubmittedTicket(payload.ticketCode);
    toast.success(`Support request ${payload.ticketCode} saved`);
    reset();
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
      <Navbar />

      <main className="flex-1">
        {/* Hero Search */}
        <section className="border-b border-[#E8E6E1] bg-[#174C3C] py-14 text-white">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#A8BBA0]">
              <HelpCircle className="h-3.5 w-3.5" />
              StayScape Help Centre
            </span>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold">
              How can we help you today?
            </h1>
            <div className="relative mx-auto mt-6 max-w-xl">
              <Search className="absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#777777]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search FAQs (Instant Book, refund, coupon, hosting...)"
                className="w-full rounded-full bg-white py-3.5 pl-11 pr-5 text-sm text-[#252525] shadow-lg focus:outline-none"
              />
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-14">
          {/* FAQ Categories & Accordion */}
          <section className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    selectedCat === cat
                      ? "bg-[#174C3C] text-white"
                      : "border border-[#E8E6E1] bg-white text-[#252525] hover:bg-[#FAF9F6]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="divide-y divide-[#E8E6E1] overflow-hidden rounded-3xl border border-[#E8E6E1] bg-white">
              {filteredFaqs.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#777777]">
                  No matching FAQs found. Try contacting our support team below.
                </p>
              ) : (
                filteredFaqs.map((faq) => {
                  const open = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="p-5">
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(open ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-4 text-left"
                      >
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#174C3C]">
                            {faq.category}
                          </span>
                          <h3 className="mt-0.5 text-base font-semibold text-[#252525]">
                            {faq.question}
                          </h3>
                        </div>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-[#777777] transition-transform ${
                            open ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {open && (
                        <p className="mt-3 text-sm leading-relaxed text-[#777777]">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Contact Support Form */}
          <section
            id="contact"
            className="rounded-3xl border border-[#E8E6E1] bg-white p-6 sm:p-8"
          >
            <h2 className="font-serif text-2xl font-semibold text-[#252525]">
              Contact Support
            </h2>
            <p className="mt-1 text-sm text-[#777777]">
              Have a question about an upcoming stay or hosting? Send us a note
              (simulated support ticket).
            </p>

            {submittedTicket ? (
              <div className="mt-6 rounded-2xl bg-emerald-50 p-6 text-emerald-900 space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Support Ticket Created: {submittedTicket}
                </div>
                <p className="text-xs">
                  This is a frontend simulation. In production, our 24/7
                  concierge team responds within 2 hours.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className="mt-2 text-xs font-semibold underline"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmitSupport)}
                className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    {...register("name")}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    {...register("email")}
                    placeholder="guest@stayscape.demo"
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Help Category
                  </label>
                  <select
                    {...register("category")}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  >
                    <option>Booking & Stays</option>
                    <option>Cancellations & Refunds</option>
                    <option>Payments & Pricing</option>
                    <option>Hosting on StayScape</option>
                    <option>Safety & Trust</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Booking ID (optional)
                  </label>
                  <input
                    type="text"
                    {...register("bookingId")}
                    placeholder="BK-2026-8401"
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    How can we help?
                  </label>
                  <textarea
                    rows={4}
                    {...register("message")}
                    placeholder="Share details of your booking or question..."
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] p-3.5 text-sm"
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.message.message}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#174C3C] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {isSubmitting ? "Submitting..." : "Submit Inquiry"}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Policies & About Sections */}
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div
              id="about"
              className="rounded-2xl border border-[#E8E6E1] bg-white p-6 space-y-2"
            >
              <div className="flex items-center gap-2 font-semibold text-[#174C3C]">
                <Info className="h-4.5 w-4.5" />
                About StayScape
              </div>
              <p className="text-xs leading-relaxed text-[#777777]">
                StayScape is a design-forward vacation rental marketplace
                connecting travelers with verified architectural villas, alpine
                cabins, heritage havelis, and curated homestays.
              </p>
            </div>

            <div
              id="cancellation"
              className="rounded-2xl border border-[#E8E6E1] bg-white p-6 space-y-2"
            >
              <div className="flex items-center gap-2 font-semibold text-[#174C3C]">
                <ShieldCheck className="h-4.5 w-4.5" />
                Cancellation Policy
              </div>
              <p className="text-xs leading-relaxed text-[#777777]">
                Every listing displays Flexible (full refund 24h prior), Moderate
                (full refund 5 days prior), or Strict (50% refund 7 days prior)
                terms clearly before checkout.
              </p>
            </div>

            <div
              id="privacy"
              className="rounded-2xl border border-[#E8E6E1] bg-white p-6 space-y-2"
            >
              <div className="flex items-center gap-2 font-semibold text-[#174C3C]">
                <FileText className="h-4.5 w-4.5" />
                Privacy Policy
              </div>
              <p className="text-xs leading-relaxed text-[#777777]">
                In this frontend prototype phase, all profile details, wishlists,
                and simulated bookings are stored strictly in your browser&apos;s
                localStorage and never transmitted to external servers.
              </p>
            </div>

            <div
              id="terms"
              className="rounded-2xl border border-[#E8E6E1] bg-white p-6 space-y-2"
            >
              <div className="flex items-center gap-2 font-semibold text-[#174C3C]">
                <FileText className="h-4.5 w-4.5" />
                Terms & Conditions
              </div>
              <p className="text-xs leading-relaxed text-[#777777]">
                Guests agree to honor each host&apos;s house rules, maximum
                occupancy, and check-in/check-out windows. All payments shown in
                this phase are UI simulations.
              </p>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
