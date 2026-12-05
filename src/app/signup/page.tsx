"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, User, Mail, Phone, Lock } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/common/BrandLogo";
import { SafeImage } from "@/components/common/SafeImage";

const signupSchema = z
  .object({
    name: z.string().min(2, "Full name is required"),
    email: z.string().email("Enter a valid email"),
    phone: z.string().min(8, "Enter a valid phone number"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
    role: z.enum(["guest", "host"]),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: "You must accept the Terms & Conditions",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignupValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: "guest",
      acceptTerms: false,
    },
  });

  const selectedRole = watch("role");

  const onSubmit = async (data: SignupValues) => {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role: data.role,
      }),
    });

    const payload = await res.json();
    if (!res.ok) {
      toast.error(payload.error || "Could not create account");
      return;
    }

    const loginRes = await signIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    });

    if (loginRes?.error) {
      toast.success("Account created! Please log in.");
      router.push("/login");
      return;
    }

    toast.success(
      `Welcome to StayScape, ${data.name}! You received 500 welcome points.`
    );
    router.push(data.role === "host" ? "/host/dashboard" : "/account");
    router.refresh();
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#FAF9F6]">
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between p-10 text-white overflow-hidden">
        <SafeImage
          src="https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80"
          alt="StayScape architectural villa"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-b from-[#174C3C]/85 via-[#174C3C]/55 to-black/75" />
        <div className="relative z-10">
          <BrandLogo variant="light" />
        </div>
        <div className="relative z-10 space-y-3">
          <p className="font-serif text-3xl font-semibold leading-snug">
            Join a curated community of travelers & boutique hosts.
          </p>
          <p className="text-sm text-white/80">
            New guest accounts start with 500 StayScape welcome points.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <BrandLogo />
          </div>

          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Register as a Guest or Host on StayScape.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: "guest", label: "Reserve Stays (Guest)" },
                  { id: "host", label: "List Property (Host)" },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setValue("role", r.id)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    selectedRole === r.id
                      ? "border-[#174C3C] bg-[#174C3C] text-white"
                      : "border-[#E8E6E1] bg-white text-[#252525]"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Full name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
                <input
                  type="text"
                  {...register("name")}
                  placeholder="Priya Sharma"
                  className="w-full rounded-xl border border-[#E8E6E1] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#174C3C] focus:outline-none"
                />
              </div>
              {errors.name && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
                <input
                  type="email"
                  {...register("email")}
                  placeholder="priya@example.com"
                  className="w-full rounded-xl border border-[#E8E6E1] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#174C3C] focus:outline-none"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Phone number
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
                <input
                  type="tel"
                  {...register("phone")}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-[#E8E6E1] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#174C3C] focus:outline-none"
                />
              </div>
              {errors.phone && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
                  <input
                    type={showPass ? "text" : "password"}
                    {...register("password")}
                    placeholder="Min 6 chars"
                    className="w-full rounded-xl border border-[#E8E6E1] bg-white py-2.5 pl-10 pr-9 text-sm focus:border-[#174C3C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777]"
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Confirm password
                </label>
                <input
                  type={showPass ? "text" : "password"}
                  {...register("confirmPassword")}
                  placeholder="Repeat password"
                  className="w-full rounded-xl border border-[#E8E6E1] bg-white py-2.5 px-3.5 text-sm focus:border-[#174C3C] focus:outline-none"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="flex items-start gap-2.5 text-xs text-[#777777]">
                <input
                  type="checkbox"
                  {...register("acceptTerms")}
                  className="mt-0.5 h-4 w-4 accent-[#174C3C]"
                />
                <span>
                  I agree to StayScape&apos;s{" "}
                  <Link href="/help#terms" className="text-[#174C3C] underline">
                    Terms & Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/help#privacy"
                    className="text-[#174C3C] underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.acceptTerms.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#174C3C] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#113a2e] disabled:opacity-60"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="text-center text-sm text-[#777777]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#174C3C] hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
