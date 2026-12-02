import * as THREE from 'three';

export const NANO_LANDMARK_COUNT = 10;

// Precomputed 12 vertices of a regular icosahedron (normalized) for radial nanoparticle/buckyball placement
const PHI = (1 + Math.sqrt(5)) / 2;
const ICOSA_DIRS: THREE.Vector3[] = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());

// Helper to orient a unit-Y cylinder strut between two 3D points
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();

function createStrut(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
  unitCylGeo: THREE.CylinderGeometry,
): THREE.Mesh {
  _dir.subVectors(b, a);
  const len = _dir.length();
  _mid.addVectors(a, b).multiplyScalar(0.5);

  const mesh = new THREE.Mesh(unitCylGeo, mat);
  mesh.position.copy(_mid);
  mesh.scale.set(radius, len, radius);
  mesh.quaternion.setFromUnitVectors(_up, _dir.normalize());
  return mesh;
}

export interface NanoLandmarkFactory {
  buildLandmark: (variant: number) => THREE.Group;
  variantCount: number;
}

/**
 * Creates a factory with shared PBR materials and reusable geometries for all 10
 * composite 3D roadside landmarks (4 original nanobiotech monuments + 6 nanomaterial structures).
 * Every landmark pivots at bottom-center (y = 0) so it sits flush on the bio-meadow.
 */
