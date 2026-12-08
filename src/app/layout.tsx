import type { Metadata, Viewport } from "next";
import "./globals.css";
import { GarageProvider } from "@/lib/store";
import { PwaRegister } from "@/components/PwaRegister";
import { LaunchIntro } from "@/components/LaunchIntro";

export const metadata: Metadata = {
  title: "GarajeBox — Tu garaje inteligente",
  description:
    "Cuida tu coche y tu moto con una experiencia clara y sin papeles: mantenimiento, históricos, gastos, seguros, ITV, averías y módulos IA PRO.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon-garajebox.svg",
    apple: "/icon-garajebox.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "GarajeBox",
  },
};

export const viewport: Viewport = {
  themeColor: "#F5F5F7",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="garaje-ambient-bg min-h-screen text-on-surface antialiased">
        <GarageProvider>
          <PwaRegister />
          <LaunchIntro />
          {children}
        </GarageProvider>
      </body>
    </html>
  );
}
