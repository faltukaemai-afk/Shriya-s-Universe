'use client';

import { Html, OrbitControls, Stars } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import ShriyaConstellation from './ShriyaConstellation';
import CameraJourneyController from './CameraJourneyController';

type Props = {
  controlsRef: MutableRefObject<OrbitControlsImpl | null>;
  onPlanetSelect: (id: string) => void;
  discoveredStarIds: string[];
  onStarDiscover: (id: string) => void;
  journeyIndex: number;
  flightRequest: number;
  freeMode: boolean;
  onFlightStart: (id: string) => void;
  onArrive: (id: string) => void;
  animationsPaused: boolean;
  reducedMotion: boolean;
  compact: boolean;
  finaleActive: boolean;
  lowPowerMode: boolean;
};

const AnimationPauseContext = createContext(false);

function NebulaVeil({ radius, offset }: { radius: number; offset: number }) {
  const paused = useContext(AnimationPauseContext);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOffset: { value: offset } }, side: THREE.BackSide, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vPos; uniform float uTime; uniform float uOffset;
      float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 p=normalize(vPos);p=normalize(p+vec3(uOffset*.17,-uOffset*.09,uOffset*.13));vec3 drift=vec3(uTime*.004,0.,uTime*.002);float warp=noise(p*2.4+vec3(1.,0.,2.));float n=noise(p*3.8+drift)*.48+noise(p*7.4+drift+warp)*.34+noise(p*15.2)*.18;float cloud=smoothstep(.32,.7,n);float wisp=1.-smoothstep(.012,.15,abs(noise(p*vec3(11.,7.,14.)+warp*1.8+drift)-.5));wisp*=smoothstep(.36,.72,n);float rose=smoothstep(.47,.78,noise(p*4.6+vec3(4.,2.,1.)));float cyan=smoothstep(.51,.82,noise(p*5.2+vec3(2.,5.,3.)));float gold=smoothstep(.59,.86,noise(p*6.1+vec3(7.,1.,4.)));float coral=smoothstep(.57,.83,noise(p*4.4+vec3(9.,3.,7.)));vec3 c=mix(vec3(.006,.012,.035),vec3(.045,.025,.105),cloud);c=mix(c,vec3(.58,.035,.31),rose*.58);c=mix(c,vec3(.018,.33,.58),cyan*.72);c=mix(c,vec3(.58,.22,.065),gold*.58);c=mix(c,vec3(.62,.055,.15),coral*.55);c+=wisp*vec3(.12,.15,.32);float edge=pow(max(0.,1.-abs(p.y+.02)),1.2);float a=(cloud*.115+wisp*.055)*edge;gl_FragColor=vec4(c,a);}`,
  }), []);
  useFrame(({ clock }) => { if (!paused) material.uniforms.uTime.value = clock.elapsedTime; });
  return <mesh material={material}><sphereGeometry args={[radius, 48, 32]} /></mesh>;
}

function DistantGalaxy({ position, tint, scale, rotation = 0 }: { position: [number, number, number]; tint: string; scale: [number, number, number]; rotation?: number }) {
  const paused = useContext(AnimationPauseContext);
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(tint) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;uniform vec3 uTint;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec2 p=(vUv-.5)*2.;p.x*=1.55;float r=length(p);float a=atan(p.y,p.x);float noise=hash(floor(p*92.));float arms=pow(max(0.,.5+.5*cos(a*3.-r*12.+noise*1.8)),8.);float disk=exp(-r*3.4);float core=exp(-r*12.);float dust=smoothstep(.14,.4,noise)*(1.-smoothstep(.28,1.,r));float glow=(arms*.38+disk*.16+core*.8)*(1.-smoothstep(.05,1.,r));vec3 color=mix(uTint,vec3(1.,.82,.95),core*.8);color=mix(color,vec3(.28,.78,1.),arms*.36);float alpha=clamp(glow*(1.-dust*.72),0.,.62);gl_FragColor=vec4(color*1.35,alpha);}`,
  }), [tint]);
  useFrame((_, delta) => { if (!paused && ref.current) ref.current.rotation.z += delta * .0015; });
  return <mesh ref={ref} position={position} rotation={[.12, rotation, rotation]} scale={scale} material={material}><planeGeometry args={[1, 1, 1, 1]} /></mesh>;
}

