"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type ShowcaseProductId = "tp-link-uh6120c" | "soporte-aluminio" | "cable-hdmi";

export type CameraTargetId =
  | "iso"
  | "hdmi"
  | "pd"
  | "usbc"
  | "usba"
  | "eth"
  | "top"
  | "side"
  | "under"
  | "macro"
  | "pins";

interface CameraPose {
  pos: [number, number, number];
  target: [number, number, number];
}

const POSES_BY_PRODUCT: Record<ShowcaseProductId, Partial<Record<CameraTargetId, CameraPose>>> = {
  "tp-link-uh6120c": {
    iso: { pos: [10.8, 7.2, 11.2], target: [-1.1, -0.1, -0.9] },
    hdmi: { pos: [3.2, 1.4, 7.6], target: [1.4, 0, 2.15] },
    pd: { pos: [-3.8, 1.5, 7.4], target: [-3.3, 0, 2.15] },
    usbc: { pos: [-1.2, 1.5, 7.4], target: [-1.1, 0, 2.15] },
    usba: { pos: [0.5, 2.1, -9.2], target: [-0.2, 0, -2.15] },
    eth: { pos: [12.4, 2.2, 3.6], target: [5.6, 0, 0] },
    top: { pos: [-0.8, 14.5, 2.2], target: [-0.8, 0, -0.6] },
  },
  "soporte-aluminio": {
    iso: { pos: [11.5, 7.8, 12.2], target: [0, 1.8, 0] },
    side: { pos: [15.5, 3.2, 0.2], target: [0, 2.0, 0] },
    under: { pos: [3.5, 2.4, 13.8], target: [0, 1.3, 0] },
    top: { pos: [0.2, 16.5, 4.2], target: [0, 1.8, 0] },
  },
  "cable-hdmi": {
    iso: { pos: [0.4, 9.8, 15.8], target: [0, 0.2, 1.4] },
    macro: { pos: [0.2, 3.6, 12.2], target: [0, 0.35, 4.4] },
    pins: { pos: [2.4, 1.8, 11.4], target: [0, 0.35, 5.4] },
    top: { pos: [0, 17.5, 2.5], target: [0, 0, 1.2] },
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

function createRoundedRectPath(width: number, height: number, radius: number): THREE.Path {
  const p = new THREE.Path();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  p.moveTo(x + r, y);
  p.lineTo(x + width - r, y);
  p.quadraticCurveTo(x + width, y, x + width, y + r);
  p.lineTo(x + width, y + height - r);
  p.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  p.lineTo(x + r, y + height);
  p.quadraticCurveTo(x, y + height, x, y + height - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}

function createBrushedMetalTexture(baseHex = "#8a9199"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = baseHex;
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

function createBraidTextures(repeatU = 28): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 128;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const c = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const b = bumpCanvas.getContext("2d")!;

  c.fillStyle = "#191c20";
  c.fillRect(0, 0, size, size);
  b.fillStyle = "#3c3c3c";
  b.fillRect(0, 0, size, size);

  const step = 16;
  for (let x = -size; x < size * 2; x += step) {
    c.strokeStyle = "#34383f";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + size, size);
    c.stroke();

    b.strokeStyle = "#d8d8d8";
    b.lineWidth = 6;
    b.beginPath();
    b.moveTo(x, 0);
    b.lineTo(x + size, size);
    b.stroke();

    c.strokeStyle = "#25292f";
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
  map.repeat.set(repeatU, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(repeatU, 3);

  return { map, bump };
}

function createLogoTexture(text: string, small = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 160);

  ctx.fillStyle = "rgba(22, 26, 30, 0.72)";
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

function createBottomSpecTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 220;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 220);
  ctx.fillStyle = "rgba(20, 24, 28, 0.52)";
  ctx.textAlign = "center";
  ctx.font = '600 26px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText("TP-Link  UH6120C", 256, 60);
  ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText("USB-C 6-in-1 Hub  ·  Input: 100W PD", 256, 108);
  ctx.fillText("HDMI 4K 60Hz  ·  Ethernet 1Gbps  ·  5Gbps USB", 256, 144);
  ctx.font = '700 22px -apple-system, sans-serif';
  ctx.fillText("CE   FC   RoHS", 256, 188);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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

  const brushedTex = createBrushedMetalTexture("#8a9199");
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0x737b83,
    metalness: 0.84,
    roughness: 0.28,
    roughnessMap: brushedTex,
    bumpMap: brushedTex,
    bumpScale: 0.008,
  });
  const matteBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, metalness: 0.08, roughness: 0.56 });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: 0x090b0d, metalness: 0.2, roughness: 0.75 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd6dbe0, metalness: 0.94, roughness: 0.16 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b24c, metalness: 0.95, roughness: 0.2 });
  const usbBlueMat = new THREE.MeshStandardMaterial({ color: 0x1565c0, metalness: 0.1, roughness: 0.35 });

  // Chasis de aluminio CNC (94,6 × 43 × 14,3 mm)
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

  // Tapa frontal oscura
  const frontCapShape = createRoundedRectShape(3.96, 1.14, 0.26);
  const frontCapGeo = new THREE.ExtrudeGeometry(frontCapShape, { depth: 0.08, bevelEnabled: false, curveSegments: 16 });
  frontCapGeo.rotateY(Math.PI / 2);
  frontCapGeo.translate(-5.92, 0, 0);
  root.add(new THREE.Mesh(frontCapGeo, matteBlackMat));

  // Logo superior grabado láser
  const topLogoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 1.08),
    new THREE.MeshBasicMaterial({ map: createLogoTexture("tp-link"), transparent: true, depthWrite: false }),
  );
  topLogoPlane.rotation.x = -Math.PI / 2;
  topLogoPlane.position.set(-1.1, 0.782, 0);
  root.add(topLogoPlane);

  // Serigrafía inferior (visible al girar por debajo)
  const bottomPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 2.2),
    new THREE.MeshBasicMaterial({ map: createBottomSpecTexture(), transparent: true, depthWrite: false }),
  );
  bottomPlate.rotation.x = Math.PI / 2;
  bottomPlate.position.set(-1.1, -0.782, 0);
  root.add(bottomPlate);

  // Bloque trasero negro mate Ethernet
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

  // Puerto Ethernet RJ45 real + 8 pines dorados
  const rjGroup = new THREE.Group();
  rjGroup.position.set(5.9, 0, 0);
  rjGroup.rotation.y = Math.PI / 2;
  rjGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.04, 0.08), chromeMat));
  const rjCavity = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.84, 0.14), darkRecessMat);
  rjCavity.position.z = 0.02;
  rjGroup.add(rjCavity);
  const rjNotch = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.14), darkRecessMat);
  rjNotch.position.set(0, 0.44, 0.02);
  rjGroup.add(rjNotch);
  for (let i = 0; i < 8; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.05), goldMat);
    pin.position.set(-0.42 + i * 0.12, -0.24, 0.06);
    rjGroup.add(pin);
  }
  root.add(rjGroup);

  // Lado +Z: USB-C PD 100W, USB-C 5 Gbps y HDMI 4K 60Hz
  const addUsbCPort = (x: number, label: string) => {
    const g = new THREE.Group();
    g.position.set(x, 0, 2.21);
    const bezel = new THREE.Mesh(
      new THREE.ExtrudeGeometry(createRoundedRectShape(0.86, 0.31, 0.15), { depth: 0.06, bevelEnabled: false, curveSegments: 14 }),
      chromeMat,
    );
    bezel.position.z = -0.02;
    g.add(bezel);
    const cavity = new THREE.Mesh(
      new THREE.ExtrudeGeometry(createRoundedRectShape(0.74, 0.21, 0.1), { depth: 0.07, bevelEnabled: false, curveSegments: 14 }),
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

  // Puerto HDMI trapezoidal
  const hdmiGroup = new THREE.Group();
  hdmiGroup.position.set(1.4, 0, 2.21);
  const hdmiShape = new THREE.Shape();
  hdmiShape.moveTo(-0.76, 0.24);
  hdmiShape.lineTo(0.76, 0.24);
  hdmiShape.lineTo(0.76, -0.06);
  hdmiShape.lineTo(0.58, -0.24);
  hdmiShape.lineTo(-0.58, -0.24);
  hdmiShape.lineTo(-0.76, -0.06);
  hdmiShape.closePath();
  const hdmiBezel = new THREE.Mesh(new THREE.ExtrudeGeometry(hdmiShape, { depth: 0.06, bevelEnabled: false }), chromeMat);
  hdmiBezel.position.z = -0.02;
  hdmiGroup.add(hdmiBezel);
  const hdmiInner = new THREE.Mesh(new THREE.ExtrudeGeometry(hdmiShape, { depth: 0.07, bevelEnabled: false }), darkRecessMat);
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

  // Lado -Z: 2× USB-A 3.0 con lengüeta azul
  const addUsbAPort = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, -2.21);
    g.rotation.y = Math.PI;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.62, 0.08), chromeMat));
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

  // Cable trenzado 18 cm + conector USB-C macho
  const boot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.72), matteBlackMat);
  boot.position.set(-6.18, 0, -0.68);
  boot.castShadow = true;
  root.add(boot);

  const dockSlot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.92), darkRecessMat);
  dockSlot.position.set(-5.91, 0, 0.74);
  root.add(dockSlot);

  const braid = createBraidTextures(28);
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
  const cableMesh = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 64, 0.21, 16, false), cableMat);
  cableMesh.castShadow = true;
  root.add(cableMesh);

  const plugEnd = cableCurve.getPoint(1);
  const plugTangent = cableCurve.getTangent(1).normalize();
  const plugGroup = new THREE.Group();
  plugGroup.position.copy(plugEnd);
  plugGroup.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), plugTangent);

  const plugCollar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.72), matteBlackMat);
  plugCollar.position.x = 0.18;
  plugCollar.castShadow = true;
  plugGroup.add(plugCollar);

  const plugShellGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.84, 0.56, 0.18), {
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

  const tipGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.68, 0.24, 0.11), { depth: 0.66, bevelEnabled: false, curveSegments: 14 });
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

