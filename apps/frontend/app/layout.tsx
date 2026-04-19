import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BeatBattle Play Menu",
  description: "Pixel-modern play menu for BeatBattle with a hard-edged arcade lobby aesthetic.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
