"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type CameraTargetId = "iso" | "hdmi" | "pd" | "usbc" | "usba" | "eth" | "top";

interface CameraPose {
  pos: [number, number, number];
  target: [number, number, number];
  highlight?: [number, number, number];
}

const CAMERA_POSES: Record<CameraTargetId, CameraPose> = {
  iso: {
    pos: [10.8, 7.2, 11.2],
    target: [-1.1, -0.1, -0.9],
  },
  hdmi: {
    pos: [3.2, 1.4, 7.6],
    target: [1.4, 0, 2.15],
    highlight: [1.4, 0, 2.24],
  },
  pd: {
    pos: [-3.8, 1.5, 7.4],
    target: [-3.3, 0, 2.15],
    highlight: [-3.3, 0, 2.24],
  },
  usbc: {
    pos: [-1.2, 1.5, 7.4],
    target: [-1.1, 0, 2.15],
    highlight: [-1.1, 0, 2.24],
  },
  usba: {
    pos: [0.5, 2.1, -9.2],
    target: [-0.2, 0, -2.15],
    highlight: [-0.2, 0, -2.24],
  },
  eth: {
    pos: [12.4, 2.2, 3.6],
    target: [5.6, 0, 0],
    highlight: [6.02, 0, 0],
  },
  top: {
    pos: [-0.8, 14.5, 2.2],
    target: [-0.8, 0, -0.6],
  },
};

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#8a9199";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const y = Math.random() * 512;
    const alpha = 0.03 + Math.random() * 0.05;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,24,28,${alpha})`;
    ctx.fillRect(0, y, 512, 1 + Math.random() * 1.4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createBraidTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 128;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const c = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const b = bumpCanvas.getContext("2d")!;

  c.fillStyle = "#17191c";
  c.fillRect(0, 0, size, size);
  b.fillStyle = "#404040";
  b.fillRect(0, 0, size, size);

  const step = 16;
  for (let x = -size; x < size * 2; x += step) {
    c.strokeStyle = "#2b2e33";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + size, size);
    c.stroke();

    b.strokeStyle = "#d0d0d0";
    b.lineWidth = 6;
    b.beginPath();
    b.moveTo(x, 0);
    b.lineTo(x + size, size);
    b.stroke();

    c.strokeStyle = "#202327";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x + size, 0);
    c.lineTo(x, size);
    c.stroke();

    b.strokeStyle = "#a8a8a8";
    b.lineWidth = 5;
    b.beginPath();
    b.moveTo(x + size, 0);
    b.lineTo(x, size);
    b.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(28, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(28, 3);

  return { map, bump };
}

function createLogoTexture(text: string, small = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 160);

  ctx.fillStyle = "rgba(22, 26, 30, 0.72)";
  // Marca geométrica estilizada + tipografía limpia tipo grabado láser
  const markX = small ? 132 : 108;
  const markY = 80;
  ctx.beginPath();
  ctx.arc(markX, markY - 8, small ? 16 : 22, Math.PI * 0.1, Math.PI * 1.65);
  ctx.lineWidth = small ? 6 : 8;
  ctx.strokeStyle = "rgba(22, 26, 30, 0.72)";
  ctx.stroke();
  ctx.fillRect(markX - (small ? 18 : 24), markY + (small ? 4 : 6), small ? 14 : 18, small ? 14 : 18);

  ctx.font = `600 ${small ? 46 : 64}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillText(text, markX + (small ? 26 : 36), markY + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPortLabelTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = "rgba(18, 22, 26, 0.76)";
  ctx.font = '600 32px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHubAssembly(): THREE.Group {
  const root = new THREE.Group();

  const brushedTex = createBrushedMetalTexture();
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0x737b83,
    metalness: 0.84,
    roughness: 0.28,
    roughnessMap: brushedTex,
    bumpMap: brushedTex,
    bumpScale: 0.008,
  });

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d20,
    metalness: 0.08,
    roughness: 0.56,
  });

  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x090b0d,
    metalness: 0.2,
    roughness: 0.75,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd6dbe0,
    metalness: 0.94,
    roughness: 0.16,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9b24c,
    metalness: 0.95,
    roughness: 0.2,
  });

  const usbBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1565c0,
    metalness: 0.1,
    roughness: 0.35,
  });

  // 1. Chasis principal de aluminio anodizado (94,6 × 43 × 14,3 mm con aristas redondeadas CNC)
  const bodyShape = createRoundedRectShape(4.3, 1.43, 0.36);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 9.3,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 20,
  });
  bodyGeo.rotateY(Math.PI / 2);
  bodyGeo.translate(-5.83, 0, 0);
  const bodyMesh = new THREE.Mesh(bodyGeo, aluminumMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // Tapa frontal oscura empotrada (-X, salida del cable + bolsillo de encaje)
  const frontCapShape = createRoundedRectShape(3.96, 1.14, 0.26);
  const frontCapGeo = new THREE.ExtrudeGeometry(frontCapShape, {
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 16,
  });
  frontCapGeo.rotateY(Math.PI / 2);
  frontCapGeo.translate(-5.92, 0, 0);
  root.add(new THREE.Mesh(frontCapGeo, matteBlackMat));

  // Logo "tp-link" grabado láser en la cara superior del aluminio (sobre el bisel superior en Y = 0.782)
  const topLogoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 1.08),
    new THREE.MeshBasicMaterial({ map: createLogoTexture("tp-link"), transparent: true, depthWrite: false }),
  );
  topLogoPlane.rotation.x = -Math.PI / 2;
  topLogoPlane.position.set(-1.1, 0.782, 0);
  root.add(topLogoPlane);

  // 2. Bloque trasero negro mate escalonado para el puerto Ethernet RJ45 (+X)
  const ethCapShape = createRoundedRectShape(4.06, 1.31, 0.3);
  const ethCapGeo = new THREE.ExtrudeGeometry(ethCapShape, {
    depth: 2.26,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 18,
  });
  ethCapGeo.rotateY(Math.PI / 2);
  ethCapGeo.translate(3.55, 0, 0);
  const ethCapMesh = new THREE.Mesh(ethCapGeo, matteBlackMat);
  ethCapMesh.castShadow = true;
  ethCapMesh.receiveShadow = true;
  root.add(ethCapMesh);

  // Puerto Ethernet RJ45 real en la cara +X (marco metálico + muesca superior + 8 pines dorados)
  const rjGroup = new THREE.Group();
  rjGroup.position.set(5.9, 0, 0);
  rjGroup.rotation.y = Math.PI / 2;

  const rjOuter = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.04, 0.08), chromeMat);
  rjGroup.add(rjOuter);
  const rjCavity = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.84, 0.14), darkRecessMat);
  rjCavity.position.z = 0.02;
  rjGroup.add(rjCavity);
  const rjNotch = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.14), darkRecessMat);
  rjNotch.position.set(0, 0.44, 0.02);
  rjGroup.add(rjNotch);
  // 8 pines dorados de contacto Ethernet
  for (let i = 0; i < 8; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.05), goldMat);
    pin.position.set(-0.42 + i * 0.12, -0.24, 0.06);
    rjGroup.add(pin);
  }
  root.add(rjGroup);

  // 3. Lado +Z (Fotos 1 y 2): USB-C PD 100W, USB-C 5 Gbps y HDMI 4K 60Hz
  const addUsbCPort = (x: number, label: string) => {
    const g = new THREE.Group();
    g.position.set(x, 0, 2.16);

    const outerShape = createRoundedRectShape(0.86, 0.31, 0.15);
    const bezel = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outerShape, { depth: 0.06, bevelEnabled: false, curveSegments: 14 }),
      chromeMat,
    );
    bezel.position.z = -0.02;
    g.add(bezel);

    const innerShape = createRoundedRectShape(0.74, 0.21, 0.1);
    const cavity = new THREE.Mesh(
      new THREE.ExtrudeGeometry(innerShape, { depth: 0.07, bevelEnabled: false, curveSegments: 14 }),
      darkRecessMat,
    );
    cavity.position.z = -0.01;
    g.add(cavity);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.07), matteBlackMat);
    tongue.position.z = 0.03;
    g.add(tongue);

    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.21),
      new THREE.MeshBasicMaterial({ map: createPortLabelTexture(label), transparent: true, depthWrite: false }),
    );
    labelMesh.position.set(0.76, 0, 0.06);
    g.add(labelMesh);
    root.add(g);
  };

  addUsbCPort(-3.3, "⚡");
  addUsbCPort(-1.1, "USB3.0");

  // Puerto HDMI real con silueta trapezoidal biselada
  const hdmiGroup = new THREE.Group();
  hdmiGroup.position.set(1.4, 0, 2.16);
  const hdmiShape = new THREE.Shape();
  hdmiShape.moveTo(-0.76, 0.24);
  hdmiShape.lineTo(0.76, 0.24);
  hdmiShape.lineTo(0.76, -0.06);
  hdmiShape.lineTo(0.58, -0.24);
  hdmiShape.lineTo(-0.58, -0.24);
  hdmiShape.lineTo(-0.76, -0.06);
  hdmiShape.closePath();

  const hdmiBezel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(hdmiShape, { depth: 0.06, bevelEnabled: false }),
    chromeMat,
  );
  hdmiBezel.position.z = -0.02;
  hdmiGroup.add(hdmiBezel);

  const hdmiInner = new THREE.Mesh(
    new THREE.ExtrudeGeometry(hdmiShape, { depth: 0.07, bevelEnabled: false }),
    darkRecessMat,
  );
  hdmiInner.scale.set(0.86, 0.78, 1);
  hdmiInner.position.z = -0.01;
  hdmiGroup.add(hdmiInner);

  const hdmiTongue = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 0.08), matteBlackMat);
  hdmiTongue.position.set(0, 0.02, 0.03);
  hdmiGroup.add(hdmiTongue);

  for (let i = 0; i < 7; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.04), goldMat);
    pin.position.set(-0.36 + i * 0.12, 0.055, 0.05);
    hdmiGroup.add(pin);
  }

  const hdmiLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.2),
    new THREE.MeshBasicMaterial({ map: createPortLabelTexture("HDMI"), transparent: true, depthWrite: false }),
  );
  hdmiLabel.position.set(1.12, 0, 0.06);
  hdmiGroup.add(hdmiLabel);
  root.add(hdmiGroup);

  // 4. Lado -Z (Foto 3): 2× USB-A 3.0 con lengüeta azul característica
  const addUsbAPort = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, -2.16);
    g.rotation.y = Math.PI;

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.62, 0.08), chromeMat);
    g.add(bezel);
    const cavity = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.48, 0.1), darkRecessMat);
    cavity.position.z = 0.01;
    g.add(cavity);
    const blueTongue = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.15, 0.1), usbBlueMat);
    blueTongue.position.set(0, 0.12, 0.03);
    g.add(blueTongue);

    for (let i = 0; i < 4; i++) {
      const contact = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.06), goldMat);
      contact.position.set(-0.36 + i * 0.24, 0.04, 0.05);
      g.add(contact);
    }

    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.21),
      new THREE.MeshBasicMaterial({ map: createPortLabelTexture("USB3.0"), transparent: true, depthWrite: false }),
    );
    labelMesh.position.set(1.12, 0, 0.06);
    g.add(labelMesh);
    root.add(g);
  };

  addUsbAPort(-1.7);
  addUsbAPort(1.3);

  // 5. Alivio de tensión + cable trenzado de nylon 18 cm + conector USB-C macho de aluminio
  const boot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.72), matteBlackMat);
  boot.position.set(-6.18, 0, -0.68);
  boot.castShadow = true;
  root.add(boot);

  // Bolsillo de guardado del conector en la tapa frontal (visible en Foto 2)
  const dockSlot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.92), darkRecessMat);
  dockSlot.position.set(-5.91, 0, 0.74);
  root.add(dockSlot);

  const braid = createBraidTextures();
  const cableMat = new THREE.MeshStandardMaterial({
    map: braid.map,
    bumpMap: braid.bump,
    bumpScale: 0.035,
    roughness: 0.82,
    metalness: 0.05,
  });

  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.45, 0, -0.68),
    new THREE.Vector3(-8.4, -0.06, -1.2),
    new THREE.Vector3(-9.35, -0.18, -2.65),
    new THREE.Vector3(-7.7, -0.28, -4.1),
    new THREE.Vector3(-4.5, -0.34, -4.15),
    new THREE.Vector3(-1.95, -0.36, -3.9),
  ]);
  const cableGeo = new THREE.TubeGeometry(cableCurve, 64, 0.21, 16, false);
  const cableMesh = new THREE.Mesh(cableGeo, cableMat);
  cableMesh.castShadow = true;
  root.add(cableMesh);

  // Conector USB-C macho real al final del cable
  const plugEnd = cableCurve.getPoint(1);
  const plugTangent = cableCurve.getTangent(1).normalize();
  const plugGroup = new THREE.Group();
  plugGroup.position.copy(plugEnd);
  plugGroup.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), plugTangent);

  const plugCollar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.72), matteBlackMat);
  plugCollar.position.x = 0.18;
  plugCollar.castShadow = true;
  plugGroup.add(plugCollar);

  const plugShellShape = createRoundedRectShape(0.84, 0.56, 0.18);
  const plugShellGeo = new THREE.ExtrudeGeometry(plugShellShape, {
    depth: 1.48,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 14,
  });
  plugShellGeo.rotateY(Math.PI / 2);
  plugShellGeo.translate(0.42, 0, 0);
  const plugShell = new THREE.Mesh(plugShellGeo, aluminumMat);
  plugShell.castShadow = true;
  plugGroup.add(plugShell);

  const plugLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.3),
    new THREE.MeshBasicMaterial({ map: createLogoTexture("tp-link", true), transparent: true, depthWrite: false }),
  );
  plugLogo.rotation.x = -Math.PI / 2;
  plugLogo.position.set(1.16, 0.33, 0);
  plugGroup.add(plugLogo);

  const tipShape = createRoundedRectShape(0.68, 0.24, 0.11);
  const tipGeo = new THREE.ExtrudeGeometry(tipShape, { depth: 0.66, bevelEnabled: false, curveSegments: 14 });
  tipGeo.rotateY(Math.PI / 2);
  tipGeo.translate(1.92, 0, 0);
  const tipMesh = new THREE.Mesh(tipGeo, chromeMat);
  tipMesh.castShadow = true;
  plugGroup.add(tipMesh);

  const tipHollow = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createRoundedRectShape(0.56, 0.15, 0.07), { depth: 0.06, bevelEnabled: false, curveSegments: 12 }),
    darkRecessMat,
  );
  tipHollow.rotation.y = Math.PI / 2;
  tipHollow.position.set(2.54, 0, 0);
  plugGroup.add(tipHollow);

  root.add(plugGroup);
  return root;
}

