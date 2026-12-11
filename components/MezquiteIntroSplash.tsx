'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const INITIAL_POSES = [
  [-1.65, 0.45, 0, -0.4],
  [1.65, 0.35, 0, 0.4],
  [-0.2, 3.6, 1.4, 0.1],
  [1.8, 3.0, 1.7, -0.2],
  [0.1, -3.4, 0.2, 0],
];

const GATHERED_POSES = [
  [-1.12, -0.42, -0.92, 0.22],
  [1.34, 0.08, -1.15, -0.14],
  [-0.82, 0.86, -0.88, -0.15],
  [0.08, -0.56, 0.58, 0.16],
  [0.52, 1.08, -0.45, -0.18],
];

function createSnowflakeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(185, 195, 210, 1.0)');
  g.addColorStop(0.28, 'rgba(185, 195, 210, 0.95)');
  g.addColorStop(0.58, 'rgba(185, 195, 210, 0.45)');
  g.addColorStop(1.0, 'rgba(185, 195, 210, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCleanStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x8892a2);

  const keySoftbox = new THREE.MeshBasicMaterial({ color: 0xfff8f0, side: THREE.DoubleSide });
  const rimStrip = new THREE.MeshBasicMaterial({ color: 0xe6eef8, side: THREE.DoubleSide });
  const shadowCard = new THREE.MeshBasicMaterial({ color: 0x5c6675, side: THREE.DoubleSide });
  const redBounce = new THREE.MeshBasicMaterial({ color: 0x768090, side: THREE.DoubleSide });

  const leftPanel = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 14), keySoftbox);
  leftPanel.position.set(-5.8, 4.2, 3.2);
  leftPanel.lookAt(0, 0, 0);

  const rightShadow = new THREE.Mesh(new THREE.PlaneGeometry(7, 14), shadowCard);
  rightShadow.position.set(5.5, 0.5, 1.5);
  rightShadow.lookAt(0, 0, 0);

  const backRim = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.5), rimStrip);
  backRim.position.set(1.5, 6.2, -3.5);
  backRim.lookAt(0, 0, 0);

  const bottomRed = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), redBounce);
  bottomRed.position.set(0, -6.0, 0);
  bottomRed.lookAt(0, 0, 0);

  envScene.add(leftPanel, rightShadow, backRim, bottomRed);
  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}

