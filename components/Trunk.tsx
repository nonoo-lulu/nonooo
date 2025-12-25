import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';
import { generateTrunkData } from '../utils';
import { MATH_CONSTS } from '../constants';

interface TrunkProps {
  state: TreeState;
}

const TrunkMaterial = {
  vertexShader: `
    attribute float size;
    varying vec3 vColor;
    varying vec3 vPos;
    void main() {
      vColor = color;
      vPos = position;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    void main() {
      // Circular particle with soft edges
      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);
      if (dist > 0.5) discard;

      // Organic Soft Falloff
      // Instead of linear 1.0-dist, use a curve to make it look fuzzier (moss/bark texture)
      float strength = smoothstep(0.5, 0.2, dist);
      
      // Slight noise/variation could go here, but simple smoothstep works best for 'fuzzy' volume
      
      gl_FragColor = vec4(vColor * 1.2, strength * 0.9);
    }
  `
};

export const Trunk: React.FC<TrunkProps> = ({ state }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const { treePositions, scatterPositions, colors, sizes } = useMemo(
    () => generateTrunkData(MATH_CONSTS.TRUNK_PARTICLE_COUNT), 
    []
  );

  const currentPositions = useMemo(() => new Float32Array(scatterPositions), [scatterPositions]);

  useLayoutEffect(() => {
    if (pointsRef.current) {
      pointsRef.current.geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(currentPositions, 3)
      );
    }
  }, [currentPositions]);

  useFrame((stateThree, delta) => {
    if (!pointsRef.current) return;
    const time = stateThree.clock.elapsedTime;
    const targetBuffer = state === TreeState.TREE_SHAPE ? treePositions : scatterPositions;
    const geometry = pointsRef.current.geometry;
    
    // Trunk is stiffer/heavier, moves faster to position but sways less
    const dampSpeed = state === TreeState.TREE_SHAPE ? 2.5 : 1.0;

    for (let i = 0; i < MATH_CONSTS.TRUNK_PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      
      let tx = targetBuffer[i3];
      let ty = targetBuffer[i3+1];
      let tz = targetBuffer[i3+2];

      if (state === TreeState.TREE_SHAPE) {
        // Match Macro Sway from Foliage but stiffer (0.5x amplitude)
        const heightFactor = Math.max(0, (ty + 15) * 0.012); // Less leverage than foliage
        const windTime = time * 0.8;
        
        tx += Math.cos(windTime + ty * 0.1) * heightFactor;
        tz += Math.sin(windTime * 0.9 + ty * 0.1) * heightFactor * 0.5;
        
        // Very minimal micro noise
        tx += Math.cos(time * 2.0 + i) * 0.005; 
      } else {
        // Scattered drift
        tx += Math.sin(time * 0.1 + i) * 0.02;
        ty += Math.cos(time * 0.15 + i) * 0.02;
        tz += Math.sin(time * 0.1 + i) * 0.02;
      }

      currentPositions[i3] = THREE.MathUtils.damp(currentPositions[i3], tx, dampSpeed, delta);
      currentPositions[i3+1] = THREE.MathUtils.damp(currentPositions[i3+1], ty, dampSpeed, delta);
      currentPositions[i3+2] = THREE.MathUtils.damp(currentPositions[i3+2], tz, dampSpeed, delta);
    }

    geometry.attributes.position.needsUpdate = true;
    // Rotation removed here; handled by parent TreeGroup
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-color" count={colors.length / 3} array={colors} itemSize={3} />
        <bufferAttribute attach="attributes-size" count={sizes.length} array={sizes} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={TrunkMaterial.vertexShader}
        fragmentShader={TrunkMaterial.fragmentShader}
        vertexColors
        // Changed to transparent for fuzzy edges
        transparent={true} 
        depthWrite={false} // Disable depth write to allow proper internal blending of fuzzy particles
        blending={THREE.NormalBlending} // Normal blending handles opacity accumulation better for solid-ish objects
      />
    </points>
  );
};