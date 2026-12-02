import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { drawNanoIconToCanvas } from '../components/NanoIcons';
import { GateOption, LaneIndex, SpeedPreset } from '../types/game';
import { createNanoLandmarkFactory, NANO_LANDMARK_COUNT } from './nanoLandmarks';

export const LANE_X: readonly [number, number, number] = [-2.35, 0, 2.35];
const SCENERY_COUNT_PER_SIDE = 15;
const SCENERY_SPACING = 9.0;

const GATE_COLORS = [
  { hex: 0xe53946, css: '#e53946', softCss: '#fff1f2' }, // Red (Left)
  { hex: 0x2b7fff, css: '#2b7fff', softCss: '#eff6ff' }, // Blue (Center)
  { hex: 0x0ca668, css: '#0ca668', softCss: '#ecfdf5' }, // Green (Right)
] as const;

const SPEED_MAP: Record<SpeedPreset, number> = {
  relaxed: 8.8,
  standard: 11.4,
  sprint: 14.6,
};

export interface RunnerCallbacks {
  onGatePassed: (chosenLane: LaneIndex) => void;
  onTokenCollected: () => void;
  onNanobotCollected: () => void;
  onCellWallPassed: (passedWhileShrunk: boolean) => void;
  onWallProximityChange: (approaching: boolean) => void;
  onWebGLFallback?: () => void;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface TokenItem {
  group: THREE.Group;
  lane: LaneIndex;
  active: boolean;
}

interface NanobotPickupItem {
  group: THREE.Group;
  ring: THREE.Mesh;
  lane: LaneIndex;
  active: boolean;
}

interface SceneryItem {
  group: THREE.Group;
  side: -1 | 1;
  baseY: number;
  phase: number;
}

// Pre-allocated scratch helpers to guarantee zero GC in the render loop
const _tempColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createMeadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Vibrant sunlit emerald bio-meadow matching the joyful clarity of the track aesthetic
  ctx.fillStyle = '#5ee06d';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle nano-stud / micro-pad embossed pattern (inspired by crisp studded terrain)
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const cx = x + step * 0.5;
      const cy = y + step * 0.5;
      // Soft shadow beneath stud
      ctx.fillStyle = '#48c657';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 3, 18, 0, Math.PI * 2);
      ctx.fill();
      // Top lit stud face
      ctx.fillStyle = '#6eed7d';
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      // Crisp rim highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, 13, Math.PI * 1.1, Math.PI * 1.8);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 30);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Clean charcoal-slate asphalt/precision lab track
  ctx.fillStyle = '#47505c';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle surface micro-grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 650; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 197) % 512;
    ctx.fillRect(gx, gy, 3, 3);
  }

  // Subtle center sheen along lanes
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  ctx.fillRect(16, 0, 146, 512);
  ctx.fillRect(182, 0, 148, 512);
  ctx.fillRect(350, 0, 146, 512);

  // Two crisp dashed white lane dividers separating the 3 lanes
  ctx.fillStyle = '#f8fafc';
  const dividerXs = [171, 341];
  for (const dx of dividerXs) {
    for (let y = 18; y < 512; y += 96) {
      ctx.fillRect(dx - 5, y, 10, 48);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCurbTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const stripeH = 64;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff';
    ctx.fillRect(0, i * stripeH, 64, stripeH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 18);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.5)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNameTagTexture(name: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 84);

  const label = (name.trim() || 'Dr. Nano').slice(0, 14);
  ctx.font = '700 32px "Outfit", system-ui, sans-serif';
  const textWidth = ctx.measureText(label).width;
  const pillW = Math.min(240, Math.max(110, textWidth + 44));
  const pillH = 56;
  const x = (256 - pillW) / 2;
  const y = (84 - pillH) / 2;

  ctx.fillStyle = 'rgba(20, 26, 38, 0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, 16);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function renderGateSignCanvas(
  canvas: HTMLCanvasElement,
  option: GateOption,
  borderColor: string,
  softBg: string,
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Outer thick colored frame (mirroring the crisp Red/Blue/Green signboards)
  ctx.fillStyle = borderColor;
  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, 34);
  ctx.fill();

  // Inner crisp white card
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(22, 22, w - 44, h - 44, 22);
  ctx.fill();

  // Soft tinted circular backdrop behind the scientific icon
  ctx.fillStyle = softBg;
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.41, 74, 0, Math.PI * 2);
  ctx.fill();

  // Scientific icon drawn crisp & large
  drawNanoIconToCanvas(ctx, option.iconId, w / 2, h * 0.41, 62);

  // Bold high-contrast label underneath
  const displayLabel = option.shortLabel || option.label;
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = 40;
  ctx.font = `800 ${fontSize}px "Outfit", system-ui, sans-serif`;
  while (ctx.measureText(displayLabel).width > w - 82 && fontSize > 24) {
    fontSize -= 2;
    ctx.font = `800 ${fontSize}px "Outfit", system-ui, sans-serif`;
  }
  ctx.fillText(displayLabel, w / 2, h * 0.81);
}

/**
 * Builds the composite 10-part stylized 3D Nano-Biotech Runner character.
 */
