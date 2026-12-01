export function polarPoint(
  longitude: number,
  radius: number,
  center: number
): { x: number; y: number } {
  // Counterclockwise zodiac: 0° Aries at top (-90°), 90° Cancer on left (-180°),
  // 180° Libra at bottom (+90°), 270° Capricorn on right (0°).
  const angle = ((-90 - longitude) * Math.PI) / 180;
  return {
    x: center + radius * Math.cos(angle),
    y: center + radius * Math.sin(angle),
  };
}
