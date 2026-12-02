import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "My SaaS", template: "%s · My SaaS" },
  description: "Does one job well.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
