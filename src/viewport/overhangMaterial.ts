import * as THREE from "three";

export type OverhangSeverity = "safe" | "caution" | "critical";

/**
 * Classify a surface normal in Three.js Y-up coordinates for FDM 3D printing overhangs.
 * - Faces resting on the build plate (worldY <= floorY + eps) are always supported ("safe").
 * - Downward normals steeper than 45° (ny < -sin(45°) ≈ -0.7071) are "critical" (needs support).
 * - Downward normals between 30° and 45° (-0.7071 <= ny < -0.5) are "caution".
 */
export function classifyOverhang(
  normalY: number,
  worldY: number,
  floorY: number,
  floorTolerance = 0.0006
): OverhangSeverity {
  if (worldY <= floorY + floorTolerance) return "safe";
  if (normalY < -0.7071) return "critical";
  if (normalY < -0.5) return "caution";
  return "safe";
}

export interface OverhangMaterialHandle {
  material: THREE.MeshStandardMaterial;
  setFloorY: (y: number) => void;
}

/**
 * Creates a PBR MeshStandardMaterial augmented with a real-time world-normal
 * overhang heatmap (Red: >45° critical overhang, Amber: 30°-45° caution, Neutral Clay: safe).
 */
export function createOverhangMaterial(initialFloorY = 0): OverhangMaterialHandle {
  const uniforms = {
    uFloorY: { value: initialFloorY },
  };

  const material = new THREE.MeshStandardMaterial({
    color: 0xc9c4bc,
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFloorY = uniforms.uFloorY;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vOverhangWorldNormal;
        varying float vOverhangWorldY;`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
        vec4 ohWorldPos = modelMatrix * vec4(transformed, 1.0);
        vOverhangWorldY = ohWorldPos.y;
        vOverhangWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uFloorY;
        varying vec3 vOverhangWorldNormal;
        varying float vOverhangWorldY;`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 nW = normalize(vOverhangWorldNormal);
        if (!gl_FrontFacing) nW = -nW;
        if (vOverhangWorldY > uFloorY + 0.0006) {
          if (nW.y < -0.7071) {
            diffuseColor.rgb = vec3(0.95, 0.24, 0.20);
          } else if (nW.y < -0.50) {
            diffuseColor.rgb = vec3(0.96, 0.62, 0.08);
          }
        }`
      );
  };

  material.customProgramCacheKey = () => "sculta-overhang-heatmap-v1";

  return {
    material,
    setFloorY(y: number) {
      uniforms.uFloorY.value = y;
    },
  };
}
