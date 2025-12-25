import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';
import { generateLightsData } from '../utils';
import { MATH_CONSTS } from '../constants';

interface LightsProps {
  state: TreeState;
}

const LightsMaterial = {
  vertexShader: `
    attribute float size;
    attribute float phase;
    attribute float spiralOffset; // Position along the spiral wire
    
    varying vec3 vColor;
    varying float vPhase;
    varying float vSpiralOffset;
    
    void main() {
      vColor = color;
      vPhase = phase;
      vSpiralOffset = spiralOffset;
      
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vPhase;
    varying float vSpiralOffset;
    uniform float uTime;

    void main() {
      // 1. Circular Soft Particle
      float d = distance(gl_PointCoord, vec2(0.5));
      if (d > 0.5) discard;
      
      // Glow gradient (softer edges)
      float glow = 1.0 - (d * 2.0);
      glow = pow(glow, 1.5); 

      // --- ANIMATION LAYERS ---

      // Layer A: Base Breath (Slow, Global)
      float breath = 0.8 + 0.2 * sin(uTime * 1.5); 

      // Layer B: Twinkle (Fast, Individual)
      float twinkle = 0.5 + 0.5 * sin(uTime * 3.0 + vPhase);

      // Layer C: Chase Effect (The moving current along the wire)
      // Since vSpiralOffset is now physically ordered along the spiral,
      // this creates a perfect "running light" effect.
      float chaseSpeed = 4.0;
      // Reverse direction (-) so it goes bottom-up or top-down as desired.
      float chaseWave = sin(vSpiralOffset - uTime * chaseSpeed);
      
      // Sharpen the wave so only a section is "Bright"
      float chase = smoothstep(0.8, 1.0, chaseWave); 

      // --- COMPOSITION ---
      
      // Base brightness
      float brightness = 0.7; 
      
      // Add Twinkle 
      brightness += twinkle * 0.3;
      
      // Add Chase (Strong highlight)
      brightness += chase * 3.0;

      // Apply Global Breath
      brightness *= breath;

      // Final Color
      vec3 finalColor = vColor * brightness;

      // Ensure center of particle is hot/white if very bright
      if (brightness > 2.0) {
        finalColor = mix(finalColor, vec3(1.0), 0.6);
      }

      gl_FragColor = vec4(finalColor, glow);
    }
  `
};

export const Lights: React.FC<LightsProps> = ({ state }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  const uniforms = useRef({
    uTime: { value: 0 }
  });

  const { treePositions, scatterPositions, colors, phases, spiralOffsets, sizes } = useMemo(
    () => generateLightsData(MATH_CONSTS.LIGHT_COUNT), 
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
    uniforms.current.uTime.value = time;

    const targetBuffer = state === TreeState.TREE_SHAPE ? treePositions : scatterPositions;
    const geometry = pointsRef.current.geometry;
    const dampSpeed = state === TreeState.TREE_SHAPE ? 2.0 : 0.8;

    for (let i = 0; i < MATH_CONSTS.LIGHT_COUNT; i++) {
      const i3 = i * 3;
      
      let tx = targetBuffer[i3];
      let ty = targetBuffer[i3+1];
      let tz = targetBuffer[i3+2];

      if (state === TreeState.TREE_SHAPE) {
        // Sync with Foliage Macro Sway
        const heightFactor = Math.max(0, (ty + 15) * 0.025); 
        const windTime = time * 0.8;

        tx += Math.cos(windTime + ty * 0.1) * heightFactor;
        tz += Math.sin(windTime * 0.9 + ty * 0.1) * heightFactor * 0.5;

        // Ensure lights stay "stuck" to their relative spiral position
        // We do LESS random jitter here to keep the line clean
      } else {
        // Scattered floating
        tx += Math.sin(time * 0.25 + i) * 0.03;
        ty += Math.cos(time * 0.35 + i) * 0.03;
        tz += Math.sin(time * 0.3 + i) * 0.03;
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
        <bufferAttribute attach="attributes-phase" count={phases.length} array={phases} itemSize={1} />
        <bufferAttribute attach="attributes-spiralOffset" count={spiralOffsets.length} array={spiralOffsets} itemSize={1} />
        <bufferAttribute attach="attributes-size" count={sizes.length} array={sizes} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={LightsMaterial.vertexShader}
        fragmentShader={LightsMaterial.fragmentShader}
        uniforms={uniforms.current}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};