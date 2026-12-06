import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Training 2027 | កម្មវិធីបណ្តុះបណ្តាល AI",
  description: "Khmer-English workspace to plan, deliver, assess and improve the 2027 AI training program.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="km">
      <body className="antialiased">{children}</body>
    </html>
  );
}