function buildRunnerCharacter(): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  nameSprite: THREE.Sprite;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4cfa8, roughness: 0.65, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xf7e3b5, roughness: 0.55, metalness: 0.05 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2284f2, roughness: 0.45, metalness: 0.08 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2c5697, roughness: 0.6, metalness: 0.04 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
    metalness: 0.7,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
  });
  const packMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.65 });
  const packGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  // Left Leg (pivoted at hip y = 0.72)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 0.72, 0);
  const leftTrouser = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.34), pantsMat);
  leftTrouser.position.y = -0.28;
  leftTrouser.castShadow = true;
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.16, 0.42), shoeMat);
  leftShoe.position.set(0, -0.64, -0.03);
  leftShoe.castShadow = true;
  leftLeg.add(leftTrouser, leftShoe);
  bodyGroup.add(leftLeg);

  // Right Leg
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 0.72, 0);
  const rightTrouser = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.34), pantsMat);
  rightTrouser.position.y = -0.28;
  rightTrouser.castShadow = true;
  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.16, 0.42), shoeMat);
  rightShoe.position.set(0, -0.64, -0.03);
  rightShoe.castShadow = true;
  rightLeg.add(rightTrouser, rightShoe);
  bodyGroup.add(rightLeg);

  // Torso (blue lab tunic with crisp white collar band)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.44), shirtMat);
  torso.position.set(0, 1.1, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.11, 0.47), collarMat);
  collar.position.set(0, 1.44, 0);
  bodyGroup.add(collar);

  // Sleek Nano-Pack on the back (+Z faces camera!)
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.18), packMat);
  backpack.position.set(0, 1.12, 0.28);
  backpack.castShadow = true;
  const packStrip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.04), packGlowMat);
  packStrip.position.set(0, 1.18, 0.38);
  bodyGroup.add(backpack, packStrip);

  // Left Arm (pivoted at shoulder)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.54, 1.42, 0);
  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.32), shirtMat);
  leftSleeve.position.y = -0.14;
  leftSleeve.castShadow = true;
  const leftForearm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.28), skinMat);
  leftForearm.position.y = -0.46;
  leftForearm.castShadow = true;
  leftArm.add(leftSleeve, leftForearm);
  bodyGroup.add(leftArm);

  // Right Arm
  const rightArm = new THREE.Group();
  rightArm.position.set(0.54, 1.42, 0);
  const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.32), shirtMat);
  rightSleeve.position.y = -0.14;
  rightSleeve.castShadow = true;
  const rightForearm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.28), skinMat);
  rightForearm.position.y = -0.46;
  rightForearm.castShadow = true;
  rightArm.add(rightSleeve, rightForearm);
  bodyGroup.add(rightArm);

  // Head + Hair Cap + Lab Safety Visor
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), skinMat);
  head.position.set(0, 1.79, 0);
  head.castShadow = true;
  bodyGroup.add(head);

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.6), hairMat);
  hairTop.position.set(0, 2.04, 0.01);
  hairTop.castShadow = true;
  bodyGroup.add(hairTop);

  const visorBand = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.14, 0.59), visorMat);
  visorBand.position.set(0, 1.84, -0.01);
  bodyGroup.add(visorBand);

  // Floating Name Tag Sprite above character
  const tagTex = createNameTagTexture('Dr. Nano');
  const tagMat = new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false });
  const nameSprite = new THREE.Sprite(tagMat);
  nameSprite.position.set(0, 2.66, 0);
  nameSprite.scale.set(1.75, 0.58, 1);
  nameSprite.renderOrder = 20;
  root.add(nameSprite);

  return { root, bodyGroup, leftArm, rightArm, leftLeg, rightLeg, nameSprite };
}

/**
 * Builds the adorable golden-amber 8-part Nanobot Companion ("Bion")
 * trotting/hovering beside the player, echoing the golden sidekick pet in the reference.
 */
function buildNanobotCompanion(): {
  root: THREE.Group;
  body: THREE.Group;
  tail: THREE.Mesh;
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf7bc28, roughness: 0.3, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45, metalness: 0.2 });
  const footMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.4 });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });

  // Main chassis
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.62), goldMat);
  torso.position.set(0, 0.34, 0);
  torso.castShadow = true;
  body.add(torso);

  // Cute blocky bot head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.36), goldMat);
  head.position.set(0, 0.56, -0.24);
  head.castShadow = true;
  body.add(head);

  // Dual sensor ears
  const earGeo = new THREE.BoxGeometry(0.1, 0.14, 0.08);
  const leftEar = new THREE.Mesh(earGeo, trimMat);
  leftEar.position.set(-0.13, 0.78, -0.24);
  const rightEar = new THREE.Mesh(earGeo, trimMat);
  rightEar.position.set(0.13, 0.78, -0.24);
  body.add(leftEar, rightEar);

  // Glowing cyan sensor core strip on back
  const coreLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), eyeGlowMat);
  coreLight.position.set(0, 0.4, 0.32);
  body.add(coreLight);

  // Four little bio-bot paws/pods
  const pawGeo = new THREE.BoxGeometry(0.12, 0.18, 0.12);
  const pawPositions: [number, number, number][] = [
    [-0.14, 0.09, -0.2],
    [0.14, 0.09, -0.2],
    [-0.14, 0.09, 0.2],
    [0.14, 0.09, 0.2],
  ];
  for (const [px, py, pz] of pawPositions) {
    const paw = new THREE.Mesh(pawGeo, footMat);
    paw.position.set(px, py, pz);
    paw.castShadow = true;
    body.add(paw);
  }

  // Wagging antenna tail
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.1), trimMat);
  tail.position.set(0, 0.52, 0.34);
  tail.rotation.x = 0.35;
  body.add(tail);

  return { root, body, tail };
}



export class NanoRunnerScene {
  private container: HTMLElement;
  private callbacks: RunnerCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private meadowTex: THREE.CanvasTexture;
  private roadTex: THREE.CanvasTexture;
  private curbTex: THREE.CanvasTexture;

