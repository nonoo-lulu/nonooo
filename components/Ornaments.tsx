import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { damp3 } from 'maath/easing';
import { TreeState } from '../types';
import { generateOrnamentData } from '../utils';
import { MATH_CONSTS, COLORS } from '../constants';

interface OrnamentsProps {
  state: TreeState;
}

// 辅助函数：手动合并几何体
const mergeSimple = (geometries: THREE.BufferGeometry[], matrices: THREE.Matrix4[]) => {
  let totalVerts = 0;
  geometries.forEach(g => {
    if (g.attributes.position) totalVerts += g.attributes.position.count;
  });

  const mergedPos = new Float32Array(totalVerts * 3);
  const mergedNorm = new Float32Array(totalVerts * 3);
  const mergedUV = new Float32Array(totalVerts * 2);

  let offset = 0;
  const vec = new THREE.Vector3();
  const norm = new THREE.Vector3();

  geometries.forEach((g, i) => {
     const posAttr = g.attributes.position;
     const normAttr = g.attributes.normal;
     const uvAttr = g.attributes.uv;
     const mat = matrices[i];
     const normalMat = new THREE.Matrix3().getNormalMatrix(mat);

     for (let j = 0; j < posAttr.count; j++) {
        vec.fromBufferAttribute(posAttr, j);
        vec.applyMatrix4(mat);
        mergedPos[(offset + j) * 3] = vec.x;
        mergedPos[(offset + j) * 3 + 1] = vec.y;
        mergedPos[(offset + j) * 3 + 2] = vec.z;

        if (normAttr) {
            norm.fromBufferAttribute(normAttr, j);
            norm.applyNormalMatrix(normalMat).normalize();
            mergedNorm[(offset + j) * 3] = norm.x;
            mergedNorm[(offset + j) * 3 + 1] = norm.y;
            mergedNorm[(offset + j) * 3 + 2] = norm.z;
        }

        if (uvAttr) {
            mergedUV[(offset + j) * 2] = uvAttr.getX(j);
            mergedUV[(offset + j) * 2 + 1] = uvAttr.getY(j);
        }
     }
     offset += posAttr.count;
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUV, 2));
  return geo;
};

