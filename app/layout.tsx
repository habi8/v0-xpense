import React from "react";
import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "XPENSE",
  description: "Created for daily use",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/xpense.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/xpense.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/xpense.png",
        type: "image/png+xml+svg",
      },
    ],
    apple: "/xpense.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const theme = localStorage.getItem('xpense-theme') || 'classic';
                if (theme === 'comfort') {
                  document.documentElement.classList.add('comfort-mode');
                }
              })();
            `,
          }}
        />
      </head>
      <body className={`${manrope.variable} font-sans antialiased`}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
