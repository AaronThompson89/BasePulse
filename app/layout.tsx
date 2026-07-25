import type { Metadata } from "next";
import { Providers } from "@/app/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "BasePulse",
  description: "Broadcast status on Base.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="base:app_id" content="6a64202a281b6db318994b3e" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
