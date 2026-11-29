import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Sample } from '../sim/flight.ts';
import type { SceneProp } from '../sim/sceneLayout.ts';

/**
 * The world around a trick: dusk sky with a sun, a distant ridge line, scattered trees and rocks, and the
 * fisheye lens used by the FPV view. The horizon is deliberately bright against a dark ground so it reads
 * at a glance through flips and rolls, the way it does through real goggles.
 */

export const HAZE = '#4d666d';
export const SUN_DIR = new THREE.Vector3(0.55, 0.13, -0.82).normalize();

/** Gradient sky dome that follows the camera, so it is always "infinitely" far away. */
export function Sky() {
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uSun: { value: SUN_DIR },
          uHaze: { value: new THREE.Color(HAZE) },
          uGlow: { value: new THREE.Color('#d9925c') },
          uMid: { value: new THREE.Color('#2b5d72') },
          uTop: { value: new THREE.Color('#0a2230') },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uSun, uHaze, uGlow, uMid, uTop;
          varying vec3 vDir;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
          }
          float fbm(vec2 p) {
            float v = 0.0, a = 0.5;
            for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
            return v;
          }
          void main() {
            vec3 d = normalize(vDir);
            float y = d.y;
            vec3 c = uHaze;
            c = mix(c, uGlow, smoothstep(0.0, 0.06, y));
            c = mix(c, uMid, smoothstep(0.05, 0.32, y));
            c = mix(c, uTop, smoothstep(0.3, 1.0, y));
            // warmer glow toward the sun, plus the sun itself
            float s = max(dot(d, uSun), 0.0);
            c += vec3(1.0, 0.55, 0.25) * pow(s, 6.0) * 0.35 * smoothstep(-0.05, 0.2, y + 0.1);
            c += vec3(1.0, 0.85, 0.6) * smoothstep(0.9985, 0.9993, s) * 2.0;
            c += vec3(1.0, 0.7, 0.4) * pow(s, 300.0) * 0.8;
            // a layer of broken cloud overhead: something to keep your bearings on when the nose is up
            if (y > 0.0) {
              vec2 uv = d.xz / (y + 0.12) * 1.6;
              float n = fbm(uv);
              float m = smoothstep(0.5, 0.78, n) * smoothstep(0.0, 0.18, y);
              vec3 lit = mix(vec3(0.33, 0.42, 0.48), vec3(1.0, 0.72, 0.5), pow(s, 2.0));
              vec3 cloud = mix(lit, lit * 0.55, smoothstep(0.6, 0.9, n));
              c = mix(c, cloud, m * 0.85);
            }
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera }) => ref.current?.position.copy(camera.position));
  return (
    <mesh ref={ref} material={material} renderOrder={-2} frustumCulled={false}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  );
}