  private runner: ReturnType<typeof buildRunnerCharacter>;
  private companion: ReturnType<typeof buildNanobotCompanion>;
  private runnerShadow: THREE.Mesh;
  private companionShadow: THREE.Mesh;

  // 3 color-coded gates mounted on a shared moving gantry row
  private gateRowGroup: THREE.Group;
  private gateSignCanvases: HTMLCanvasElement[] = [];
  private gateSignTextures: THREE.CanvasTexture[] = [];
  private gateCurtainMeshes: THREE.Mesh[] = [];
  private gateActive = false;
  private gatePassed = false;
  private gateZ = -58;

  // Collectible spinning Nano-Tokens & collectible 3D Nanobots
  private tokens: TokenItem[] = [];
  private nanobots: NanobotPickupItem[] = [];
  // Microscopic Cell Wall Barrier (requires Size-Scale to pass through 100 nm pores)
  private cellWallGroup: THREE.Group;
  private cellWallSignTex: THREE.CanvasTexture | null = null;
  private cellWallActive = false;
  private cellWallPassed = false;
  private cellWallZ = -48;
  private lastWallApproaching = false;

  // Size-Scale visual quantum ring beneath player when shrunk
  private scaleHaloRing: THREE.Mesh;
  private isShrunk = false;
  private currentScale = 1.0;

  // Roadside nanobiotech scenery
  private scenery: SceneryItem[] = [];
  // Pooled burst particles
  private particles: BurstParticle[] = [];

  // Runtime state
  private targetLane: LaneIndex = 1;
  private currentX = 0;
  private companionX = 0.86;
  private running = false;
  private paused = false;
  private speedPreset: SpeedPreset = 'standard';
  private runPhase = 0;
  private jumpVelocity = 0;
  private jumpY = 0;
  private shakeTime = 0;
  private celebrationTime = 0;
  private scrollDistance = 0;
  private frameId = 0;
  private lastTimestamp = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: RunnerCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // WebGL context loss safety
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    const skyColor = 0xb9e5ff;
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.Fog(skyColor, 36, 98);

    // Mandatory studio environment map for crisp PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 150);
    this.updateCameraLayout(width, height);