async function buildCleanNdathiLabel(sourceImg?: HTMLImageElement): Promise<THREE.CanvasTexture> {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ebedf2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(140, 148, 158, 0.30)';
  ctx.fillRect(0, 0, canvas.width, 5);
  ctx.fillRect(0, canvas.height - 5, canvas.width, 5);

  const cx = canvas.width * 0.5;

  try {
    const img =
      sourceImg ??
      (await new Promise<HTMLImageElement>((res, rej) => {
        const im = new Image();
        im.src = '/images/mezquite-logo.jpg';
        im.onload = () => res(im);
        im.onerror = rej;
      }));

    const cropX = img.width * 0.14;
    const cropY = img.height * 0.03;
    const cropW = img.width * 0.72;
    const cropH = img.height * 0.90;

    const targetH = canvas.height * 0.88;
    const targetW = targetH * (cropW / cropH) * 1.12;
    const drawX = cx - targetW * 0.5;
    const drawY = (canvas.height - targetH) * 0.5;

    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, Math.round(targetW));
    tmp.height = Math.max(1, Math.round(targetH));
    const tctx = tmp.getContext('2d')!;
    tctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, tmp.width, tmp.height);

    const frame = tctx.getImageData(0, 0, tmp.width, tmp.height);
    const d = frame.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      if (minC > 215 && (maxC - minC) < 18) {
        d[i + 3] = 0;
      } else if (minC > 195 && (maxC - minC) < 20) {
        d[i + 3] = Math.round(((215 - minC) / 20) * 255);
      }
    }
    tctx.putImageData(frame, 0, 0);

    ctx.drawImage(tmp, drawX, drawY);
  } catch (e) {
    console.warn('No se encontró /images/mezquite-logo.jpg:', e);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPlasticLidNormalMap(): THREE.CanvasTexture {
  const size = 1024;
  const hCanvas = document.createElement('canvas');
  hCanvas.width = hCanvas.height = size;
  const ctx = hCanvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = 'rgb(130,130,130)';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgb(245,245,245)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgb(40,40,40)';
  ctx.lineWidth = 48;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.39, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2;
    ctx.strokeStyle = 'rgb(215,215,215)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * size * 0.345, cy + Math.sin(a) * size * 0.345);
    ctx.lineTo(cx + Math.cos(a) * size * 0.435, cy + Math.sin(a) * size * 0.435);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgb(240,240,240)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.335, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgb(230,230,230)';
  ctx.lineWidth = 8;
  ctx.strokeRect(cx - 125, cy - 28, 52, 58);
  ctx.beginPath();
  ctx.moveTo(cx - 99, cy - 28);
  ctx.lineTo(cx - 99, cy + 30);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + 30, cy + 28);
  ctx.lineTo(cx + 80, cy - 30);
  ctx.lineTo(cx + 130, cy + 28);
  ctx.closePath();
  ctx.stroke();

  const hData = ctx.getImageData(0, 0, size, size).data;
  const nCanvas = document.createElement('canvas');
  nCanvas.width = nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);
  const nData = nImg.data;
  const strength = 4.2;

  for (let y = 0; y < size; y++) {
    const ym1 = Math.max(0, y - 1);
    const yp1 = Math.min(size - 1, y + 1);
    for (let x = 0; x < size; x++) {
      const xm1 = Math.max(0, x - 1);
      const xp1 = Math.min(size - 1, x + 1);

      const hL = hData[(y * size + xm1) * 4] / 255;
      const hR = hData[(y * size + xp1) * 4] / 255;
      const hU = hData[(ym1 * size + x) * 4] / 255;
      const hD = hData[(yp1 * size + x) * 4] / 255;

      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      nData[idx]     = ((dx * invLen) * 0.5 + 0.5) * 255;
      nData[idx + 1] = ((dy * invLen) * 0.5 + 0.5) * 255;
      nData[idx + 2] = ((dz * invLen) * 0.5 + 0.5) * 255;
      nData[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const tex = new THREE.CanvasTexture(nCanvas);
  tex.anisotropy = 8;
  return tex;
}

function createNdathiContainerMeshes(
  labelTex: THREE.CanvasTexture,
  lidNormalTex: THREE.CanvasTexture
): THREE.Group {
  const plasticMat = new THREE.MeshPhysicalMaterial({
    color: 0xe4e8ef,
    roughness: 0.36,
    metalness: 0.03,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28
  });

  const lidMat = new THREE.MeshPhysicalMaterial({
    color: 0xe7ebf2,
    roughness: 0.34,
    metalness: 0.03,
    normalMap: lidNormalTex,
    normalScale: new THREE.Vector2(2.0, 2.0),
    clearcoat: 0.44,
    clearcoatRoughness: 0.16
  });

  const wallMat = new THREE.MeshPhysicalMaterial({
    map: labelTex,
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.16,
    clearcoatRoughness: 0.32
  });

  const basePts = [
    new THREE.Vector2(0.000, -0.250),
    new THREE.Vector2(0.415, -0.250),
    new THREE.Vector2(0.426, -0.232),
    new THREE.Vector2(0.418, -0.205),
    new THREE.Vector2(0.000, -0.205)
  ];
  const baseMesh = new THREE.Mesh(new THREE.LatheGeometry(basePts, 112), plasticMat);

  const wallPts = [
    new THREE.Vector2(0.418, -0.205),
    new THREE.Vector2(0.515,  0.145)
  ];
  const wallMesh = new THREE.Mesh(new THREE.LatheGeometry(wallPts, 112), wallMat);
  wallMesh.rotation.y = Math.PI;

  const rimPts = [
    new THREE.Vector2(0.515, 0.145),
    new THREE.Vector2(0.542, 0.160),
    new THREE.Vector2(0.542, 0.180),
    new THREE.Vector2(0.000, 0.180)
  ];
  const rimMesh = new THREE.Mesh(new THREE.LatheGeometry(rimPts, 112), plasticMat);

  const lidPts = [
    new THREE.Vector2(0.495, 0.148),
    new THREE.Vector2(0.554, 0.152),
    new THREE.Vector2(0.560, 0.178),
    new THREE.Vector2(0.554, 0.204),
    new THREE.Vector2(0.532, 0.216),
    new THREE.Vector2(0.472, 0.216),
    new THREE.Vector2(0.452, 0.196),
    new THREE.Vector2(0.395, 0.196),
    new THREE.Vector2(0.380, 0.208),
    new THREE.Vector2(0.000, 0.208)
  ];
  const lidMesh = new THREE.Mesh(new THREE.LatheGeometry(lidPts, 112), plasticMat);

  const lidTopDisc = new THREE.Mesh(new THREE.CircleGeometry(0.534, 112), lidMat);
  lidTopDisc.rotation.x = -Math.PI * 0.5;
  lidTopDisc.position.y = 0.219;

  baseMesh.castShadow = baseMesh.receiveShadow = false;
  wallMesh.castShadow = wallMesh.receiveShadow = false;
  rimMesh.castShadow = rimMesh.receiveShadow = false;
  lidMesh.castShadow = lidMesh.receiveShadow = false;
  lidTopDisc.receiveShadow = false;

  const group = new THREE.Group();
  group.add(baseMesh, wallMesh, rimMesh, lidMesh, lidTopDisc);
  return group;
}
function drawTransparentLogoToCanvas(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement | null
): void {
  if (!canvas) return;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  const frame = ctx.getImageData(0, 0, w, h);
  const d = frame.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;

    if (minC > 205 && sat < 24) {
      d[i + 3] = 0;
    } else if (minC > 175 && sat < 26) {
      const alphaRatio = (205 - minC) / 30;
      d[i + 3] = Math.max(0, Math.min(255, Math.round(alphaRatio * 255)));
    }
  }
  ctx.putImageData(frame, 0, 0);
}

export default function MezquiteIntroSplash() {
  const [visible, setVisible] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const logoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const headingStartRef = useRef<HTMLDivElement | null>(null);
  const headingEndRef = useRef<HTMLHeadingElement | null>(null);
  const dismissedRef = useRef(false);

  const dismissSplash = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      setVisible(false);
    }, 650);
  };

  useEffect(() => {
    let rafId = 0;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let envTex: THREE.Texture | null = null;
    let labelTex: THREE.CanvasTexture | null = null;
    let lidNormalTex: THREE.CanvasTexture | null = null;
    let snowTex: THREE.CanvasTexture | null = null;

    const wrap = canvasWrapRef.current;
    if (!wrap) return;

    const rawImg = new Image();
    rawImg.src = '/images/mezquite-logo.jpg';

    rawImg.onload = async () => {
      if (disposed) return;

      drawTransparentLogoToCanvas(rawImg, logoCanvasRef.current);

      labelTex = await buildCleanNdathiLabel(rawImg);
      lidNormalTex = createPlasticLidNormalMap();
      snowTex = createSnowflakeTexture();

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(wrap.clientWidth || window.innerWidth, wrap.clientHeight || window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.9;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      wrap.innerHTML = '';
      wrap.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      envTex = createCleanStudioEnv(renderer);
      scene.environment = envTex;
      scene.environmentIntensity = 0.8;

      scene.add(new THREE.HemisphereLight(0xf8fafc, 0x6c7687, 0.52));

      const leftSoftbox = new THREE.DirectionalLight(0xfffcf5, 1.55);
      leftSoftbox.position.set(-6.2, 5.4, 2.6);
      leftSoftbox.castShadow = true;
      leftSoftbox.shadow.mapSize.set(1024, 1024);
      leftSoftbox.shadow.camera.near = 1;
      leftSoftbox.shadow.camera.far = 20;
      leftSoftbox.shadow.bias = -0.001;

      const rightRim = new THREE.DirectionalLight(0xe4ecf7, 0.82);
      rightRim.position.set(5.8, 4.2, -2.2);
      rightRim.castShadow = true;
      rightRim.shadow.mapSize.set(1024, 1024);
      rightRim.shadow.bias = -0.001;

      const bottomFill = new THREE.DirectionalLight(0xe6ebf2, 0.52);
      bottomFill.position.set(0, -4.5, 3.5);

      scene.add(leftSoftbox, rightRim, bottomFill);

      const camera = new THREE.PerspectiveCamera(
        38,
        (wrap.clientWidth || window.innerWidth) / Math.max(1, wrap.clientHeight || window.innerHeight),
        0.1,
        80
      );
      camera.position.set(0, 0, 5.2);

      function createSnowLayer(
        count: number,
        size: number,
        opacity: number,
        zMin: number,
        zMax: number,
        speedMin: number,
        speedMax: number
      ) {
        const geo = new THREE.BufferGeometry();
        const pos = new Float32Array(count * 3);
        const meta: Array<{
          speed: number;
          driftFreq: number;
          driftAmp: number;
          phase: number;
        }> = [];

        for (let i = 0; i < count; i++) {
          pos[i * 3] = (Math.random() - 0.5) * 18.0;
          pos[i * 3 + 1] = (Math.random() - 0.5) * 10.5;
          pos[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);
          meta.push({
            speed: speedMin + Math.random() * (speedMax - speedMin),
            driftFreq: 0.4 + Math.random() * 0.9,
            driftAmp: 0.15 + Math.random() * 0.35,
            phase: Math.random() * Math.PI * 2,
          });
        }

        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
          color: 0xffffff,
          map: snowTex!,
          size,
          sizeAttenuation: true,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.NormalBlending,
        });
        const points = new THREE.Points(geo, mat);
        scene.add(points);
        return { geo, meta, count };
      }

      const snowLayers = [
        createSnowLayer(220, 0.055, 0.72, -3.5, -0.8, 0.28, 0.52),
        createSnowLayer(160, 0.095, 0.92, -0.7, 1.6, 0.45, 0.85),
        createSnowLayer(60, 0.175, 0.85, 1.7, 3.6, 0.65, 1.15),
      ];

      const parentGroup = new THREE.Group();
      scene.add(parentGroup);

      const cans = INITIAL_POSES.map((_, idx) => {
        const outerWrapper = new THREE.Group();
        const floatWrapper = new THREE.Group();
        const modelGroup = createNdathiContainerMeshes(labelTex!, lidNormalTex!);
        modelGroup.scale.set(0.88, 1.08, 0.88);
        modelGroup.rotation.x = 0.42;

        floatWrapper.add(modelGroup);
        outerWrapper.add(floatWrapper);
        parentGroup.add(outerWrapper);
        return { outerWrapper, floatWrapper, index: idx };
      });

      function updateFraming() {
        if (!renderer || !wrap) return;
        const w = wrap.clientWidth || window.innerWidth;
        const h = Math.max(1, wrap.clientHeight || window.innerHeight);
        const aspect = w / h;
        camera.aspect = aspect;
        camera.position.z = aspect < 0.65 ? 6.5 : aspect < 1.0 ? 5.05 : 4.80;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        parentGroup.scale.setScalar(aspect < 0.65 ? 0.70 : aspect < 1.0 ? 0.93 : 1.18);
      }

      window.addEventListener('resize', updateFraming);
      updateFraming();

      // Secuencia escalonada:
      // 0.0s - 0.65s: Fade-in del logotipo central
      // 0.45s - 1.35s: Fade-in suave de los envases + pausa breve
      // 1.35s - 5.95s: Animación principal de reunión y giro
      // ~6.95s: Fade-out automático hacia la tienda
      const LOGO_FADE_IN_SEC = 0.65;
      const CANS_FADE_START_SEC = 0.45;
      const CANS_FADE_DUR_SEC = 0.85;
      const AUTO_HOLD_SEC = 1.35;
      const AUTO_PLAY_SEC = 4.6;
      const EXIT_AFTER_END_SEC = 1.15;

      let elapsedClock = 0;
      let lastNow = performance.now();

      function tick(now: number) {
        if (disposed || !renderer) return;
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        elapsedClock += dt;

        // 1. Entrada gradual del logo central
        const logoAppear = THREE.MathUtils.clamp(elapsedClock / LOGO_FADE_IN_SEC, 0, 1);
        const logoAppearEase = 1 - Math.pow(1 - logoAppear, 3);

        // 2. Entrada gradual de los envases
        const cansAppear = THREE.MathUtils.clamp(
          (elapsedClock - CANS_FADE_START_SEC) / CANS_FADE_DUR_SEC,
          0,
          1
        );
        const cansAppearEase = cansAppear * cansAppear * (3 - 2 * cansAppear);
        if (wrap) {
          wrap.style.opacity = cansAppearEase.toFixed(4);
        }

        // 3. Progreso de la coreografía
        const rawT = THREE.MathUtils.clamp((elapsedClock - AUTO_HOLD_SEC) / AUTO_PLAY_SEC, 0, 1);
        const p = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

        const tSource = p * 4.3;
        const uGather = THREE.MathUtils.clamp(tSource / 2.0, 0, 1);
        const q = uGather * uGather * uGather * (uGather * (uGather * 6 - 15) + 10);
        parentGroup.rotation.y = 2 * Math.PI * q;

        const uShift = THREE.MathUtils.clamp((tSource - 1.3) / 3.0, 0, 1);
        const shiftEase = uShift * uShift * (3 - 2 * uShift);
        parentGroup.position.x = 1.05 * shiftEase;
        parentGroup.position.y = 0.08;

        cans.forEach((can, i) => {
          const init = INITIAL_POSES[i];
          const gath = GATHERED_POSES[i];
          const arcZ =
            Math.sin(q * Math.PI) *
            (i === 3 ? 0.65 : i === 1 ? -0.65 : i === 4 ? 0.35 : 0.1);
          can.outerWrapper.position.set(
            THREE.MathUtils.lerp(init[0], gath[0], q),
            THREE.MathUtils.lerp(init[1], gath[1], q),
            THREE.MathUtils.lerp(init[2], gath[2], q) + arcZ
          );
          can.outerWrapper.rotation.z = THREE.MathUtils.lerp(init[3], gath[3], q);
          can.floatWrapper.position.y = Math.sin(elapsedClock * 0.75 + i * 1.1) * 0.05;
          can.floatWrapper.rotation.x = Math.sin(elapsedClock * 0.65 + i * 1.3) * 0.02;
          can.floatWrapper.rotation.y = Math.cos(elapsedClock * 0.55 + i * 0.9) * 0.025;
        });

        for (const layer of snowLayers) {
          const arr = layer.geo.attributes.position.array as Float32Array;
          for (let i = 0; i < layer.count; i++) {
            const m = layer.meta[i];
            arr[i * 3 + 1] -= m.speed * dt;
            arr[i * 3] += Math.sin(elapsedClock * m.driftFreq + m.phase) * m.driftAmp * dt;
            if (arr[i * 3 + 1] < -5.2) {
              arr[i * 3 + 1] = 5.2;
              arr[i * 3] = (Math.random() - 0.5) * 18.0;
            }
          }
          layer.geo.attributes.position.needsUpdate = true;
        }

        // Tipografía central y cierre
        if (headingStartRef.current) {
          const startFadeOut = 1 - THREE.MathUtils.clamp(p / 0.38, 0, 1);
          const startAlpha = logoAppearEase * startFadeOut;
          const liftY = (1 - logoAppearEase) * 14 + (1 - startFadeOut) * 24;
          headingStartRef.current.style.opacity = startAlpha.toFixed(4);
          headingStartRef.current.style.transform = `translate(-50%, calc(-50% - ${liftY}px)) scale(${(
            0.96 +
            0.04 * logoAppearEase
          ).toFixed(4)})`;
        }

        if (headingEndRef.current) {
          const endAlpha = THREE.MathUtils.clamp((p - 0.65) / 0.25, 0, 1);
          headingEndRef.current.style.opacity = endAlpha.toFixed(4);
          headingEndRef.current.style.transform = `translateY(calc(-50% + ${(1 - endAlpha) * 22}px))`;
        }

        renderer.render(scene, camera);

        if (
          rawT >= 1 &&
          elapsedClock >= AUTO_HOLD_SEC + AUTO_PLAY_SEC + EXIT_AFTER_END_SEC
        ) {
          dismissSplash();
          return;
        }

        rafId = window.requestAnimationFrame(tick);
      }

      rafId = window.requestAnimationFrame(tick);

      return () => {
        window.removeEventListener('resize', updateFraming);
      };
    };

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      envTex?.dispose();
      labelTex?.dispose();
      lidNormalTex?.dispose();
      snowTex?.dispose();
      renderer?.dispose();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-label="Intro Corazón Mezquite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        width: '100vw',
        height: '100svh',
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 42%, #f7f8fa 0%, #eaeef4 62%, #d5dce6 100%)',
        opacity: fadingOut ? 0 : 1,
        pointerEvents: fadingOut ? 'none' : 'auto',
        transition: 'opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
        }}
      >
        <div
          ref={headingStartRef}
          style={{
            position: 'absolute',
            top: '47%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            opacity: 0,
            willChange: 'opacity, transform',
            filter: 'drop-shadow(0 8px 28px rgba(0, 0, 0, 0.16))',
          }}
        >
          <canvas
            ref={logoCanvasRef}
            role="img"
            aria-label="Corazón Mezquite"
            style={{
              display: 'block',
              width: 'min(27vw, 315px)',
              height: 'auto',
            }}
          />
        </div>

        <h2
          ref={headingEndRef}
          style={{
            position: 'absolute',
            top: '46%',
            left: 'clamp(18px, 3.2vw, 48px)',
            transform: 'translateY(-50%)',
            margin: 0,
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontWeight: 400,
            letterSpacing: '-0.03em',
            lineHeight: 0.94,
            color: '#2c1a10',
            fontSize: 'clamp(2.4rem, 5.6vw, 5.1rem)',
            opacity: 0,
            willChange: 'opacity, transform',
            textShadow: '0 4px 20px rgba(44, 26, 16, 0.12)',
          }}
        >
          Comparte
          <br />
          la dulzura.
        </h2>
      </div>

      <div
        ref={canvasWrapRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: 3,
          opacity: 0,
          pointerEvents: 'none',
          transition: 'opacity 0.2s linear',
        }}
      />

      <button
        type="button"
        onClick={dismissSplash}
        style={{
          position: 'fixed',
          top: '20px',
          right: '24px',
          zIndex: 10001,
          padding: '8px 16px',
          borderRadius: '999px',
          border: '1px solid rgba(44, 26, 16, 0.18)',
          background: 'rgba(255, 255, 255, 0.78)',
          backdropFilter: 'blur(8px)',
          color: '#2c1a10',
          fontSize: '12px',
          fontWeight: 600,
          letterSpacing: '0.04em',
          cursor: 'pointer',
        }}
      >
        Saltar intro
      </button>
    </div>
  );
}








