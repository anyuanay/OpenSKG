import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Agentation } from "agentation";
import { Toaster } from "sonner";
import { QueryProvider } from "@/lib/queryClient";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OpenSKG — Stochastic Knowledge Graph Platform",
  description:
    "Simulate student learning trajectories using AI-powered knowledge graphs.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-gray-50 text-gray-900">
        <QueryProvider>
          {children}
        </QueryProvider>
        <Toaster position="top-right" richColors />
        {process.env.NODE_ENV === "development" && <Agentation />}
      </body>
    </html>
  );
}