    // Balanced 3-point sunlit studio lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3ba55d, 0.95);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff8e7, 1.55);
    keyLight.position.set(12, 22, 14);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 65;
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 24;
      keyLight.shadow.camera.bottom = -16;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-10, 12, -16);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.meadowTex = createMeadowTexture(maxAniso);
    this.roadTex = createRoadTexture(maxAniso);
    this.curbTex = createCurbTexture(maxAniso);

    // Expansive bio-grid terrain extending smoothly into horizon fog
    const meadowMat = new THREE.MeshStandardMaterial({
      map: this.meadowTex,
      roughness: 0.72,
      metalness: 0.04,
    });
    const meadow = new THREE.Mesh(new THREE.PlaneGeometry(140, 160), meadowMat);
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.set(0, 0, -45);
    meadow.receiveShadow = true;
    this.scene.add(meadow);

    // 3-lane track surface (raised by 0.03 to prevent any Z-fighting)
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTex,
      roughness: 0.78,
      metalness: 0.05,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(7.35, 160), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.03, -45);
    road.receiveShadow = true;
    this.scene.add(road);

    // Signature red-and-white curbs flanking both sides of the 3-lane track
    const curbMat = new THREE.MeshStandardMaterial({
      map: this.curbTex,
      roughness: 0.5,
      metalness: 0.08,
    });
    const curbGeo = new THREE.BoxGeometry(0.46, 0.24, 160);
    const leftCurb = new THREE.Mesh(curbGeo, curbMat);
    leftCurb.position.set(-3.9, 0.12, -45);
    leftCurb.receiveShadow = true;
    leftCurb.castShadow = true;
    const rightCurb = new THREE.Mesh(curbGeo, curbMat);
    rightCurb.position.set(3.9, 0.12, -45);
    rightCurb.receiveShadow = true;
    rightCurb.castShadow = true;
    this.scene.add(leftCurb, rightCurb);

    // Grounded contact shadows
    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.runnerShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), shadowMat);
    this.runnerShadow.rotation.x = -Math.PI / 2;
    this.runnerShadow.position.set(0, 0.05, 0);
    this.scene.add(this.runnerShadow);

    this.companionShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), shadowMat);
    this.companionShadow.rotation.x = -Math.PI / 2;
    this.companionShadow.position.set(0.86, 0.05, 0.18);
    this.scene.add(this.companionShadow);

    // Build Dr. Nano & Bion companion
    this.runner = buildRunnerCharacter();
    this.runner.root.position.set(0, 0.03, 0);
    this.scene.add(this.runner.root);

    this.companion = buildNanobotCompanion();
    this.companion.root.position.set(0.86, 0.03, 0.18);
    this.scene.add(this.companion.root);

    // Build 3 Color-Coded Answer Gates (Red, Blue, Green)
    this.gateRowGroup = new THREE.Group();
    this.gateRowGroup.visible = false;
    this.scene.add(this.gateRowGroup);
    this.buildGateRow(maxAniso);

    // Build Biological Cell Wall Barrier with microscopic ~100 nm pore gaps
    this.cellWallGroup = new THREE.Group();
    this.cellWallGroup.visible = false;
    this.scene.add(this.cellWallGroup);
    this.buildCellWallBarrier(maxAniso);

    // Build luminous cyan Quantum Scale Ring around player feet when shrunk
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.scaleHaloRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), haloMat);
    this.scaleHaloRing.rotation.x = -Math.PI / 2;
    this.scaleHaloRing.position.set(0, 0.06, 0);
    this.scaleHaloRing.visible = false;
    this.scene.add(this.scaleHaloRing);

    // Build collectible Nano-Tokens & 3D Nanobots
    this.buildTokens();
    this.buildCollectibleNanobots();

    // Build roadside nanobiotech landmarks
    this.buildScenery();

    // Build pooled burst particles
    this.buildParticlePool();

    this.renderer.setSize(width, height, false);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.lastTimestamp = performance.now();
    this.tick(this.lastTimestamp);
  }

  private buildGateRow(maxAniso: number) {
    const footMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.7 });
    const pillarGeo = new THREE.BoxGeometry(0.26, 2.75, 0.28);
    const footGeo = new THREE.BoxGeometry(0.42, 0.14, 0.42);
    const beamGeo = new THREE.BoxGeometry(2.26, 0.34, 0.32);
    const boardGeo = new THREE.PlaneGeometry(2.22, 1.24);
    const boardBackGeo = new THREE.BoxGeometry(2.24, 1.26, 0.12);
    const carpetGeo = new THREE.PlaneGeometry(2.14, 3.6);

    for (let i = 0; i < 3; i++) {
      const cfg = GATE_COLORS[i];
      const laneGroup = new THREE.Group();
      laneGroup.position.set(LANE_X[i], 0.03, 0);

      const frameMat = new THREE.MeshStandardMaterial({
        color: cfg.hex,
        roughness: 0.34,
        metalness: 0.14,
      });

      // Left & Right Pillars + metallic feet
      const leftPillar = new THREE.Mesh(pillarGeo, frameMat);
      leftPillar.position.set(-1.0, 1.38, 0);
      leftPillar.castShadow = true;
      const rightPillar = new THREE.Mesh(pillarGeo, frameMat);
      rightPillar.position.set(1.0, 1.38, 0);
      rightPillar.castShadow = true;

      const leftFoot = new THREE.Mesh(footGeo, footMat);
      leftFoot.position.set(-1.0, 0.07, 0);
      const rightFoot = new THREE.Mesh(footGeo, footMat);
      rightFoot.position.set(1.0, 0.07, 0);

      // Top gantry crossbar
      const topBeam = new THREE.Mesh(beamGeo, frameMat);
      topBeam.position.set(0, 2.72, 0);
      topBeam.castShadow = true;

      // Translucent color-tinted lane runner strip (directly echoing the screenshot!)
      const carpetMat = new THREE.MeshBasicMaterial({
        color: cfg.hex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const carpet = new THREE.Mesh(carpetGeo, carpetMat);
      carpet.rotation.x = -Math.PI / 2;
      carpet.position.set(0, 0.025, 0.45);

      // Translucent portal energy veil inside gate frame
      const curtainMat = new THREE.MeshBasicMaterial({
        color: cfg.hex,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 2.52), curtainMat);
      curtain.position.set(0, 1.32, 0);
      this.gateCurtainMeshes.push(curtain);

      // Large crisp signboard above gate
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 512;
      signCanvas.height = 286;
      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      signTex.anisotropy = maxAniso;
      this.gateSignCanvases.push(signCanvas);
      this.gateSignTextures.push(signTex);

      const boardBacking = new THREE.Mesh(boardBackGeo, frameMat);
      boardBacking.position.set(0, 3.64, -0.07);
      boardBacking.castShadow = true;

      const boardFront = new THREE.Mesh(
        boardGeo,
        new THREE.MeshBasicMaterial({ map: signTex, transparent: true }),
      );
      boardFront.position.set(0, 3.64, 0.01);

      laneGroup.add(leftPillar, rightPillar, leftFoot, rightFoot, topBeam, carpet, curtain, boardBacking, boardFront);
      this.gateRowGroup.add(laneGroup);
    }
  }

  private buildTokens() {
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.18,
      metalness: 0.85,
      emissive: 0xd97706,
      emissiveIntensity: 0.2,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.4,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
    });
    const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 6);
    coinGeo.rotateX(Math.PI / 2);
    const coreGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 6);
    coreGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      const rim = new THREE.Mesh(coinGeo, outerMat);
      const core = new THREE.Mesh(coreGeo, innerMat);
      group.add(rim, core);
      group.visible = false;
      this.scene.add(group);
      this.tokens.push({ group, lane: 1, active: false });
    }
  }

  /**
   * Builds composite 6-part floating 3D Nanobots that players collect to unlock verified educational facts.
   */
  private buildCollectibleNanobots() {
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.22,
      metalness: 0.8,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.95,
      roughness: 0.15,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.2,
      metalness: 0.85,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
    });
    const finMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.25,
      metalness: 0.7,
    });

    const bodyGeo = new THREE.OctahedronGeometry(0.36, 0);
    const coreGeo = new THREE.SphereGeometry(0.18, 12, 12);
    const ringGeo = new THREE.TorusGeometry(0.52, 0.045, 8, 24);
    const finGeo = new THREE.BoxGeometry(0.58, 0.07, 0.14);
    const antGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6);

    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, hullMat);
      body.castShadow = true;
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.z = 0.24;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 3;
      const fin = new THREE.Mesh(finGeo, finMat);
      const ant = new THREE.Mesh(antGeo, finMat);
      ant.position.y = 0.38;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), coreMat);
      tip.position.y = 0.55;

      group.add(body, core, ring, fin, ant, tip);
      group.visible = false;
      this.scene.add(group);
      this.nanobots.push({ group, ring, lane: 1, active: false });
    }
  }

  /**
   * Builds a composite 3D Biological Cell Wall / Phospholipid Membrane spanning all 3 lanes,
   * featuring three glowing microscopic ~100 nm pore channels at floor level that only a shrunk runner can pass through.
   */
  private buildCellWallBarrier(maxAniso: number) {
    const membraneMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      roughness: 0.38,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const lipidHeadMat = new THREE.MeshStandardMaterial({
      color: 0xfda4af,
      roughness: 0.28,
      metalness: 0.18,
    });
    const poreCollarMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.45,
    });
    const poreGlowMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Upper membrane slab spanning the track above the microscopic 100 nm pore gaps (y = 1.02 to 2.86)
    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(7.35, 1.84, 0.58), membraneMat);
    upperWall.position.set(0, 1.94, 0);
    upperWall.castShadow = true;
    upperWall.receiveShadow = true;
    this.cellWallGroup.add(upperWall);

    // Lower membrane columns between the 3 microscopic lane pores
    const pillarXs = [-3.32, -1.175, 1.175, 3.32];
    const pillarWidths = [0.76, 1.15, 1.15, 0.76];
    pillarXs.forEach((px, idx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(pillarWidths[idx], 1.02, 0.58), membraneMat);
      col.position.set(px, 0.51, 0);
      col.castShadow = true;
      this.cellWallGroup.add(col);
    });

    // Phospholipid head spheres lining the top and front edge of the membrane
    const headGeo = new THREE.SphereGeometry(0.2, 10, 10);
    for (let x = -3.35; x <= 3.36; x += 0.48) {
      const topBead = new THREE.Mesh(headGeo, lipidHeadMat);
      topBead.position.set(x, 2.88, 0.16);
      const midBead = new THREE.Mesh(headGeo, lipidHeadMat);
      midBead.position.set(x, 1.05, 0.28);
      this.cellWallGroup.add(topBead, midBead);
    }

    // Glowing cyan transmembrane pore collars framing the 3 microscopic gaps
    const archGeo = new THREE.TorusGeometry(0.56, 0.09, 10, 20, Math.PI);
    const poreVeilGeo = new THREE.PlaneGeometry(1.1, 0.96);
    for (let i = 0; i < 3; i++) {
      const lx = LANE_X[i];
      const arch = new THREE.Mesh(archGeo, poreCollarMat);
      arch.position.set(lx, 0.45, 0.3);
      const veil = new THREE.Mesh(poreVeilGeo, poreGlowMat);
      veil.position.set(lx, 0.48, 0);
      this.cellWallGroup.add(arch, veil);
    }

    // Crisp overhead Cell Wall warning banner
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 768;
    signCanvas.height = 148;
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(6, 6, 756, 136, 26);
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = '#22d3ee';
    ctx.font = '800 34px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CELL MEMBRANE WALL · 100 nm PORE GAP', 384, 52);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Activate Size-Scale [Shift / E] to shrink & pass through', 384, 104);

    this.cellWallSignTex = new THREE.CanvasTexture(signCanvas);
    this.cellWallSignTex.colorSpace = THREE.SRGBColorSpace;
    this.cellWallSignTex.anisotropy = maxAniso;

    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 1.24),
      new THREE.MeshBasicMaterial({ map: this.cellWallSignTex, transparent: true }),
    );
    signMesh.position.set(0, 3.68, 0.08);
    this.cellWallGroup.add(signMesh);
  }

  private buildScenery() {
    const landmarkFactory = createNanoLandmarkFactory();
    // Staggered order showcasing new nanomaterials right near the start alongside original monuments
    const leftSequence = [4, 0, 6, 5, 1, 7, 8, 2, 9, 3, 4, 6, 5, 8, 7];
    const rightSequence = [6, 5, 1, 4, 7, 3, 9, 8, 0, 2, 5, 9, 6, 4, 8];

    for (let i = 0; i < SCENERY_COUNT_PER_SIDE; i++) {
      for (const side of [-1, 1] as const) {
        const seq = side === -1 ? leftSequence : rightSequence;
        const variant = seq[i % seq.length] % NANO_LANDMARK_COUNT;
        const prop = landmarkFactory.buildLandmark(variant);
        const lateral = side * (5.65 + ((i * 19 + (side === 1 ? 5 : 0)) % 6) * 0.88);
        const z = -i * SCENERY_SPACING - (side === 1 ? 4.2 : 0);
        const scale = 0.88 + ((i * 13 + (side === 1 ? 3 : 0)) % 5) * 0.065;
        prop.position.set(lateral, 0, z);
        prop.scale.setScalar(scale);
        prop.rotation.y = (i * 0.9 + side) % (Math.PI * 2);
        this.scene.add(prop);
        this.scenery.push({
          group: prop,
          side,
          baseY: 0,
          phase: i * 0.7 + (side === 1 ? 1.5 : 0),
        });
      }
    }
  }

  private buildParticlePool() {
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.6,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.7,
      });
    }
  }

  private updateCameraLayout(width: number, height: number) {
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;

    // Adaptive framing ensures all 3 color-coded gates & lanes stay 100% readable
    // on both widescreen desktop (1440px) and narrow portrait mobile screens.
    if (aspect < 0.75) {
      this.camera.fov = 58;
      this.camera.position.set(0, 6.2, 8.1);
      this.camera.lookAt(0, 1.5, -9.5);
    } else if (aspect < 1.1) {
      this.camera.fov = 52;
      this.camera.position.set(0, 5.6, 7.6);
      this.camera.lookAt(0, 1.55, -9.5);
    } else {
      this.camera.fov = 46;
      this.camera.position.set(0, 5.35, 7.3);
      this.camera.lookAt(0, 1.65, -9.8);
    }
    this.camera.updateProjectionMatrix();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.updateCameraLayout(width, height);
    this.renderer.setSize(width, height, false);
  };

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.callbacks.onWebGLFallback?.();
  };

  private handleContextRestored = () => {
    this.handleResize();
  };

  // --- Public API for React App ---

  public setPlayerName(name: string) {
    const mat = this.runner.nameSprite.material as THREE.SpriteMaterial;
    if (mat.map) mat.map.dispose();
    mat.map = createNameTagTexture(name);
    mat.needsUpdate = true;
  }

  public setTargetLane(lane: LaneIndex) {
    this.targetLane = lane;
  }

  public setSpeedPreset(preset: SpeedPreset) {
    this.speedPreset = preset;
  }

  public setRunningState(running: boolean, paused: boolean) {
    this.running = running;
    this.paused = paused;
    if (!running) {
      this.gateRowGroup.visible = false;
      this.gateActive = false;
      this.cellWallGroup.visible = false;
      this.cellWallActive = false;
      this.isShrunk = false;
      this.scaleHaloRing.visible = false;
      if (this.lastWallApproaching) {
        this.lastWallApproaching = false;
        this.callbacks.onWallProximityChange(false);
      }
      this.tokens.forEach((t) => {
        t.active = false;
        t.group.visible = false;
      });
      this.nanobots.forEach((b) => {
        b.active = false;
        b.group.visible = false;
      });
    }
  }

  public setSizeScaleActive(active: boolean) {
    if (this.isShrunk === active) return;
    this.isShrunk = active;
    this.scaleHaloRing.visible = active;
    if (active) {
      this.spawnBurst(this.currentX, 0.9, 0, [0x22d3ee, 0x38bdf8, 0xa5f3fc]);
    }
  }

  public spawnCellWall(startZ = -44) {
    this.cellWallZ = startZ;
    this.cellWallGroup.position.z = startZ;
    this.cellWallGroup.visible = true;
    this.cellWallActive = true;
    this.cellWallPassed = false;
  }

  public spawnQuestionGates(
    options: [GateOption, GateOption, GateOption],
    startZ = -56,
    withCellWall = false,
  ) {
    for (let i = 0; i < 3; i++) {
      renderGateSignCanvas(
        this.gateSignCanvases[i],
        options[i],
        GATE_COLORS[i].css,
        GATE_COLORS[i].softCss,
      );
      this.gateSignTextures[i].needsUpdate = true;
      const curtainMat = this.gateCurtainMeshes[i].material as THREE.MeshBasicMaterial;
      curtainMat.opacity = 0.17;
      curtainMat.color.setHex(GATE_COLORS[i].hex);
    }

    const effectiveGateZ = withCellWall ? startZ - 26 : startZ;
    this.gateZ = effectiveGateZ;
    this.gateRowGroup.position.z = effectiveGateZ;
    this.gateRowGroup.visible = true;
    this.gateActive = true;
    this.gatePassed = false;

    if (withCellWall) {
      this.spawnCellWall(startZ + 12);
    }

    // Spawn 2 spinning Nano-Tokens + 1 glowing collectible 3D Nanobot along the runway
    const tokenLane = Math.floor(Math.random() * 3) as LaneIndex;
    const botLane = ((tokenLane + 1 + Math.floor(Math.random() * 2)) % 3) as LaneIndex;

    for (let i = 0; i < 2; i++) {
      const t = this.tokens[i];
      t.lane = tokenLane;
      t.active = true;
      t.group.visible = true;
      t.group.position.set(LANE_X[tokenLane], 0.92, effectiveGateZ + 20 + i * 5.0);
    }
    for (let i = 2; i < this.tokens.length; i++) {
      this.tokens[i].active = false;
      this.tokens[i].group.visible = false;
    }

    // Spawn 1–2 collectible 3D Nanobots in clear, reachable positions
    const firstBot = this.nanobots[0];
    firstBot.lane = botLane;
    firstBot.active = true;
    firstBot.group.visible = true;
    firstBot.group.position.set(LANE_X[botLane], 1.05, effectiveGateZ + 28);

    if (withCellWall && this.nanobots[1]) {
      const secondLane = ((botLane + 1) % 3) as LaneIndex;
      const secondBot = this.nanobots[1];
      secondBot.lane = secondLane;
      secondBot.active = true;
      secondBot.group.visible = true;
      secondBot.group.position.set(LANE_X[secondLane], 0.65, startZ + 22);
    } else if (this.nanobots[1]) {
      this.nanobots[1].active = false;
      this.nanobots[1].group.visible = false;
    }
  }

  public triggerFeedback(isCorrect: boolean, chosenLane: LaneIndex) {
    const laneX = LANE_X[chosenLane];
    if (isCorrect) {
      this.jumpVelocity = 7.4;
      this.celebrationTime = 0.75;
      this.spawnBurst(laneX, 1.4, 0, [0x10b981, 0xfacc15, 0x38bdf8]);
    } else {
      this.shakeTime = 0.36;
      this.spawnBurst(laneX, 1.2, 0, [0xef4444, 0xf97316, 0xfde047]);
    }
    // Flash curtain opacity smoothly out after crossing
    const curtainMat = this.gateCurtainMeshes[chosenLane].material as THREE.MeshBasicMaterial;
    curtainMat.opacity = 0.04;
  }

  private spawnBurst(x: number, y: number, z: number, palette: number[]) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.mesh.visible = true;
      p.mesh.position.set(x + (Math.random() - 0.5) * 0.6, y, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.6 + Math.random() * 4.5;
      p.vel.set(Math.cos(angle) * speed, 3.0 + Math.random() * 4.4, (Math.random() - 0.5) * 3.8);
      p.life = 0;
      p.maxLife = 0.45 + Math.random() * 0.35;
      const col = palette[i % palette.length];
      const mat = p.mesh.material as THREE.MeshStandardMaterial;
      _tempColor.setHex(col);
      mat.color.copy(_tempColor);
      mat.emissive.copy(_tempColor);
      p.mesh.scale.setScalar(1);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (now: number) => {
    if (this.disposed) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    this.updateScene(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick(performance.now()));
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateScene(dt: number) {
    const activeSpeed = this.paused
      ? 0
      : this.running
        ? SPEED_MAP[this.speedPreset]
        : 6.2; // lively scenic jog during start menu

    // Scroll ground & track textures seamlessly
    this.scrollDistance += activeSpeed * dt;
    const roadUnitsPerRepeat = 160 / 14;
    const meadowUnitsPerRepeat = 160 / 30;
    const curbUnitsPerRepeat = 160 / 18;
    this.roadTex.offset.y = (this.scrollDistance / roadUnitsPerRepeat) % 1;
    this.meadowTex.offset.y = (this.scrollDistance / meadowUnitsPerRepeat) % 1;
    this.curbTex.offset.y = (this.scrollDistance / curbUnitsPerRepeat) % 1;

    // Smooth exponential damping for lane switching
    const desiredX = LANE_X[this.targetLane];
    const prevX = this.currentX;
    this.currentX = THREE.MathUtils.damp(this.currentX, desiredX, 13, dt);
    const lateralVel = (this.currentX - prevX) / Math.max(dt, 0.001);

    // Jump physics
    if (this.jumpY > 0 || this.jumpVelocity > 0) {
      this.jumpY += this.jumpVelocity * dt;
      this.jumpVelocity -= 24 * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVelocity = 0;
      }
    }

    // Smooth Size-Scale shrinking & growing animation (1.0 macro <-> 0.34 nanoscale)
    const targetScale = this.isShrunk ? 0.34 : 1.0;
    this.currentScale = THREE.MathUtils.damp(this.currentScale, targetScale, 11, dt);

    // Running limb animation cycle
    if (!this.paused) {
      this.runPhase += dt * (this.running ? (this.isShrunk ? 14.5 : 11.5) : 8.5);
    }
    const stride = Math.sin(this.runPhase);
    const bounce = Math.abs(Math.cos(this.runPhase)) * 0.08 * this.currentScale;

    this.runner.root.position.set(this.currentX, 0.03 + this.jumpY, 0);
    this.runner.root.scale.setScalar(this.currentScale);
    this.runner.bodyGroup.position.y = bounce;
    this.runner.bodyGroup.rotation.z = THREE.MathUtils.clamp(-lateralVel * 0.028, -0.22, 0.22);
    this.runner.leftLeg.rotation.x = stride * 0.68;
    this.runner.rightLeg.rotation.x = -stride * 0.68;
    this.runner.leftArm.rotation.x = -stride * 0.58;
    this.runner.rightArm.rotation.x = stride * 0.58;

    // Celebratory spin flair on correct gate
    if (this.celebrationTime > 0) {
      this.celebrationTime = Math.max(0, this.celebrationTime - dt);
      const t = 1 - this.celebrationTime / 0.75;
      this.runner.bodyGroup.rotation.y = Math.sin(t * Math.PI) * 0.35;
    } else {
      this.runner.bodyGroup.rotation.y = THREE.MathUtils.damp(this.runner.bodyGroup.rotation.y, 0, 10, dt);
    }

    this.runnerShadow.position.x = this.currentX;
    const shadowScale = Math.max(0.32, (1 - this.jumpY * 0.16) * this.currentScale);
    this.runnerShadow.scale.setScalar(shadowScale);

    // Update quantum scale halo ring beneath runner feet
    if (this.scaleHaloRing.visible) {
      this.scaleHaloRing.position.set(this.currentX, 0.06, 0);
      this.scaleHaloRing.rotation.z += dt * 3.8;
      const pulse = 0.92 + Math.sin(this.runPhase * 1.4) * 0.1;
      this.scaleHaloRing.scale.setScalar(pulse);
    }

    // Companion shrinks alongside Dr. Nano and stays close inside microscopic pores
    const companionOffset = (this.targetLane === 2 ? -0.84 : 0.84) * (0.42 + 0.58 * this.currentScale);
    this.companionX = THREE.MathUtils.damp(this.companionX, this.currentX + companionOffset, 7.5, dt);
    const companionHop = Math.abs(Math.sin(this.runPhase * 1.15)) * 0.12 * this.currentScale + this.jumpY * 0.8;
    this.companion.root.position.set(this.companionX, 0.03 + companionHop, 0.22);
    this.companion.root.scale.setScalar(this.currentScale);
    this.companion.body.rotation.z = THREE.MathUtils.clamp((this.currentX + companionOffset - this.companionX) * -0.18, -0.22, 0.22);
    this.companion.tail.rotation.z = Math.sin(this.runPhase * 1.8) * 0.35;
    this.companionShadow.position.x = this.companionX;
    this.companionShadow.scale.setScalar(this.currentScale);

    // Subtle dynamic camera follow + nanoscale camera drop + gentle bump shake
    const baseCamX = this.currentX * 0.24;
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const mag = (this.shakeTime / 0.36) * 0.16;
      shakeX = Math.sin(this.shakeTime * 55) * mag;
      shakeY = Math.cos(this.shakeTime * 48) * mag * 0.6;
    }
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, baseCamX, 6, dt) + shakeX;
    const baseCamY = this.camera.aspect < 0.75 ? 6.2 : this.camera.aspect < 1.1 ? 5.6 : 5.35;
    const baseCamZ = this.camera.aspect < 0.75 ? 8.1 : this.camera.aspect < 1.1 ? 7.6 : 7.3;
    const shrinkDipY = this.isShrunk ? -0.68 : 0;
    const shrinkZoomZ = this.isShrunk ? -0.75 : 0;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, baseCamY + shrinkDipY, 5.5, dt) + shakeY;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, baseCamZ + shrinkZoomZ, 5.5, dt);

    // Advance roadside nanobiotech & nanomaterial landmarks smoothly
    const sceneryLoopSpan = SCENERY_COUNT_PER_SIDE * SCENERY_SPACING;
    for (let i = 0; i < this.scenery.length; i++) {
      const item = this.scenery[i];
      item.group.position.z += activeSpeed * dt;
      item.group.rotation.y += dt * 0.35;
      if (item.group.position.z > 14) {
        item.group.position.z -= sceneryLoopSpan;
      }
    }

    // Advance collectible Nano-Tokens & check pickup
    for (let i = 0; i < this.tokens.length; i++) {
      const t = this.tokens[i];
      if (!t.active) continue;
      t.group.position.z += activeSpeed * dt;
      t.group.rotation.y += dt * 3.4;
      t.group.position.y = (this.isShrunk ? 0.55 : 0.92) + Math.sin(this.runPhase * 0.7 + i) * 0.12;

      if (Math.abs(t.group.position.z) < 0.95 && Math.abs(t.group.position.x - this.currentX) < 0.95) {
        t.active = false;
        t.group.visible = false;
        this.callbacks.onTokenCollected();
      } else if (t.group.position.z > 8) {
        t.active = false;
        t.group.visible = false;
      }
    }

    // Advance collectible 3D Nanobots & check pickup
    for (let i = 0; i < this.nanobots.length; i++) {
      const b = this.nanobots[i];
      if (!b.active) continue;
      b.group.position.z += activeSpeed * dt;
      b.group.rotation.y += dt * 2.2;
      b.ring.rotation.z += dt * 4.5;
      b.group.position.y = (this.isShrunk ? 0.55 : 1.02) + Math.sin(this.runPhase * 0.8 + i * 2) * 0.16;

      if (Math.abs(b.group.position.z) < 1.1 && Math.abs(b.group.position.x - this.currentX) < 1.05) {
        b.active = false;
        b.group.visible = false;
        this.spawnBurst(b.group.position.x, 1.0, 0, [0x22d3ee, 0xfacc15, 0x6366f1]);
        this.callbacks.onNanobotCollected();
      } else if (b.group.position.z > 8) {
        b.active = false;
        b.group.visible = false;
      }
    }

    // Advance Biological Cell Wall Barrier & check microscopic pore pass-through
    if (this.running && this.cellWallActive && !this.paused) {
      this.cellWallZ += activeSpeed * dt;
      this.cellWallGroup.position.z = this.cellWallZ;

      const approachingNow = this.cellWallZ > -44 && this.cellWallZ < -0.5 && !this.cellWallPassed;
      if (approachingNow !== this.lastWallApproaching) {
        this.lastWallApproaching = approachingNow;
        this.callbacks.onWallProximityChange(approachingNow);
      }

      if (!this.cellWallPassed && this.cellWallZ >= -0.2) {
        this.cellWallPassed = true;
        if (this.lastWallApproaching) {
          this.lastWallApproaching = false;
          this.callbacks.onWallProximityChange(false);
        }
        if (this.isShrunk) {
          this.spawnBurst(this.currentX, 0.55, 0, [0x22d3ee, 0x10b981, 0x67e8f9]);
          this.callbacks.onCellWallPassed(true);
        } else {
          this.shakeTime = 0.42;
          this.spawnBurst(this.currentX, 1.35, 0, [0xf43f5e, 0xfb7185, 0xf59e0b]);
          this.callbacks.onCellWallPassed(false);
        }
      }

      if (this.cellWallZ > 10) {
        this.cellWallActive = false;
        this.cellWallGroup.visible = false;
      }
    }

    // Advance active 3-lane answer gate gantry
    if (this.running && this.gateActive && !this.paused) {
      this.gateZ += activeSpeed * dt;
      this.gateRowGroup.position.z = this.gateZ;

      if (!this.gatePassed && this.gateZ >= -0.15) {
        this.gatePassed = true;
        // Determine nearest lane based on player's target/current lane
        const chosen = this.targetLane;
        this.callbacks.onGatePassed(chosen);
      }

      if (this.gateZ > 9) {
        this.gateActive = false;
        this.gateRowGroup.visible = false;
      }
    }

    // Update burst particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.mesh.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 13.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 8;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, s));
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });

    this.meadowTex.dispose();
    this.roadTex.dispose();
    this.curbTex.dispose();
    this.cellWallSignTex?.dispose();
    this.gateSignTextures.forEach((t) => t.dispose());
    this.envRT?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
