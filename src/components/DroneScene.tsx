import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Line2, LineSegments2, LineSegmentsGeometry } from 'three-stdlib';
import type { Quat, Sample, Vec3 } from '../sim/flight.ts';
import type { Trick } from '../data/tricks.ts';
import { sceneLayout, type SceneProp } from '../sim/sceneLayout.ts';
import { FisheyePass, FPV_RENDER_FOV, HAZE, Ridge, Scatter, Sky, SUN_DIR } from './world.tsx';
import { FpvOsd } from './FpvOsd.tsx';

export type CamMode = 'chase' | 'orbit' | 'fpv';

export interface Pose {
  pos: Vec3;
  q: Quat;
  throttle: number;
  /** velocity (m/s) and trick time (s), for the OSD */
  vel?: Vec3;
  t?: number;
}

export interface SceneFrame {
  ideal: Pose;
}

interface Props {
  samples: Sample[];
  progress: number; // index into samples drawn as "flown"
  frame: MutableRefObject<SceneFrame>;
  camMode: CamMode;
  scene: Trick['scene'];
  gateAt?: number | [number, number];
}

const DRONE_SCALE = 4;
const FPV_UPTILT = (28 * Math.PI) / 180;

function DroneModel({
  poseOf,
  ghost,
  color,
  hidden,
}: {
  poseOf: () => Pose | null;
  ghost?: boolean;
  color: string;
  hidden?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const props = useRef<THREE.Mesh[]>([]);
  useFrame((_, dt) => {
    const p = poseOf();
    const g = group.current;
    if (!g) return;
    g.visible = !!p && !hidden;
    if (!p || hidden) return;
    g.position.set(p.pos[0], p.pos[1], p.pos[2]);
    g.quaternion.set(p.q[0], p.q[1], p.q[2], p.q[3]);
    const spin = (20 + p.throttle * 120) * dt;
    props.current.forEach((m, i) => m && (m.rotation.y += i % 2 ? spin : -spin));
  });
  const opacity = ghost ? 0.35 : 1;
  const mat = (c: string) => (
    <meshStandardMaterial color={c} transparent={ghost} opacity={opacity} roughness={0.5} metalness={0.2} />
  );
  const arm = 0.11;
  const motors: Vec3[] = [
    [arm, 0, -arm],
    [-arm, 0, -arm],
    [arm, 0, arm],
    [-arm, 0, arm],
  ];
  return (
    <group ref={group} scale={DRONE_SCALE}>
      {/* body */}
      <mesh>
        <boxGeometry args={[0.07, 0.03, 0.16]} />
        {mat('#1c222d')}
      </mesh>
      {/* arms */}
      <mesh rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.32, 0.012, 0.02]} />
        {mat('#2a3242')}
      </mesh>
      <mesh rotation={[0, -Math.PI / 4, 0]}>
        <boxGeometry args={[0.32, 0.012, 0.02]} />
        {mat('#2a3242')}
      </mesh>
      {/* camera (front = -Z) */}
      <mesh position={[0, 0.012, -0.085]} rotation={[FPV_UPTILT, 0, 0]}>
        <boxGeometry args={[0.03, 0.03, 0.03]} />
        {mat(color)}
      </mesh>
      {/* top plate accent */}
      <mesh position={[0, 0.018, 0.02]}>
        <boxGeometry args={[0.05, 0.006, 0.08]} />
        {mat(color)}
      </mesh>
      {motors.map((m, i) => (
        <group key={i} position={m}>
          <mesh>
            <cylinderGeometry args={[0.014, 0.014, 0.022, 12]} />
            {mat('#555e6e')}
          </mesh>
          <mesh
            position={[0, 0.016, 0]}
            ref={(el) => {
              if (el) props.current[i] = el;
            }}
          >
            <cylinderGeometry args={[0.065, 0.065, 0.002, 24]} />
            <meshStandardMaterial
              color={i < 2 ? color : '#cfd8e3'}
              transparent
              opacity={ghost ? 0.15 : 0.35}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CameraRig({ mode, poseOf, center }: { mode: CamMode; poseOf: () => Pose; center: THREE.Vector3 }) {
  const { camera } = useThree();
  const tmp = useMemo(
    () => ({
      want: new THREE.Vector3(),
      look: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      tilt: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), FPV_UPTILT),
      shake: new THREE.Euler(),
      jitter: new THREE.Quaternion(),
      first: true,
    }),
    [],
  );
  const prevMode = useRef(mode);
  useFrame((_, dt) => {
    const p = poseOf();
    const cam = camera as THREE.PerspectiveCamera;
    if (prevMode.current !== mode) {
      tmp.first = true;
      prevMode.current = mode;
    }
    if (mode === 'fpv') {
      cam.position.set(p.pos[0], p.pos[1], p.pos[2]);
      // a little high-frequency frame buzz that grows with throttle, like a real camera on soft mounts
      const t = performance.now() / 1000;
      const a = 0.0012 + p.throttle * 0.004;
      tmp.shake.set(Math.sin(t * 71) * a + Math.sin(t * 113) * a * 0.5, Math.sin(t * 89) * a * 0.6, Math.sin(t * 97) * a * 0.8);
      tmp.q
        .set(p.q[0], p.q[1], p.q[2], p.q[3])
        .multiply(tmp.tilt)
        .multiply(tmp.jitter.setFromEuler(tmp.shake));
      cam.quaternion.copy(tmp.q);
      if (cam.fov !== FPV_RENDER_FOV || cam.near !== 0.05) {
        cam.fov = FPV_RENDER_FOV;
        cam.near = 0.05;
        cam.updateProjectionMatrix();
      }
      return;
    }
    if (cam.fov !== 55) {
      cam.fov = 55;
      cam.near = 0.1;
      cam.updateProjectionMatrix();
    }
    if (mode === 'chase') {
      // 3/4 rear view relative to the trick's entry heading. A fixed offset (instead of following the
      // drone's nose) keeps the camera from whipping around during flips and loops.
      tmp.want.set(p.pos[0] + 14, p.pos[1] + 4, p.pos[2] + 8);
      if (tmp.want.y < 1.5) tmp.want.y = 1.5;
      const k = tmp.first ? 1 : 1 - Math.exp(-dt * 3);
      cam.position.lerp(tmp.want, k);
      tmp.look.set(p.pos[0], p.pos[1], p.pos[2]);
      cam.lookAt(tmp.look);
      tmp.first = false;
    } else if (tmp.first) {
      cam.position.set(center.x + 28, center.y + 14, center.z + 22);
      cam.lookAt(center);
      tmp.first = false;
    }
  });
  return mode === 'orbit' ? <OrbitControls target={center} makeDefault /> : null;
}

function Props3D({ props }: { props: SceneProp[] }) {
  const wall = <meshStandardMaterial color="#2a4650" roughness={0.9} />;
  return (
    <group>
      {props.map((p, i) => {
        switch (p.kind) {
          case 'tower':
            return (
              <mesh key={i} position={[p.x, p.height / 2, p.z]}>
                <boxGeometry args={[p.size, p.height, p.size]} />
                {wall}
              </mesh>
            );
          case 'building':
            return (
              <group key={i}>
                <mesh position={[p.x, p.height / 2, p.z]}>
                  <boxGeometry args={[p.width, p.height, p.depth]} />
                  {wall}
                </mesh>
                {Array.from({ length: Math.floor(p.height / 3.5) }, (_, j) => (
                  <mesh key={j} position={[p.x, 2 + j * 3.5, p.z - p.depth / 2 - 0.12]}>
                    <planeGeometry args={[p.width - 2, 1.2]} />
                    <meshBasicMaterial color="#2b6170" side={THREE.DoubleSide} />
                  </mesh>
                ))}
              </group>
            );
          case 'tree':
            return (
              <group key={i} position={[p.x, 0, p.z]}>
                <mesh position={[0, 1.25, 0]}>
                  <cylinderGeometry args={[0.25, 0.35, 2.5, 10]} />
                  <meshStandardMaterial color="#3d3a33" />
                </mesh>
                <mesh position={[0, 2.5 + (p.height - 2.5) / 2, 0]}>
                  <coneGeometry args={[2.2, p.height - 2.5, 12]} />
                  <meshStandardMaterial color="#1f5b52" />
                </mesh>
              </group>
            );
          case 'box':
            return (
              <mesh key={i} position={[p.x, p.y0 + p.sy / 2, p.z]}>
                <boxGeometry args={[p.sx, p.sy, p.sz]} />
                {wall}
              </mesh>
            );
          case 'gate':
            return (
              <group key={i} position={[p.x, 0, p.z]}>
                {[-p.width / 2, p.width / 2].map((x) => (
                  <mesh key={x} position={[x, p.height / 2, 0]}>
                    <boxGeometry args={[0.15, p.height, 0.15]} />
                    <meshBasicMaterial color="#2ee6d0" />
                  </mesh>
                ))}
                <mesh position={[0, p.height, 0]}>
                  <boxGeometry args={[p.width + 0.15, 0.15, 0.15]} />
                  <meshBasicMaterial color="#2ee6d0" />
                </mesh>
              </group>
            );
        }
      })}
    </group>
  );
}

/**
 * Ground grid as a mipmapped, anisotropically filtered texture. Shader-drawn 1px grid lines alias into
 * crawling moiré at a distance whenever the camera moves; a mipmapped texture blends smoothly instead.
 */
function Ground() {
  const gl = useThree((s) => s.gl);
  const texture = useMemo(() => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#10272a';
    ctx.fillRect(0, 0, size, size);
    // soft patches of lighter and darker grass so the ground has texture at speed
    let seed = 3;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 260; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 6 + rand() * 40;
      ctx.fillStyle = rand() < 0.5 ? 'rgba(40, 80, 66, 0.16)' : 'rgba(4, 14, 16, 0.2)';
      for (const ox of [-size, 0, size])
        for (const oy of [-size, 0, size]) {
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
    }
    const cells = 5; // texture tile = 10 m, minor cell = 2 m
    ctx.strokeStyle = 'rgba(46, 230, 208, 0.07)';
    ctx.lineWidth = 3;
    for (let i = 1; i < cells; i++) {
      const p = (i * size) / cells;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(46, 230, 208, 0.16)';
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(160, 160);
    t.anisotropy = gl.capabilities.getMaxAnisotropy();
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  }, [gl]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1600, 1600]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}

/** Bright "already flown" trail. Built once; only the visible segment count changes per frame. */
function FlownTrail({ path, progress }: { path: THREE.Vector3[]; progress: number }) {
  const ref = useRef<Line2 | LineSegments2>(null);
  useFrame(() => {
    const g = ref.current?.geometry as LineSegmentsGeometry | undefined;
    if (g) g.instanceCount = Math.max(1, Math.min(path.length - 1, progress));
  });
  return <Line ref={ref} points={path} color="#ff7a1a" lineWidth={3} />;
}

export function DroneScene({ samples, progress, frame, camMode, scene, gateAt }: Props) {
  const path = useMemo(() => samples.map((s) => new THREE.Vector3(...s.pos)), [samples]);
  const center = useMemo(() => {
    const b = new THREE.Box3().setFromPoints(path);
    return b.getCenter(new THREE.Vector3());
  }, [path]);
  const props = useMemo(() => sceneLayout(scene, samples, gateAt), [scene, samples, gateAt]);
  const fpv = camMode === 'fpv';
  const sun = useMemo(() => SUN_DIR.clone().multiplyScalar(200), []);

  return (
    <div className="scene-wrap">
      <Canvas camera={{ fov: 55, near: 0.1, far: 1200, position: [20, 12, 20] }} dpr={[1, 2]}>
        <color attach="background" args={[HAZE]} />
        <fog attach="fog" args={[HAZE, 90, 520]} />
        <hemisphereLight args={['#cfe9ee', '#1b2f2c', 1.05]} />
        <directionalLight position={sun} intensity={1.7} color="#ffd9b0" />
        <Sky />
        <Ridge />
        <Ground />
        <Scatter samples={samples} props={props} />
        <Props3D props={props} />
        {!fpv && <Line points={path} color="#ff7a1a" lineWidth={1.5} transparent opacity={0.22} />}
        {!fpv && <FlownTrail path={path} progress={progress} />}
        <DroneModel poseOf={() => frame.current.ideal} color="#ff7a1a" hidden={fpv} />
        <CameraRig mode={camMode} center={center} poseOf={() => frame.current.ideal} />
        {fpv && <FisheyePass />}
      </Canvas>
      {fpv && <FpvOsd frame={frame} />}
    </div>
  );
}
