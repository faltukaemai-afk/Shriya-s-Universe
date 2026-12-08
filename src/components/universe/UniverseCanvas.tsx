'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect, useState, type MutableRefObject } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import UniverseScene from './UniverseScene';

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
  finaleActive: boolean;
  lowPowerMode: boolean;
  onReady: () => void;
};

export default function UniverseCanvas({ controlsRef, onPlanetSelect, discoveredStarIds, onStarDiscover, journeyIndex, flightRequest, freeMode, onFlightStart, onArrive, animationsPaused, reducedMotion, finaleActive, lowPowerMode, onReady }: Props) {
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 700px), (pointer: coarse)');
    const update = () => setCompact(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return <div className="canvas-layer">
    <Canvas dpr={compact || lowPowerMode ? 1 : [1, 1.45]} camera={{ position: [0, 2.7, compact ? 19 : 15], fov: compact ? 58 : 37, near: 0.1, far: 100 }} gl={{ antialias: !compact && !lowPowerMode, alpha: false, powerPreference: lowPowerMode ? 'low-power' : 'high-performance' }} onCreated={({ gl }) => { gl.setClearColor('#070812'); gl.toneMappingExposure = 1.16; requestAnimationFrame(onReady); }}>
      <Suspense fallback={null}><UniverseScene controlsRef={controlsRef} onPlanetSelect={onPlanetSelect} discoveredStarIds={discoveredStarIds} onStarDiscover={onStarDiscover} journeyIndex={journeyIndex} flightRequest={flightRequest} freeMode={freeMode} onFlightStart={onFlightStart} onArrive={onArrive} animationsPaused={animationsPaused} reducedMotion={reducedMotion} compact={compact} finaleActive={finaleActive} lowPowerMode={lowPowerMode} /></Suspense>
    </Canvas>
  </div>;
}
