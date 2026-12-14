import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Kantumruy_Pro } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { DeviceStage } from "@/components/shell/DeviceStage";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-atkinson",
  display: "swap",
});

const kantumruy = Kantumruy_Pro({
  subsets: ["khmer", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kantumruy",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1c3faa",
};

export const metadata: Metadata = {
  title: "CamTrace — Know where your ID is used",
  description:
    "See every record under your ID across Cambodian ministries via CamDX, receive instant alerts, and protect banks with one-tap fraud reporting.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${atkinson.variable} ${kantumruy.variable}`}>
      <body className="min-h-dvh bg-paper text-ink antialiased">
        <LanguageProvider>
          <DeviceStage>{children}</DeviceStage>
        </LanguageProvider>
      </body>
    </html>
  );
}
