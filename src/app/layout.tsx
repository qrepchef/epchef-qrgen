import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QRGen — QR Code Dinamici & Analitiche",
  description:
    "Genera QR code statici e dinamici con personalizzazione, logo centrale e tracciamento scansioni in tempo reale. Modifica la destinazione senza dover ristampare.",
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
