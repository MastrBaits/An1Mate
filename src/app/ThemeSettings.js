"use client";

import { useEffect, useRef, useState } from "react";
import { applyAccentColor, normalizeAccentColor } from "./theme-color";

const STORAGE_KEY = "animate-accent-color";
const DEFAULT_COLOR = "#4a4a4a";
const PRESET_COLORS = [
  { name: "Red", value: "#ff454f" },
  { name: "Rose", value: "#f43f5e" },
  { name: "Pink", value: "#ec4899" },
  { name: "Charcoal", value: "#5a5a5a" },
  { name: "Graphite", value: "#454545" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Sky", value: "#0ea5e9" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Green", value: "#22c55e" },
  { name: "Lime", value: "#84cc16" },
  { name: "Gold", value: "#f59e0b" },
  { name: "Orange", value: "#f97316" },
];

function applyColor(color) {
  applyAccentColor(color);
}

function hexToHsv(hex) {
  const value = hex.replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16) / 255;
  const green = Number.parseInt(value.slice(2, 4), 16) / 255;
  const blue = Number.parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let hue = 0;

  if (delta > 0) {
    if (max === red) hue = 60 * (((green - blue) / delta) % 6);
    else if (max === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
  }

  return {
    hue: (hue + 360) % 360,
    saturation: max === 0 ? 0 : delta / max,
    value: max,
  };
}

function hsvToHex(hue, saturation, value) {
  const chroma = value * saturation;
  const secondary = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const offset = value - chroma;
  const sector = Math.floor(hue / 60);
  const channels = [
    [chroma, secondary, 0],
    [secondary, chroma, 0],
    [0, chroma, secondary],
    [0, secondary, chroma],
    [secondary, 0, chroma],
    [chroma, 0, secondary],
  ][sector] || [chroma, 0, secondary];

  return `#${channels
    .map((channel) => Math.round((channel + offset) * 255).toString(16).padStart(2, "0"))
    .join("")}`;
}

function readSavedColor() {
  try {
    const savedColor = window.localStorage.getItem(STORAGE_KEY);
    return savedColor && /^#[\da-f]{6}$/i.test(savedColor)
      ? normalizeAccentColor(savedColor)
      : DEFAULT_COLOR;
  } catch (error) {
    console.error("Could not load the saved theme color.", error);
    return DEFAULT_COLOR;
  }
}

export default function ThemeSettings() {
  const [isOpen, setIsOpen] = useState(false);
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [hexDraft, setHexDraft] = useState(DEFAULT_COLOR);
  const [hue, setHue] = useState(hexToHsv(DEFAULT_COLOR).hue);
  const panelRef = useRef(null);

  useEffect(() => {
    applyColor(readSavedColor());
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    function closeOnOutsideClick(event) {
      if (!panelRef.current?.contains(event.target)) setIsOpen(false);
    }

    function closeOnEscape(event) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  function changeColor(nextColor) {
    setColor(nextColor);
    setHexDraft(nextColor);
    const nextHsv = hexToHsv(nextColor);
    if (nextHsv.saturation > 0) setHue(nextHsv.hue);
    applyColor(nextColor);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextColor);
    } catch (error) {
      console.error("Could not save the theme color.", error);
    }
  }

  const currentHsv = hexToHsv(color);

  return (
    <div className="theme-settings" ref={panelRef}>
      <button
        className="theme-settings-trigger"
        type="button"
        aria-label="Customize accent color"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => {
          if (!isOpen) {
            const savedColor = readSavedColor();
            setColor(savedColor);
            setHexDraft(savedColor);
            setHue(hexToHsv(savedColor).hue);
          }
          setIsOpen((open) => !open);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 8.5a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1.08-1.51V2.6a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1.08 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1.08h.09a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1.08Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span className="theme-settings-indicator" aria-hidden="true" />
      </button>
      {isOpen && (
        <section className="theme-settings-panel" role="dialog" aria-label="Theme color settings">
          <div className="theme-settings-heading">Accent color</div>
          <div className="theme-custom-picker" aria-label="Custom color picker">
            <div className="theme-picker-preview">
              <span>Choose a color</span>
              <span className="theme-picker-chip" style={{ "--swatch-color": color }} />
            </div>
            <div
              className="theme-color-field"
              style={{ "--picker-hue": `hsl(${hue} 100% 50%)` }}
              aria-hidden="true"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                const bounds = event.currentTarget.getBoundingClientRect();
                const saturation = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
                const value = 1 - Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
                changeColor(hsvToHex(hue, saturation, value));
              }}
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const bounds = event.currentTarget.getBoundingClientRect();
                const saturation = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
                const value = 1 - Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
                changeColor(hsvToHex(hue, saturation, value));
              }}
            >
              <span
                className="theme-color-field-cursor"
                style={{
                  left: `${currentHsv.saturation * 100}%`,
                  top: `${100 - currentHsv.value * 100}%`,
                }}
              />
            </div>
            <label className="theme-slider-label">
              <span>Hue</span>
              <input
                className="theme-hue-slider"
                type="range"
                min="0"
                max="359"
                value={hue}
                aria-label="Hue"
                onChange={(event) => {
                  const nextHue = Number(event.target.value);
                  const current = hexToHsv(color);
                  setHue(nextHue);
                  changeColor(hsvToHex(nextHue, current.saturation, current.value));
                }}
              />
            </label>
            <label className="theme-slider-label">
              <span>Saturation</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(currentHsv.saturation * 100)}
                aria-label="Saturation"
                onChange={(event) => {
                  changeColor(hsvToHex(hue, Number(event.target.value) / 100, currentHsv.value));
                }}
              />
            </label>
            <label className="theme-slider-label">
              <span>Brightness</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(currentHsv.value * 100)}
                aria-label="Brightness"
                onChange={(event) => {
                  changeColor(hsvToHex(hue, currentHsv.saturation, Number(event.target.value) / 100));
                }}
              />
            </label>
          </div>
          <label className="theme-hex-picker">
            <span>Custom hex code</span>
            <input
              type="text"
              value={hexDraft}
              placeholder="#4a4a4a"
              maxLength={7}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={hexDraft.length > 0 && !/^#?[\da-f]{6}$/i.test(hexDraft)}
              aria-describedby="theme-hex-help"
              onChange={(event) => {
                const nextHex = event.target.value.trim();
                setHexDraft(nextHex);
                if (/^#?[\da-f]{6}$/i.test(nextHex)) {
                  changeColor(`#${nextHex.replace(/^#/, "")}`);
                }
              }}
            />
            <span className="theme-hex-help" id="theme-hex-help">
              {hexDraft.length > 0 && !/^#?[\da-f]{6}$/i.test(hexDraft)
                ? "Enter 6 hex digits, with or without #."
                : "Example: #4a4a4a"}
            </span>
          </label>
          <div className="theme-color-presets" aria-label="Color presets">
            {PRESET_COLORS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                className="theme-color-swatch"
                style={{ "--swatch-color": preset.value }}
                aria-label={`${preset.name} accent`}
                aria-pressed={color.toLowerCase() === preset.value}
                onClick={() => changeColor(preset.value)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
