import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daylist — a little progress every day",
  description: "A simple space to keep track of the things that matter.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
