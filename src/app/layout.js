import "./globals.css";
import { Arimo } from "next/font/google";
import ThemeColorSync from "./ThemeColorSync";

const arimo = Arimo({ subsets: ["latin"] });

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
      </body>
    </html>
  );
}