import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vestra | Developer CIAM Platform",
  description: "A lightweight, secure, and multi-tenant Customer Identity & Access Management (CIAM) platform for developers.",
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
