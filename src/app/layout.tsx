import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import { PhysicsBackground } from "@/components/PhysicsBackground";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title:
    "IIEC UTME Mastery Portal — Impact International Erudition Center",
  description:
    "UTME CBT Mastery Tests (Physics, Biology, Chemistry, Mathematics & more) by Impact International Erudition Center (IIEC) with JESURANTI. Prepare. Practice. Excel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans text-white selection:bg-[#FACC15] selection:text-[#061854]">
        <PhysicsBackground />
        {children}
      </body>
    </html>
  );
}
