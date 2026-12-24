export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface CaliperMeasurement {
  distance: number;
  dx: number;
  dy: number; // Sculta Y = Three Z
  dz: number; // Sculta Z = Three Y
  unit: string;
}

const UNIT_FROM_METERS: Record<string, number> = {
  m: 1,
  cm: 100,
  mm: 1000,
  um: 1_000_000,
  in: 39.37007874,
  ft: 3.280839895,
};

export function computeCaliperMeasurement(
  a: Vec3Like,
  b: Vec3Like,
  unit: string
): CaliperMeasurement {
  const scale = UNIT_FROM_METERS[unit] ?? 1000;
  const dx = Math.abs(b.x - a.x) * scale;
  const dy = Math.abs(b.z - a.z) * scale;
  const dz = Math.abs(b.y - a.y) * scale;
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return {
    distance,
    dx,
    dy,
    dz,
    unit: unit || "mm",
  };
}
