'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { STAR_MESSAGES } from '@/data/compliments';

type Node = { id: string; letter: string; x: number; y: number; z: number; special: boolean };
type GlyphPoint = [string, number, number, number?];
type Stroke = { letter: string; points: GlyphPoint[]; edges: Array<[number, number]> };
type Props = { discoveredIds: string[]; onDiscover: (id: string) => void; compact: boolean; finaleActive?: boolean };

type Vec2 = [number, number];
type CubicSegment = [Vec2, Vec2, Vec2, Vec2];

// Four joined cubic arcs draw a standard uppercase S from upper-right to lower-left.
const S_CURVE: CubicSegment[] = [
  [[.94, 1.9], [.77, 2.12], [.18, 2.12], [.04, 1.76]],
  [[.04, 1.76], [.01, 1.48], [.32, 1.2], [.52, 1]],
  [[.52, 1], [.73, .9], [.98, .74], [.95, .37]],
  [[.95, .37], [.93, .08], [.35, .02], [.06, .02]],
];

function createSPoints(count: number): GlyphPoint[] {
  const dense: Vec2[] = [];
  for (const [p0, p1, p2, p3] of S_CURVE) {
    for (let step = dense.length ? 1 : 0; step <= 80; step += 1) {
      const t = step / 80;
      const u = 1 - t;
      dense.push([
        u ** 3 * p0[0] + 3 * u ** 2 * t * p1[0] + 3 * u * t ** 2 * p2[0] + t ** 3 * p3[0],
        u ** 3 * p0[1] + 3 * u ** 2 * t * p1[1] + 3 * u * t ** 2 * p2[1] + t ** 3 * p3[1],
      ]);
    }
  }
  const lengths = [0];
  for (let i = 1; i < dense.length; i += 1) lengths.push(lengths[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const totalLength = lengths[lengths.length - 1];
  return Array.from({ length: count }, (_, index) => {
    const target = totalLength * index / (count - 1);
    let upper = lengths.findIndex((length) => length >= target);
    if (upper < 1) upper = 1;
    const lower = upper - 1;
    const span = lengths[upper] - lengths[lower] || 1;
    const blend = (target - lengths[lower]) / span;
    const x = THREE.MathUtils.lerp(dense[lower][0], dense[upper][0], blend);
    const y = THREE.MathUtils.lerp(dense[lower][1], dense[upper][1], blend);
    const z = Math.sin(index / (count - 1) * Math.PI * 2) * .035;
    return [index === Math.floor(count / 2) ? 's-mid' : `s${index + 1}`, x, y, z] as GlyphPoint;
  });
}

const S_POINTS = createSPoints(13);
const S_EDGES: Array<[number, number]> = Array.from({ length: S_POINTS.length - 1 }, (_, index) => [index, index + 1]);

const LETTERS: Stroke[] = [
  { letter: 'S', points: S_POINTS, edges: S_EDGES },
  { letter: 'H', points: [['h1', 0, 0], ['h2', 0, 1], ['h3', 0, 2], ['h4', 1, 2], ['h-cross', .5, 1], ['h5', 1, 1], ['h6', 1, 0]], edges: [[0, 2], [3, 6], [1, 4], [4, 5]] },
  { letter: 'R', points: [['r1', 0, 0], ['r2', 0, 1], ['r3', 0, 2], ['r4', .78, 2], ['r5', 1, 1.55], ['r-bowl', .78, 1.08], ['r7', 1, 0]], edges: [[0, 2], [2, 3], [3, 4], [4, 5], [5, 2], [5, 6]] },
  { letter: 'I', points: [['i1', 0, 2], ['i2', 1, 2], ['i-center', .5, 1], ['i4', .5, 0], ['i5', 0, 0], ['i6', 1, 0]], edges: [[0, 1], [2, 3], [4, 5]] },
  { letter: 'Y', points: [['y1', 0, 2], ['y-join', .5, 1], ['y3', 1, 2], ['y4', .5, 0]], edges: [[0, 1], [1, 2], [1, 3]] },
  { letter: 'A', points: [['a1', 0, 0], ['a-apex', .5, 2], ['a3', 1, 0], ['a4', .18, .78], ['a5', .82, .78]], edges: [[0, 1], [1, 2], [3, 4]] },
];

const SPECIALS = new Map(STAR_MESSAGES.map((message) => [message.id, message.letter]));
const LETTER_SPACING = 1.4;
const GLYPH_WIDTH = 1.05;
const GLYPH_HEIGHT = .9;

const NODES: Node[] = LETTERS.flatMap((stroke, letterIndex) => stroke.points.map(([id, x, y, z = 0]) => ({
  id,
  letter: stroke.letter,
  x: (letterIndex - (LETTERS.length - 1) / 2) * LETTER_SPACING + (x - .5) * GLYPH_WIDTH * (stroke.letter === 'S' ? 1.08 : 1),
  y: (y - 1) * GLYPH_HEIGHT,
  z,
  special: SPECIALS.has(id),
})));

const EDGES = LETTERS.flatMap((stroke, letterIndex) => stroke.edges.map(([from, to]) => {
  const offset = LETTERS.slice(0, letterIndex).reduce((sum, item) => sum + item.points.length, 0);
  return [NODES[offset + from], NODES[offset + to]] as const;
}));

const STAR_GEOMETRY = new THREE.SphereGeometry(1, 12, 10);
const STAR_MATERIAL = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });

