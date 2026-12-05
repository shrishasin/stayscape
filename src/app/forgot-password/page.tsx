"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, CheckCircle2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/common/BrandLogo";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export default function ForgotPasswordPage() {
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: { email: string }) => {
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: data.email }),
    });
    if (!res.ok) {
      toast.error("Could not process reset request.");
      return;
    }
    setSentEmail(data.email);
    toast.success("Reset request recorded!");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] p-6">
      <div className="w-full max-w-md rounded-3xl border border-[#E8E6E1] bg-white p-8 shadow-sm">
        <BrandLogo />

        {sentEmail ? (
          <div className="mt-8 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#252525]">
              Check your inbox (Simulated)
            </h1>
            <p className="text-sm text-[#777777]">
              If an account exists for <strong>{sentEmail}</strong>, a reset
              link would be dispatched in a live environment. For this frontend
              demo, use the quick-login buttons on the sign-in screen.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#174C3C] py-3 text-sm font-semibold text-white"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <div className="mt-8">
            <h1 className="font-serif text-2xl font-semibold text-[#252525]">
              Reset your password
            </h1>
            <p className="mt-1.5 text-sm text-[#777777]">
              Enter the email linked to your StayScape account.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
                  <input
                    type="email"
                    {...register("email")}
                    placeholder="guest@stayscape.demo"
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] py-2.5 pl-10 pr-4 text-sm focus:border-[#174C3C] focus:outline-none"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-[#174C3C] py-3 text-sm font-semibold text-white hover:bg-[#113a2e] disabled:opacity-60"
              >
                {isSubmitting ? "Sending..." : "Send reset link"}
              </button>
            </form>

            <Link
              href="/login"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#174C3C] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Log in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
