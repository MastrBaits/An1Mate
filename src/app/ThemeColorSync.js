"use client";

import { useEffect } from "react";
import { applyAccentColor } from "./theme-color";

const STORAGE_KEY = "animate-accent-color";
const DEFAULT_COLOR = "#744625";

export default function ThemeColorSync() {
  useEffect(() => {
    try {
      const color = window.localStorage.getItem(STORAGE_KEY);
      applyAccentColor(
        color && /^#[\da-f]{6}$/i.test(color) ? color : DEFAULT_COLOR
      );
    } catch (error) {
      console.error("Could not load the saved theme color.", error);
    }
  }, []);

  return null;
}
