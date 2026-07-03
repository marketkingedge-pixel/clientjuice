import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Client Captain — Onboarding",
  description: "A guided onboarding conversation that syncs straight to HubSpot.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased text-slate-900">{children}</body>
    </html>
  );
}
