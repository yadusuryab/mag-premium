"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

// Position by distance from the centre. x and y are fractions of the stage width.
const SLOTS = [
  { x: 0, y: 0, scale: 1.04, rotate: -8, opacity: 1, blur: 0 },
  { x: 0.33, y: -0.03, scale: 0.52, rotate: 0, opacity: 0.85, blur: 0 },
  { x: 0.48, y: -0.05, scale: 0.36, rotate: 4, opacity: 0.4, blur: 2 },
  { x: 0.64, y: -0.06, scale: 0.26, rotate: 6, opacity: 0, blur: 4 },
];

const vertexShader = `
  uniform float uBend;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += sin(uv.x * 3.14159) * uBend; // the shoe flexes while it travels
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// Output is blended with "multiply", so white means invisible
const fragmentShader = `
  uniform sampler2D uMap;
  uniform float uImageAspect, uOpacity, uBlur, uSplit;
  varying vec2 vUv;
  vec3 ink(vec2 uv) {
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(1.0);
    vec4 t = texture2D(uMap, uv, uBlur);
    return mix(vec3(1.0), t.rgb, t.a);
  }
  void main() {
    // same as object-fit: contain inside a 4:3 box
    float r = uImageAspect / (4.0 / 3.0);
    vec2 uv = (vUv - 0.5) * vec2(max(1.0 / r, 1.0), max(r, 1.0)) + 0.5;
    vec2 s = vec2(uSplit, 0.0);
    vec3 c = vec3(ink(uv + s).r, ink(uv).g, ink(uv - s).b);
    gl_FragColor = vec4(mix(vec3(1.0), c, uOpacity), 1.0);
  }
