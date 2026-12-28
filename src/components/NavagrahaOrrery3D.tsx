import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';
import { PLANET_META, RASHIS } from '../astro/constants';
import type { PlanetId, PlanetPosition } from '../astro/types';

interface NavagrahaOrrery3DProps {
  planets: PlanetPosition[];
  ascendantSidereal: number;
  selectedPlanetId?: PlanetId | null;
  onSelectPlanet?: (id: PlanetId) => void;
  heightClass?: string;
}

const ORBIT_RADII: Record<PlanetId, number> = {
  Sun: 0.0,
  Moon: 2.35,
  Mercury: 3.35,
  Venus: 4.35,
  Mars: 5.45,
  Jupiter: 6.85,
  Saturn: 8.45,
  Rahu: 9.75,
  Ketu: 9.75,
  Uranus: 10.7,
  Neptune: 11.4,
  Pluto: 12.1,
};

const PLANET_SIZE: Record<PlanetId, number> = {
  Sun: 1.05,
  Moon: 0.34,
  Mercury: 0.28,
  Venus: 0.42,
  Mars: 0.38,
  Jupiter: 0.72,
  Saturn: 0.58,
  Rahu: 0.26,
  Ketu: 0.24,
  Uranus: 0.3,
  Neptune: 0.29,
  Pluto: 0.2,
};

const CLASSICAL_DISPLAY: PlanetId[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Rahu',
  'Ketu',
];

