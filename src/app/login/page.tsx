"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, getSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/common/BrandLogo";
import { SafeImage } from "@/components/common/SafeImage";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
  });

  const redirectAfterSignIn = async () => {
    const session = await getSession();
    const role = session?.user?.role;
    if (role === "HOST") router.push("/host/dashboard");
    else if (role === "ADMIN") router.push("/admin/dashboard");
    else router.push("/account");
    router.refresh();
  };

  const performLogin = async (email: string, password: string) => {
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (res?.error) {
      if (res.code === "ACCOUNT_SUSPENDED" || res.error.includes("ACCOUNT_SUSPENDED")) {
        toast.error("This account has been suspended by an administrator.");
      } else if (
        res.code === "DATABASE_UNAVAILABLE" ||
        res.error.includes("DATABASE_UNAVAILABLE")
      ) {
        toast.error(
          "Database server is unreachable. Please ensure PostgreSQL is running (or restart `npm run dev`)."
        );
      } else {
        toast.error("Invalid email or password.");
      }
      return;
    }

    toast.success("Signed in successfully!");
    await redirectAfterSignIn();
  };

  const onSubmit = async (data: LoginFormValues) => {
    await performLogin(data.email, data.password);
  };

  const fillCredentials = (email: string, pass: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("password", pass, { shouldValidate: true });
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#FAF9F6]">
      {/* Left Visual Column */}
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between p-10 text-white overflow-hidden">
        <SafeImage
          src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80"
          alt="StayScape boutique suite"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-b from-[#174C3C]/85 via-[#174C3C]/60 to-black/75" />
        <div className="relative z-10">
          <BrandLogo variant="light" />
        </div>
        <div className="relative z-10 space-y-4">
          <p className="font-serif text-3xl font-semibold leading-snug">
            &ldquo;Discover stays that feel thoughtfully crafted just for your
            journey.&rdquo;
          </p>
          <p className="text-sm text-white/80">
            Access your saved wishlists, reservation requests, host studio, or
            platform administration securely.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <BrandLogo />
          </div>

          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-[#777777]">
              Sign in with your StayScape account.
            </p>
          </div>

          {/* Demo Role Quick Sign-In (hits real Auth.js + bcryptjs + PostgreSQL) */}
          <div className="rounded-2xl border border-[#174C3C]/20 bg-[#174C3C]/5 p-4 text-xs text-[#252525]">
            <div className="flex items-center gap-2 font-semibold text-[#174C3C]">
              <ShieldCheck className="h-4 w-4" />
              Quick Demo Account Sign-In
            </div>
            <p className="mt-1 text-[#777777]">
              Authenticates seeded demo accounts against PostgreSQL via Auth.js.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  void performLogin("guest@stayscape.demo", "Guest123!")
                }
                className="rounded-xl border border-[#174C3C]/20 bg-white px-2.5 py-2 text-xs font-semibold text-[#174C3C] transition hover:bg-[#174C3C] hover:text-white"
              >
                Demo Guest
              </button>
              <button
                type="button"
                onClick={() =>
                  void performLogin("host@stayscape.demo", "Host123!")
                }
                className="rounded-xl border border-[#174C3C]/20 bg-white px-2.5 py-2 text-xs font-semibold text-[#174C3C] transition hover:bg-[#174C3C] hover:text-white"
              >
                Demo Host
              </button>
              <button
                type="button"
                onClick={() =>
                  void performLogin("admin@stayscape.demo", "Admin123!")
                }
                className="rounded-xl border border-[#174C3C]/20 bg-white px-2.5 py-2 text-xs font-semibold text-[#174C3C] transition hover:bg-[#174C3C] hover:text-white"
              >
                Demo Admin
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#252525] mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
                <input
                  type="email"
                  {...register("email")}
                  placeholder="guest@stayscape.demo"
                  className="w-full rounded-xl border border-[#E8E6E1] bg-white py-3 pl-10 pr-4 text-sm focus:border-[#174C3C] focus:outline-none"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#252525] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password")}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-[#E8E6E1] bg-white py-3 pl-10 pr-10 text-sm focus:border-[#174C3C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#252525]"
                >
                  {showPassword ? (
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

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[#252525]">
                <input
                  type="checkbox"
                  {...register("rememberMe")}
                  className="h-4 w-4 accent-[#174C3C]"
                />
                Remember me
              </label>
              <Link
                href="/forgot-password"
                className="font-semibold text-[#174C3C] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#174C3C] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#113a2e] disabled:opacity-60"
            >
              {isSubmitting ? "Signing in..." : "Log in"}
            </button>
          </form>

          {/* Reference Credentials Box */}
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-4 text-xs space-y-2">
            <p className="font-semibold text-[#252525]">
              Click to autofill demo credentials:
            </p>
            <div className="space-y-1.5 text-[#777777]">
              <button
                type="button"
                onClick={() =>
                  fillCredentials("guest@stayscape.demo", "Guest123!")
                }
                className="flex w-full items-center justify-between rounded-lg px-2 py-1 hover:bg-[#FAF9F6] text-left"
              >
                <span>
                  <strong className="text-[#252525]">Guest:</strong>{" "}
                  guest@stayscape.demo
                </span>
                <span className="font-mono text-[11px]">Guest123!</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  fillCredentials("host@stayscape.demo", "Host123!")
                }
                className="flex w-full items-center justify-between rounded-lg px-2 py-1 hover:bg-[#FAF9F6] text-left"
              >
                <span>
                  <strong className="text-[#252525]">Host:</strong>{" "}
                  host@stayscape.demo
                </span>
                <span className="font-mono text-[11px]">Host123!</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  fillCredentials("admin@stayscape.demo", "Admin123!")
                }
                className="flex w-full items-center justify-between rounded-lg px-2 py-1 hover:bg-[#FAF9F6] text-left"
              >
                <span>
                  <strong className="text-[#252525]">Admin:</strong>{" "}
                  admin@stayscape.demo
                </span>
                <span className="font-mono text-[11px]">Admin123!</span>
              </button>
            </div>
          </div>

          <p className="text-center text-sm text-[#777777]">
            New to StayScape?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[#174C3C] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
