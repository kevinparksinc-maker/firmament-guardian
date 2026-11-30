import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sweph from "sweph";
import { normalizeLongitude } from "../shared/hybrid";

export type MinorBodyName = "Chiron" | "Ceres" | "Pallas" | "Juno" | "Vesta";

export interface MinorBodySpec {
  name: MinorBodyName;
  swephId: number;
  /** J2000.0 osculating orbital elements (JPL Horizons / MPC reference) for analytical fallback outside 1800–2399. */
  epochJd: number;
  a: number; // semi-major axis (AU)
  e: number; // eccentricity
  iDeg: number; // inclination (deg)
  omegaNodeDeg: number; // longitude of ascending node Ω (deg)
  argPeriDeg: number; // argument of perihelion ω (deg)
  meanAnomalyDeg: number; // mean anomaly at epoch M0 (deg)
  meanMotionDegPerDay: number; // mean motion n (deg/day)
}

export const MINOR_BODY_SPECS: readonly MinorBodySpec[] = [
  {
    name: "Chiron",
    swephId: 15,
    epochJd: 2451545.0,
    a: 13.69754,
    e: 0.379184,
    iDeg: 6.9296,
    omegaNodeDeg: 209.3642,
    argPeriDeg: 339.4293,
    meanAnomalyDeg: 27.6742,
    meanMotionDegPerDay: 0.0194462,
  },
  {
    name: "Ceres",
    swephId: 17,
    epochJd: 2451545.0,
    a: 2.7675059,
    e: 0.07582277,
    iDeg: 10.593386,
    omegaNodeDeg: 80.305532,
    argPeriDeg: 73.597694,
    meanAnomalyDeg: 95.989176,
    meanMotionDegPerDay: 0.21406024,
  },
  {
    name: "Pallas",
    swephId: 18,
    epochJd: 2451545.0,
    a: 2.773018,
    e: 0.2312736,
    iDeg: 34.840998,
    omegaNodeDeg: 173.080063,
    argPeriDeg: 310.048858,
    meanAnomalyDeg: 248.6442,
    meanMotionDegPerDay: 0.21342246,
  },
  {
    name: "Juno",
    swephId: 19,
    epochJd: 2451545.0,
    a: 2.670091,
    e: 0.2554483,
    iDeg: 12.9821,
    omegaNodeDeg: 169.8515,
    argPeriDeg: 248.0987,
    meanAnomalyDeg: 122.9056,
    meanMotionDegPerDay: 0.2258845,
  },
  {
    name: "Vesta",
    swephId: 20,
    epochJd: 2451545.0,
    a: 2.361418,
    e: 0.0887402,
    iDeg: 7.140427,
    omegaNodeDeg: 103.851367,
    argPeriDeg: 151.198528,
    meanAnomalyDeg: 20.863844,
    meanMotionDegPerDay: 0.2715447,
  },
] as const;

export const MINOR_BODY_NAMES: readonly MinorBodyName[] = MINOR_BODY_SPECS.map(s => s.name);

const SPEC_BY_NAME = new Map<MinorBodyName, MinorBodySpec>(
  MINOR_BODY_SPECS.map(spec => [spec.name, spec])
);

const SWIEPH_FLAG = 2;
const MOSHIER_FLAG = 4;
const SPEED_FLAG = 256;
const EQUATORIAL_FLAG = 2048;
const CARTESIAN_XYZ_FLAG = 4096;
const ASTEROID_XYZ_FLAGS = SWIEPH_FLAG | EQUATORIAL_FLAG | CARTESIAN_XYZ_FLAG | SPEED_FLAG;
const SUN_XYZ_FLAGS = MOSHIER_FLAG | EQUATORIAL_FLAG | CARTESIAN_XYZ_FLAG | SPEED_FLAG;

let ephePathConfigured = false;
let hasSeas18 = false;

function resolveEpheDir(): string | null {
  const candidates = [
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "ephe"),
    path.resolve(process.cwd(), "server", "ephe"),
    path.resolve(process.cwd(), "ephe"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "seas_18.se1"))) return dir;
  }
  return null;
}

function ensureEphePath(): boolean {
  if (ephePathConfigured) return hasSeas18;
  ephePathConfigured = true;
  const dir = resolveEpheDir();
  if (dir) {
    (sweph as any).set_ephe_path?.(dir);
    hasSeas18 = true;
  }
  return hasSeas18;
}

function angularSpeedFromXYZ(
  xyz: { x: number; y: number; z: number },
  vel: { x: number; y: number; z: number }
): number {
  const r2 = xyz.x * xyz.x + xyz.y * xyz.y;
  if (!Number.isFinite(r2) || r2 <= 0) return 0;
  return ((xyz.x * vel.y - xyz.y * vel.x) / r2) * (180 / Math.PI);
}