function buildStandAssembly(): THREE.Group {
  const root = new THREE.Group();

  const brushedTex = createBrushedMetalTexture("#d8dde2");
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd2d7dc,
    metalness: 0.86,
    roughness: 0.24,
    roughnessMap: brushedTex,
    bumpMap: brushedTex,
    bumpScale: 0.005,
  });

  const siliconeMat = new THREE.MeshStandardMaterial({
    color: 0xa8adb2,
    metalness: 0.04,
    roughness: 0.86,
  });

  // 1. Base rectangular abierta (hueco central para dejar espacio libre al hub y cables)
  const baseOuter = createRoundedRectShape(8.6, 8.2, 0.55);
  baseOuter.holes.push(createRoundedRectPath(6.6, 6.2, 0.38));
  const baseGeo = new THREE.ExtrudeGeometry(baseOuter, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 18,
  });
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, silverMat);
  baseMesh.position.y = 0.28;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);

  // 4 patitas antideslizantes de silicona bajo la base
  for (const [x, z] of [
    [-3.4, -3.3],
    [3.4, -3.3],
    [-3.4, 3.3],
    [3.4, 3.3],
  ] as const) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), siliconeMat);
    pad.position.set(x, -0.06, z);
    root.add(pad);
  }

  // 2. Perfil lateral CNC de cada brazo (columna trasera inclinada + brazo superior inclinado + gancho curvo delantero)
  const buildSideArm = (xPos: number) => {
    const profile = new THREE.Shape();
    // Parte trasera inferior -> sube inclinado -> baja hacia gancho frontal -> vuelve paralelo
    profile.moveTo(-4.0, 0.1);
    profile.lineTo(-3.15, 5.15);
    profile.quadraticCurveTo(-3.08, 5.45, -2.78, 5.36);
    profile.lineTo(3.45, 2.95);
    profile.quadraticCurveTo(3.85, 2.8, 4.18, 3.25);
    profile.lineTo(4.42, 3.6);
    profile.quadraticCurveTo(4.52, 3.72, 4.35, 3.84);
    profile.lineTo(4.06, 3.98);
    profile.quadraticCurveTo(3.92, 4.02, 3.82, 3.86);
    profile.lineTo(3.6, 3.55);
    profile.quadraticCurveTo(3.48, 3.38, 3.24, 3.47);
    profile.lineTo(-2.6, 5.74);
    profile.quadraticCurveTo(-3.26, 5.95, -3.45, 5.32);
    profile.lineTo(-4.35, 0.25);
    profile.quadraticCurveTo(-4.4, 0.0, -4.15, 0.0);
    profile.lineTo(-4.0, 0.1);

    const geo = new THREE.ExtrudeGeometry(profile, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 16,
    });
    // rotateY(-PI/2) mapea el eje 2D X (+adelante, -atrás) directamente al eje 3D +Z
    geo.rotateY(-Math.PI / 2);
    geo.translate(xPos + 0.36, 0, 0);
    const arm = new THREE.Mesh(geo, silverMat);
    arm.castShadow = true;
    arm.receiveShadow = true;
    root.add(arm);

    // Almohadilla superior de silicona antideslizante apoyada al ras del brazo (-2.6, 5.79) -> (3.24, 3.52)
    const dx = 3.24 - -2.6;
    const dy = 3.52 - 5.79;
    const padLength = Math.hypot(dx, dy) - 0.55;
    const slope = Math.atan2(dy, dx);
    const pad = new THREE.Mesh(
      new THREE.ExtrudeGeometry(createRoundedRectShape(0.56, padLength, 0.22), {
        depth: 0.08,
        bevelEnabled: false,
        curveSegments: 12,
      }),
      siliconeMat,
    );
    pad.rotation.x = Math.PI / 2;
    const padWrap = new THREE.Group();
    padWrap.position.set(xPos, (5.79 + 3.52) / 2 + 0.06, (-2.6 + 3.24) / 2);
    padWrap.rotation.x = -slope;
    padWrap.add(pad);
    root.add(padWrap);

    // Pequeña almohadilla interior en el gancho delantero
    const hookPad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.09), siliconeMat);
    hookPad.position.set(xPos, 3.58, 3.74);
    hookPad.rotation.x = -0.65;
    root.add(hookPad);
  };

  // Orientar el perfil (en Z = adelante/atrás)
  const armsGroup = new THREE.Group();
  root.add(armsGroup);

  // Construimos ambos brazos simétricos en X = -3.65 y X = +3.65
  buildSideArm(-3.65);
  buildSideArm(3.65);

  // 3. Barra transversal trasera de rigidez estructural entre ambas columnas
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 0.28), silverMat);
  bridge.position.set(0, 2.7, -3.55);
  bridge.rotation.x = 0.16;
  bridge.castShadow = true;
  root.add(bridge);

  root.position.y = -0.6;
  return root;
}

