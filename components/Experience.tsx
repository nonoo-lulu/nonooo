import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { Ornaments } from './Ornaments';
import { Trunk } from './Trunk';
import { Lights } from './Lights';
import { StarTopper } from './StarTopper';
import { Snow } from './Snow';
import { TreeState } from '../types';
import { COLORS } from '../constants';

interface ExperienceProps {
  treeState: TreeState;
}

/**
 * TreeEmitter: 圣诞树粒子发射器根节点
 * 负责统一所有子部件（树叶、树干、装饰物、灯光）的旋转与基础位移逻辑。
 */
const TreeEmitter: React.FC<{ state: TreeState }> = ({ state }) => {
  const emitterRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (emitterRef.current) {
      // 全局旋转：模拟发射器的自转，所有子级装饰物自动继承此变换
      emitterRef.current.rotation.y += delta * 0.05;
    }
  });

  return (
    <group ref={emitterRef} name="ChristmasTreeEmitter" position={[0, 0, 0]}>
      {/* 核心骨架：树干 */}
      <Trunk state={state} />
      
      {/* 主粒子系统：树叶 */}
      <Foliage state={state} />
      
      {/* 绑定在发射器上的装饰粒子：彩带、铃铛、糖果、球形装饰 */}
      <Ornaments state={state} />
      
      {/* 绑定在发射器上的灯光系统 */}
      <Lights state={state} />
      
      {/* 树顶星（父级绑定） */}
      <StarTopper state={state} />
    </group>
  );
};

export const Experience: React.FC<ExperienceProps> = ({ treeState }) => {
  return (
    <div className="w-full h-screen">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: false, toneMappingExposure: 1.0 }}
      >
        <PerspectiveCamera makeDefault position={[0, 0, 65]} fov={45} />
        
        <OrbitControls 
          enablePan={false} 
          maxPolarAngle={Math.PI / 1.6} 
          minDistance={20}
          maxDistance={90}
          autoRotate={treeState === TreeState.TREE_SHAPE}
          autoRotateSpeed={0.3}
          target={[0, 0, 0]}
        />

        <fogExp2 attach="fog" args={['#010201', 0.025]} />

        <directionalLight 
          position={[-10, 10, -10]} 
          intensity={1.5} 
          color="#cceeff" 
        />

        <spotLight 
          position={[10, 20, 15]} 
          angle={0.2} 
          penumbra={0.4} 
          intensity={350} 
          color={COLORS.GOLD_LUMINOUS} 
          castShadow 
          shadow-bias={-0.0001}
          shadow-mapSize={[2048, 2048]}
        />
        
        <ambientLight intensity={0.1} color={COLORS.EMERALD_DEEP} />

        <Environment preset="city" environmentIntensity={0.8} />

        <color attach="background" args={['#000000']} />
        <Stars 
          radius={80} 
          depth={60} 
          count={8000} 
          factor={5} 
          saturation={0} 
          fade 
          speed={0.5} 
        />
        
        {/* 渲染已绑定的发射器 */}
        <TreeEmitter state={treeState} />
        
        <Snow />

        <EffectComposer enableNormalPass={false}>
          <Bloom 
            luminanceThreshold={0.9} 
            mipmapBlur 
            intensity={1.5} 
            radius={0.4}
          />
          <Noise opacity={0.06} />
          <Vignette eskil={false} offset={0.3} darkness={0.6} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};