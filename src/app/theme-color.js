function isPurpleColor(color) {
  if (!/^#[\da-f]{6}$/i.test(color)) return false;

  const channels = [1, 3, 5].map((offset) =>
    Number.parseInt(color.slice(offset, offset + 2), 16) / 255
  );
  const max = Math.max(...channels);
  const min = Math.min(...channels);
  if (max === min) return false;

  const [red, green, blue] = channels;
  let hue;
  if (max === red) hue = ((green - blue) / (max - min)) % 6;
  else if (max === green) hue = (blue - red) / (max - min) + 2;
  else hue = (red - green) / (max - min) + 4;
  hue = ((hue * 60) + 360) % 360;

  return hue >= 255 && hue <= 290 && (max - min) / max >= 0.08;
}

export function normalizeAccentColor(color) {
  return isPurpleColor(color) ? "#4a4a4a" : color;
}

export function applyAccentColor(color) {
  const normalizedColor = normalizeAccentColor(color);
  const channels = [1, 3, 5].map((offset) =>
    Number.parseInt(normalizedColor.slice(offset, offset + 2), 16) / 255
  );
  const luminance = channels
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    )
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);

  document.documentElement.style.setProperty("--theme-accent", normalizedColor);
  document.documentElement.style.setProperty(
    "--theme-accent-foreground",
    luminance > 0.179 ? "#090909" : "#ffffff"
  );
}
