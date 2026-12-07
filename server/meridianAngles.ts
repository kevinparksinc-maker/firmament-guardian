import { normalizeDegrees } from "./sunriseAscendant";

/** Custom zero-tilt equatorial meridian points. GMST is an astronomical
 * rotation reference, not an alternative Ascendant calculation. The upper
 * meridian intersects the equatorial XY plane at local mean sidereal angle;
 * the lower meridian is opposite. Mean (not apparent) sidereal angle is used,
 * with no ecliptic obliquity, ayanamsha or house-cusp substitution.
 */
export function equatorialMeridianAngles(jdUt: number, eastLongitude: number) {
  if (!Number.isFinite(jdUt) || !Number.isFinite(eastLongitude) || Math.abs(eastLongitude) > 180) {
    throw new RangeError("Meridian angles require valid UT Julian day and east-positive longitude");
  }
  const days = jdUt - 2451545.0;
  const centuries = days / 36525;
  const gmst = 280.46061837 + 360.98564736629 * days + 0.000387933 * centuries ** 2 - centuries ** 3 / 38710000;
  const midheaven = normalizeDegrees(gmst + eastLongitude);
  return {
    midheaven,
    imumCoeli: normalizeDegrees(midheaven + 180),
    model: "equatorial-mean-meridian-of-date-v1" as const,
  };
}
