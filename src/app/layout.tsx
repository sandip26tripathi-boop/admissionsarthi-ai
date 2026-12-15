import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EduPath AI — Class 12 PCM Autonomous Admission Platform",
  description:
    "Multi-agent AI platform for JEE, MP DTE, BITSAT, COMEDK counselling, TFW/MMVY scholarships, ROI analysis & autonomous college outreach.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hi">
      <body className="min-h-screen antialiased selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
