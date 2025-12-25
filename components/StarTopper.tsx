import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { damp3 } from 'maath/easing';
import { TreeState } from '../types';
import { COLORS, MATH_CONSTS } from '../constants';
import { getRandomSpherePoint } from '../utils';

interface StarTopperProps {
  state: TreeState;
}

export const StarTopper: React.FC<StarTopperProps> = ({ state }) => {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Static configuration
  // Calculated: 
  // Trunk Base (-15) + Trunk (8.0) - Overlap (2.5) = Foliage Base (-9.5)
  // Foliage Base (-9.5) + Tree Height (21.5) = Tip (12.0)
  const treePos = useMemo(() => new THREE.Vector3(0, 12.0, 0), []);
  const scatterPos = useMemo(() => {
    const p = getRandomSpherePoint(MATH_CONSTS.SCATTER_RADIUS);
    return new THREE.Vector3(p[0], p[1], p[2]);
  }, []);

  // Configuration for the 3D Faceted Star
  const numPoints = 5;
  const outerRadius = 1.8; 
  const innerRadius = 0.7; // Tighter inner radius creates sharper spikes
  const halfDepth = 0.6;   // Distance from center plane to front/back tip (Total thickness 1.2)

  // Generate Custom 3D Faceted Geometry
  const { geometry, tipPositions } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const vertices: number[] = [];
    const tips: THREE.Vector3[] = [];
    
    const startAngle = Math.PI / 2; // Point UP
    const step = (Math.PI * 2) / numPoints;

    // Helper to push a triangle (3 vertices * 3 coords)
    // We use non-indexed vertices to ensure flat shading works perfectly (hard edges)
    const pushTri = (v1: number[], v2: number[], v3: number[]) => {
      vertices.push(...v1, ...v2, ...v3);
    };

    // Center Spikes (The "High Points" of the star)
    const frontCenter = [0, 0, halfDepth];
    const backCenter = [0, 0, -halfDepth];

    for (let i = 0; i < numPoints; i++) {
        const angleO = startAngle + i * step;          // Current Outer Tip Angle
        const angleI = startAngle + i * step + step/2; // Current Inner Valley Angle
        const angleOnext = startAngle + (i + 1) * step; // Next Outer Tip Angle

        // Calculate positions on the flat plane (Z=0)
        // Outer Tip
        const ox = Math.cos(angleO) * outerRadius;
        const oy = Math.sin(angleO) * outerRadius;
        const O = [ox, oy, 0];
        tips.push(new THREE.Vector3(ox, oy, 0));

        // Inner Valley
        const ix = Math.cos(angleI) * innerRadius;
        const iy = Math.sin(angleI) * innerRadius;
        const I = [ix, iy, 0];

        // Next Outer Tip
        const onx = Math.cos(angleOnext) * outerRadius;
        const ony = Math.sin(angleOnext) * outerRadius;
        const Onext = [onx, ony, 0];

        // --- FRONT FACE CONSTRUCTION ---
        // Each sector has two triangles sloping up to the front center
        // Tri 1: Center -> Outer -> Inner
        pushTri(frontCenter, O, I);
        // Tri 2: Center -> Inner -> NextOuter
        pushTri(frontCenter, I, Onext);

        // --- BACK FACE CONSTRUCTION ---
        // Sloping down to back center. Winding order reversed for visibility.
        // Tri 1: CenterBack -> Inner -> Outer
        pushTri(backCenter, I, O);
        // Tri 2: CenterBack -> NextOuter -> Inner
        pushTri(backCenter, Onext, I);
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    
    return { geometry: geo, tipPositions: tips };
  }, []);

  useFrame((stateThree, delta) => {
    if (!groupRef.current || !meshRef.current) return;
    
    const time = stateThree.clock.elapsedTime;
    const isTree = state === TreeState.TREE_SHAPE;
    
    // 1. Position Transition
    const target = isTree ? treePos : scatterPos;
    damp3(groupRef.current.position, target, isTree ? 1.5 : 0.8, delta);

    // 2. Rotation Animation
    // Elegant slow spin, independent of tree
    groupRef.current.rotation.y += delta * 0.5;
    
    // Complex floating tilt
    groupRef.current.rotation.x = Math.sin(time * 0.8) * 0.15;
    groupRef.current.rotation.z = Math.cos(time * 0.6) * 0.1;

    // 3. Breathing Glow
    const breath = 1.0 + Math.sin(time * 2.0) * 0.3;
    
    if (meshRef.current.material instanceof THREE.MeshStandardMaterial) {
        meshRef.current.material.emissiveIntensity = breath;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Internal Light Source */}
      <pointLight 
        intensity={20} 
        distance={25} 
        color={COLORS.GOLD_LUMINOUS} 
        decay={2}
      />
      
      {/* 1. The 3D Faceted Star */}
      <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial 
          color={COLORS.GOLD_METALLIC}
          emissive={COLORS.GOLD_METALLIC}
          emissiveIntensity={0.2}
          metalness={1.0}
          roughness={0.1}     // Very shiny
          clearcoat={1.0}
          clearcoatRoughness={0.1}
          reflectivity={1}
          flatShading={true}  // CRITICAL: Gives the diamond-cut faceted look
          toneMapped={false} 
        />
      </mesh>

      {/* 2. Central Pearl/Core */}
      <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.35, 32, 32]} />
          <meshStandardMaterial 
            color="#FFFFFF"
            emissive="#FFFDD0"
            emissiveIntensity={2.0} 
            toneMapped={false}
            roughness={0.2}
            metalness={0.8}
          />
      </mesh>

      {/* 3. Tiny Detail Spheres on Tips */}
      {tipPositions.map((pos, i) => (
         <mesh key={i} position={pos}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial 
              color={COLORS.GOLD_LUMINOUS}
              emissive={COLORS.GOLD_LUMINOUS}
              emissiveIntensity={1.0}
            />
         </mesh>
      ))}

      {/* Halo / Aura Rings */}
      <mesh rotation={[0, 0, 0]}>
          <ringGeometry args={[2.0, 2.5, 64]} />
          <meshBasicMaterial 
              color={COLORS.GOLD_LUMINOUS} 
              transparent 
              opacity={0.1} 
              side={THREE.DoubleSide} 
              blending={THREE.AdditiveBlending}
          />
      </mesh>
      
      {/* Vertical Light Streak */}
      <mesh rotation={[0, 0, 0]} scale={[1, 4, 1]}>
          <planeGeometry args={[0.2, 4]} />
          <meshBasicMaterial 
              color={COLORS.GOLD_LUMINOUS} 
              transparent 
              opacity={0.08} 
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
          />
      </mesh>
    </group>
  );
};