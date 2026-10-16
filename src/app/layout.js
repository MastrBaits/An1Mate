import "./globals.css";
import { Arimo } from "next/font/google";

const arimo = Arimo({ subsets: ["latin"] });

export const metadata = {
  title: {
    default: "AniMate — Find your next anime",
    template: "%s | AniMate",
  },
  description:
    "Discover popular anime series and films, find your next favorite, and choose between Sub and Dub playback.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={arimo.className}>{children}</body>
    </html>
  );
}