/** Analytical J2000 Keplerian heliocentric position -> J2000 equatorial -> precessed of-date equatorial -> geocentric XYZ. */
function keplerianGeocentricXYZ(jd: number, spec: MinorBodySpec): { x: number; y: number; z: number } {
  const rad = Math.PI / 180;
  const M = (((spec.meanAnomalyDeg + spec.meanMotionDegPerDay * (jd - spec.epochJd)) % 360) + 360) % 360 * rad;
  let E = M + spec.e * Math.sin(M);
  for (let iter = 0; iter < 8; iter += 1) {
    const dE = (E - spec.e * Math.sin(E) - M) / (1 - spec.e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-11) break;
  }
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const xOrb = spec.a * (cosE - spec.e);
  const yOrb = spec.a * Math.sqrt(1 - spec.e * spec.e) * sinE;

  const cosO = Math.cos(spec.omegaNodeDeg * rad);
  const sinO = Math.sin(spec.omegaNodeDeg * rad);
  const cosW = Math.cos(spec.argPeriDeg * rad);
  const sinW = Math.sin(spec.argPeriDeg * rad);
  const cosI = Math.cos(spec.iDeg * rad);
  const sinI = Math.sin(spec.iDeg * rad);

  // J2000 heliocentric ecliptic Cartesian
  const xEcl = (cosO * cosW - sinO * sinW * cosI) * xOrb + (-cosO * sinW - sinO * cosW * cosI) * yOrb;
  const yEcl = (sinO * cosW + cosO * sinW * cosI) * xOrb + (-sinO * sinW + cosO * cosW * cosI) * yOrb;
  const zEcl = sinW * sinI * xOrb + cosW * sinI * yOrb;

  // Rotate J2000 ecliptic to J2000 equatorial (ε_2000 = 23.4392911°)
  const eps2000 = 23.439291111 * rad;
  const cosEps = Math.cos(eps2000);
  const sinEps = Math.sin(eps2000);
  const xEq2000 = xEcl;
  const yEq2000 = yEcl * cosEps - zEcl * sinEps;
  const zEq2000 = yEcl * sinEps + zEcl * cosEps;

  // Lieske (1979) equatorial precession from J2000 to date
  const T = (jd - 2451545.0) / 36525.0;
  const arcsec = rad / 3600;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T * T * T) * arcsec;
  const zP = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T * T * T) * arcsec;
  const theta = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T * T * T) * arcsec;

  const cz = Math.cos(zeta), sz = Math.sin(zeta);
  const cZ = Math.cos(zP), sZ = Math.sin(zP);
  const ct = Math.cos(theta), st = Math.sin(theta);

  const m11 = cZ * ct * cz - sZ * sz;
  const m12 = -cZ * ct * sz - sZ * cz;
  const m13 = -cZ * st;
  const m21 = sZ * ct * cz + cZ * sz;
  const m22 = -sZ * ct * sz + cZ * cz;
  const m23 = -sZ * st;
  const m31 = st * cz;
  const m32 = -st * sz;
  const m33 = ct;

  const xHelio = m11 * xEq2000 + m12 * yEq2000 + m13 * zEq2000;
  const yHelio = m21 * xEq2000 + m22 * yEq2000 + m23 * zEq2000;
  const zHelio = m31 * xEq2000 + m32 * yEq2000 + m33 * zEq2000;

  // Geocentric Sun vector = -Earth heliocentric vector; geocentric body = body_helio + Sun_geo
  const sunResult: any = (sweph as any).calc_ut(jd, 0, SUN_XYZ_FLAGS);
  const sunData = sunResult?.data ?? sunResult;
  const sunX = Number(sunData?.[0] ?? 0);
  const sunY = Number(sunData?.[1] ?? 0);
  const sunZ = Number(sunData?.[2] ?? 0);

  return {
    x: xHelio + sunX,
    y: yHelio + sunY,
    z: zHelio + sunZ,
  };
}

export function minorBodyEphemerisXYZ(jd: number, name: MinorBodyName): {
  xyz: { x: number; y: number; z: number };
  longitude: number;
  speed: number;
  coordinateSource: "swiss-ephemeris" | "keplerian-ephemeris";
} {
  const spec = SPEC_BY_NAME.get(name);
  if (!spec) throw new Error(`Unsupported minor body: ${name}`);

  if (ensureEphePath()) {
    const result: any = (sweph as any).calc_ut(jd, spec.swephId, ASTEROID_XYZ_FLAGS);
    const data = result?.data ?? result;
    const valid =
      result?.flag >= 0 &&
      data &&
      [data[0], data[1], data[2]].every((n: unknown) => typeof n === "number" && Number.isFinite(n)) &&
      Math.hypot(Number(data[0]), Number(data[1])) > 0;
    if (valid) {
      const xyz = { x: Number(data[0]), y: Number(data[1]), z: Number(data[2]) };
      const vel = { x: Number(data[3] ?? 0), y: Number(data[4] ?? 0), z: Number(data[5] ?? 0) };
      const longitude = normalizeLongitude((Math.atan2(xyz.y, xyz.x) * 180) / Math.PI);
      const speed = [vel.x, vel.y, vel.z].every(Number.isFinite) ? angularSpeedFromXYZ(xyz, vel) : 0;
      return { xyz, longitude, speed, coordinateSource: "swiss-ephemeris" };
    }
  }

  // Analytical Keplerian + Lieske precession fallback outside seas_18.se1 coverage (1800–2399)
  const xyz = keplerianGeocentricXYZ(jd, spec);
  const dt = 0.05; // days
  const xyzNext = keplerianGeocentricXYZ(jd + dt, spec);
  const xyzPrev = keplerianGeocentricXYZ(jd - dt, spec);
  const vel = {
    x: (xyzNext.x - xyzPrev.x) / (2 * dt),
    y: (xyzNext.y - xyzPrev.y) / (2 * dt),
    z: (xyzNext.z - xyzPrev.z) / (2 * dt),
  };
  const longitude = normalizeLongitude((Math.atan2(xyz.y, xyz.x) * 180) / Math.PI);
  const speed = angularSpeedFromXYZ(xyz, vel);
  return { xyz, longitude, speed, coordinateSource: "keplerian-ephemeris" };
}
