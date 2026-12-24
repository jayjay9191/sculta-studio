import type { ScultaInvariants } from "sculta-3d";

export interface MaterialDensitySpec {
  id: string;
  label: string;
  labelZh: string;
  densityGPerCm3: number;
  costRmbPerKg: number;
  process: "FDM" | "SLA" | "CNC";
}

export const MANUFACTURING_MATERIALS: MaterialDensitySpec[] = [
  {
    id: "pla-infill",
    label: "PLA Print (~35% eff.)",
    labelZh: "PLA 3D打印 (~35%等效填充)",
    densityGPerCm3: 0.44,
    costRmbPerKg: 75,
    process: "FDM",
  },
  {
    id: "pla-solid",
    label: "PLA 100% Solid",
    labelZh: "PLA 100% 实心打印",
    densityGPerCm3: 1.24,
    costRmbPerKg: 75,
    process: "FDM",
  },
  {
    id: "petg-cf",
    label: "PETG-CF Carbon",
    labelZh: "PETG-CF 碳纤增强",
    densityGPerCm3: 1.30,
    costRmbPerKg: 145,
    process: "FDM",
  },
  {
    id: "abs",
    label: "ABS / ASA Solid",
    labelZh: "ABS / ASA 工程塑料",
    densityGPerCm3: 1.05,
    costRmbPerKg: 85,
    process: "FDM",
  },
  {
    id: "resin",
    label: "Engineering Resin",
    labelZh: "高韧光固化树脂",
    densityGPerCm3: 1.18,
    costRmbPerKg: 190,
    process: "SLA",
  },
  {
    id: "alu-6061",
    label: "6061-T6 Aluminum",
    labelZh: "6061-T6 航空铝合金",
    densityGPerCm3: 2.70,
    costRmbPerKg: 42,
    process: "CNC",
  },
  {
    id: "brass-c360",
    label: "C360 Free-Cut Brass",
    labelZh: "C360 易切削黄铜",
    densityGPerCm3: 8.50,
    costRmbPerKg: 78,
    process: "CNC",
  },
  {
    id: "steel-304",
    label: "304 Stainless Steel",
    labelZh: "304 不锈钢",
    densityGPerCm3: 7.93,
    costRmbPerKg: 26,
    process: "CNC",
  },
  {
    id: "ti-grade5",
    label: "Ti-6Al-4V Titanium",
    labelZh: "TC4 五级钛合金",
    densityGPerCm3: 4.43,
    costRmbPerKg: 260,
    process: "CNC",
  },
];

const UNIT_TO_CM: Record<string, number> = {
  m: 100,
  cm: 1,
  mm: 0.1,
  um: 0.0001,
  in: 2.54,
  ft: 30.48,
};

export function volumeToCm3(rawVolume: number, unit: string): number {
  const linearToCm = UNIT_TO_CM[unit] ?? 0.1;
  return Math.max(0, rawVolume) * Math.pow(linearToCm, 3);
}

export interface PartMassEstimate {
  part: string;
  volumeCm3: number;
  massGrams: number;
  rawCostRmb: number;
  size: [number, number, number];
  tris: number;
  watertight: boolean;
}

export function estimateAssemblyMass(
  parts: Record<string, ScultaInvariants>,
  unit: string,
  materialId: string
): {
  material: MaterialDensitySpec;
  rows: PartMassEstimate[];
  totalVolumeCm3: number;
  totalMassGrams: number;
  totalRawCostRmb: number;
} {
  const material =
    MANUFACTURING_MATERIALS.find((m) => m.id === materialId) ?? MANUFACTURING_MATERIALS[0];

  const rows: PartMassEstimate[] = Object.entries(parts).map(([part, inv]) => {
    const volumeCm3 = volumeToCm3(inv.volume, unit);
    const massGrams = volumeCm3 * material.densityGPerCm3;
    const rawCostRmb = (massGrams / 1000) * material.costRmbPerKg;
    return {
      part,
      volumeCm3,
      massGrams,
      rawCostRmb,
      size: inv.size,
      tris: inv.tris,
      watertight: inv.watertight,
    };
  });

  const totalVolumeCm3 = rows.reduce((s, r) => s + r.volumeCm3, 0);
  const totalMassGrams = rows.reduce((s, r) => s + r.massGrams, 0);
  const totalRawCostRmb = rows.reduce((s, r) => s + r.rawCostRmb, 0);

  return {
    material,
    rows,
    totalVolumeCm3,
    totalMassGrams,
    totalRawCostRmb,
  };
}

export function formatBomCsv(
  parts: Record<string, ScultaInvariants>,
  unit: string,
  materialId: string
): string {
  const est = estimateAssemblyMass(parts, unit, materialId);
  const header = [
    "Part",
    `Size_X_${unit}`,
    `Size_Y_${unit}`,
    `Size_Z_${unit}`,
    "Volume_cm3",
    `Mass_g (${est.material.label})`,
    "Triangles",
    "Watertight",
  ].join(",");

  const lines = est.rows.map((r) =>
    [
      `"${r.part.replace(/"/g, '""')}"`,
      r.size[0].toFixed(2),
      r.size[1].toFixed(2),
      r.size[2].toFixed(2),
      r.volumeCm3.toFixed(3),
      r.massGrams.toFixed(2),
      r.tris,
      r.watertight ? "YES" : "NO",
    ].join(",")
  );

  return [header, ...lines].join("\n");
}

export function formatBomMarkdown(
  parts: Record<string, ScultaInvariants>,
  unit: string,
  materialId: string
): string {
  const est = estimateAssemblyMass(parts, unit, materialId);
  const lines = [
    `### Bill of Materials — ${est.material.label} (${est.material.densityGPerCm3} g/cm³)`,
    "",
    `| Part | Bounding Box (${unit}) | Volume (cm³) | Est. Mass (g) | Tris | Watertight |`,
    `| :--- | ---: | ---: | ---: | ---: | :---: |`,
    ...est.rows.map(
      (r) =>
        `| \`${r.part}\` | ${r.size[0].toFixed(1)} × ${r.size[1].toFixed(1)} × ${r.size[2].toFixed(1)} | ${r.volumeCm3.toFixed(2)} | **${r.massGrams.toFixed(1)} g** | ${r.tris.toLocaleString()} | ${r.watertight ? "OK" : "WARN"} |`
    ),
    `| **Total (${est.rows.length})** | — | **${est.totalVolumeCm3.toFixed(2)} cm³** | **${est.totalMassGrams.toFixed(1)} g** | — | — |`,
  ];
  return lines.join("\n");
}