export const Ornaments: React.FC<OrnamentsProps> = ({ state }) => {
  // 实例化引用
  const giftBodyRef = useRef<THREE.InstancedMesh>(null);
  const giftLidRef = useRef<THREE.InstancedMesh>(null);
  const goldSpheresRef = useRef<THREE.InstancedMesh>(null);
  const greenSpheresRef = useRef<THREE.InstancedMesh>(null);
  const ribbonsRef = useRef<THREE.InstancedMesh>(null);
  const bellsRef = useRef<THREE.InstancedMesh>(null);
  const candiesRef = useRef<THREE.InstancedMesh>(null);

  const data = useMemo(() => generateOrnamentData(MATH_CONSTS.ORNAMENT_COUNT), []);
  
  const giftsData = useMemo(() => data.filter(d => d.type === 'gift'), [data]);
  const goldSpheresData = useMemo(() => data.filter(d => d.type === 'sphere-gold'), [data]);
  const greenSpheresData = useMemo(() => data.filter(d => d.type === 'sphere-green'), [data]);
  const ribbonsData = useMemo(() => data.filter(d => d.type === 'ribbon'), [data]);
  const bellsData = useMemo(() => data.filter(d => d.type === 'bell'), [data]);
  const candiesData = useMemo(() => data.filter(d => d.type === 'candy'), [data]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  const giftState = useRef(new Float32Array(giftsData.length * 6));
  const goldState = useRef(new Float32Array(goldSpheresData.length * 6));
  const greenState = useRef(new Float32Array(greenSpheresData.length * 6));
  const ribbonState = useRef(new Float32Array(ribbonsData.length * 6));
  const bellState = useRef(new Float32Array(bellsData.length * 6));
  const candyState = useRef(new Float32Array(candiesData.length * 6));

  const lidGeometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(1.1, 0.25, 1.1);
    geo.translate(0, 0.625, 0); 
    return geo;
  }, []);

  const ribbonGeometry = useMemo(() => {
    const curvePoints = [];
    const segments = 60;
    const height = 4.0;
    const turns = 2.0;
    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const angle = t * Math.PI * 2 * turns;
        const r = 0.3 + t * 0.4; 
        const y = (1 - t) * height - (height / 2);
        curvePoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const shape = new THREE.Shape();
    const width = 0.5;
    const thick = 0.05;
    shape.moveTo(-width/2, -thick/2);
    shape.lineTo(width/2, -thick/2);
    shape.lineTo(width/2, thick/2);
    shape.lineTo(-width/2, thick/2);
    const geo = new THREE.ExtrudeGeometry(shape, {
        extrudePath: curve,
        steps: segments * 2,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.05,
        bevelSegments: 4,
    });
    geo.center();
    return geo;
  }, []);

  const bellGeometry = useMemo(() => {
    const points = [];
    points.push(new THREE.Vector2(0.0, 0.5)); 
    points.push(new THREE.Vector2(0.2, 0.45));
    points.push(new THREE.Vector2(0.3, 0.35));
    points.push(new THREE.Vector2(0.25, 0.15));
    points.push(new THREE.Vector2(0.4, -0.4));
    points.push(new THREE.Vector2(0.35, -0.4));
    const latheGeo = new THREE.LatheGeometry(points, 32);
    const ringGeo = new THREE.TorusGeometry(0.08, 0.025, 8, 16);
    const mRing = new THREE.Matrix4().makeTranslation(0, 0.5, 0);
    const clapperGeo = new THREE.SphereGeometry(0.08, 16, 16);
    const mClapper = new THREE.Matrix4().makeTranslation(0, -0.2, 0);
    const merged = mergeSimple([latheGeo, ringGeo, clapperGeo], [new THREE.Matrix4(), mRing, mClapper]);
    merged.translate(0, -0.4, 0); 
    return merged;
  }, []);

  const { candyGeometry, candyTexture } = useMemo(() => {
    const bodyGeo = new THREE.CapsuleGeometry(0.12, 0.4, 4, 8);
    const topWrapGeo = new THREE.ConeGeometry(0.18, 0.25, 10, 2, true);
    topWrapGeo.translate(0, 0.32 + 0.125, 0); 
    const botWrapGeo = new THREE.ConeGeometry(0.18, 0.25, 10, 2, true);
    botWrapGeo.rotateX(Math.PI);
    botWrapGeo.translate(0, -(0.32 + 0.125), 0);
    const merged = mergeSimple([bodyGeo, topWrapGeo, botWrapGeo], [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()]);
    const size = 256;
    const data = new Uint8Array(4 * size);
    const cPink = new THREE.Color("#FFC0CB");
    const cYellow = new THREE.Color("#FFFACD");
    const cGreen = new THREE.Color("#98FF98");
    for (let i = 0; i < size; i++) {
        const t = i / size;
        let color = t < 0.5 ? cGreen.clone().lerp(cYellow, t * 2.0) : cYellow.clone().lerp(cPink, (t - 0.5) * 2.0);
        const stride = i * 4;
        data[stride] = color.r * 255; data[stride + 1] = color.g * 255; data[stride + 2] = color.b * 255; data[stride + 3] = 255;
    }
    const texture = new THREE.DataTexture(data, 1, size, THREE.RGBAFormat);
    texture.needsUpdate = true;
    return { candyGeometry: merged, candyTexture: texture };
  }, []);

  const initPositions = (dataset: any[], stateArray: Float32Array, mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return;
    dataset.forEach((d, i) => {
      const i6 = i * 6;
      stateArray[i6] = d.scatter[0]; stateArray[i6+1] = d.scatter[1]; stateArray[i6+2] = d.scatter[2];
      stateArray[i6+3] = d.rotation[0]; stateArray[i6+4] = d.rotation[1]; stateArray[i6+5] = d.rotation[2];
      
      if (d.color) {
        mesh.setColorAt(i, new THREE.Color(d.color));
      } else {
        mesh.setColorAt(i, new THREE.Color("#ffffff"));
      }
      
      dummy.position.set(d.scatter[0], d.scatter[1], d.scatter[2]);
      dummy.scale.set(d.scale, d.scale, d.scale);
      dummy.rotation.set(d.rotation[0], d.rotation[1], d.rotation[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  useLayoutEffect(() => {
    initPositions(giftsData, giftState.current, giftBodyRef.current);
    initPositions(giftsData, giftState.current, giftLidRef.current);
    initPositions(goldSpheresData, goldState.current, goldSpheresRef.current);
    initPositions(greenSpheresData, greenState.current, greenSpheresRef.current);
    initPositions(ribbonsData, ribbonState.current, ribbonsRef.current);
    initPositions(bellsData, bellState.current, bellsRef.current);
    initPositions(candiesData, candyState.current, candiesRef.current);
  }, [giftsData, goldSpheresData, greenSpheresData, ribbonsData, bellsData, candiesData]);

  useFrame((stateThree, delta) => {
    const time = stateThree.clock.elapsedTime;
    const isTree = state === TreeState.TREE_SHAPE;

    const updateLayer = (
      meshes: (THREE.InstancedMesh | null)[], 
      dataset: any[], 
      stateArray: Float32Array, 
      dampFactor: number, 
      swayIntensity: number
    ) => {
      for (let i = 0; i < dataset.length; i++) {
        const d = dataset[i];
        const i6 = i * 6;
        const targetPos = isTree ? d.tree : d.scatter;
        
        let swayX = 0, swayY = 0, swayZ = 0;
        let rotSwayX = 0, rotSwayZ = 0;
        
        if (isTree) {
          const heightFactor = Math.max(0, (targetPos[1] + 15) * 0.025); 
          const windTime = time * 0.8;
          swayX = Math.cos(windTime + targetPos[1] * 0.1) * heightFactor;
          swayZ = Math.sin(windTime * 0.9 + targetPos[1] * 0.1) * heightFactor * 0.5;
          swayY = Math.sin(time * 1.2 + i) * 0.05;

          if (d.type === 'ribbon' || d.type === 'bell' || d.type === 'candy') {
              rotSwayX = Math.cos(time * 1.5 + i) * 0.15;
              rotSwayZ = Math.sin(time * 1.2 + i) * 0.15;
          }
        } else {
            swayX = Math.sin(time * 0.3 + i) * 0.5;
            swayY = Math.cos(time * 0.2 + i) * 0.5;
            swayZ = Math.sin(time * 0.4 + i) * 0.5;
        }

        damp3(stateArray.subarray(i6, i6+3), [targetPos[0] + swayX, targetPos[1] + swayY, targetPos[2] + swayZ], dampFactor, delta);

        const targetRot = isTree 
          ? [d.rotation[0] + rotSwayX, d.rotation[1], d.rotation[2] + rotSwayZ] 
          : [time * 0.2 + i, time * 0.2 + i, i];
        
        damp3(stateArray.subarray(i6+3, i6+6), targetRot, dampFactor, delta);

        dummy.position.set(stateArray[i6], stateArray[i6+1], stateArray[i6+2]);
        dummy.rotation.set(stateArray[i6+3], stateArray[i6+4], stateArray[i6+5]);
        dummy.scale.set(d.scale, d.scale, d.scale);
        dummy.updateMatrix();

        meshes.forEach(mesh => { if (mesh) mesh.setMatrixAt(i, dummy.matrix); });
      }
      meshes.forEach(mesh => { if (mesh) mesh.instanceMatrix.needsUpdate = true; });
    };

    updateLayer([giftBodyRef.current, giftLidRef.current], giftsData, giftState.current, 1.5, 0.05);
    updateLayer([goldSpheresRef.current], goldSpheresData, goldState.current, 1.0, 0.1);
    updateLayer([greenSpheresRef.current], greenSpheresData, greenState.current, 1.0, 0.12);
    updateLayer([ribbonsRef.current], ribbonsData, ribbonState.current, 1.0, 0.2);
    updateLayer([bellsRef.current], bellsData, bellState.current, 1.2, 0.25);
    updateLayer([candiesRef.current], candiesData, candyState.current, 1.2, 0.2);
  });

  return (
    <group name="OrnamentsInstanceLayer">
      <group>
        <instancedMesh ref={giftBodyRef} args={[undefined, undefined, giftsData.length]} castShadow receiveShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshPhysicalMaterial color={COLORS.ACCENT_RED} roughness={0.3} metalness={0.4} clearcoat={0.5} />
        </instancedMesh>
        <instancedMesh ref={giftLidRef} args={[lidGeometry, undefined, giftsData.length]} castShadow receiveShadow>
            <meshPhysicalMaterial color={COLORS.GOLD_METALLIC} roughness={0.1} metalness={1.0} clearcoat={1.0} />
        </instancedMesh>
      </group>

      <instancedMesh ref={goldSpheresRef} args={[undefined, undefined, goldSpheresData.length]} castShadow>
        <sphereGeometry args={[1, 32, 32]} />
        <meshPhysicalMaterial color={COLORS.GOLD_METALLIC} metalness={1.0} roughness={0.05} clearcoat={1.0} envMapIntensity={3.0} />
      </instancedMesh>

      <instancedMesh ref={greenSpheresRef} args={[undefined, undefined, greenSpheresData.length]} castShadow>
        <sphereGeometry args={[1, 32, 32]} />
        <meshPhysicalMaterial color={COLORS.EMERALD_LIGHT} transmission={1.0} opacity={1} metalness={0.1} roughness={0.01} ior={1.5} thickness={3.0} attenuationColor={COLORS.EMERALD_DEEP} attenuationDistance={5.0} envMapIntensity={2.0} clearcoat={1.0} />
      </instancedMesh>

      {/* 彩带：使用实例化颜色，打造珠宝色调的多彩效果 */}
      <instancedMesh ref={ribbonsRef} args={[ribbonGeometry, undefined, ribbonsData.length]} castShadow receiveShadow>
         <meshPhysicalMaterial 
            metalness={0.8} 
            roughness={0.2} 
            clearcoat={1.0} 
            clearcoatRoughness={0.1}
            envMapIntensity={2.0}
            side={THREE.DoubleSide} 
         />
      </instancedMesh>

      <instancedMesh ref={bellsRef} args={[bellGeometry, undefined, bellsData.length]} castShadow receiveShadow>
         <meshPhysicalMaterial color={COLORS.GOLD_METALLIC} metalness={1.0} roughness={0.15} clearcoat={1.0} />
      </instancedMesh>

      <instancedMesh ref={candiesRef} args={[candyGeometry, undefined, candiesData.length]} castShadow receiveShadow>
         <meshPhysicalMaterial map={candyTexture} roughness={0.4} metalness={0.1} transmission={0.1} clearcoat={1.0} />
      </instancedMesh>
    </group>
  );
};