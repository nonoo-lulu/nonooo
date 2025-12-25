import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';
import { generateFoliageData } from '../utils';
import { MATH_CONSTS } from '../constants';

interface FoliageProps {
  state: TreeState;
}

const FoliageMaterial = {
  vertexShader: `
    attribute float size;
    varying vec3 vColor;
    varying vec3 vPos;
    varying float vDistToMouse; // Pass to fragment for coloring
    
    uniform float uTime;
    uniform vec3 uMouse;
    uniform float uHoverStrength;

    void main() {
      vPos = position;
      vec3 pos = position;

      // --- INTERACTION LOGIC ---
      // Calculate distance to mouse pointer in 3D space
      float dist = distance(pos, uMouse);
      vDistToMouse = dist;
      
      float radius = 6.0; // Interaction radius

      if (dist < radius && uHoverStrength > 0.01) {
        // Normalize distance (1.0 at center, 0.0 at edge)
        float influence = (1.0 - dist / radius);
        influence = smoothstep(0.0, 1.0, influence) * uHoverStrength;

        // 1. Repulsion (Push particles away slightly)
        vec3 pushDir = normalize(pos - uMouse);
        pos += pushDir * 1.5 * influence;

        // 2. Ripple / Wave Effect
        // Creates a sine wave moving outwards from the mouse
        float wave = sin(dist * 4.0 - uTime * 10.0);
        
        // Apply wave mainly to the normal direction (outward from tree center approximately)
        vec3 normalDir = normalize(vec3(pos.x, 0.0, pos.z));
        pos += normalDir * wave * 0.5 * influence;
      }
      
      vPos = pos; // Update varying for fragment shader if needed

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = size * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
      
      // Pass original color
      vColor = color;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying vec3 vPos;
    varying float vDistToMouse;
    
    uniform float uTime;
    uniform float uHoverStrength;

    void main() {
      // Circular soft particle
      float d = distance(gl_PointCoord, vec2(0.5));
      if (d > 0.5) discard;
      
      // Gradient glow
      float glow = 1.0 - (d * 2.0);
      glow = pow(glow, 2.0); 
      
      // Breathing Animation
      float breath = 0.85 + 0.15 * sin(uTime * 2.0 + vPos.y * 0.5 + vPos.x);

      // --- COLOR MIXING ---
      
      // 1. Base Logic: Emerald Green with slight hot center
      // Reduced white mix from 0.4 to 0.15 to prevent "white dots" noise on the tree
      vec3 hotColor = mix(vColor, vec3(1.0, 1.0, 0.9), 0.15); 
      vec3 finalColor = mix(hotColor, vColor, smoothstep(0.0, 0.45, d));
      
      // 2. Interaction Highlight
      // If mouse is close, mix in a magical gold/white energy
      if (uHoverStrength > 0.01 && vDistToMouse < 6.0) {
         float highlight = (1.0 - vDistToMouse / 6.0) * uHoverStrength;
         highlight = smoothstep(0.0, 1.0, highlight);
         
         // Add Gold/White tint to the affected area
         vec3 interactColor = vec3(1.0, 0.9, 0.5); // Luminous Gold
         finalColor = mix(finalColor, interactColor, highlight * 0.6);
         
         // Boost brightness
         breath += highlight * 0.5;
      }
      
      // Semi-transparent
      float alpha = glow * 0.9; 

      gl_FragColor = vec4(finalColor * 2.0 * breath, alpha);
    }
  `
};

