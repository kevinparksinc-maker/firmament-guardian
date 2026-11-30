import sweph from "sweph";
import { normalizeLongitude } from "../shared/hybrid";

const MOSHIER_FLAG = 4;
const HELIOCENTRIC_FLAG = 8;
const TRUEPOS_FLAG = 16;
const SPEED_FLAG = 256;
const EQUATORIAL_FLAG = 2048;
const CARTESIAN_XYZ_FLAG = 4096;
const TOPOCTR_FLAG = 32768;

const EQUATORIAL_XYZ_SPEED_FLAGS =
  MOSHIER_FLAG | EQUATORIAL_FLAG | CARTESIAN_XYZ_FLAG | SPEED_FLAG;
const HELIOCENTRIC_ORBITAL_XYZ_FLAGS =
  EQUATORIAL_XYZ_SPEED_FLAGS | HELIOCENTRIC_FLAG | TRUEPOS_FLAG;

export type CartesianVector = { x: number; y: number; z: number };

export function longitudeFromXYZ(vector: CartesianVector): number {
  const { x, y, z } = vector;
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(z) ||
    (x === 0 && y === 0)
  ) {
    throw new Error("Invalid XYZ coordinates");
  }
  return normalizeLongitude((Math.atan2(y, x) * 180) / Math.PI);
}

export function julianDay(date: Date): number {
  const hour =
    date.getUTCHours() +
    date.getUTCMinutes() / 60 +
    date.getUTCSeconds() / 3600 +
    date.getUTCMilliseconds() / 3_600_000;
  return sweph.julday(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
    hour,
    sweph.constants.SE_GREG_CAL
  );
}

function calculateCartesianState(
  jd: number,
  planet: number,
  flags: number
): {
  longitude: number;
  speed: number;
  xyz: CartesianVector;
  velocity: [number, number, number];
} {
  const result = sweph.calc_ut(jd, planet, flags);
  const data = result?.data;
  if (
    !result ||
    result.flag < 0 ||
    !data ||
    data.length < 3 ||
    !Number.isFinite(data[0]) ||
    !Number.isFinite(data[1]) ||
    !Number.isFinite(data[2])
  ) {
    throw new Error(
      `Swiss Ephemeris failed for body ${planet} at JD ${jd}: ${result?.error ?? "unknown error"}`
    );
  }
  const xyz: CartesianVector = {
    x: Number(data[0]),
    y: Number(data[1]),
    z: Number(data[2]),
  };
  const longitude = longitudeFromXYZ(xyz);
  const dx = Number(data[3] ?? 0);
  const dy = Number(data[4] ?? 0);
  const dz = Number(data[5] ?? 0);
  const velocity: [number, number, number] = [
    Number.isFinite(dx) ? dx : 0,
    Number.isFinite(dy) ? dy : 0,
    Number.isFinite(dz) ? dz : 0,
  ];
  const r2 = xyz.x * xyz.x + xyz.y * xyz.y;
  const speed =
    Number.isFinite(dx) && Number.isFinite(dy) && r2 > 0
      ? ((xyz.x * dy - xyz.y * dx) / r2) * (180 / Math.PI)
      : 0;
  return { longitude, speed, xyz, velocity };
}

/** Canonical geocentric equatorial Cartesian XYZ state (no alternate reference-frame flags permitted). */
export function ephemerisXYZ(jd: number, planet: number) {
  return calculateCartesianState(jd, planet, EQUATORIAL_XYZ_SPEED_FLAGS);
}

/**
 * Heliocentric true-position equatorial Cartesian XYZ state reserved strictly for
 * computing the orbital plane normal (r x v) in BPHS Cheshta Bala (Shadbala).
 * Never used for chart longitudes and never permits alternate zodiac/epoch flags.
 */
export function heliocentricOrbitalStateXYZ(jd: number, planet: number) {
  return calculateCartesianState(jd, planet, HELIOCENTRIC_ORBITAL_XYZ_FLAGS);
}

/** Geocentric and observer-specific Moon coordinates must use the same equatorial XYZ axes. */
export function topocentricMoonLongitude(
  jd: number,
  geoLon: number,
  geoLat: number,
  elevation = 0
): number {
  try {
    sweph.set_topo(geoLon, geoLat, elevation);
    return calculateCartesianState(
      jd,
      1,
      EQUATORIAL_XYZ_SPEED_FLAGS | TOPOCTR_FLAG
    ).longitude;
  } finally {
    sweph.set_topo(0, 0, 0);
  }
}