export function createNanoLandmarkFactory(): NanoLandmarkFactory {
  // Shared PBR Materials (varied roughness/metalness for crisp RoomEnvironment reflections)
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.36, metalness: 0.28 });
  const darkBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.72 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });

  // DNA materials
  const dnaBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.25, metalness: 0.4 });
  const dnaGreenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.25, metalness: 0.4 });
  const dnaGoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.3 });

  // Liposome materials
  const lipoOuterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const lipoRingMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.5 });
  const lipoCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });

  // Carbon nanotube & graphene materials
  const graphiteMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.26, metalness: 0.82 });
  const carbonBondMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.75 });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });
  const grapheneSheetMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.2,
    roughness: 0.2,
    metalness: 0.86,
  });

  // Quantum dot materials
  const qdColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b];
  const qdMats = qdColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.18,
        metalness: 0.25,
        emissive: c,
        emissiveIntensity: 0.18,
      }),
  );

  // Gold nanoparticle (AuNP) & ligand corona materials
  const goldCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf6c227,
    roughness: 0.16,
    metalness: 0.92,
    emissive: 0xb45309,
    emissiveIntensity: 0.14,
  });
  const ligandTealMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    roughness: 0.24,
    metalness: 0.35,
    emissive: 0x0d9488,
    emissiveIntensity: 0.22,
  });
  const ligandCoralMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    roughness: 0.28,
    metalness: 0.25,
    emissive: 0xe11d48,
    emissiveIntensity: 0.2,
  });

  // Dendrimer (G3 PAMAM starburst) materials
  const dendCoreMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.45,
  });
  const dendBranchMat = new THREE.MeshStandardMaterial({ color: 0xc084fc, roughness: 0.35, metalness: 0.35 });
  const dendNodeG1Mat = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.28, metalness: 0.35 });
  const dendNodeG2Mat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.26, metalness: 0.3 });
  const dendTipMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.35,
  });

  // Fullerene C60 materials
  const buckyCoreMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.78,
    flatShading: true,
  });
  const buckyNodeMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.8,
    emissive: 0xd97706,
    emissiveIntensity: 0.22,
  });

  // Polymeric Micelle materials
  const micelleCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.25,
  });
  const micelleTailMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45, metalness: 0.15 });
  const micelleHeadMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.2,
    metalness: 0.4,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.2,
  });

  // Reusable primitive geometries
  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 7);
  const smallSphereGeo = new THREE.SphereGeometry(0.14, 10, 10);
  const tinySphereGeo = new THREE.SphereGeometry(0.095, 8, 8);
  const dnaBeadGeo = new THREE.SphereGeometry(0.17, 10, 10);
  const dnaRungGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.05, 8);
  dnaRungGeo.rotateZ(Math.PI / 2);

  const hexRingGeo = new THREE.TorusGeometry(0.34, 0.048, 7, 6);
  const plinthRoundGeo = new THREE.CylinderGeometry(0.72, 0.88, 0.36, 16);
  const plinthOctGeo = new THREE.CylinderGeometry(0.65, 0.85, 0.56, 8);
  const stemGeo = new THREE.CylinderGeometry(0.11, 0.16, 1.05, 10);

  function buildLandmark(variant: number): THREE.Group {
    const g = new THREE.Group();
    const v = ((variant % NANO_LANDMARK_COUNT) + NANO_LANDMARK_COUNT) % NANO_LANDMARK_COUNT;

    if (v === 0) {
      // 0: Original DNA Double Helix Sculpture
      const base = new THREE.Mesh(plinthRoundGeo, baseMat);
      base.position.y = 0.18;
      base.castShadow = true;
      g.add(base);

      for (let i = 0; i < 8; i++) {
        const y = 0.65 + i * 0.48;
        const angle = i * 0.68;
        const rad = 0.52;
        const b1 = new THREE.Mesh(dnaBeadGeo, dnaBlueMat);
        b1.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
        const b2 = new THREE.Mesh(dnaBeadGeo, dnaGreenMat);
        b2.position.set(-Math.cos(angle) * rad, y, -Math.sin(angle) * rad);
        const rung = new THREE.Mesh(dnaRungGeo, dnaGoldMat);
        rung.position.set(0, y, 0);
        rung.rotation.y = -angle;
        g.add(b1, b2, rung);
      }
    } else if (v === 1) {
      // 1: Original Liposome Vesicle Monument
      const plinth = new THREE.Mesh(plinthOctGeo, baseMat);
      plinth.position.y = 0.28;
      plinth.castShadow = true;
      g.add(plinth);

      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.92, 18, 16), lipoOuterMat);
      outer.position.y = 1.85;
      g.add(outer);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 10, 24), lipoRingMat);
      ring.position.y = 1.85;
      ring.rotation.x = Math.PI / 2.6;
      g.add(ring);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), lipoCoreMat);
      core.position.y = 1.85;
      g.add(core);
    } else if (v === 2) {
      // 2: Original Carbon Nanotube Lattice Pillar
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 1.3), baseMat);
      foot.position.y = 0.18;
      foot.castShadow = true;
      g.add(foot);

      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 3.2, 6, 1), darkBaseMat);
      tube.position.y = 1.9;
      tube.castShadow = true;
      g.add(tube);

      for (const ry of [0.95, 1.9, 2.85]) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 8, 6), cyanGlowMat);
        band.position.y = ry;
        band.rotation.x = Math.PI / 2;
        g.add(band);
      }
    } else if (v === 3) {
      // 3: Original Quantum Dot Crystal Cluster Tree
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 1.5, 8), chromeMat);
      trunk.position.y = 0.75;
      trunk.castShadow = true;
      g.add(trunk);

      const qdOffsets: [number, number, number, number][] = [
        [0, 2.15, 0, 0.62],
        [-0.55, 1.75, 0.22, 0.42],
        [0.54, 1.78, -0.18, 0.44],
        [0.05, 1.68, 0.52, 0.38],
      ];
      qdOffsets.forEach(([ox, oy, oz, rad], idx) => {
        const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), qdMats[idx]);
        crystal.position.set(ox, oy, oz);
        crystal.castShadow = true;
        g.add(crystal);
      });
    } else if (v === 4) {
      // 4: Functionalized Gold Nanoparticle (AuNP with PEG/Ligand Corona)
      const plinth = new THREE.Mesh(plinthRoundGeo, baseMat);
      plinth.position.y = 0.18;
      plinth.castShadow = true;
      g.add(plinth);

      const stem = new THREE.Mesh(stemGeo, darkBaseMat);
      stem.position.y = 0.86;
      stem.castShadow = true;
      g.add(stem);

      const center = new THREE.Vector3(0, 2.02, 0);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 16), goldCoreMat);
      core.position.copy(center);
      core.castShadow = true;
      g.add(core);

      // Subtle metallic equatorial collar
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 8, 24), chromeMat);
      collar.position.copy(center);
      collar.rotation.x = Math.PI / 2.2;
      g.add(collar);

      // 12 radial PEG stalks + targeting ligand head beads
      const pStart = new THREE.Vector3();
      const pEnd = new THREE.Vector3();
      ICOSA_DIRS.forEach((dir, idx) => {
        pStart.copy(center).addScaledVector(dir, 0.62);
        pEnd.copy(center).addScaledVector(dir, 1.12);
        const stalk = createStrut(pStart, pEnd, 0.036, chromeMat, unitCylGeo);
        g.add(stalk);

        const tip = new THREE.Mesh(smallSphereGeo, idx % 2 === 0 ? ligandTealMat : ligandCoralMat);
        tip.position.copy(pEnd);
        tip.castShadow = true;
        g.add(tip);
      });
    } else if (v === 5) {
      // 5: Multi-Walled Open-Lattice Carbon Nanotube (MWCNT) on Angled Lab Cradle
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.3, 1.1), baseMat);
      base.position.y = 0.15;
      base.castShadow = true;
      g.add(base);

      const cradleL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 8), chromeMat);
      cradleL.position.set(-0.42, 0.68, 0);
      const cradleR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.35, 8), chromeMat);
      cradleR.position.set(0.42, 0.9, 0);
      g.add(cradleL, cradleR);

      // Tilted open-lattice hollow nanotube assembly
      const tubeAssembly = new THREE.Group();
      tubeAssembly.position.set(0, 1.95, 0);
      tubeAssembly.rotation.z = -0.46; // dramatic ~26 deg diagonal tilt
      g.add(tubeAssembly);

      // Inner concentric coaxial wall (multi-walled CNT)
      const innerTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 2.75, 12, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0284c7,
          emissiveIntensity: 0.35,
          roughness: 0.25,
          metalness: 0.6,
          side: THREE.DoubleSide,
        }),
      );
      tubeAssembly.add(innerTube);

      // Outer sp2 hexagonal carbon lattice rings + diagonal covalent struts + carbon atom spheres
      const ringCount = 5;
      const sides = 6;
      const outerRad = 0.56;
      const ringPts: THREE.Vector3[][] = [];

      for (let r = 0; r < ringCount; r++) {
        const y = -1.2 + r * 0.6;
        const twist = (r % 2) * (Math.PI / sides);
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s < sides; s++) {
          const ang = (s / sides) * Math.PI * 2 + twist;
          const pt = new THREE.Vector3(Math.cos(ang) * outerRad, y, Math.sin(ang) * outerRad);
          pts.push(pt);

          const atom = new THREE.Mesh(tinySphereGeo, r === 0 || r === ringCount - 1 ? cyanGlowMat : graphiteMat);
          atom.position.copy(pt);
          tubeAssembly.add(atom);
        }
        ringPts.push(pts);

        // Circumferential C-C bonds around each ring
        for (let s = 0; s < sides; s++) {
          const a = pts[s];
          const b = pts[(s + 1) % sides];
          tubeAssembly.add(createStrut(a, b, 0.032, carbonBondMat, unitCylGeo));
        }
      }

      // Inter-ring zigzag covalent bonds forming the cylindrical honeycomb mesh
      for (let r = 0; r < ringCount - 1; r++) {
        const curr = ringPts[r];
        const next = ringPts[r + 1];
        for (let s = 0; s < sides; s++) {
          tubeAssembly.add(createStrut(curr[s], next[s], 0.032, graphiteMat, unitCylGeo));
          const neighborIdx = r % 2 === 0 ? (s + sides - 1) % sides : (s + 1) % sides;
          tubeAssembly.add(createStrut(curr[s], next[neighborIdx], 0.032, graphiteMat, unitCylGeo));
        }
      }
    } else if (v === 6) {
      // 6: G3 Starburst Dendrimer (Tree-like Branched Nanopolymer)
      const plinth = new THREE.Mesh(plinthRoundGeo, baseMat);
      plinth.position.y = 0.18;
      plinth.castShadow = true;
      g.add(plinth);

      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.0, 10), darkBaseMat);
      stalk.position.y = 0.82;
      g.add(stalk);

      const corePos = new THREE.Vector3(0, 1.78, 0);
      const coreNode = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), dendCoreMat);
      coreNode.position.copy(corePos);
      coreNode.castShadow = true;
      g.add(coreNode);

      // Generation 1: 4 primary radial arms (tetrahedral upward spread)
      const g1Dirs = [
        new THREE.Vector3(0.85, 0.52, 0.25).normalize(),
        new THREE.Vector3(-0.85, 0.52, -0.25).normalize(),
        new THREE.Vector3(-0.22, 0.52, 0.86).normalize(),
        new THREE.Vector3(0.22, 0.52, -0.86).normalize(),
      ];

      const sideAxis = new THREE.Vector3();
      const g2Dir = new THREE.Vector3();
      const g3Dir = new THREE.Vector3();

      for (let i = 0; i < g1Dirs.length; i++) {
        const d1 = g1Dirs[i];
        const p1 = corePos.clone().addScaledVector(d1, 0.62);
        g.add(createStrut(corePos, p1, 0.055, dendBranchMat, unitCylGeo));

        const node1 = new THREE.Mesh(smallSphereGeo, dendNodeG1Mat);
        node1.position.copy(p1);
        node1.castShadow = true;
        g.add(node1);

        // Orthogonal tangent for Generation 2 bifurcation
        sideAxis.set(-d1.z, 0.2, d1.x).normalize();

        for (const s2 of [-1, 1]) {
          g2Dir.copy(d1).addScaledVector(sideAxis, s2 * 0.58).add(new THREE.Vector3(0, 0.18, 0)).normalize();
          const p2 = p1.clone().addScaledVector(g2Dir, 0.48);
          g.add(createStrut(p1, p2, 0.04, dendBranchMat, unitCylGeo));

          const node2 = new THREE.Mesh(tinySphereGeo, dendNodeG2Mat);
          node2.position.copy(p2);
          g.add(node2);

          // Generation 3 terminal functional-group branches (16 glowing tips)
          for (const s3 of [-1, 1]) {
            g3Dir
              .copy(g2Dir)
              .add(new THREE.Vector3(0, s3 * 0.42, 0))
              .addScaledVector(sideAxis, s2 * 0.24)
              .normalize();
            const p3 = p2.clone().addScaledVector(g3Dir, 0.36);
            g.add(createStrut(p2, p3, 0.028, chromeMat, unitCylGeo));

            const tip = new THREE.Mesh(tinySphereGeo, dendTipMat);
            tip.position.copy(p3);
            tip.scale.setScalar(1.08);
            g.add(tip);
          }
        }
      }
    } else if (v === 7) {
      // 7: Buckminsterfullerene (C60 Buckyball Molecular Cage)
      const plinth = new THREE.Mesh(plinthOctGeo, baseMat);
      plinth.position.y = 0.28;
      plinth.castShadow = true;
      g.add(plinth);

      const center = new THREE.Vector3(0, 1.98, 0);

      // Twin orbital cradle rings
      const cradleRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.045, 8, 28), chromeMat);
      cradleRing.position.copy(center);
      cradleRing.rotation.x = Math.PI / 2.8;
      g.add(cradleRing);

      // Faceted dark-graphite geodesic dome core
      const buckyGeo = new THREE.IcosahedronGeometry(0.86, 1);
      const buckyCore = new THREE.Mesh(buckyGeo, buckyCoreMat);
      buckyCore.position.copy(center);
      buckyCore.castShadow = true;
      g.add(buckyCore);

      // Outer glowing fullerene cage wireframe via bold geodesic struts between icosahedron neighbors
      const cageRadius = 0.94;
      const cageVerts = ICOSA_DIRS.map((d) => center.clone().addScaledVector(d, cageRadius));
      for (let i = 0; i < cageVerts.length; i++) {
        const atom = new THREE.Mesh(smallSphereGeo, buckyNodeMat);
        atom.position.copy(cageVerts[i]);
        atom.scale.setScalar(0.82);
        g.add(atom);

        for (let j = i + 1; j < cageVerts.length; j++) {
          if (cageVerts[i].distanceTo(cageVerts[j]) < cageRadius * 1.15) {
            g.add(createStrut(cageVerts[i], cageVerts[j], 0.03, cyanGlowMat, unitCylGeo));
          }
        }
      }
    } else if (v === 8) {
      // 8: 2D Graphene Honeycomb Nanosheet on Dual-Clamp Lab Stand
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 0.95), baseMat);
      foot.position.y = 0.15;
      foot.castShadow = true;
      g.add(foot);

      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 8), darkBaseMat);
      postL.position.set(-0.52, 0.72, 0);
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 8), darkBaseMat);
      postR.position.set(0.52, 0.72, 0);
      g.add(postL, postR);

      // Honeycomb 7-ring graphene lattice tilted slightly backward for maximum visual readability
      const sheetGroup = new THREE.Group();
      sheetGroup.position.set(0, 2.05, 0);
      sheetGroup.rotation.x = -0.22;
      g.add(sheetGroup);

      const hexSpacing = 0.6;
      const hexCenters: [number, number][] = [[0, 0]];
      for (let k = 0; k < 6; k++) {
        const ang = (k * Math.PI) / 3 + Math.PI / 6;
        hexCenters.push([Math.cos(ang) * hexSpacing, Math.sin(ang) * hexSpacing]);
      }

      hexCenters.forEach(([hx, hy], idx) => {
        const ring = new THREE.Mesh(hexRingGeo, idx === 0 ? cyanGlowMat : grapheneSheetMat);
        ring.position.set(hx, hy, 0);
        ring.castShadow = true;
        sheetGroup.add(ring);

        // Carbon atom beads at the outer corners of each hexagonal cell
        for (let c = 0; c < 6; c++) {
          const ca = (c * Math.PI) / 3;
          const ax = hx + Math.cos(ca) * 0.34;
          const ay = hy + Math.sin(ca) * 0.34;
          if (idx === 0 || c % 2 === 0) {
            const bead = new THREE.Mesh(tinySphereGeo, idx === 0 ? cyanGlowMat : chromeMat);
            bead.position.set(ax, ay, 0.02);
            bead.scale.setScalar(0.76);
            sheetGroup.add(bead);
          }
        }
      });
    } else {
      // 9: Polymeric Core-Shell Micelle (Hydrophobic Cargo Core + Radial Amphiphilic Corona)
      const plinth = new THREE.Mesh(plinthRoundGeo, baseMat);
      plinth.position.y = 0.18;
      plinth.castShadow = true;
      g.add(plinth);

      const stem = new THREE.Mesh(stemGeo, chromeMat);
      stem.position.y = 0.84;
      g.add(stem);

      const center = new THREE.Vector3(0, 1.98, 0);
      const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), micelleCoreMat);
      core.position.copy(center);
      core.castShadow = true;
      g.add(core);

      // 12 amphiphilic chains (yellow hydrophobic tails + glossy royal-blue hydrophilic heads)
      const pStart = new THREE.Vector3();
      const pEnd = new THREE.Vector3();
      for (let i = 0; i < ICOSA_DIRS.length; i++) {
        const dir = ICOSA_DIRS[i];
        pStart.copy(center).addScaledVector(dir, 0.4);
        pEnd.copy(center).addScaledVector(dir, 0.96);
        g.add(createStrut(pStart, pEnd, 0.042, micelleTailMat, unitCylGeo));

        const head = new THREE.Mesh(smallSphereGeo, micelleHeadMat);
        head.position.copy(pEnd);
        head.scale.setScalar(1.12);
        head.castShadow = true;
        g.add(head);
      }
    }

    return g;
  }

  return {
    buildLandmark,
    variantCount: NANO_LANDMARK_COUNT,
  };
}