function PlanetSurface() {
  const paused = useContext(AnimationPauseContext);
  const mesh = useRef<THREE.Mesh>(null);
  const material = useMemo(() => {
    const standard = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .38, metalness: .12, clearcoat: .48, clearcoatRoughness: .28 });
    standard.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPlanetSurface;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlanetSurface = normalize(position);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vPlanetSurface;
          float planetHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
          float planetNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(planetHash(i),planetHash(i+vec3(1,0,0)),f.x),mix(planetHash(i+vec3(0,1,0)),planetHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(planetHash(i+vec3(0,0,1)),planetHash(i+vec3(1,0,1)),f.x),mix(planetHash(i+vec3(0,1,1)),planetHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
          float planetFbm(vec3 p){return planetNoise(p)*.54+planetNoise(p*2.03)*.28+planetNoise(p*4.11)*.18;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 planetP = normalize(vPlanetSurface);
          float flow = planetFbm(planetP * vec3(3.2, 7.0, 3.2) + vec3(1.0, 3.0, 2.0));
          float warpedLatitude = planetP.y + (flow - .5) * .018;
          float bandWave = sin(warpedLatitude * 23.0 + planetNoise(planetP * vec3(3.0, 7.0, 3.0)) * .42);
          float band = smoothstep(-.42, .42, bandWave);
          float fineCloud = pow(max(0.0, sin(warpedLatitude * 58.0 + planetFbm(planetP * vec3(4.0, 13.0, 4.0)) * 1.3)), 8.0);
          float weather = planetFbm(planetP * vec3(5.0, 13.0, 5.0) + vec3(3.0, 1.0, 5.0));
          float cloudVeil = smoothstep(.48, .82, weather);
          float mineral = planetNoise(planetP * vec3(16.0, 42.0, 16.0));
          vec3 gas = mix(vec3(.12, .035, .23), vec3(.43, .16, .68), band);
          gas = mix(gas, vec3(.63, .25, .75), smoothstep(.05, .72, bandWave) * .3);
          gas = mix(gas, vec3(.82, .37, .78), fineCloud * .34);
          gas = mix(gas, vec3(.94, .3, .64), cloudVeil * .16);
          float stormDistance = length((planetP - normalize(vec3(-.42, .2, .88))) * vec3(1.7, 1.0, 1.7));
          float storm = exp(-stormDistance * stormDistance * 17.0);
          float vortex = .5 + .5 * sin(atan(planetP.z - .88, planetP.x + .42) * 5.0 + stormDistance * 22.0);
          gas = mix(gas, vec3(.83, .34, .78), storm * (.24 + vortex * .28));
          gas += (mineral - .5) * .008;
          diffuseColor.rgb = gas;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(.045, .006, .055) + vec3(.3, .012, .14) * fineCloud * .38;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = clamp(.38 - fineCloud * .12 + mineral * .06, .24, .62);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float relief = flow * .2 + bandWave * .05 + cloudVeil * .08;
          normal = normalize(normal - vec3(dFdx(relief), dFdy(relief), 0.0) * .82);`);
    };
    standard.customProgramCacheKey = () => 'shriya-violet-gas-giant-pbr-v2';
    return standard;
  }, []);
  useFrame((_, delta) => { if (!paused && mesh.current) mesh.current.rotation.y += delta * .022; });
  return <mesh ref={mesh} material={material}><sphereGeometry args={[1.24, 160, 128]} /></mesh>;
}

function Atmosphere() {
  const material = useMemo(() => new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vNormal;varying vec3 vView;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vNormal;varying vec3 vView;void main(){float rim=pow(1.-max(dot(normalize(vNormal),normalize(vView)),0.),2.15);vec3 col=mix(vec3(.72,.15,1.),vec3(1.,.08,.57),smoothstep(-.1,.8,vNormal.y));col=mix(col,vec3(1.,.35,.79),smoothstep(-.4,.7,vNormal.x)*.22);gl_FragColor=vec4(col,rim*.94);}`,
  }), []);
  return <group>
    <mesh material={material} scale={1.035}><sphereGeometry args={[1.24, 128, 96]} /></mesh>
    <mesh scale={1.085}><sphereGeometry args={[1.24, 96, 72]} /><meshBasicMaterial color="#ff32c8" transparent opacity={.09} blending={THREE.AdditiveBlending} side={THREE.BackSide} depthWrite={false} toneMapped={false} /></mesh>
  </group>;
}

type CompanionWorldProps = {
  id: string;
  name: string;
  position: [number, number, number];
  radius: number;
  baseColor: string;
  accentColor: string;
  ringColor?: string;
  surfaceStyle: 'rose-cloud' | 'turquoise-ocean' | 'coral-world';
  onSelect: (id: string) => void;
};

