import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DD Action Cockpit",
  description: "SAP Partner Due Diligence — Action Intelligence Layer",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="h-full overflow-hidden bg-gray-100 antialiased">
        {children}
      </body>
    </html>
  );
}
