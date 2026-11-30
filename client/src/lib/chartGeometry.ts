export function polarPoint(
  longitude: number,
  radius: number,
  center: number
): { x: number; y: number } {
  const angle = ((longitude - 90) * Math.PI) / 180;
  return {
    x: center + radius * Math.cos(angle),
    y: center + radius * Math.sin(angle),
  };
}
