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
        <meta
          name="talentapp:project_verification"
          content="c641982a185221af83861040fdc4d1b18392ea0aba4bbdf30dd9af8ed5e8c8ff61205df4c3f6c13086b4937013b33216e9a6524a1d415bb6b60d1b5ec750f311"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
