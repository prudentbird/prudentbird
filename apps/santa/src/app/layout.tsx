import "./globals.css";
import { env } from "~/env";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Providers from "./providers";
import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans, Gochi_Hand } from "next/font/google";
import { SiteHeader } from "~/components/site-header";
import { SiteFooter } from "~/components/site-footer";

const display = Funnel_Display({
  variable: "--font-funnel-display",
  subsets: ["latin"],
  display: "swap",
});

const sans = Funnel_Sans({
  variable: "--font-funnel-sans",
  subsets: ["latin"],
  display: "swap",
});

const hand = Gochi_Hand({
  variable: "--font-gochi",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const siteName = "Santa";
const description =
  "Send a gift to a stranger and get one back on Christmas. Pick a gift, write a note, and at midnight everything under the tree is swapped at random.";

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: {
    default: `${siteName}: a Christmas gift swap with strangers`,
    template: `%s | ${siteName}`,
  },
  description,
  openGraph: {
    type: "website",
    siteName,
    title: `${siteName}: a Christmas gift swap with strangers`,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName}: a Christmas gift swap with strangers`,
    description,
  },
};

export const viewport: Viewport = { themeColor: "#f4f5f2" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body
        className={`${display.variable} ${sans.variable} ${hand.variable} font-sans antialiased`}
      >
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <SiteHeader />
            <main className="flex-1 overflow-x-clip">{children}</main>
            <SiteFooter />
          </div>
        </Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