export const Foliage: React.FC<FoliageProps> = ({ state }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  // Interaction State
  const mouseRef = useRef(new THREE.Vector3(0, 0, 0));
  const targetMouseRef = useRef(new THREE.Vector3(0, 0, 0));
  const hoverStrengthRef = useRef(0);
  const targetHoverStrengthRef = useRef(0);

  // Shader uniforms
  const uniforms = useRef({
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector3(0, 0, 0) },
    uHoverStrength: { value: 0 }
  });

  const { treePositions, scatterPositions, colors, sizes } = useMemo(
    () => generateFoliageData(MATH_CONSTS.PARTICLE_COUNT), 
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
    
    // --- UPDATE UNIFORMS & INTERACTION PHYSICS ---
    
    // Smoothly interpolate mouse position for shader
    mouseRef.current.lerp(targetMouseRef.current, 0.1);
    // Smoothly fade hover strength (fade out when mouse leaves)
    hoverStrengthRef.current = THREE.MathUtils.lerp(hoverStrengthRef.current, targetHoverStrengthRef.current, 0.1);

    uniforms.current.uTime.value = time;
    uniforms.current.uMouse.value.copy(mouseRef.current);
    uniforms.current.uHoverStrength.value = hoverStrengthRef.current;

    const targetBuffer = state === TreeState.TREE_SHAPE ? treePositions : scatterPositions;
    const geometry = pointsRef.current.geometry;
    
    const dampSpeed = state === TreeState.TREE_SHAPE ? 2.0 : 0.8;

    for (let i = 0; i < MATH_CONSTS.PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      
      let tx = targetBuffer[i3];
      let ty = targetBuffer[i3+1];
      let tz = targetBuffer[i3+2];

      // GLOBAL WIND & FLOAT ANIMATION
      if (state === TreeState.TREE_SHAPE) {
        // 1. Macro Sway
        const heightFactor = Math.max(0, (ty + 15) * 0.025); 
        const windTime = time * 0.8;
        tx += Math.cos(windTime + ty * 0.1) * heightFactor;
        tz += Math.sin(windTime * 0.9 + ty * 0.1) * heightFactor * 0.5; 

        // 2. Micro Flutter
        const flutterFreq = 2.0;
        const flutterAmp = 0.05; 
        const offset = i * 0.1;
        
        tx += Math.sin(time * flutterFreq + offset) * flutterAmp;
        ty += Math.cos(time * flutterFreq * 1.1 + offset) * flutterAmp; 
        tz += Math.sin(time * flutterFreq * 1.2 + offset) * flutterAmp;

      } else {
        // Scattered floating
        tx += Math.sin(time * 0.2 + i) * 0.02;
        ty += Math.cos(time * 0.3 + i) * 0.02;
        tz += Math.sin(time * 0.25 + i) * 0.02;
      }

      // NOTE: We do NOT apply the mouse ripple here in CPU. 
      // We apply base animation here, and let the Vertex Shader handle the ripple displacement.
      // This keeps performance high.

      currentPositions[i3] = THREE.MathUtils.damp(currentPositions[i3], tx, dampSpeed, delta);
      currentPositions[i3+1] = THREE.MathUtils.damp(currentPositions[i3+1], ty, dampSpeed, delta);
      currentPositions[i3+2] = THREE.MathUtils.damp(currentPositions[i3+2], tz, dampSpeed, delta);
    }

    geometry.attributes.position.needsUpdate = true;
    
    // Rotation removed here; handled by parent TreeGroup
  });

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (state !== TreeState.TREE_SHAPE) return;
    
    if (pointsRef.current) {
        const localPoint = pointsRef.current.worldToLocal(e.point.clone());
        targetMouseRef.current.copy(localPoint);
        targetHoverStrengthRef.current = 1.0;
    }
  };

  const handlePointerLeave = () => {
    targetHoverStrengthRef.current = 0.0;
  };

  return (
    <group>
      {/* 
        Interaction Proxy: Invisible shape that approximates the tree volume.
      */}
      {state === TreeState.TREE_SHAPE && (
        <mesh 
          visible={false} 
          position={[0, -1, 0]} // Approximate center adjustment
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          {/* Height 28, Radius 11 approx */}
          <coneGeometry args={[12, 30, 16]} /> 
        </mesh>
      )}

      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-color" count={colors.length / 3} array={colors} itemSize={3} />
          <bufferAttribute attach="attributes-size" count={sizes.length} array={sizes} itemSize={1} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={FoliageMaterial.vertexShader}
          fragmentShader={FoliageMaterial.fragmentShader}
          uniforms={uniforms.current}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
};