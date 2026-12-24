import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type ShadingMode = "studio" | "clay" | "wireframe" | "xray";
export type CameraPreset = "iso" | "front" | "back" | "right" | "left" | "top";
export type ClipAxis = "none" | "x" | "y" | "z";

export interface ScenePartState {
  hidden: Set<string>;
  isolated: string | null;
  selected: string | null;
}

export interface ViewportOptions {
  theme: "dark" | "light";
  shading: ShadingMode;
  showGrid: boolean;
  showEdges: boolean;
  showDimensions: boolean;
  turntable: boolean;
  unit: string;
  explode: number; // 0..1
  clipAxis: ClipAxis;
  clipPosition: number; // 0..1
  ortho: boolean;
}

export interface DimensionLabel2D {
  axis: "X" | "Y" | "Z";
  text: string;
  x: number;
  y: number;
  visible: boolean;
}

interface PartRecord {
  name: string;
  object: THREE.Object3D;
  basePosition: THREE.Vector3;
  explodeDir: THREE.Vector3;
  meshes: THREE.Mesh[];
  edgeLines: THREE.LineSegments[];
  originalMaterials: Map<THREE.Mesh, THREE.Material | THREE.Material[]>;
}

const UNIT_FROM_METERS: Record<string, number> = {
  m: 1,
  cm: 100,
  mm: 1000,
  um: 1_000_000,
  in: 39.37007874,
  ft: 3.280839895,
};