export default function Hub3DCanvas({
  cameraTarget,
  autoRotate,
}: {
  cameraTarget: CameraTargetId;
  autoRotate: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const targetGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    highlight?: THREE.Vector3;
    animating: boolean;
  }>({
    pos: new THREE.Vector3(...CAMERA_POSES.iso.pos),
    target: new THREE.Vector3(...CAMERA_POSES.iso.target),
    animating: false,
  });
  const autoRotateRef = useRef(autoRotate);
  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    requestRenderRef.current();
  }, [autoRotate]);

  useEffect(() => {
    const pose = CAMERA_POSES[cameraTarget] ?? CAMERA_POSES.iso;
    targetGoalRef.current = {
      pos: new THREE.Vector3(...pose.pos),
      target: new THREE.Vector3(...pose.target),
      highlight: pose.highlight ? new THREE.Vector3(...pose.highlight) : undefined,
      animating: true,
    };
    requestRenderRef.current();
  }, [cameraTarget]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeae6df);

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 340;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(...CAMERA_POSES.iso.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.4);
    keyLight.position.set(8, 13, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd9edf4, 0.75);
    rimLight.position.set(-10, 6, -9);
    scene.add(rimLight);

    const fillLight = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(fillLight);

    // Plano receptor de sombra suave sobre el fondo de estudio
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ opacity: 0.16 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.74;
    floor.receiveShadow = true;
    scene.add(floor);

    const hub = buildHubAssembly();
    scene.add(hub);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 5.5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(...CAMERA_POSES.iso.target);
    controls.update();

    let rafId = 0;
    let disposed = false;

    const renderFrame = () => {
      rafId = 0;
      if (disposed) return;

      let keepGoing = false;
      const goal = targetGoalRef.current;

      if (goal.animating) {
        if (reduceMotion) {
          camera.position.copy(goal.pos);
          controls.target.copy(goal.target);
          goal.animating = false;
        } else {
          camera.position.lerp(goal.pos, 0.12);
          controls.target.lerp(goal.target, 0.12);
          if (camera.position.distanceTo(goal.pos) < 0.05 && controls.target.distanceTo(goal.target) < 0.05) {
            camera.position.copy(goal.pos);
            controls.target.copy(goal.target);
            goal.animating = false;
          } else {
            keepGoing = true;
          }
        }
      }

      controls.autoRotate = !reduceMotion && autoRotateRef.current && !goal.animating;
      controls.autoRotateSpeed = 1.1;
      const damped = controls.update();
      if (damped || controls.autoRotate) keepGoing = true;

      renderer.render(scene, camera);
      if (keepGoing) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const scheduleRender = () => {
      if (!disposed && rafId === 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };
    requestRenderRef.current = scheduleRender;

    controls.addEventListener("start", () => {
      targetGoalRef.current.animating = false;
      scheduleRender();
    });
    controls.addEventListener("change", scheduleRender);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      scheduleRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    scheduleRender();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={hostRef} style={{ width: "100%", height: "100%" }} />;
}
