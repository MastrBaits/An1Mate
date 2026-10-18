export function applyAccentColor(color) {
  const channels = [1, 3, 5].map((offset) =>
    Number.parseInt(color.slice(offset, offset + 2), 16) / 255
  );
  const luminance = channels
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    )
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);

  document.documentElement.style.setProperty("--theme-accent", color);
  document.documentElement.style.setProperty(
    "--theme-accent-foreground",
    luminance > 0.179 ? "#090909" : "#ffffff"
  );
}
