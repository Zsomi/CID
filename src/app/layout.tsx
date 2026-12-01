import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { ToastHub } from "@/components/toast-hub";
import { DevtoolsShortcutGuard } from "@/components/devtools-shortcut-guard";
import "react-toastify/dist/ReactToastify.css";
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
  title: {
    default: "CID – Nyomozati rendszer",
    template: "%s · CID",
  },
  description:
    "Criminal Investigation Division nyomozati rendszer – akták, duty és állomány.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="hu"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full`}
    >
      <body className="min-h-full">
        <DevtoolsShortcutGuard />
        <ToastHub />
        {children}
      </body>
    </html>
  );
}