function buildCableAssembly(): THREE.Group {
  const root = new THREE.Group();

  const brushedTex = createBrushedMetalTexture("#7f878f");
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0x6d757d,
    metalness: 0.85,
    roughness: 0.26,
    roughnessMap: brushedTex,
    bumpMap: brushedTex,
    bumpScale: 0.006,
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x45494e, metalness: 0.08, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdab44b, metalness: 0.96, roughness: 0.16 });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: 0x0a0c0e, metalness: 0.2, roughness: 0.8 });

  const braid = createBraidTextures(72);
  const cableMat = new THREE.MeshStandardMaterial({
    map: braid.map,
    bumpMap: braid.bump,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.06,
  });

  // 1. Espiral realista de 4.5 vueltas (entra por la izquierda -X y sale tangencial por la derecha +X sin cruzar el centro)
  const pts: THREE.Vector3[] = [];
  pts.push(new THREE.Vector3(-1.8, 0.34, 3.1));
  pts.push(new THREE.Vector3(-3.35, 0.3, 2.15));
  pts.push(new THREE.Vector3(-4.22, 0.28, 0.4));

  const turns = 4.5;
  const totalSteps = 144;
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const angle = Math.PI + t * Math.PI * 2 * turns;
    // Espiral que se mete hacia adentro y vuelve hacia afuera al final para salir limpia por +X
    const inset = Math.sin(t * Math.PI) * 1.15;
    const rx = 4.25 - inset;
    const rz = 3.55 - inset * 0.85;
    const y = 0.24 + Math.sin(t * Math.PI) * 0.42;
    pts.push(new THREE.Vector3(Math.cos(angle) * rx, y, Math.sin(angle) * rz - 0.55));
  }

  // Salida tangencial por la derecha (+X) hacia el conector derecho
  pts.push(new THREE.Vector3(4.18, 0.28, 0.55));
  pts.push(new THREE.Vector3(3.3, 0.3, 2.2));
  pts.push(new THREE.Vector3(1.8, 0.34, 3.1));

  const coilCurve = new THREE.CatmullRomCurve3(pts);
  const coilGeo = new THREE.TubeGeometry(coilCurve, 280, 0.21, 14, false);
  const coilMesh = new THREE.Mesh(coilGeo, cableMat);
  coilMesh.castShadow = true;
  coilMesh.receiveShadow = true;
  root.add(coilMesh);

  // 2. Conectores HDMI macho reales chapados en oro (par frontal izquierdo y derecho)
  const buildHdmiPlug = (x: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.34, 3.1);
    g.rotation.y = rotY;

    // Alivio de tensión cónico gris mate
    const strain = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72, 16), bootMat);
    strain.rotation.x = Math.PI / 2;
    strain.position.z = 0.3;
    strain.castShadow = true;
    g.add(strain);

    // Carcasa de aluminio gris espacial con biseles suaves
    const shellGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.48, 0.72, 0.14), {
      depth: 2.05,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 14,
    });
    shellGeo.translate(0, 0, 0.62);
    const shell = new THREE.Mesh(shellGeo, aluminumMat);
    shell.castShadow = true;
    shell.receiveShadow = true;
    g.add(shell);

    // Punta metálica HDMI chapada en ORO con forma trapezoidal real
    const hdmiShape = new THREE.Shape();
    hdmiShape.moveTo(-0.56, 0.19);
    hdmiShape.lineTo(0.56, 0.19);
    hdmiShape.lineTo(0.56, -0.05);
    hdmiShape.lineTo(0.41, -0.19);
    hdmiShape.lineTo(-0.41, -0.19);
    hdmiShape.lineTo(-0.56, -0.05);
    hdmiShape.closePath();

    const tipGeo = new THREE.ExtrudeGeometry(hdmiShape, {
      depth: 0.88,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    tipGeo.translate(0, 0, 2.72);
    const tip = new THREE.Mesh(tipGeo, goldMat);
    tip.castShadow = true;
    g.add(tip);

    // 2 muescas rectangulares de retención en la cara superior de la punta HDMI
    for (const nx of [-0.24, 0.24]) {
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.12), darkRecessMat);
      notch.position.set(nx, 0.2, 3.08);
      g.add(notch);
    }

    // Cavidad oscura interior + lengüeta y micro-contactos dorados en la boca HDMI
    const cavity = new THREE.Mesh(new THREE.ExtrudeGeometry(hdmiShape, { depth: 0.08, bevelEnabled: false }), darkRecessMat);
    cavity.scale.set(0.84, 0.76, 1);
    cavity.position.z = 3.55;
    g.add(cavity);

    const wafer = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.08), bootMat);
    wafer.position.set(0, 0.01, 3.57);
    g.add(wafer);

    for (let i = 0; i < 9; i++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.02, 0.04), goldMat);
      pin.position.set(-0.32 + i * 0.08, 0.04, 3.59);
      g.add(pin);
    }

    root.add(g);
  };

  buildHdmiPlug(-1.8, 0.32);
  buildHdmiPlug(1.8, -0.32);

  root.position.y = -0.35;
  return root;
}

