'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CAMERA_DESTINATIONS } from '@/data/journey';

type Flight = {
  destinationId: string;
  elapsed: number;
  duration: number;
  startPosition: THREE.Vector3;
  endPosition: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
};

type Props = {
  controlsRef: MutableRefObject<OrbitControlsImpl | null>;
  activeIndex: number;
  requestToken: number;
  freeMode: boolean;
  onFlightStart: (id: string) => void;
  onArrive: (id: string) => void;
  animationsPaused: boolean;
  reducedMotion: boolean;
  compact: boolean;
};

export default function CameraJourneyController({ controlsRef, activeIndex, requestToken, freeMode, onFlightStart, onArrive, animationsPaused, reducedMotion, compact }: Props) {
  const camera = useThree((state) => state.camera);
  const flight = useRef<Flight | null>(null);

  useEffect(() => {
    if (freeMode) {
      flight.current = null;
      return;
    }
    const controls = controlsRef.current;
    const destination = CAMERA_DESTINATIONS[activeIndex];
    if (!controls || !destination) return;

    const startPosition = camera.position.clone();
    const startTarget = controls.target.clone();
    const viewDirection = startPosition.clone().sub(startTarget);
    if (viewDirection.lengthSq() < .0001) viewDirection.set(0, .12, 1);
    viewDirection.normalize();

    const endTarget = new THREE.Vector3(...destination.position);
    let viewDistance = destination.viewDistance;
    if (destination.id === 'final-message') {
      // Pull back into the shared scene, keeping the planets balanced around the closing card.
      endTarget.set(0, 0, -4);
      viewDistance = compact ? 19 : 16;
      viewDirection.set(0, 0, 1);
    } else if (destination.id === 'constellation') {
      // Offset the word into the open space to the right of the discovery card.
      endTarget.set(compact ? 3 : -1.8, compact ? -1.2 : 2.2, -20);
      viewDistance = compact ? 31.5 : 22;
      // On narrow screens, view from behind the constellation so the main world cannot occlude it.
      viewDirection.set(0, 0, compact ? -1 : 1);
    }
    const endPosition = endTarget.clone().addScaledVector(viewDirection, viewDistance);
    const distance = startTarget.distanceTo(endTarget);
    flight.current = {
      destinationId: destination.id,
      elapsed: 0,
      duration: reducedMotion ? .35 : THREE.MathUtils.clamp(2.5 + distance * .2, 2.8, 4.4),
      startPosition,
      endPosition,
      startTarget,
      endTarget,
    };
    onFlightStart(destination.id);
  }, [activeIndex, camera, compact, controlsRef, freeMode, onFlightStart, requestToken, reducedMotion]);

  useFrame((_, delta) => {
    if (freeMode || animationsPaused) return;
    const currentFlight = flight.current;
    const controls = controlsRef.current;
    if (!currentFlight || !controls) return;

    currentFlight.elapsed += delta;
    const progress = THREE.MathUtils.clamp(currentFlight.elapsed / currentFlight.duration, 0, 1);
    const eased = progress * progress * (3 - 2 * progress);
    camera.position.lerpVectors(currentFlight.startPosition, currentFlight.endPosition, eased);
    controls.target.lerpVectors(currentFlight.startTarget, currentFlight.endTarget, eased);
    controls.update();

    if (progress >= 1) {
      flight.current = null;
      onArrive(currentFlight.destinationId);
    }
  });

  return null;
}