`;

type Props = {
  images: string[];
  active: number;
  revealed: boolean;
  onSelect: (index: number) => void;
  onFail: () => void;
};

export default function ShoeStage(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const key = props.images.join("|");

  useEffect(() => {
    const host = hostRef.current!;
    const images = latest.current.images;
    const n = images.length;
    if (!n) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      latest.current.onFail();
      return;
    }
    renderer.setClearColor(0xffffff, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const canvas = renderer.domElement;
    canvas.style.cssText = "width:100%;height:100%;mix-blend-mode:multiply";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
    const geometry = new THREE.PlaneGeometry(1, 0.75, 32, 1);
    const loader = new THREE.TextureLoader();

    const meshes = images.map((url, i) => {
      const material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uMap: { value: null },
          uImageAspect: { value: 4 / 3 },
          uOpacity: { value: 0 },
          uBlur: { value: 0 },
          uSplit: { value: 0 },
          uBend: { value: 0 },
        },
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.DstColorFactor,
        blendDst: THREE.ZeroFactor,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.index = i;
      mesh.visible = false;
      scene.add(mesh);
      loader.load(
        url,
        (texture) => {
          material.uniforms.uMap.value = texture;
          material.uniforms.uImageAspect.value = texture.image.width / texture.image.height;
          mesh.userData.loaded = true;
        },
        undefined,
        () => latest.current.onFail()
      );
      return mesh;
    });

    let width = 1;
    let height = 1;
    let distance = 1;
    const resize = new ResizeObserver(() => {
      width = host.clientWidth || 1;
      height = host.clientHeight || 1;
      renderer.setSize(width, height, false);
      // One world unit equals one CSS pixel at z = 0
      distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(15));
      camera.aspect = width / height;
      camera.position.z = distance;
      camera.updateProjectionMatrix();
    });
    resize.observe(host);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wrap = (v: number) => ((((v + n / 2) % n) + n) % n) - n / 2;
    const tilt = new THREE.Vector2();
    let pos = latest.current.active;
    let velocity = 0;
    let reveal = 0;
    let drag: { x: number; pos: number; moved: number } | null = null;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const before = pos;
      if (!drag) {
        const delta = wrap(latest.current.active - pos);
        pos += delta * (reduced ? 1 : 1 - Math.exp(-7 * dt));
      }
      velocity += ((pos - before) / Math.max(dt, 0.001) - velocity) * 0.15;
      const v = reduced ? 0 : THREE.MathUtils.clamp(velocity, -6, 6);
      const target = latest.current.revealed ? 1 : 0;
      reveal += (target - reveal) * (reduced ? 1 : 1 - Math.exp(-4 * dt));

      const shoeWidth = Math.min(width * 0.56, 544);
      meshes.forEach((mesh, i) => {
        const offset = wrap(i - pos);
        const d = Math.min(Math.abs(offset), 3);
        const a = SLOTS[Math.floor(d)];
        const b = SLOTS[Math.ceil(d)];
        const mix = (k: keyof typeof a) => THREE.MathUtils.lerp(a[k], b[k], d % 1);
        const side = Math.sign(offset);
        const centre = Math.max(0, 1 - d);
        const float = reduced ? 0 : Math.sin(now / 640) * 6 * centre;
        const z = -d * shoeWidth * 0.2;
        const fit = (distance - z) / distance; // keep on-screen size despite depth
        const u = (mesh.material as THREE.ShaderMaterial).uniforms;

        mesh.position.set(side * mix("x") * width * reveal * fit, (-mix("y") * width + float) * fit, z);
        mesh.scale.setScalar(shoeWidth * mix("scale") * (0.6 + 0.4 * reveal) * fit);
        mesh.rotation.set(
          -tilt.y * 0.18 * centre,
          -offset * 0.45 * reveal + tilt.x * 0.4 * centre,
          // negative is clockwise, as in CSS rotate(8deg)
          THREE.MathUtils.degToRad(-(side ? side * mix("rotate") : mix("rotate")))
        );
        mesh.renderOrder = -d;
        mesh.visible = Boolean(mesh.userData.loaded) && d < 3;
        u.uOpacity.value = mix("opacity") * reveal;
        u.uBlur.value = mix("blur");
        u.uBend.value = Math.abs(v) * 0.04; // local units, scaled with the mesh
        u.uSplit.value = v * 0.003;
      });
      renderer.render(scene, camera);
    };

    // Only animate while on screen
    const visibility = new IntersectionObserver(([entry]) => {
      last = performance.now();
      renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
    });
    visibility.observe(host);

    const raycaster = new THREE.Raycaster();
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, pos, moved: 0 };
      host.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      if (e.pointerType === "mouse" && !reduced) {
        tilt.set((e.clientX - box.left) / box.width - 0.5, 0.5 - (e.clientY - box.top) / box.height);
      }
      if (!drag) return;
      const dx = e.clientX - drag.x;
      drag.moved = Math.max(drag.moved, Math.abs(dx));
      pos = drag.pos - dx / (width * 0.33);
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      const { moved, pos: start } = drag;
      drag = null;
      let next = Math.round(pos);
      // a short flick still advances one pair
      if (moved > 40 && next === Math.round(start)) next += Math.sign(pos - start);
      if (moved < 6 && e.type === "pointerup") {
        const box = host.getBoundingClientRect();
        raycaster.setFromCamera(
          new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2),
          camera
        );
        const hit = raycaster
          .intersectObjects(meshes.filter((m) => m.visible))
          .sort((p, q) => q.object.renderOrder - p.object.renderOrder)[0];
        if (hit) next = hit.object.userData.index;
      }
      latest.current.onSelect(((next % n) + n) % n);
    };
    const leave = () => tilt.set(0, 0);

    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);
    host.addEventListener("pointerleave", leave);

    return () => {
      renderer.setAnimationLoop(null);
      resize.disconnect();
      visibility.disconnect();
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      host.removeEventListener("pointerleave", leave);
      meshes.forEach((mesh) => {
        const material = mesh.material as THREE.ShaderMaterial;
        material.uniforms.uMap.value?.dispose();
        material.dispose();
      });
      geometry.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [key]);

  return <div ref={hostRef} className="absolute inset-0" />;
}