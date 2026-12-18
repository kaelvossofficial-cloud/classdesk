import type { Metadata } from "next";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/cinzel";
import "@fontsource-variable/playfair-display";
import "@fontsource/noto-nastaliq-urdu/400.css";
import "@fontsource/noto-nastaliq-urdu/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClassDesk — Print-Ready School Result Card Studio",
  description:
    "Turn any class Excel or CSV marks sheet and photo folder into designer-crafted, print-ready A4 and A5 student result cards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
