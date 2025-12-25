import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const SnowMaterial = {
  vertexShader: `
    uniform float uTime;
    uniform float uHeight; // Total height of the snow volume
    uniform float uYBase;  // Bottom Y position

    attribute float size;
    attribute float speed;
    attribute float randomOffset;

    varying float vAlpha;

    void main() {
      vec3 pos = position;
      
      // 1. Vertical Fall Logic (Looping)
      // Original Y is the seed. We subtract time * speed.
      float fallDist = uTime * speed;
      
      // Calculate current Y relative to the volume height (0 to uHeight)
      // We assume initial position.y is between 0 and uHeight
      float currentY = mod(pos.y - fallDist, uHeight);
      
      // Shift to world coordinates
      pos.y = currentY + uYBase;

      // 2. Lateral Sway (Wind)
      // Use randomOffset to make each flake sway differently
      float swayX = sin(uTime * 0.5 + randomOffset) * 1.5;
      float swayZ = cos(uTime * 0.3 + randomOffset * 2.0) * 1.5;
      
      pos.x += swayX;
      pos.z += swayZ;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // Scale size by distance
      gl_PointSize = size * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;

      // 3. Edge Fading (Soft enter/exit)
      // Fade out at the very top and very bottom of the volume to avoid popping
      float normalizedY = currentY / uHeight; // 0.0 to 1.0
      // Alpha is 1.0 in the middle, 0.0 at edges
      vAlpha = smoothstep(0.0, 0.1, normalizedY) * (1.0 - smoothstep(0.9, 1.0, normalizedY));
    }
  `,
  fragmentShader: `
    varying float vAlpha;

    void main() {
      // Soft circular particle
      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);
      if (dist > 0.5) discard;

      // Soft blur edge
      float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
      
      // Pure white snow, reduced opacity for subtlety
      gl_FragColor = vec4(1.0, 1.0, 1.0, alpha * vAlpha * 0.5);
    }
  `
};

export const Snow: React.FC = () => {
  const pointsRef = useRef<THREE.Points>(null);
  const uniforms = useRef({
    uTime: { value: 0 },
    uHeight: { value: 50.0 }, // Reduced height range (was 70) to keep snow closer to tree
    uYBase: { value: -20.0 }  // Adjusted base (was -25)
  });

  // Significantly reduced count to address "too many white particles"
  const count = 150;

  const { positions, sizes, speeds, randomOffsets } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const sp = new Float32Array(count);
    const rnd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      // Random spread around the tree
      // Radius ~35 to surround camera/tree
      const r = 35 * Math.sqrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      
      pos[i3] = r * Math.cos(theta);
      // Initial Y is spread across the full height (0 to 50) for the modulo logic
      pos[i3 + 1] = Math.random() * 50.0; 
      pos[i3 + 2] = r * Math.sin(theta);

      // Varied sizes for depth
      sz[i] = 1.0 + Math.random() * 2.5;
      
      // Varied fall speeds
      sp[i] = 2.0 + Math.random() * 3.0;

      // Random seed for sway
      rnd[i] = Math.random() * 100.0;
    }

    return { 
      positions: pos, 
      sizes: sz, 
      speeds: sp, 
      randomOffsets: rnd 
    };
  }, []);

  useFrame((state, delta) => {
    if (pointsRef.current) {
      uniforms.current.uTime.value += delta;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-size" count={count} array={sizes} itemSize={1} />
        <bufferAttribute attach="attributes-speed" count={count} array={speeds} itemSize={1} />
        <bufferAttribute attach="attributes-randomOffset" count={count} array={randomOffsets} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial 
        vertexShader={SnowMaterial.vertexShader}
        fragmentShader={SnowMaterial.fragmentShader}
        uniforms={uniforms.current}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};