function CompanionWorld({ id, name, position, radius, baseColor, accentColor, ringColor, surfaceStyle, onSelect }: CompanionWorldProps) {
  const paused = useContext(AnimationPauseContext);
  const camera = useThree((state) => state.camera);
  const sphere = useRef<THREE.Mesh>(null);
  const root = useRef<THREE.Group>(null);
  const worldPosition = useMemo(() => new THREE.Vector3(), []);
  const nearLabel = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [focusLabel, setFocusLabel] = useState(false);
  const [near, setNear] = useState(false);
  const material = useMemo(() => {
    const surfacePattern = surfaceStyle === 'rose-cloud'
      ? `diffuseColor.rgb=mix(vec3(.20,.035,.19),vec3(.83,.16,.48),smoothstep(.27,.76,cloud));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.58,.76),clamp(fineBand*.28+broadBand,0.0,.32));
          diffuseColor.rgb=mix(diffuseColor.rgb,uOrbitAccent,smoothstep(.58,.86,orbitNoise(orbitP*23.0))* .24);`
      : surfaceStyle === 'turquoise-ocean'
        ? `float island=smoothstep(.57,.74,cloud);diffuseColor.rgb=mix(vec3(.018,.12,.31),vec3(.035,.53,.62),softCloud);diffuseColor.rgb=mix(diffuseColor.rgb,uOrbitAccent,island*.72);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.9,.92),fineBand*.12);`
        : `float confetti=smoothstep(.48,.72,orbitNoise(orbitP*8.0+vec3(2.,1.,4.)));float tide=sin(vWorldSurface.y*24.0+orbitNoise(orbitP*6.0)*2.0)*.5+.5;diffuseColor.rgb=mix(vec3(.32,.075,.25),vec3(.9,.29,.39),softCloud);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.62,.31),smoothstep(.48,.82,tide)*.42);diffuseColor.rgb=mix(diffuseColor.rgb,uOrbitAccent,confetti*.42);`;
    const standard = new THREE.MeshStandardMaterial({ color: baseColor, roughness: .7, metalness: .045 });
    standard.onBeforeCompile = (shader) => {
      shader.uniforms.uOrbitTime = { value: 0 };
      shader.uniforms.uOrbitAccent = { value: new THREE.Color(accentColor) };
      standard.userData.shader = shader;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldSurface;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorldSurface = normalize(position);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWorldSurface;uniform float uOrbitTime;uniform vec3 uOrbitAccent;
          float orbitHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
          float orbitNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(orbitHash(i),orbitHash(i+vec3(1,0,0)),f.x),mix(orbitHash(i+vec3(0,1,0)),orbitHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(orbitHash(i+vec3(0,0,1)),orbitHash(i+vec3(1,0,1)),f.x),mix(orbitHash(i+vec3(0,1,1)),orbitHash(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 orbitP=normalize(vWorldSurface);
          float cloud=orbitNoise(orbitP*5.0)*.48+orbitNoise(orbitP*13.0)*.34+orbitNoise(orbitP*29.0)*.18;
          float latitude=sin(vWorldSurface.y*${surfaceStyle === 'rose-cloud' ? '72.0' : '48.0'}+orbitNoise(orbitP*8.0)*4.2+uOrbitTime*.009)*.5+.5;
          float softCloud=smoothstep(.38,.74,cloud);
          float fineBand=smoothstep(.72,.94,latitude);
          float broadBand=smoothstep(.54,.84,latitude)*.12;
          ${surfacePattern}
          diffuseColor.rgb += (orbitNoise(orbitP*38.0)-.5)*.06;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor=clamp(.82-orbitNoise(orbitP*32.0)*.23,.5,.86);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float orbitRelief=orbitNoise(orbitP*27.0);
          normal=normalize(normal-vec3(dFdx(orbitRelief),dFdy(orbitRelief),0.0)*1.1);`);
    };
    standard.customProgramCacheKey = () => `shriya-companion-pbr-${baseColor}-${accentColor}`;
    return standard;
  }, [baseColor, accentColor, surfaceStyle]);
  useFrame(({ clock }, delta) => {
    const compiled = material.userData.shader as { uniforms: { uOrbitTime: { value: number } } } | undefined;
    if (!paused && compiled) compiled.uniforms.uOrbitTime.value = clock.elapsedTime;
    if (!paused && sphere.current) sphere.current.rotation.y += delta * .02;
    if (root.current) root.current.scale.setScalar(THREE.MathUtils.damp(root.current.scale.x, hovered ? 1.08 : 1, 4, delta));
    if (root.current) {
      root.current.getWorldPosition(worldPosition);
      const nextNear = camera.position.distanceTo(worldPosition) < 4.6;
      if (nearLabel.current !== nextNear) { nearLabel.current = nextNear; setNear(nextNear); }
    }
  });

  return <group ref={root} position={position} onClick={(event) => { event.stopPropagation(); setFocusLabel(true); onSelect(id); }} onPointerOver={(event) => { event.stopPropagation(); setHovered(true); setFocusLabel(true); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { setHovered(false); document.body.style.cursor = ''; window.setTimeout(() => setFocusLabel(false), 1600); }}>
    {(focusLabel || hovered || near) && <Html position={[0, radius * 1.55, 0]} center distanceFactor={7} zIndexRange={[20, 0]}><span className="celestial-label">{name} <i>✧</i></span></Html>}
    {ringColor && <mesh rotation={[1.1, .18, -.32]}>
      <ringGeometry args={[radius * 1.42, radius * 2.05, 96]} />
      <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={.055} roughness={.82} metalness={.16} transparent opacity={.48} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>}
    <mesh ref={sphere} material={material}><sphereGeometry args={[radius, 64, 48]} /></mesh>
    <mesh scale={1.12}><sphereGeometry args={[radius, 48, 36]} /><meshBasicMaterial color={accentColor} transparent opacity={.19} blending={THREE.AdditiveBlending} side={THREE.BackSide} depthWrite={false} /></mesh>
  </group>;
}

function CrystalBeacon() {
  const paused = useContext(AnimationPauseContext);
  const cluster = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    if (paused || !cluster.current) return;
    cluster.current.rotation.y += delta * .14;
    cluster.current.rotation.x = Math.sin(clock.elapsedTime * .32) * .06;
    cluster.current.position.y = -2.5 + Math.sin(clock.elapsedTime * .7) * .09;
  });
  return <group ref={cluster} position={[4.5, -2.5, -5.6]}>
    <pointLight color="#a98aff" intensity={2.4} distance={2.8} decay={2} />
    <mesh rotation={[.22, .15, -.18]}>
      <octahedronGeometry args={[.31, 0]} />
      <meshPhysicalMaterial color="#beb2ff" roughness={.15} metalness={.18} clearcoat={1} clearcoatRoughness={.12} transmission={.1} thickness={.6} emissive="#4826a7" emissiveIntensity={.48} />
    </mesh>
    <mesh position={[-.22, -.12, .04]} rotation={[.18, .55, .48]} scale={[.55, .82, .55]}>
      <octahedronGeometry args={[.25, 0]} />
      <meshPhysicalMaterial color="#83e4fa" roughness={.2} metalness={.12} clearcoat={1} emissive="#215c9a" emissiveIntensity={.42} />
    </mesh>
    <mesh position={[.2, -.18, -.04]} rotation={[.48, .12, -.62]} scale={[.48, .72, .48]}>
      <octahedronGeometry args={[.24, 0]} />
      <meshPhysicalMaterial color="#f0b3ef" roughness={.22} metalness={.16} clearcoat={1} emissive="#8e387e" emissiveIntensity={.38} />
    </mesh>
  </group>;
}

function SystemStar() {
  return <group position={[3.8, 3.3, 5.5]}>
    <pointLight color="#ffd6f6" intensity={100} distance={90} decay={2} />
    <mesh>
      <sphereGeometry args={[.14, 48, 32]} />
      <meshBasicMaterial color="#fff0fa" toneMapped={false} />
    </mesh>
    <mesh scale={1.55}>
      <sphereGeometry args={[.14, 32, 24]} />
      <meshBasicMaterial color="#ff9dd9" transparent opacity={.11} blending={THREE.AdditiveBlending} side={THREE.BackSide} depthWrite={false} toneMapped={false} />
    </mesh>
    <mesh scale={2.4}>
      <sphereGeometry args={[.14, 24, 16]} />
      <meshBasicMaterial color="#6edfff" transparent opacity={.035} blending={THREE.AdditiveBlending} side={THREE.BackSide} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>;
}

const WONDER_PARTICLE_GEOMETRY = new THREE.SphereGeometry(1, 8, 6);
const WONDER_PARTICLE_MATERIAL = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });

function StarOfWonder({ onSelect, compact }: { onSelect: (id: string) => void; compact: boolean }) {
  const paused = useContext(AnimationPauseContext);
  const camera = useThree((state) => state.camera);
  const root = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const particles = useRef<THREE.InstancedMesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const coreMaterial = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerGlow = useRef<THREE.Mesh>(null);
  const outerGlow = useRef<THREE.Mesh>(null);
  const worldPosition = useMemo(() => new THREE.Vector3(), []);
  const [near, setNear] = useState(false);
  const [hovered, setHovered] = useState(false);
  const nearRef = useRef(false);
  const count = compact ? 72 : 136;

  const rays = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const points: number[] = [];
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2;
      const length = .76 + (i % 3) * .18;
      points.push(Math.cos(angle) * .39, Math.sin(angle) * .39, -.04, Math.cos(angle) * length, Math.sin(angle) * length, -.04);
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, []);

  useLayoutEffect(() => {
    const mesh = particles.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    let seed = 50437;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const palette = ['#fff2c9', '#ffe1a1', '#ffc66f', '#ff9c70', '#b7efff'].map((color) => new THREE.Color(color));
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = .55 + random() * .68;
      const height = (random() - .5) * .42;
      const size = .012 + random() * .026;
      transform.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      transform.rotation.set(random() * Math.PI, random() * Math.PI, 0);
      transform.scale.setScalar(size);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, palette[Math.floor(random() * palette.length)]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count]);

  useFrame((_, delta) => {
    if (!root.current) return;
    root.current.getWorldPosition(worldPosition);
    const inFocus = camera.position.distanceTo(worldPosition) < 5.5;
    if (nearRef.current !== inFocus) { nearRef.current = inFocus; setNear(inFocus); }
    if (!paused) {
      if (orbit.current) { orbit.current.rotation.y += delta * (inFocus ? .23 : .12); orbit.current.rotation.x += delta * .025; }
      root.current.scale.setScalar(THREE.MathUtils.damp(root.current.scale.x, hovered ? 1.09 : inFocus ? 1.035 : 1, 3, delta));
    }
    if (light.current) light.current.intensity = THREE.MathUtils.damp(light.current.intensity, inFocus ? 92 : 15, 2.1, delta);
    if (coreMaterial.current) coreMaterial.current.emissiveIntensity = THREE.MathUtils.damp(coreMaterial.current.emissiveIntensity, inFocus ? 3.2 : 1.55, 2.2, delta);
    if (innerGlow.current) ((innerGlow.current.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.damp((innerGlow.current.material as THREE.MeshBasicMaterial).opacity, inFocus ? .26 : .12, 2, delta));
    if (outerGlow.current) ((outerGlow.current.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.damp((outerGlow.current.material as THREE.MeshBasicMaterial).opacity, inFocus ? .11 : .045, 2, delta));
  });

  return <group ref={root} position={[-5.6, 3.25, -6.4]} onClick={(event) => { event.stopPropagation(); onSelect('wonder'); }} onPointerOver={(event) => { event.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { setHovered(false); document.body.style.cursor = ''; }}>
    {(near || hovered) && <Html position={[0, .9, 0]} center distanceFactor={7} zIndexRange={[20, 0]}><span className="celestial-label">Star of Wonder <i>✧</i></span></Html>}
    <pointLight ref={light} color="#ffe4a5" intensity={15} distance={25} decay={2} />
    <mesh ref={outerGlow} scale={3.1}><sphereGeometry args={[.37, 32, 24]} /><meshBasicMaterial color="#ffc66f" transparent opacity={.045} blending={THREE.AdditiveBlending} side={THREE.BackSide} depthWrite={false} toneMapped={false} /></mesh>
    <mesh ref={innerGlow} scale={1.85}><sphereGeometry args={[.37, 40, 30]} /><meshBasicMaterial color="#fff0c5" transparent opacity={.12} blending={THREE.AdditiveBlending} side={THREE.BackSide} depthWrite={false} toneMapped={false} /></mesh>
    <lineSegments geometry={rays}><lineBasicMaterial color="#ffe2a1" transparent opacity={.34} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></lineSegments>
    <lineSegments geometry={rays} rotation={[Math.PI / 2, .3, 0]}><lineBasicMaterial color="#a8edff" transparent opacity={.17} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></lineSegments>
    <mesh><sphereGeometry args={[.37, 64, 48]} /><meshPhysicalMaterial ref={coreMaterial} color="#fff5dd" roughness={.18} metalness={.08} clearcoat={1} emissive="#ffbf55" emissiveIntensity={1.55} /></mesh>
    <mesh scale={.54}><sphereGeometry args={[.37, 40, 32]} /><meshBasicMaterial color="#fff9e8" toneMapped={false} /></mesh>
    <group ref={orbit}><instancedMesh ref={particles} args={[WONDER_PARTICLE_GEOMETRY, WONDER_PARTICLE_MATERIAL, count]} frustumCulled={false} /></group>
  </group>;
}

const RING_PARTICLE_GEOMETRY = new THREE.DodecahedronGeometry(1, 0);
const RING_PARTICLE_MATERIAL = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .84, metalness: .18 });

function RingParticles({ compact }: { compact: boolean }) {
  const count = compact ? 720 : 1250;
  const particles = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = particles.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    let seed = 20261208;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const palette = ['#ffe5fb', '#f7b7ed', '#ff8cda', '#d38be8', '#f5ccff'].map((color) => new THREE.Color(color));
    for (let i = 0; i < count; i += 1) {
      const band = random();
      const radius = band < .49 ? 1.55 + random() * .37 : band < .79 ? 1.99 + random() * .17 : 2.25 + random() * .2;
      const angle = random() * Math.PI * 2;
      const size = .006 + random() * .013;
      transform.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, (random() - .5) * .022);
      transform.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
      transform.scale.set(size * (.65 + random() * .8), size * (.55 + random() * 1.2), size * (.35 + random() * .55));
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, palette[Math.floor(random() * palette.length)]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count]);
  return <group rotation={[-Math.PI / 2, 0, 0]}>
    <instancedMesh ref={particles} args={[RING_PARTICLE_GEOMETRY, RING_PARTICLE_MATERIAL, count]} frustumCulled={false} />
  </group>;
}

function Rings({ compact }: { compact: boolean }) {
  const paused = useContext(AnimationPauseContext);
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (!paused && group.current) group.current.rotation.z += delta * 0.004; });
  const bands = [
    { inner: 1.52, outer: 1.68, color: '#612878', opacity: .26 }, { inner: 1.70, outer: 1.75, color: '#f24fc9', opacity: .64 },
    { inner: 1.77, outer: 1.9, color: '#f2a0dc', opacity: .62 }, { inner: 1.92, outer: 1.98, color: '#df4ebf', opacity: .62 },
    { inner: 2.0, outer: 2.16, color: '#f2a6dc', opacity: .58 }, { inner: 2.18, outer: 2.22, color: '#f24fc9', opacity: .64 },
    { inner: 2.24, outer: 2.31, color: '#c85bcc', opacity: .58 }, { inner: 2.34, outer: 2.46, color: '#863496', opacity: .38 },
  ];
  return <group ref={group} rotation={[.36, .11, -.34]}>{bands.map((b, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[b.inner, b.outer, 192]} /><meshBasicMaterial color={b.color} transparent opacity={b.opacity} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.68, 2.46, 192]} /><meshBasicMaterial color="#ff39d2" transparent opacity={.075} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.78, 2.18, 192]} /><meshBasicMaterial color="#f0a4dc" transparent opacity={.032} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
    <RingParticles compact={compact} />
  </group>;
}

function ShootingStar() {
  const paused = useContext(AnimationPauseContext);
  const head = useRef<THREE.Mesh>(null);
  const elapsed = useRef(0);
  const waitFor = useRef(3.5);
  const start = useMemo(() => new THREE.Vector3(-6.8, 4.1, -1.8), []);
  const direction = useMemo(() => new THREE.Vector3(1, -.38, .035).normalize(), []);
  const travelDistance = 9.2;
  const travelTime = 1.25;
  const trailLength = .95;
  const line = useMemo(() => {
    const positions = new Float32Array(12 * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.LineBasicMaterial({ color: '#b7a5ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const object = new THREE.Line(geometry, material);
    object.frustumCulled = false;
    object.renderOrder = 3;
    return object;
  }, []);
  const scratchPoint = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (paused) return;
    elapsed.current += delta;
    const activeTime = elapsed.current - waitFor.current;
    const active = activeTime >= 0 && activeTime <= travelTime;
    if (elapsed.current > waitFor.current + travelTime + 7.5) {
      elapsed.current = 0;
      waitFor.current = 5 + Math.random() * 6;
    }
    const progress = THREE.MathUtils.clamp(activeTime / travelTime, 0, 1);
    const distance = progress * travelDistance;
    if (head.current) {
      head.current.visible = active;
      head.current.position.copy(start).addScaledVector(direction, distance);
    }
    const positions = line.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < positions.count; i += 1) {
      const portion = i / (positions.count - 1);
      const pointDistance = Math.max(0, distance - (1 - portion) * trailLength);
      scratchPoint.copy(start).addScaledVector(direction, pointDistance);
      positions.setXYZ(i, scratchPoint.x, scratchPoint.y, scratchPoint.z);
    }
    positions.needsUpdate = true;
    const fade = active ? Math.min(1, activeTime / .18, (travelTime - activeTime) / .2) : 0;
    (line.material as THREE.LineBasicMaterial).opacity = Math.max(0, fade) * .88;
  });

  return <>
    <primitive object={line} />
    <mesh ref={head} visible={false}>
      <sphereGeometry args={[.035, 12, 10]} />
      <meshBasicMaterial color="#d5f6ff" toneMapped={false} />
    </mesh>
  </>;
}

function Moon() {
  const paused = useContext(AnimationPauseContext);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (!paused && ref.current) { const t = clock.elapsedTime * .12; ref.current.position.set(Math.cos(t) * 3.05, Math.sin(t * .7) * .36, Math.sin(t) * 1.25); } });
  return <group ref={ref}><pointLight color="#c8a8ff" intensity={.28} distance={1.1} decay={2} /><mesh><sphereGeometry args={[.115, 32, 24]} /><meshPhysicalMaterial color="#d7cbea" roughness={.7} metalness={.04} emissive="#6d59a4" emissiveIntensity={.42} /></mesh><mesh scale={1.35}><sphereGeometry args={[.115, 24, 18]} /><meshBasicMaterial color="#a48cff" transparent opacity={.15} blending={THREE.AdditiveBlending} side={THREE.BackSide} /></mesh></group>;
}

function OrbitingMoon({ radius, distance, color, speed, phase = 0 }: { radius: number; distance: number; color: string; speed: number; phase?: number }) {
  const paused = useContext(AnimationPauseContext);
  const orbit = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (!paused && orbit.current) orbit.current.rotation.y += delta * speed; });
  return <group ref={orbit} rotation={[phase, .12, .32]}><mesh position={[distance, 0, 0]}><sphereGeometry args={[radius, 24, 18]} /><meshStandardMaterial color={color} roughness={.78} metalness={.06} emissive={color} emissiveIntensity={.07} /></mesh></group>;
}

function CentralWorld({ onSelect, compact }: { onSelect: (id: string) => void; compact: boolean }) {
  const paused = useContext(AnimationPauseContext);
  const camera = useThree((state) => state.camera);
  const root = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [near, setNear] = useState(false);
  const wasNear = useRef(false);
  const worldPosition = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    if (root.current) {
      if (!paused) root.current.scale.setScalar(THREE.MathUtils.damp(root.current.scale.x, hovered ? 1.045 : 1, 4, delta));
      root.current.getWorldPosition(worldPosition);
      const nextNear = camera.position.distanceTo(worldPosition) < 5.1;
      if (wasNear.current !== nextNear) { wasNear.current = nextNear; setNear(nextNear); }
    }
  });
  return <group ref={root} onClick={(event) => { event.stopPropagation(); onSelect('shriya'); }} onPointerOver={(event) => { event.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { setHovered(false); document.body.style.cursor = ''; }}>
    {(hovered || near) && <Html position={[0, 1.72, 0]} center distanceFactor={8} zIndexRange={[20, 0]}><span className="celestial-label">Planet Shriya <i>✧</i></span></Html>}
    <group scale={1.2}><Rings compact={compact} /><PlanetSurface /><Atmosphere />
      <mesh scale={1.11}><sphereGeometry args={[1.24, 64, 48]} /><meshBasicMaterial color="#ff3bc9" transparent opacity={.045} blending={THREE.AdditiveBlending} side={THREE.BackSide} depthWrite={false} toneMapped={false} /></mesh>
    </group>
  </group>;
}

export default function UniverseScene({ controlsRef, onPlanetSelect, discoveredStarIds, onStarDiscover, journeyIndex, flightRequest, freeMode, onFlightStart, onArrive, animationsPaused, reducedMotion, compact, finaleActive, lowPowerMode }: Props) {
  const finaleComposition = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (finaleComposition.current) {
      const target = finaleActive ? (compact ? 1.07 : 1.12) : 1;
      const scale = THREE.MathUtils.damp(finaleComposition.current.scale.x, target, 1.15, delta);
      finaleComposition.current.scale.setScalar(scale);
    }
  });
  return <>
    <color attach="background" args={['#070812']} /><fog attach="fog" args={['#090a1c', 17, compact ? 58 : 38]} />
    <AnimationPauseContext.Provider value={animationsPaused}>
    <NebulaVeil radius={36} offset={0.2} />
    <group position={[-3, 1.4, -3]}><NebulaVeil radius={31} offset={2.7} /></group>
    {!compact && <group position={[4, -2, -6]}><NebulaVeil radius={27} offset={5.1} /></group>}
    <DistantGalaxy position={[-7.5, 5.2, -18]} tint="#b989ce" scale={[5.4, 2.7, 1]} rotation={-.32} />
    <DistantGalaxy position={[7.8, -4.8, -23]} tint="#7089bd" scale={[4.3, 2.2, 1]} rotation={.3} />
    <Stars radius={28} depth={22} count={lowPowerMode ? (compact ? 850 : 1500) : finaleActive ? (compact ? 2400 : 4800) : (compact ? 1750 : 3400)} factor={lowPowerMode ? 2.8 : finaleActive ? 4.05 : 3.2} saturation={0.68} fade speed={animationsPaused ? 0 : finaleActive ? 0.22 : 0.16} />
    <hemisphereLight args={['#a8c5ff', '#070a16', finaleActive ? .58 : .42]} /><ambientLight intensity={finaleActive ? .2 : .12} color="#aaa9c6" />
    <pointLight position={[4, -1.5, -2]} intensity={4.5} color="#527eff" distance={11} decay={2} /><pointLight position={[-2, -4, -1]} intensity={1.55} color="#7657bb" distance={9} decay={2} />
    <group ref={finaleComposition}>
    <SystemStar />
    <CentralWorld onSelect={onPlanetSelect} compact={compact} />
    <CompanionWorld id="smiles" name="Planet of Smiles" position={[3.15, 1.55, -3.7]} radius={.43} baseColor="#983c78" accentColor="#ffb2d6" ringColor="#f5c4e7" surfaceStyle="rose-cloud" onSelect={onPlanetSelect} />
    <group position={[3.15, 1.55, -3.7]}><OrbitingMoon radius={.075} distance={.78} color="#e9d4f7" speed={.4} phase={.46} /></group>
    <StarOfWonder onSelect={onPlanetSelect} compact={compact} />
    <CompanionWorld id="little-things" name="Planet of Little Things" position={[-6.4, -1.65, -10.5]} radius={.48} baseColor="#9e4552" accentColor="#ffd287" ringColor="#e9b98d" surfaceStyle="coral-world" onSelect={onPlanetSelect} />
    <group position={[-6.4, -1.65, -10.5]}><OrbitingMoon radius={.06} distance={.74} color="#ffe3ae" speed={.31} phase={1.1} /></group>
    <CompanionWorld id="possibilities" name="Planet of Possibilities" position={[5.1, -2.7, -8]} radius={.54} baseColor="#145184" accentColor="#45e9df" surfaceStyle="turquoise-ocean" onSelect={onPlanetSelect} />
    <group position={[5.1, -2.7, -8]}><OrbitingMoon radius={.09} distance={.92} color="#b7ddff" speed={-.28} phase={.88} /><OrbitingMoon radius={.052} distance={1.13} color="#7ee9f0" speed={.19} phase={1.2} /></group>
    <CrystalBeacon />
    <Moon /><ShootingStar />
    </group>
    <ShriyaConstellation discoveredIds={discoveredStarIds} onDiscover={onStarDiscover} compact={compact} finaleActive={finaleActive} />
    <OrbitControls ref={controlsRef} makeDefault enabled={freeMode} enablePan={false} minDistance={1.55} maxDistance={36} minPolarAngle={.24} maxPolarAngle={Math.PI - .24} rotateSpeed={.48} zoomSpeed={.7} dampingFactor={.075} enableDamping />
    <CameraJourneyController controlsRef={controlsRef} activeIndex={journeyIndex} requestToken={flightRequest} freeMode={freeMode} onFlightStart={onFlightStart} onArrive={onArrive} animationsPaused={animationsPaused} reducedMotion={reducedMotion} compact={compact} />
    </AnimationPauseContext.Provider>
  </>;
}
