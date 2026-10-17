import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Arimo } from "next/font/google";
import Script from "next/script";
import ThemeColorSync from "./ThemeColorSync";

const arimo = Arimo({ subsets: ["latin"] });
const ENABLE_POPUNDER_ADS = true;

export const metadata = {
  title: {
    default: "An1Mate — Find your next anime",
    template: "%s | An1Mate",
  },
  description:
    "Discover popular anime series and films, find your next favorite, and choose between Sub and Dub playback.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={arimo.className}>
        <ThemeColorSync />
        {children}
        <Analytics />
        <SpeedInsights />
        {ENABLE_POPUNDER_ADS && (
          <Script
            src="https://al5sm.com/tag.min.js"
            data-zone="12049989"
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}