export class SceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private perspCamera: THREE.PerspectiveCamera;
  private orthoCamera: THREE.OrthographicCamera;
  private activeCamera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private loader = new GLTFLoader();

  private modelRoot = new THREE.Group();
  private dimGroup = new THREE.Group();
  private dimAnchors: { axis: "X" | "Y" | "Z"; worldPos: THREE.Vector3; meters: number }[] = [];
  private gridHelper: THREE.GridHelper | null = null;
  private axesHelper: THREE.AxesHelper;
  private shadowFloor: THREE.Mesh;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);

  private parts: PartRecord[] = [];
  private sceneBounds = new THREE.Box3();
  private sceneCenter = new THREE.Vector3();
  private sceneRadius = 0.05;
  private hasFittedOnce = false;

  private options: ViewportOptions;
  private partState: ScenePartState = { hidden: new Set(), isolated: null, selected: null };
  private rafId = 0;
  private resizeObserver: ResizeObserver;
  private clayMaterial: THREE.MeshStandardMaterial;
  private wireMaterial: THREE.MeshStandardMaterial;
  private xrayMaterial: THREE.MeshPhysicalMaterial;
  private edgeMaterial: THREE.LineBasicMaterial;
  private dimLineMaterial: THREE.LineBasicMaterial;
  private tweenAnim: {
    start: number;
    duration: number;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
  } | null = null;

  private onSelectPart?: (name: string | null) => void;
  private onUpdateDimensions?: (labels: DimensionLabel2D[]) => void;
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = { x: 0, y: 0 };

  constructor(
    container: HTMLElement,
    initialOptions: ViewportOptions,
    onSelectPart?: (name: string | null) => void,
    onUpdateDimensions?: (labels: DimensionLabel2D[]) => void
  ) {
    this.container = container;
    this.options = { ...initialOptions };
    this.onSelectPart = onSelectPart;
    this.onUpdateDimensions = onUpdateDimensions;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.localClippingEnabled = true;

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.92;

    this.perspCamera = new THREE.PerspectiveCamera(38, width / height, 0.0005, 2000);
    this.perspCamera.position.set(0.14, 0.1, 0.15);

    const aspect = width / height;
    this.orthoCamera = new THREE.OrthographicCamera(-0.1 * aspect, 0.1 * aspect, 0.1, -0.1, -50, 200);
    this.orthoCamera.position.copy(this.perspCamera.position);

    this.activeCamera = this.options.ortho ? this.orthoCamera : this.perspCamera;

    this.controls = new OrbitControls(this.activeCamera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.78;
    this.controls.zoomSpeed = 1.05;
    this.controls.panSpeed = 0.85;
    this.controls.autoRotate = this.options.turntable;
    this.controls.autoRotateSpeed = 2.4;

    this.hemiLight = new THREE.HemisphereLight(0xfffaf2, 0x262323, 0.62);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff8ef, 1.55);
    this.keyLight.position.set(1.2, 1.8, 1.0);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xd8e4f5, 0.58);
    this.rimLight.position.set(-1.1, 0.65, -1.3);
    this.scene.add(this.rimLight);

    const floorMat = new THREE.ShadowMaterial({ opacity: 0.28 });
    this.shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), floorMat);
    this.shadowFloor.rotation.x = -Math.PI / 2;
    this.shadowFloor.receiveShadow = true;
    this.scene.add(this.shadowFloor);

    this.axesHelper = new THREE.AxesHelper(1);
    const axisMat = this.axesHelper.material as THREE.LineBasicMaterial;
    axisMat.transparent = true;
    axisMat.opacity = 0.45;
    this.scene.add(this.axesHelper);

    this.scene.add(this.modelRoot);
    this.scene.add(this.dimGroup);

    this.clayMaterial = new THREE.MeshStandardMaterial({
      color: 0xd6d1c8,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });

    this.wireMaterial = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.5,
      metalness: 0.1,
      wireframe: true,
    });

    this.xrayMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe7dfd5,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.edgeMaterial = new THREE.LineBasicMaterial({
      color: 0x121010,
      transparent: true,
      opacity: 0.34,
    });

    this.dimLineMaterial = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.75,
    });

    this.applyTheme();
    this.rebuildGrid(0.2);

    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.handlePointerUp);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = Math.abs(e.clientX - this.pointerDownPos.x);
    const dy = Math.abs(e.clientY - this.pointerDownPos.y);
    if (dx > 4 || dy > 4 || e.button !== 0) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    this.raycaster.setFromCamera(ndc, this.activeCamera);
    const targets: THREE.Object3D[] = [];
    for (const p of this.parts) {
      if (p.object.visible) targets.push(...p.meshes);
    }

    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const hitMesh = hits[0].object;
      const found = this.parts.find((p) => p.meshes.includes(hitMesh as THREE.Mesh));
      this.onSelectPart?.(found ? found.name : null);
    } else {
      this.onSelectPart?.(null);
    }
  };

  private rebuildGrid(span: number) {
    if (this.gridHelper) {
      this.scene.remove(this.gridHelper);
      this.gridHelper.geometry.dispose();
      const mat = this.gridHelper.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    }
    const isDark = this.options.theme === "dark";
    const major = isDark ? 0x353030 : 0xcbc5ba;
    const minor = isDark ? 0x221f1f : 0xdfdbd2;
    const safeSpan = Math.max(span, 0.02);
    const pow10 = Math.pow(10, Math.floor(Math.log10(safeSpan)));
    const size = Math.ceil(safeSpan / pow10) * pow10;
    const divisions = 20;
    this.gridHelper = new THREE.GridHelper(size, divisions, major, minor);
    this.gridHelper.visible = this.options.showGrid;
    this.scene.add(this.gridHelper);
  }

  private applyTheme() {
    const isDark = this.options.theme === "dark";
    this.scene.background = new THREE.Color(isDark ? 0x171515 : 0xeeece6);
    this.scene.environmentIntensity = isDark ? 0.92 : 1.0;
    this.hemiLight.intensity = isDark ? 0.62 : 0.8;
    this.keyLight.intensity = isDark ? 1.55 : 1.4;
    (this.shadowFloor.material as THREE.ShadowMaterial).opacity = isDark ? 0.3 : 0.14;
    this.edgeMaterial.color.setHex(isDark ? 0x090808 : 0x262220);
    this.edgeMaterial.opacity = isDark ? 0.38 : 0.26;
    this.dimLineMaterial.color.setHex(isDark ? 0xf59e0b : 0xc26506);

    const floorY = Number.isFinite(this.sceneBounds.min.y) ? this.sceneBounds.min.y : 0;
    this.rebuildGrid(Math.max(this.sceneRadius * 4.8, 0.04));
    if (this.gridHelper) {
      this.gridHelper.position.set(
        this.sceneCenter.x,
        floorY - this.sceneRadius * 0.002,
        this.sceneCenter.z
      );
    }
  }

  async loadGlb(buffer: ArrayBuffer, resetCamera = false): Promise<string[]> {
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      this.loader.parse(buffer, "", resolve, reject);
    });

    this.clearCurrentModel();

    const root = gltf.scene;
    root.updateMatrixWorld(true);

    const partNodes: THREE.Object3D[] = [];
    if (root.children.length > 0) {
      for (const child of root.children) {
        partNodes.push(child);
      }
    } else {
      partNodes.push(root);
    }

    const overallBox = new THREE.Box3().setFromObject(root);
    const overallCenter = overallBox.getCenter(new THREE.Vector3());
    const overallRadius = Math.max(
      overallBox.getBoundingSphere(new THREE.Sphere()).radius,
      0.001
    );
    const floorY = Number.isFinite(overallBox.min.y) ? overallBox.min.y : 0;

    const extractedParts: PartRecord[] = [];

    for (let i = 0; i < partNodes.length; i++) {
      const node = partNodes[i];
      const name = node.name || `part_${i + 1}`;
      const meshes: THREE.Mesh[] = [];
      const edgeLines: THREE.LineSegments[] = [];
      const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();

      node.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          if (mesh.material) {
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              if ("side" in mat) mat.side = THREE.DoubleSide;
              if ("envMapIntensity" in mat) {
                (mat as THREE.MeshStandardMaterial).envMapIntensity = 1.05;
              }
            }
          }
          originalMaterials.set(mesh, mesh.material);
          meshes.push(mesh);
        }
      });

      // Attach crisp CAD crease edge overlays (threshold 28 degrees)
      for (const mesh of meshes) {
        const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 28);
        const line = new THREE.LineSegments(edgeGeo, this.edgeMaterial);
        line.raycast = () => {};
        mesh.add(line);
        edgeLines.push(line);
      }

      const partBox = new THREE.Box3().setFromObject(node);
      const partCenter = partBox.getCenter(new THREE.Vector3());
      const offset = partCenter.clone().sub(overallCenter);
      let dir: THREE.Vector3;
      if (offset.length() < overallRadius * 0.05) {
        const rank = partNodes.length > 1 ? i / (partNodes.length - 1) - 0.5 : 0;
        dir = new THREE.Vector3(0, rank * 1.35, 0);
      } else {
        dir = offset.divideScalar(overallRadius).multiplyScalar(1.65);
      }

      extractedParts.push({
        name,
        object: node,
        basePosition: node.position.clone(),
        explodeDir: dir,
        meshes,
        edgeLines,
        originalMaterials,
      });
    }

    this.modelRoot.add(root);
    this.parts = extractedParts;

    this.sceneBounds = overallBox;
    this.sceneCenter = overallCenter;
    const sphere = overallBox.getBoundingSphere(new THREE.Sphere());
    this.sceneRadius = Math.max(sphere.radius, 0.001);

    this.perspCamera.near = Math.max(this.sceneRadius * 0.008, 0.0002);
    this.perspCamera.far = Math.max(this.sceneRadius * 160, 20);
    this.perspCamera.updateProjectionMatrix();

    this.orthoCamera.near = -this.sceneRadius * 40;
    this.orthoCamera.far = this.sceneRadius * 160;
    this.orthoCamera.updateProjectionMatrix();

    this.controls.minDistance = this.sceneRadius * 0.55;
    this.controls.maxDistance = this.sceneRadius * 24;

    this.shadowFloor.scale.setScalar(Math.max(this.sceneRadius * 0.012, 0.001));
    this.shadowFloor.position.set(
      overallCenter.x,
      floorY - this.sceneRadius * 0.003,
      overallCenter.z
    );

    this.axesHelper.position.set(overallBox.min.x, floorY, overallBox.min.z);
    this.axesHelper.scale.setScalar(this.sceneRadius * 0.42);

    this.rebuildGrid(this.sceneRadius * 4.8);
    if (this.gridHelper) {
      this.gridHelper.position.set(
        overallCenter.x,
        floorY - this.sceneRadius * 0.002,
        overallCenter.z
      );
    }

    const shadowSpan = Math.max(this.sceneRadius * 2.2, 0.01);
    this.keyLight.position.set(
      overallCenter.x + shadowSpan * 1.4,
      overallCenter.y + shadowSpan * 2.1,
      overallCenter.z + shadowSpan * 1.2
    );
    this.keyLight.target.position.copy(overallCenter);
    this.keyLight.target.updateMatrixWorld();
    this.keyLight.shadow.camera.left = -shadowSpan;
    this.keyLight.shadow.camera.right = shadowSpan;
    this.keyLight.shadow.camera.top = shadowSpan;
    this.keyLight.shadow.camera.bottom = -shadowSpan;
    this.keyLight.shadow.camera.near = Math.max(shadowSpan * 0.05, 0.001);
    this.keyLight.shadow.camera.far = shadowSpan * 8;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = Math.max(this.sceneRadius * 0.004, 0.0001);
    this.keyLight.shadow.camera.updateProjectionMatrix();

    this.applyShadingAndClipping();
    this.applyPartVisibilityAndSelection();
    this.applyExplode();
    this.rebuildDimensionOverlay();

    if (!this.hasFittedOnce || resetCamera) {
      this.hasFittedOnce = true;
      this.fitToView(false);
    }

    return extractedParts.map((p) => p.name);
  }

  private clearDimensionOverlay() {
    while (this.dimGroup.children.length > 0) {
      const child = this.dimGroup.children[0] as THREE.LineSegments;
      child.geometry?.dispose();
      this.dimGroup.remove(child);
    }
    this.dimAnchors = [];
  }

  private rebuildDimensionOverlay() {
    this.clearDimensionOverlay();
    if (!this.options.showDimensions || this.parts.length === 0) {
      this.onUpdateDimensions?.([]);
      return;
    }

    const targetBox = new THREE.Box3();
    const selectedName = this.partState.selected || this.partState.isolated;
    const focused = selectedName ? this.parts.find((p) => p.name === selectedName) : null;

    if (focused && focused.object.visible) {
      targetBox.setFromObject(focused.object);
    } else {
      for (const p of this.parts) {
        if (p.object.visible) targetBox.expandByObject(p.object);
      }
    }

    if (targetBox.isEmpty()) {
      this.onUpdateDimensions?.([]);
      return;
    }

    const min = targetBox.min;
    const max = targetBox.max;
    const size = targetBox.getSize(new THREE.Vector3());
    const pad = Math.max(this.sceneRadius * 0.14, 0.0015);
    const tick = pad * 0.36;

    const pts: THREE.Vector3[] = [];
    const addMeasuredLine = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      tickDir: THREE.Vector3,
      extStartA: THREE.Vector3,
      extStartB: THREE.Vector3
    ) => {
      // Main span line
      pts.push(a, b);
      // End ticks
      pts.push(
        a.clone().addScaledVector(tickDir, -tick),
        a.clone().addScaledVector(tickDir, tick),
        b.clone().addScaledVector(tickDir, -tick),
        b.clone().addScaledVector(tickDir, tick)
      );
      // Witness extension lines
      pts.push(extStartA, a, extStartB, b);
    };

    // X dimension (front-bottom edge)
    const xA = new THREE.Vector3(min.x, min.y, max.z + pad);
    const xB = new THREE.Vector3(max.x, min.y, max.z + pad);
    addMeasuredLine(
      xA,
      xB,
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(min.x, min.y, max.z + tick * 0.4),
      new THREE.Vector3(max.x, min.y, max.z + tick * 0.4)
    );

    // Sculta Y dimension = Three Z span (right-bottom edge)
    const yA = new THREE.Vector3(max.x + pad, min.y, min.z);
    const yB = new THREE.Vector3(max.x + pad, min.y, max.z);
    addMeasuredLine(
      yA,
      yB,
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(max.x + tick * 0.4, min.y, min.z),
      new THREE.Vector3(max.x + tick * 0.4, min.y, max.z)
    );

    // Sculta Z dimension = Three Y height (right-front vertical edge)
    const zA = new THREE.Vector3(max.x + pad, min.y, max.z + pad);
    const zB = new THREE.Vector3(max.x + pad, max.y, max.z + pad);
    addMeasuredLine(
      zA,
      zB,
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(max.x + tick * 0.4, min.y, max.z + tick * 0.4),
      new THREE.Vector3(max.x + tick * 0.4, max.y, max.z + tick * 0.4)
    );

    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const segments = new THREE.LineSegments(geo, this.dimLineMaterial);
    this.dimGroup.add(segments);

    this.dimAnchors = [
      { axis: "X", worldPos: xA.clone().lerp(xB, 0.5), meters: size.x },
      { axis: "Y", worldPos: yA.clone().lerp(yB, 0.5), meters: size.z },
      { axis: "Z", worldPos: zA.clone().lerp(zB, 0.5), meters: size.y },
    ];
  }

  private emitProjectedDimensions() {
    if (!this.options.showDimensions || this.dimAnchors.length === 0 || !this.onUpdateDimensions) {
      return;
    }
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const scale = UNIT_FROM_METERS[this.options.unit] ?? 1000;
    const unitLabel = this.options.unit || "mm";

    const labels: DimensionLabel2D[] = this.dimAnchors.map((a) => {
      const projected = a.worldPos.clone().project(this.activeCamera);
      const visible = projected.z >= -1 && projected.z <= 1;
      const x = (projected.x * 0.5 + 0.5) * width;
      const y = (-projected.y * 0.5 + 0.5) * height;
      const val = a.meters * scale;
      const formatted = val >= 10 ? val.toFixed(1) : val.toFixed(2);
      return {
        axis: a.axis,
        text: `${a.axis} ${formatted} ${unitLabel}`,
        x,
        y,
        visible,
      };
    });

    this.onUpdateDimensions(labels);
  }

  private clearCurrentModel() {
    this.clearDimensionOverlay();
    for (const p of this.parts) {
      for (const line of p.edgeLines) {
        line.geometry.dispose();
      }
      for (const mesh of p.meshes) {
        mesh.geometry.dispose();
        const orig = p.originalMaterials.get(mesh);
        if (orig) {
          if (Array.isArray(orig)) orig.forEach((m) => m.dispose());
          else orig.dispose();
        }
      }
    }
    this.parts = [];
    while (this.modelRoot.children.length > 0) {
      this.modelRoot.remove(this.modelRoot.children[0]);
    }
  }

  updateOptions(partial: Partial<ViewportOptions>) {
    const prevTheme = this.options.theme;
    const prevOrtho = this.options.ortho;
    const prevDims = this.options.showDimensions;
    const prevUnit = this.options.unit;
    this.options = { ...this.options, ...partial };

    if (partial.theme && partial.theme !== prevTheme) {
      this.applyTheme();
    }
    if (partial.showGrid !== undefined && this.gridHelper) {
      this.gridHelper.visible = this.options.showGrid;
    }
    if (partial.turntable !== undefined) {
      this.controls.autoRotate = this.options.turntable;
    }
    if (partial.ortho !== undefined && partial.ortho !== prevOrtho) {
      this.switchProjection(partial.ortho);
    }
    if (
      partial.shading !== undefined ||
      partial.showEdges !== undefined ||
      partial.clipAxis !== undefined ||
      partial.clipPosition !== undefined
    ) {
      this.applyShadingAndClipping();
    }
    if (partial.explode !== undefined) {
      this.applyExplode();
      if (this.options.showDimensions) this.rebuildDimensionOverlay();
    }
    if (
      (partial.showDimensions !== undefined && partial.showDimensions !== prevDims) ||
      (partial.unit !== undefined && partial.unit !== prevUnit)
    ) {
      this.rebuildDimensionOverlay();
    }
  }

  updatePartState(state: ScenePartState) {
    this.partState = {
      hidden: new Set(state.hidden),
      isolated: state.isolated,
      selected: state.selected,
    };
    this.applyPartVisibilityAndSelection();
    if (this.options.showDimensions) {
      this.rebuildDimensionOverlay();
    }
  }

  focusPart(name: string) {
    const targetPart = this.parts.find((p) => p.name === name);
    if (!targetPart) return;
    const box = new THREE.Box3().setFromObject(targetPart.object);
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(box.getBoundingSphere(new THREE.Sphere()).radius, 0.001);
    const dir = this.activeCamera.position.clone().sub(this.controls.target).normalize();
    const dist = radius * 3.1;
    this.tweenCamera(center.clone().addScaledVector(dir, dist), center);
  }

  private switchProjection(ortho: boolean) {
    const pos = this.activeCamera.position.clone();
    const target = this.controls.target.clone();
    const dist = pos.distanceTo(target);
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const aspect = width / height;

    if (ortho) {
      const halfH = Math.tan(THREE.MathUtils.degToRad(this.perspCamera.fov / 2)) * dist;
      this.orthoCamera.left = -halfH * aspect;
      this.orthoCamera.right = halfH * aspect;
      this.orthoCamera.top = halfH;
      this.orthoCamera.bottom = -halfH;
      this.orthoCamera.zoom = 1;
      this.orthoCamera.position.copy(pos);
      this.orthoCamera.updateProjectionMatrix();
      this.activeCamera = this.orthoCamera;
    } else {
      this.perspCamera.aspect = aspect;
      this.perspCamera.position.copy(pos);
      this.perspCamera.updateProjectionMatrix();
      this.activeCamera = this.perspCamera;
    }

    this.controls.object = this.activeCamera;
    this.controls.target.copy(target);
    this.controls.update();
  }

  private applyExplode() {
    const dist = this.options.explode * this.sceneRadius * 0.95;
    for (const p of this.parts) {
      p.object.position.copy(p.basePosition).addScaledVector(p.explodeDir, dist);
    }
  }

  private applyPartVisibilityAndSelection() {
    const { hidden, isolated, selected } = this.partState;
    for (const p of this.parts) {
      const visible = isolated ? p.name === isolated : !hidden.has(p.name);
      p.object.visible = visible;

      const isSelected = selected === p.name;
      for (const mesh of p.meshes) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if ("emissive" in m) {
            const std = m as THREE.MeshStandardMaterial;
            if (isSelected) {
              std.emissive.setHex(0xf59e0b);
              std.emissiveIntensity = 0.22;
            } else {
              std.emissive.setHex(0x000000);
              std.emissiveIntensity = 0;
            }
          }
        }
      }
    }
  }

  private applyShadingAndClipping() {
    const { shading, showEdges, clipAxis, clipPosition } = this.options;
    let activePlanes: THREE.Plane[] = [];

    if (clipAxis !== "none" && !this.sceneBounds.isEmpty()) {
      const min = this.sceneBounds.min;
      const max = this.sceneBounds.max;
      const pad = Math.max(this.sceneRadius * 0.05, 0.0005);
      if (clipAxis === "x") {
        const val = THREE.MathUtils.lerp(min.x - pad, max.x + pad, clipPosition);
        this.clipPlane.set(new THREE.Vector3(-1, 0, 0), val);
      } else if (clipAxis === "y") {
        const val = THREE.MathUtils.lerp(min.y - pad, max.y + pad, clipPosition);
        this.clipPlane.set(new THREE.Vector3(0, -1, 0), val);
      } else {
        const val = THREE.MathUtils.lerp(min.z - pad, max.z + pad, clipPosition);
        this.clipPlane.set(new THREE.Vector3(0, 0, -1), val);
      }
      activePlanes = [this.clipPlane];
    }

    this.clayMaterial.clippingPlanes = activePlanes;
    this.wireMaterial.clippingPlanes = activePlanes;
    this.xrayMaterial.clippingPlanes = activePlanes;
    this.edgeMaterial.clippingPlanes = activePlanes;

    const edgesVisible = showEdges && shading !== "wireframe";

    for (const p of this.parts) {
      for (const line of p.edgeLines) {
        line.visible = edgesVisible;
      }
      for (const mesh of p.meshes) {
        if (shading === "clay") {
          mesh.material = this.clayMaterial;
        } else if (shading === "wireframe") {
          mesh.material = this.wireMaterial;
        } else if (shading === "xray") {
          mesh.material = this.xrayMaterial;
        } else {
          const orig = p.originalMaterials.get(mesh);
          if (orig) {
            mesh.material = orig;
            const mats = Array.isArray(orig) ? orig : [orig];
            for (const m of mats) {
              m.clippingPlanes = activePlanes;
            }
          }
        }
      }
    }
    this.applyPartVisibilityAndSelection();
  }

  private computeFitDistance(): number {
    const vFovRad = THREE.MathUtils.degToRad(this.perspCamera.fov);
    const hFovRad =
      2 * Math.atan(Math.tan(vFovRad / 2) * Math.max(this.perspCamera.aspect, 0.5));
    const limitingFov = Math.min(vFovRad, hFovRad);
    return (this.sceneRadius / Math.sin(limitingFov / 2)) * 1.22;
  }

  fitToView(animated = true) {
    const dist = this.computeFitDistance();
    const dir = new THREE.Vector3(1.15, 0.85, 1.25).normalize();
    const toPos = this.sceneCenter.clone().addScaledVector(dir, dist);
    this.updateOrthoFrustum(dist);
    if (animated) {
      this.tweenCamera(toPos, this.sceneCenter.clone());
    } else {
      this.activeCamera.position.copy(toPos);
      this.controls.target.copy(this.sceneCenter);
      this.controls.update();
    }
  }

  setCameraPreset(preset: CameraPreset) {
    const dist = this.computeFitDistance();
    const dirs: Record<CameraPreset, THREE.Vector3> = {
      iso: new THREE.Vector3(1.15, 0.85, 1.25),
      front: new THREE.Vector3(0, 0, 1),
      back: new THREE.Vector3(0, 0, -1),
      right: new THREE.Vector3(1, 0, 0),
      left: new THREE.Vector3(-1, 0, 0),
      top: new THREE.Vector3(0, 1, 0.001),
    };
    const dir = dirs[preset].normalize();
    this.updateOrthoFrustum(dist);
    this.tweenCamera(
      this.sceneCenter.clone().addScaledVector(dir, dist),
      this.sceneCenter.clone()
    );
  }

  private updateOrthoFrustum(dist: number) {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const aspect = width / height;
    const halfH = Math.tan(THREE.MathUtils.degToRad(this.perspCamera.fov / 2)) * dist;
    this.orthoCamera.left = -halfH * aspect;
    this.orthoCamera.right = halfH * aspect;
    this.orthoCamera.top = halfH;
    this.orthoCamera.bottom = -halfH;
    this.orthoCamera.zoom = 1;
    this.orthoCamera.updateProjectionMatrix();
  }

  private tweenCamera(toPos: THREE.Vector3, toTarget: THREE.Vector3) {
    this.tweenAnim = {
      start: performance.now(),
      duration: 280,
      fromPos: this.activeCamera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget,
    };
  }

  captureSnapshotDataUrl(): string {
    this.renderer.render(this.scene, this.activeCamera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  async recordTurntableVideo(
    durationMs = 4000,
    onProgress?: (remainingSec: number) => void
  ): Promise<Blob> {
    if (typeof MediaRecorder === "undefined") {
      throw new Error("MediaRecorder is not supported in this browser.");
    }
    const stream = this.renderer.domElement.captureStream(60);
    const mimeCandidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 })
      : new MediaRecorder(stream);

    const prevAutoRotate = this.controls.autoRotate;
    const prevSpeed = this.controls.autoRotateSpeed;
    // OrbitControls autoRotateSpeed = 30 corresponds to 2*pi rad per 60fps second; ~7.5 completes 360° in 4s
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = (30 * 1000) / durationMs;

    const chunks: BlobPart[] = [];
    return new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onerror = () => {
        this.controls.autoRotate = prevAutoRotate;
        this.controls.autoRotateSpeed = prevSpeed;
        reject(new Error("Video recording failed"));
      };
      recorder.onstop = () => {
        this.controls.autoRotate = prevAutoRotate;
        this.controls.autoRotateSpeed = prevSpeed;
        resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
      };

      recorder.start();
      const start = performance.now();
      const tick = window.setInterval(() => {
        const elapsed = performance.now() - start;
        const rem = Math.max(0, (durationMs - elapsed) / 1000);
        onProgress?.(rem);
        if (elapsed >= durationMs) {
          window.clearInterval(tick);
          if (recorder.state !== "inactive") recorder.stop();
        }
      }, 100);
    });
  }

  resize() {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const aspect = width / height;
    this.perspCamera.aspect = aspect;
    this.perspCamera.updateProjectionMatrix();

    const halfH = (this.orthoCamera.top - this.orthoCamera.bottom) / 2;
    this.orthoCamera.left = -halfH * aspect;
    this.orthoCamera.right = halfH * aspect;
    this.orthoCamera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);

    if (this.tweenAnim) {
      const t = Math.min(1, (performance.now() - this.tweenAnim.start) / this.tweenAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.activeCamera.position.lerpVectors(this.tweenAnim.fromPos, this.tweenAnim.toPos, ease);
      this.controls.target.lerpVectors(this.tweenAnim.fromTarget, this.tweenAnim.toTarget, ease);
      if (t >= 1) this.tweenAnim = null;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.activeCamera);
    this.emitProjectedDimensions();
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.removeEventListener("pointerup", this.handlePointerUp);
    this.clearCurrentModel();
    this.clayMaterial.dispose();
    this.wireMaterial.dispose();
    this.xrayMaterial.dispose();
    this.edgeMaterial.dispose();
    this.dimLineMaterial.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