export default function ShriyaConstellation({ discoveredIds, onDiscover, compact, finaleActive = false }: Props) {
  const stars = useRef<THREE.InstancedMesh>(null);
  const baseLines = useRef<THREE.LineBasicMaterial>(null);
  const pulseLines = useRef<THREE.LineBasicMaterial>(null);
  const pulse = useRef(0);
  const discovered = useMemo(() => new Set(discoveredIds), [discoveredIds]);

  useEffect(() => { if (finaleActive) pulse.current = 1.6; }, [finaleActive]);
  useFrame((_, delta) => {
    if (pulse.current > 0) pulse.current = Math.max(0, pulse.current - delta);
    const glow = Math.sin((pulse.current / 1.6) * Math.PI) * .34;
    if (baseLines.current) baseLines.current.opacity = .48 + glow;
    if (pulseLines.current) pulseLines.current.opacity = .96 + glow * .1;
    if (stars.current) stars.current.scale.setScalar(1 + glow * .07);
  });

  const instanceColors = useMemo(() => NODES.map((node) => {
    if (discovered.has(node.id)) return new THREE.Color('#ffe7ad');
    return node.special ? new THREE.Color('#ffffff') : new THREE.Color('#d9e6ff');
  }), [discovered]);

  const lineGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const points: number[] = [];
    for (const [from, to] of EDGES) points.push(from.x, from.y, from.z, to.x, to.y, to.z);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, []);

  const foundLineGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const points: number[] = [];
    for (const [from, to] of EDGES) {
      if (discovered.has(from.id) || discovered.has(to.id)) points.push(from.x, from.y, from.z + .008, to.x, to.y, to.z + .008);
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, [discovered]);

  useLayoutEffect(() => {
    const mesh = stars.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    NODES.forEach((node, index) => {
      const size = node.special ? .13 : .066;
      transform.position.set(node.x, node.y, node.z + .02);
      transform.scale.setScalar(size);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, instanceColors[index]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [instanceColors]);

  return <group position={[3, 2.2, -20]} scale={[1.7, 1.7, 1]} rotation={compact ? [0, Math.PI, 0] : [0, 0, 0]}>
    <lineSegments geometry={lineGeometry} renderOrder={1}>
      <lineBasicMaterial ref={baseLines} color="#a7baff" transparent opacity={.48} blending={THREE.AdditiveBlending} depthWrite={false} />
    </lineSegments>
    <lineSegments geometry={foundLineGeometry} renderOrder={2}>
      <lineBasicMaterial ref={pulseLines} color="#ffe0aa" transparent opacity={.96} blending={THREE.AdditiveBlending} depthWrite={false} />
    </lineSegments>
    <instancedMesh ref={stars} args={[STAR_GEOMETRY, STAR_MATERIAL, NODES.length]} onClick={(event) => {
      event.stopPropagation();
      const node = typeof event.instanceId === 'number' ? NODES[event.instanceId] : undefined;
      if (node?.special) onDiscover(node.id);
    }} onPointerOver={(event) => {
      const node = typeof event.instanceId === 'number' ? NODES[event.instanceId] : undefined;
      if (node?.special) document.body.style.cursor = 'pointer';
    }} onPointerOut={() => { document.body.style.cursor = ''; }} />
    {NODES.filter((node) => node.special).map((node) => <mesh key={`touch-${node.id}`} position={[node.x, node.y, node.z + .025]}
      onClick={(event) => { event.stopPropagation(); onDiscover(node.id); }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}>
      <sphereGeometry args={[.31, 10, 8]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>)}
  </group>;
}
