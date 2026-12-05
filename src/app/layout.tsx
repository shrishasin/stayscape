import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { CompareBar } from "@/components/property/CompareBar";
import { AppProviders } from "@/components/providers/AppProviders";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "StayScape — Discover stays. Create memories.",
  description:
    "Premium vacation rental and homestay booking marketplace. Discover villas, mountain cabins, heritage havelis, and coastal escapes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF9F6] text-[#252525]">
        <AppProviders>
          {children}
          <CompareBar />
        </AppProviders>
        <Toaster
          position="top-right"
          richColors
          toastOptions={{
            style: {
              borderRadius: "14px",
              border: "1px solid #E8E6E1",
            },
          }}
        />
      </body>
    </html>
  );
}