export default function Product3DCanvas({
  productId,
  cameraTarget,
  autoRotate,
}: {
  productId: ShowcaseProductId;
  cameraTarget: CameraTargetId;
  autoRotate: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const poses = POSES_BY_PRODUCT[productId];
  const initialPose = poses.iso!;

  const targetGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; animating: boolean }>({
    pos: new THREE.Vector3(...initialPose.pos),
    target: new THREE.Vector3(...initialPose.target),
    animating: false,
  });
  const autoRotateRef = useRef(autoRotate);
  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    requestRenderRef.current();
  }, [autoRotate]);

  useEffect(() => {
    const pose = POSES_BY_PRODUCT[productId][cameraTarget] ?? POSES_BY_PRODUCT[productId].iso!;
    targetGoalRef.current = {
      pos: new THREE.Vector3(...pose.pos),
      target: new THREE.Vector3(...pose.target),
      animating: true,
    };
    requestRenderRef.current();
  }, [productId, cameraTarget]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startPose = POSES_BY_PRODUCT[productId].iso!;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeae6df);

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 340;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(...startPose.pos);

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
    keyLight.position.set(8, 14, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 34;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd9edf4, 0.78);
    rimLight.position.set(-10, 7, -9);
    scene.add(rimLight);

    scene.add(new THREE.AmbientLight(0xffffff, 0.36));

    const floorY = productId === "soporte-aluminio" ? -0.7 : productId === "cable-hdmi" ? -0.38 : -0.78;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 44),
      new THREE.ShadowMaterial({ opacity: 0.16 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = floorY;
    floor.receiveShadow = true;
    scene.add(floor);

    const model =
      productId === "soporte-aluminio"
        ? buildStandAssembly()
        : productId === "cable-hdmi"
          ? buildCableAssembly()
          : buildHubAssembly();
    scene.add(model);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 5.5;
    controls.maxDistance = 24;
    controls.maxPolarAngle = productId === "tp-link-uh6120c" ? Math.PI * 0.85 : Math.PI * 0.49;
    controls.target.set(...startPose.target);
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
  }, [productId]);

  return <div ref={hostRef} style={{ width: "100%", height: "100%" }} />;
}
