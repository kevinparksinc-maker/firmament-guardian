import { ephemerisXYZ } from "./ephemeris";
import type { MotionVector } from "../core/astrology/InvariantVectorEngine";

/** Earth-centered Cartesian state from the canonical ephemeris provider. */
export function getGeocentricXYZState(jdUt: number, planet: number): MotionVector {
  if (!Number.isFinite(jdUt) || !Number.isInteger(planet)) throw new Error("Invalid ephemeris input");
  const { xyz, velocity } = ephemerisXYZ(jdUt, planet);
  if (velocity.length < 3 || !velocity.every(Number.isFinite)) {
    throw new Error("Swiss Ephemeris Cartesian velocity unavailable or invalid");
  }
  return { pos: xyz, vel: { x: velocity[0], y: velocity[1], z: velocity[2] } };
}
