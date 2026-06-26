import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Remind Me Admin",
  description: "Admin panel for Remind Me",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
