import "./globals.css";
import "./netflix-theme.css";
import { Analytics } from "@vercel/analytics/next";
import { Inter } from "next/font/google";
import Script from "next/script";
import { ProfileProvider } from "./ProfileProvider";
import SiteHeader from "./SiteHeader";

const inter = Inter({ subsets: ["latin"] });
const ENABLE_POPUNDER_ADS = false;

export const metadata = {
  title: {
    default: "An1Mate — Find your next anime",
    template: "%s | An1Mate",
  },
  description:
    "Discover popular anime series and films, find your next favorite, and choose between Sub and Dub playback.",
  icons: {
    icon: "/favicon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ProfileProvider>
          <SiteHeader />
          {children}
          <footer className="site-footer site-shell">
            <span className="footer-brand">An1Mate</span>
            <span>Discover your next favorite anime.</span>
            <a href="#top">Back to top ↑</a>
          </footer>
          <Analytics />
          {ENABLE_POPUNDER_ADS && (
            <Script
              src="https://al5sm.com/tag.min.js"
              data-zone="12049989"
              strategy="afterInteractive"
            />
          )}
        </ProfileProvider>
      </body>
    </html>
  );
}