import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Office",
  description: "Barcha AI agentlar bir joyda",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body>{children}</body>
    </html>
  );
}
