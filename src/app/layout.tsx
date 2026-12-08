import type { Metadata, Viewport } from "next";
import "./globals.css";
import { GarageProvider } from "@/lib/store";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "GarajeBox — Tu garaje inteligente con IA",
  description:
    "Gestiona coches y motos: mantenimiento programado, guía IA DIY, seguros, IVTM, ITV, coste por km, daños, averías y pasaporte verificable de venta.",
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
  themeColor: "#95002A",
  width: "device-width",
  initialScale: 1,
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
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Cabin:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="garaje-ambient-bg min-h-screen text-on-surface antialiased">
        <GarageProvider>
          <PwaRegister />
          {children}
        </GarageProvider>
      </body>
    </html>
  );
}
