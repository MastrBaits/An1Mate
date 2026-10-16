"use client";

import { useEffect } from "react";

const STORAGE_KEY = "animate-accent-color";
const DEFAULT_COLOR = "#ff454f";

export default function ThemeColorSync() {
  useEffect(() => {
    try {
      const color = window.localStorage.getItem(STORAGE_KEY);
      document.documentElement.style.setProperty(
        "--theme-accent",
        color && /^#[\da-f]{6}$/i.test(color) ? color : DEFAULT_COLOR
      );
    } catch (error) {
      console.error("Could not load the saved theme color.", error);
    }
  }, []);

  return null;
}
