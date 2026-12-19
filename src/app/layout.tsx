import type { Metadata } from "next";
import { Manrope, Poppins, Roboto } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Lead Orbit — Find Services, Events, Resale & Referrals",
  description:
    "One platform for lead generation, networking events, software & services reselling, and tracked referrals across India and the US.",
  icons: {
    icon: "/lead-orbit-logo.jpg",
    shortcut: "/lead-orbit-logo.jpg",
    apple: "/lead-orbit-logo.jpg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${poppins.variable} ${roboto.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--uc-color-8)] text-[var(--uc-color-1)]">
        {children}
      </body>
    </html>
  );
}