function createPlanetCanvasTexture(id: PlanetId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const palettes: Record<PlanetId, [string, string, string]> = {
    Sun: ['#fff3c4', '#e5a94c', '#b45309'],
    Moon: ['#f1f5f9', '#cbd5e1', '#64748b'],
    Mercury: ['#d6d3d1', '#94a3b8', '#52525b'],
    Venus: ['#fde68a', '#d9a7c7', '#9f7a8b'],
    Mars: ['#f59e6c', '#c2593b', '#7c2d12'],
    Jupiter: ['#f5e6c8', '#c88d55', '#7d4a2d'],
    Saturn: ['#f3e8c8', '#ccb37d', '#8c7853'],
    Rahu: ['#c7d2fe', '#6366f1', '#312e81'],
    Ketu: ['#e7dfd5', '#a78b71', '#4b3b2d'],
    Uranus: ['#cffafe', '#67e8f9', '#0e7490'],
    Neptune: ['#bfdbfe', '#3b82f6', '#1e3a8a'],
    Pluto: ['#e2e8f0', '#94a3b8', '#475569'],
  };

  const [c1, c2, c3] = palettes[id];
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, c3);
  grad.addColorStop(0.28, c2);
  grad.addColorStop(0.52, c1);
  grad.addColorStop(0.76, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Add subtle atmospheric bands / granulation / craters
  if (id === 'Jupiter' || id === 'Saturn' || id === 'Venus') {
    for (let y = 8; y < 120; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(40,20,10,0.14)';
      ctx.fillRect(0, y, 256, 3);
    }
    if (id === 'Jupiter') {
      ctx.fillStyle = 'rgba(180, 72, 42, 0.72)';
      ctx.beginPath();
      ctx.ellipse(150, 78, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'Moon' || id === 'Mercury' || id === 'Mars') {
    for (let i = 0; i < 42; i++) {
      const cx = (i * 59) % 256;
      const cy = 14 + ((i * 37) % 100);
      const r = 3 + (i % 7);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'Sun') {
    for (let i = 0; i < 65; i++) {
      const cx = (i * 41) % 256;
      const cy = (i * 29) % 128;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(120,40,0,0.28)' : 'rgba(255,250,210,0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, 4 + (i % 5), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createZodiacDialTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(212, 161, 90, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 492, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 161, 90, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(c, c, 428, 0, Math.PI * 2);
  ctx.stroke();

  // 27 Nakshatra subtle ticks
  for (let i = 0; i < 27; i++) {
    const angle = (i / 27) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(angle) * 428, c + Math.sin(angle) * 428);
    ctx.lineTo(c + Math.cos(angle) * 445, c + Math.sin(angle) * 445);
    ctx.stroke();
  }

  // 12 Rashi sector dividers + labels
  ctx.font = '600 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const startAngle = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(212, 161, 90, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(startAngle) * 428, c + Math.sin(startAngle) * 428);
    ctx.lineTo(c + Math.cos(startAngle) * 492, c + Math.sin(startAngle) * 492);
    ctx.stroke();

    const mid = startAngle + Math.PI / 12;
    const tx = c + Math.cos(mid) * 462;
    const ty = c + Math.sin(mid) * 462;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(mid + Math.PI / 2);
    ctx.fillStyle = 'rgba(241, 213, 160, 0.85)';
    ctx.fillText(RASHIS[i].short.toUpperCase(), 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const _camTargetPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export const NavagrahaOrrery3D: React.FC<NavagrahaOrrery3DProps> = ({
  planets,
  ascendantSidereal,
  selectedPlanetId,
  onSelectPlanet,
  heightClass = 'h-[460px] lg:h-[520px]',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const planetsRef = useRef<PlanetPosition[]>(planets);
  const ascRef = useRef<number>(ascendantSidereal);
  const selectedRef = useRef<PlanetId | null | undefined>(selectedPlanetId);
  const onSelectRef = useRef(onSelectPlanet);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'top' | 'horizon'>('overview');
  const [dockOpen, setDockOpen] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const playingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const presetRef = useRef<'overview' | 'top' | 'horizon'>(cameraPreset);
  const presetTransitionRef = useRef(false);

  useEffect(() => {
    planetsRef.current = planets;
    ascRef.current = ascendantSidereal;
  }, [planets, ascendantSidereal]);

  useEffect(() => {
    selectedRef.current = selectedPlanetId;
    if (selectedPlanetId) presetTransitionRef.current = true;
  }, [selectedPlanetId]);

  useEffect(() => {
    onSelectRef.current = onSelectPlanet;
  }, [onSelectPlanet]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    presetRef.current = cameraPreset;
    presetTransitionRef.current = true;
  }, [cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost (never changing scene content!)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 480);
    renderer.setClearColor(0x07090e, 1);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090e);
    scene.fog = new THREE.FogExp2(0x07090e, 0.018);

    // Studio RoomEnvironment reflection map on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 480),
      0.1,
      160
    );
    camera.position.set(0, 17.8, 29.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 6;
    controls.maxDistance = 48;
    controls.target.set(0, -2.15, 0);
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.addEventListener('start', () => {
      presetTransitionRef.current = false;
    });

    // Warm/cool 3-point celestial studio lighting
    const hemi = new THREE.HemisphereLight(0xa5b4fc, 0x1e293b, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe6bd, 2.2);
    keyLight.position.set(12, 16, 10);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.mapSize.set(1024, 1024);
    }
    scene.add(keyLight);

    const sunCoreLight = new THREE.PointLight(0xffb85c, 6.5, 36, 1.4);
    sunCoreLight.position.set(0, 0.6, 0);
    scene.add(sunCoreLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.8);
    rimLight.position.set(-14, 6, -12);
    scene.add(rimLight);

    // Instanced starfield
    const starCount = 260;
    const starGeo = new THREE.OctahedronGeometry(0.06, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const r = 24 + ((i * 7.3) % 28);
      const theta = (i * 2.39996) % (Math.PI * 2);
      const phi = Math.acos(1 - 2 * (((i * 0.618033) % 1)));
      dummy.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.6 + 4, r * Math.sin(phi) * Math.sin(theta));
      const s = 0.5 + (i % 4) * 0.35;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    stars.computeBoundingSphere();
    scene.add(stars);

    // Ecliptic golden compass base & zodiac dial
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const dialTex = createZodiacDialTexture();
    dialTex.anisotropy = maxAniso;
    const dialGeo = new THREE.PlaneGeometry(24.5, 24.5);
    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      color: 0xffffff,
      transparent: true,
      roughness: 0.4,
      metalness: 0.3,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const dialMesh = new THREE.Mesh(dialGeo, dialMat);
    dialMesh.rotation.x = -Math.PI / 2;
    dialMesh.position.y = -0.35;
    scene.add(dialMesh);

    // Outer engraved brushed brass armillary gimbal ring
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc59a55,
      metalness: 0.88,
      roughness: 0.24,
    });
    const outerGimbal = new THREE.Mesh(new THREE.TorusGeometry(11.3, 0.08, 12, 96), brassMat);
    outerGimbal.rotation.x = Math.PI / 2;
    outerGimbal.position.y = -0.22;
    scene.add(outerGimbal);

    const archGimbal = new THREE.Mesh(new THREE.TorusGeometry(11.3, 0.04, 10, 96), brassMat);
    archGimbal.rotation.y = Math.PI / 6;
    archGimbal.position.y = -0.22;
    archGimbal.scale.set(1, 0.45, 1);
    scene.add(archGimbal);

    // Ascendant pointer needle
    const ascGroup = new THREE.Group();
    const needleMat = new THREE.MeshStandardMaterial({
      color: 0xd4a15a,
      emissive: 0x5c3c10,
      metalness: 0.8,
      roughness: 0.2,
    });
    const needleGeo = new THREE.ConeGeometry(0.18, 1.1, 4);
    const needle = new THREE.Mesh(needleGeo, needleMat);
    needle.rotation.z = -Math.PI / 2;
    needle.position.set(10.55, -0.1, 0);
    ascGroup.add(needle);
    scene.add(ascGroup);

    // Orbit ring lines + Composite multi-part planet groups
    const disposables: Array<{ dispose: () => void }> = [dialTex, dialGeo, dialMat, starGeo, starMat, brassMat, needleGeo, needleMat];
    const planetGroups = new Map<PlanetId, { group: THREE.Group; sphere: THREE.Mesh; ring?: THREE.Mesh; hitProxy: THREE.Mesh; orbitAngleOffset: number }>();
    const hitMeshes: THREE.Mesh[] = [];

    for (const id of CLASSICAL_DISPLAY) {
      const r = ORBIT_RADII[id];
      const sz = PLANET_SIZE[id];

      if (r > 0 && id !== 'Ketu') {
        const ringGeo = new THREE.TorusGeometry(r, 0.018, 6, 96);
        const ringMat = new THREE.MeshStandardMaterial({
          color: id === 'Rahu' ? 0x6366f1 : 0x94a3b8,
          transparent: true,
          opacity: id === 'Rahu' ? 0.35 : 0.22,
          roughness: 0.6,
          metalness: 0.5,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        ringMesh.position.y = -0.1;
        scene.add(ringMesh);
        disposables.push(ringGeo, ringMat);
      }

      const group = new THREE.Group();
      const tex = createPlanetCanvasTexture(id);
      tex.anisotropy = maxAniso;
      const geo = new THREE.SphereGeometry(sz, 24, 24);
      const isSun = id === 'Sun';
      const isNode = id === 'Rahu' || id === 'Ketu';

      const mat = isSun
        ? new THREE.MeshStandardMaterial({
            map: tex,
            color: 0xffffff,
            emissive: 0xd97706,
            emissiveIntensity: 0.85,
            roughness: 0.5,
          })
        : new THREE.MeshStandardMaterial({
            map: tex,
            color: 0xffffff,
            roughness: isNode ? 0.3 : 0.62,
            metalness: isNode ? 0.65 : 0.12,
          });

      const sphere = new THREE.Mesh(geo, mat);
      sphere.userData.planetId = id;
      group.add(sphere);

      // Composite secondary silhouette: equatorial collar / halo / pedestal tick
      const accentColor = new THREE.Color(PLANET_META[id].color);
      const collarGeo = new THREE.TorusGeometry(sz * 1.24, sz * 0.04, 8, 32);
      const collarMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        metalness: 0.8,
        roughness: 0.25,
        transparent: true,
        opacity: isSun ? 0.45 : 0.6,
      });
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.rotation.x = Math.PI / 2;
      group.add(collar);
      disposables.push(tex, geo, mat, collarGeo, collarMat);

      let saturnRing: THREE.Mesh | undefined;
      if (id === 'Saturn') {
        const sRingGeo = new THREE.RingGeometry(sz * 1.38, sz * 2.15, 48);
        const sRingMat = new THREE.MeshStandardMaterial({
          color: 0xdccaa4,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
          roughness: 0.35,
          metalness: 0.35,
        });
        saturnRing = new THREE.Mesh(sRingGeo, sRingMat);
        saturnRing.rotation.x = Math.PI * 0.42;
        saturnRing.rotation.z = 0.25;
        group.add(saturnRing);
        disposables.push(sRingGeo, sRingMat);
      }

      if (!isSun) {
        // Subtle vertical calibration stem down to the ecliptic dial plane
        const stemGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6);
        const stemMat = new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.45 });
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.y = -sz * 0.45 - 0.12;
        group.add(stem);
        disposables.push(stemGeo, stemMat);
      }

      // Proxy hit mesh for responsive raycasting
      const hitGeo = new THREE.SphereGeometry(Math.max(0.58, sz * 1.35), 10, 10);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitProxy = new THREE.Mesh(hitGeo, hitMat);
      hitProxy.userData.planetId = id;
      group.add(hitProxy);
      hitMeshes.push(hitProxy);
      disposables.push(hitGeo, hitMat);

      scene.add(group);
      planetGroups.set(id, { group, sphere, ring: saturnRing, hitProxy, orbitAngleOffset: 0 });
    }

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.planetId) {
        onSelectRef.current?.(hits[0].object.userData.planetId as PlanetId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let frameId = 0;
    let disposed = false;
    let simTime = 0;
    let lastTs = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 120);
      }
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (playingRef.current) {
        simTime += dt * speedRef.current;
      }

      // Position planets at exact calculated sidereal longitudes + gentle animated axial spin / harmonic bob
      const currentPlanets = planetsRef.current;
      ascGroup.rotation.y = (-ascRef.current * Math.PI) / 180;

      for (const p of currentPlanets) {
        const entry = planetGroups.get(p.id);
        if (!entry) continue;
        const r = ORBIT_RADII[p.id];
        if (r === 0) {
          entry.group.position.set(0, 0.25, 0);
          entry.sphere.rotation.y += dt * 0.22 * (playingRef.current ? speedRef.current : 0);
        } else {
          // True sidereal longitude angle + subtle optional visual drift when playing
          const driftDeg = playingRef.current ? simTime * (p.id === 'Moon' ? 4.5 : p.id === 'Mercury' ? 2.4 : 1.1) : 0;
          const angle = ((p.siderealLongitude + driftDeg) * Math.PI) / 180;
          const bob = Math.sin(simTime * 1.4 + r) * 0.08;
          entry.group.position.set(Math.cos(angle) * r, 0.2 + bob, Math.sin(angle) * r);
          entry.sphere.rotation.y += dt * 0.45 * (playingRef.current ? speedRef.current : 0);
          const isSel = selectedRef.current === p.id;
          const targetScale = isSel ? 1.32 : 1.0;
          const nextScale = THREE.MathUtils.damp(entry.group.scale.x, targetScale, 8, dt);
          entry.group.scale.set(nextScale, nextScale, nextScale);
        }
      }

      // Smooth damped camera preset transitions
      if (presetTransitionRef.current) {
        const p = presetRef.current;
        if (p === 'top') {
          _camTargetPos.set(0, 31.5, 0.2);
          _lookTarget.set(0, 0, 0);
        } else if (p === 'horizon') {
          _camTargetPos.set(18.5, 4.8, 15.5);
          _lookTarget.set(0, 0.2, 0);
        } else {
          _camTargetPos.set(0, 17.8, 29.2);
          _lookTarget.set(0, -2.15, 0);
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 4, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 4, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 4, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _lookTarget.x, 4, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _lookTarget.y, 4, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _lookTarget.z, 4, dt);
        if (camera.position.distanceTo(_camTargetPos) < 0.08) {
          presetTransitionRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 800;
      const h = Math.max(1, container.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 dark:border-[#1E293B] bg-[#07090E] flex items-center justify-center`}>
        <img
          src="/src/assets/images/hero_cosmic_orrery_1798484962920.jpg"
          alt="Celestial brass armillary sphere"
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090E]/90 via-transparent to-transparent flex items-end p-6">
          <p className="text-sm text-slate-200">
            Interactive 3D orrery paused on this graphics context — viewing editorial observatory plate.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClass} rounded-[28px] overflow-hidden border border-[var(--border-hairline)] shadow-[var(--shadow-cozy)] bg-[#0E0B15]`}
      data-testid="orrery-3d-viewport"
    >
      {/* Dedicated isolated WebGL mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Quiet Top-Left Caption (no backdrop-filter over WebGL!) */}
      <div className="pointer-events-none absolute top-4 left-4 px-3.5 py-2 rounded-2xl bg-[#16131D]/88 border border-white/10">
        <p className="text-[11px] font-medium text-[#E0B46E]">
          Your interactive 3D sky
        </p>
        <p className="text-xs text-[#CEC5BB]">
          Drag to turn · Tap any planet to explore
        </p>
      </div>

      {/* Collapsible Bottom Control Dock (solid rgba, zero backdrop-blur over WebGL) */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          aria-expanded={dockOpen}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#1F1B29]/95 border border-white/12 text-[11px] font-medium text-[#F3EEE7] hover:text-[#E0B46E] transition-colors whitespace-nowrap cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide controls' : 'Show controls'}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-full bg-[#1F1B29]/95 border border-white/12">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause orbital motion' : 'Play orbital motion'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E0B46E]/18 text-[#E0B46E] hover:bg-[#E0B46E]/28 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>

            <div className="h-4 w-px bg-white/10" aria-hidden="true" />

            <div className="flex items-center gap-1" role="group" aria-label="Camera views">
              {(['overview', 'top', 'horizon'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCameraPreset(preset)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    cameraPreset === preset
                      ? 'bg-[#E0B46E] text-[#16131D]'
                      : 'text-[#CEC5BB] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {preset === 'overview' ? 'Overview' : preset === 'top' ? 'Top view' : 'Side view'}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-white/10 hidden sm:block" aria-hidden="true" />

            <label className="hidden sm:inline-flex items-center gap-2 text-[11px] font-mono text-[#CEC5BB]">
              <span>Speed</span>
              <input
                type="range"
                min={0.2}
                max={3}
                step={0.2}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-16 accent-[#E0B46E]"
                aria-label="Orbital animation speed"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setCameraPreset('overview');
                presetTransitionRef.current = true;
              }}
              aria-label="Reset camera view"
              className="p-1.5 rounded-full text-[#CEC5BB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
