import "./globals.css";
import { Instrument_Sans, Geist_Mono } from "next/font/google";
import RegisterSW from "@/components/RegisterSW";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata = {
  title: "Project Shida",
  description: "Internal stock, sales, and reservation tracker.",
  manifest: "/manifest.json",
};

export const viewport = {
  themeColor: "#14161a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${instrumentSans.variable} ${geistMono.variable}`}>
      <body className="bg-sand font-sans text-ink antialiased">
        <RegisterSW />
        {children}
      </body>
    </html>
  );
}