/** Seeded random numbers, so the scenery is the same every time a trick opens. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A ring of low hills on the horizon. Follows the camera sideways so you never reach it. */
export function Ridge() {
  const ref = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const n = 220;
    const R = 620;
    const rand = rng(11);
    const phases = [0, 0, 0, 0].map(() => rand() * Math.PI * 2);
    const pos: number[] = [];
    const col: number[] = [];
    const near = new THREE.Color('#1a3438');
    const far = new THREE.Color('#2f4b52');
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const h =
        18 +
        16 * Math.sin(a * 3 + phases[0]) +
        9 * Math.sin(a * 7 + phases[1]) +
        5 * Math.sin(a * 17 + phases[2]) +
        2.5 * Math.sin(a * 41 + phases[3]);
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R;
      pos.push(x, -5, z, x, Math.max(4, h), z);
      col.push(far.r, far.g, far.b, near.r, near.g, near.b);
    }
    const idx: number[] = [];
    for (let i = 0; i < n; i++) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ camera }) => ref.current?.position.set(camera.position.x, 0, camera.position.z));
  return (
    <mesh ref={ref} geometry={geometry} renderOrder={-1} frustumCulled={false}>
      <meshBasicMaterial vertexColors fog={false} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function propRadius(p: SceneProp) {
  switch (p.kind) {
    case 'gate':
      return p.width / 2;
    case 'tower':
      return p.size * 0.75;
    case 'building':
      return Math.hypot(p.width, p.depth) / 2;
    case 'tree':
      return 2.5;
    case 'box':
      return Math.hypot(p.sx, p.sz) / 2;
  }
}

/**
 * Trees and rocks scattered around the trick so speed and height are readable from the cockpit. Nothing
 * is placed within reach of the flight path, inside a scene prop, or between the path and the chase
 * camera (which sits +14 m right / +8 m back of the quad).
 */
export function Scatter({ samples, props }: { samples: Sample[]; props: SceneProp[] }) {
  const { trees, rocks } = useMemo(() => {
    const pts = samples.filter((_, i) => i % 5 === 0).map((s) => [s.pos[0], s.pos[2]] as const);
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of pts) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const R = Math.max(maxX - minX, maxZ - minZ) / 2 + 110;
    const rand = rng(Math.round(samples.length * 7 + cx * 13 + cz * 3));
    const clear = (x: number, z: number) => {
      for (const [px, pz] of pts) {
        const dx = x - px;
        const dz = z - pz;
        if (dx * dx + dz * dz < 9 * 9) return false;
        // segment from the quad to the chase camera
        const t = Math.max(0, Math.min(1, (dx * 14 + dz * 8) / (14 * 14 + 8 * 8)));
        if (Math.hypot(dx - 14 * t, dz - 8 * t) < 4.5) return false;
      }
      for (const p of props) if (Math.hypot(x - p.x, z - p.z) < propRadius(p) + 3) return false;
      return true;
    };
    const trees: { x: number; z: number; h: number; r: number; tint: number }[] = [];
    const rocks: { x: number; z: number; s: number; rot: number }[] = [];
    for (let n = 0; n < 3000 && (trees.length < 170 || rocks.length < 60); n++) {
      const a = rand() * Math.PI * 2;
      // denser near the action, sparser far out
      const d = 10 + Math.sqrt(rand()) * R;
      const x = cx + Math.cos(a) * d;
      const z = cz + Math.sin(a) * d;
      const isRock = rand() < 0.22;
      if (!clear(x, z)) continue;
      if (isRock && rocks.length < 60) rocks.push({ x, z, s: 0.4 + rand() * 1.1, rot: rand() * Math.PI });
      else if (!isRock && trees.length < 170) trees.push({ x, z, h: 5 + rand() * 9, r: 1.3 + rand() * 1.4, tint: rand() });
    }
    return { trees, rocks };
  }, [samples, props]);

  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const stones = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    const greens = ['#1d5a4c', '#24664f', '#2c5f3f', '#1a4c48'].map((x) => new THREE.Color(x));
    trees.forEach((t, i) => {
      const trunkH = t.h * 0.28;
      trunks.current?.setMatrixAt(i, m.compose(v.set(t.x, 0, t.z), q.identity(), s.set(0.22, trunkH, 0.22)));
      crowns.current?.setMatrixAt(i, m.compose(v.set(t.x, trunkH * 0.8, t.z), q.identity(), s.set(t.r, t.h - trunkH * 0.8, t.r)));
      c.copy(greens[Math.floor(t.tint * greens.length)]).multiplyScalar(0.85 + t.tint * 0.3);
      crowns.current?.setColorAt(i, c);
    });
    rocks.forEach((r, i) => {
      q.setFromAxisAngle(v.set(0, 1, 0), r.rot);
      stones.current?.setMatrixAt(i, m.compose(v.set(r.x, r.s * 0.25, r.z), q, s.set(r.s * 1.3, r.s * 0.7, r.s)));
    });
    for (const mesh of [trunks.current, crowns.current, stones.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [trees, rocks]);

  return (
    <group>
      <instancedMesh key={`t${trees.length}`} ref={trunks} args={[undefined, undefined, trees.length]}>
        <cylinderGeometry args={[0.7, 1, 1, 6]} onUpdate={(g) => g.translate(0, 0.5, 0)} />
        <meshStandardMaterial color="#3b3329" roughness={1} />
      </instancedMesh>
      <instancedMesh key={`c${trees.length}`} ref={crowns} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[1, 1, 7]} onUpdate={(g) => g.translate(0, 0.5, 0)} />
        <meshStandardMaterial roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh key={`r${rocks.length}`} ref={stones} args={[undefined, undefined, rocks.length]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#56626a" roughness={1} flatShading />
      </instancedMesh>
    </group>
  );
}

/** Vertical field of view the scene is rendered at before the fisheye remap. */
export const FPV_RENDER_FOV = 112;

/**
 * Renders the scene through a wide FPV lens: an equidistant fisheye fitted so the corners land exactly on
 * the rendered frame (about 125° wide and 150° diagonal at 16:9, like a real FPV camera), with edge
 * colour fringing, vignette and a little sensor grain. Mounting this takes over rendering (priority 1);
 * unmounting hands it back to react-three-fiber.
 */
export function FisheyePass() {
  const { gl, size } = useThree();
  const target = useMemo(
    () => new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType, depthBuffer: true }),
    [],
  );
  const { quad, ortho, uniforms } = useMemo(() => {
    const uniforms = {
      tScene: { value: target.texture },
      uAspect: { value: 1 },
      uA: { value: 0.6 },
      uTv: { value: 1 },
      uTime: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene;
        uniform float uAspect, uA, uTv, uTime;
        varying vec2 vUv;
        vec2 src(vec2 p) {
          float r = max(length(p), 1e-5);
          vec2 s = p / r * tan(r * uA) / uTv;
          return s / vec2(uAspect, 1.0) * 0.5 + 0.5;
        }
        void main() {
          vec2 p = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
          float rn = length(p) / length(vec2(uAspect, 1.0));
          float ca = 0.0035 * rn * rn;
          vec3 c;
          c.r = texture2D(tScene, src(p * (1.0 - ca))).r;
          c.g = texture2D(tScene, src(p)).g;
          c.b = texture2D(tScene, src(p * (1.0 - 2.0 * ca))).b;
          c *= mix(1.0, 0.28, smoothstep(0.5, 1.02, rn));
          float n = fract(sin(dot(vUv * 913.7 + uTime, vec2(12.9898, 78.233))) * 43758.5453);
          c *= 1.0 + (n - 0.5) * 0.07;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    return { quad: scene, ortho: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), uniforms };
  }, [target]);

  useEffect(
    () => () => {
      target.dispose();
      quad.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    },
    [target, quad],
  );

  useFrame(({ scene, camera, clock }) => {
    const scale = Math.min(2.5, gl.getPixelRatio() * 1.6);
    const max = Math.min(gl.capabilities.maxTextureSize, 4096);
    const w = Math.max(1, Math.min(max, Math.round(size.width * scale)));
    const h = Math.max(1, Math.min(max, Math.round(size.height * scale)));
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    const aspect = size.width / Math.max(1, size.height);
    const tv = Math.tan(((FPV_RENDER_FOV / 2) * Math.PI) / 180);
    const rc = Math.hypot(aspect, 1);
    uniforms.uAspect.value = aspect;
    uniforms.uTv.value = tv;
    uniforms.uA.value = Math.atan(rc * tv) / rc;
    uniforms.uTime.value = clock.elapsedTime % 100;
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.render(quad, ortho);
  }, 1);

  return null;
}
