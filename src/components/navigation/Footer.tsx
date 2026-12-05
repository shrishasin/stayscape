"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Globe, Share2, Mail, MessageCircle } from "lucide-react";
import { BrandLogo } from "@/components/common/BrandLogo";

export function Footer() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not subscribe.");
        return;
      }
      if (data.alreadySubscribed) {
        toast.info("You're already subscribed to StayScape dispatches.");
      } else {
        toast.success("Subscribed! Welcome to StayScape travel curations.");
      }
      setEmail("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-[#E8E6E1] bg-[#174C3C] text-white pb-20 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand + Newsletter */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo variant="light" />
            <p className="text-sm leading-relaxed text-white/80 max-w-sm">
              Discover stays. Create memories. Handpicked villas, alpine cabins,
              and boutique heritage homes across India, Bali, and Dubai.
            </p>
            <form onSubmit={handleSubscribe} className="pt-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A8BBA0] mb-2">
                StayScape Curated Dispatch
              </label>
              <div className="flex max-w-sm overflow-hidden rounded-full bg-white/10 border border-white/20 p-1 focus-within:border-white/50">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full bg-transparent px-3.5 py-2 text-sm text-white placeholder:text-white/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E99B5B] px-4 py-2 text-xs font-semibold text-[#252525] transition hover:bg-[#e58c44] disabled:opacity-60"
                >
                  {submitting ? "..." : "Subscribe"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>

          {/* Links Columns */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A8BBA0]">
              Discover
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link href="/explore" className="hover:text-white transition">
                  Explore Stays
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-white transition">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link href="/explore?destination=Goa" className="hover:text-white transition">
                  Goa Villas
                </Link>
              </li>
              <li>
                <Link href="/explore?destination=Manali" className="hover:text-white transition">
                  Manali Cabins
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A8BBA0]">
              Hosting & Resources
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link href="/#become-host" className="hover:text-white transition">
                  Become a Host
                </Link>
              </li>
              <li>
                <Link href="/host/dashboard" className="hover:text-white transition">
                  Host Resources & Portal
                </Link>
              </li>
              <li>
                <Link href="/help" className="hover:text-white transition">
                  Help Centre
                </Link>
              </li>
              <li>
                <Link href="/help#contact" className="hover:text-white transition">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A8BBA0]">
              Trust & Policies
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link href="/help#about" className="hover:text-white transition">
                  About StayScape
                </Link>
              </li>
              <li>
                <Link href="/help#cancellation" className="hover:text-white transition">
                  Cancellation Policy
                </Link>
              </li>
              <li>
                <Link href="/help#privacy" className="hover:text-white transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/help#terms" className="hover:text-white transition">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-8 sm:flex-row">
          <p className="text-xs text-white/70">
            © 2026 StayScape Hospitality Pvt. Ltd. All
            rights reserved. Frontend Marketplace Prototype.
          </p>
          <div className="flex items-center gap-3">
            {[
              { icon: Globe, label: "Instagram" },
              { icon: Share2, label: "Twitter / X" },
              { icon: MessageCircle, label: "Community" },
              { icon: Mail, label: "Press & Contact" },
            ].map(({ icon: Icon, label }) => (
              <a
                key={label}
                href="#social"
                onClick={(e) => {
                  e.preventDefault();
                  toast.info(`StayScape ${label} social profile (demo link)`);
                }}
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
