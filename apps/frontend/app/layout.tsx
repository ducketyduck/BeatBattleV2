import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BeatBattle API Console",
  description: "Typed frontend integration for the BeatBattle backend API",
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
