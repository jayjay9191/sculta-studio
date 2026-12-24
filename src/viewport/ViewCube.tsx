import { forwardRef } from "react";
import type { CameraPreset } from "./sceneController";

interface ViewCubeProps {
  onSelectView: (preset: CameraPreset) => void;
}

const FACES: {
  id: CameraPreset;
  label: string;
  transform: string;
}[] = [
  { id: "front", label: "FRT", transform: "translateZ(22px)" },
  { id: "back", label: "BCK", transform: "rotateY(180deg) translateZ(22px)" },
  { id: "right", label: "RGT", transform: "rotateY(90deg) translateZ(22px)" },
  { id: "left", label: "LFT", transform: "rotateY(-90deg) translateZ(22px)" },
  { id: "top", label: "TOP", transform: "rotateX(90deg) translateZ(22px)" },
  { id: "iso", label: "BTM", transform: "rotateX(-90deg) translateZ(22px)" },
];

/**
 * Interactive 3D CSS ViewCube HUD synced at 60fps directly via DOM ref transform
 * (zero React re-renders during camera orbiting).
 */
export const ViewCube = forwardRef<HTMLDivElement, ViewCubeProps>(function ViewCube(
  { onSelectView },
  ref
) {
  return (
    <div
      className="relative w-16 h-16 flex items-center justify-center select-none"
      style={{ perspective: "220px" }}
      title="Click any face to snap camera view"
    >
      <div
        ref={ref}
        className="relative w-[44px] h-[44px]"
        style={{
          transformStyle: "preserve-3d",
          transform: "rotateX(-28deg) rotateY(-42deg)",
        }}
      >
        {FACES.map((face) => (
          <button
            key={face.label}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectView(face.id);
            }}
            className="absolute inset-0 flex items-center justify-center text-[8.5px] font-semibold tracking-wider border cursor-pointer transition-colors hover:border-[var(--accent-amber)] hover:text-[var(--accent-amber)]"
            style={{
              transform: face.transform,
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-secondary)",
              backfaceVisibility: "hidden",
              opacity: 0.94,
            }}
          >
            {face.label}
          </button>
        ))}
      </div>
    </div>
  );
});
