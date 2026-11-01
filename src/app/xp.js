export const XP_PER_EPISODE = 100;

export function getLevelProgress(totalXp) {
  const parsedXp = Number(totalXp);
  let remainingXp = Number.isFinite(parsedXp)
    ? Math.max(0, Math.floor(parsedXp))
    : 0;
  let level = 1;
  let xpForNextLevel = 1000;

  while (remainingXp >= xpForNextLevel) {
    remainingXp -= xpForNextLevel;
    level += 1;
    xpForNextLevel = level * 1000;
  }

  return {
    level,
    currentLevelXp: remainingXp,
    xpForNextLevel,
    progressPercent: (remainingXp / xpForNextLevel) * 100,
  };
}
