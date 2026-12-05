import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import AdminSwitcherBar from "@/components/AdminSwitcherBar";
import FloatingWhatsAppCS from "@/components/FloatingWhatsAppCS";
import ShowroomSideWallFrame from "@/components/ShowroomSideWallFrame";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Marvel Merchandise Store- Belanja Online Mudah, Aman & Terpercaya",
    template: "%s | TokoKita",
  },
  description:
    "Platform e-commerce modern dengan katalog produk lengkap, pembayaran instan QRIS/E-Wallet/COD, pelacakan kurir real-time, dan layanan pelanggan responsif.",
  keywords: [
    "TokoKita",
    "belanja online",
    "e-commerce Indonesia",
    "toko online terpercaya",
    "merchandise",
    "pembayaran QRIS",
    "COD",
  ],
  openGraph: {
    title: "Marvel Merchandise Store - Belanja Online Mudah, Aman & Terpercaya",
    description:
      "Temukan produk pilihan dengan harga transparan, promo voucher hemat, dan pengiriman cepat ke seluruh Indonesia.",
    siteName: "Marvel Merchandise Store",
    locale: "id_ID",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense
          fallback={
            <div className="min-h-screen flex flex-col">
              <AdminSwitcherBar />
              {children}
            </div>
          }
        >
          <ShowroomSideWallFrame>
            <AdminSwitcherBar />
            {children}
          </ShowroomSideWallFrame>
        </Suspense>
        <FloatingWhatsAppCS />
      </body>
    </html>
  );
}