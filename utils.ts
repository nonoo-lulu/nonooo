import * as THREE from 'three';
import { DualPosition } from './types';
import { MATH_CONSTS, COLORS, LIGHT_COLORS } from './constants';

const { TREE_HEIGHT, TREE_RADIUS, SCATTER_RADIUS, TRUNK_HEIGHT, TRUNK_RADIUS } = MATH_CONSTS;

// Helper: Point inside a sphere
export const getRandomSpherePoint = (radius: number): [number, number, number] => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.cbrt(Math.random()) * radius;
  
  const sinPhi = Math.sin(phi);
  return [
    r * sinPhi * Math.cos(theta),
    r * sinPhi * Math.sin(theta),
    r * Math.cos(phi)
  ];
};

// Helper: Point inside a Cone
export const getConePoint = (height: number, maxRadius: number, yBase: number): [number, number, number] => {
  const hNorm = 1 - Math.sqrt(Math.random());
  const y = yBase + hNorm * height;
  const rMaxAtHeight = maxRadius * (1 - hNorm);
  const angle = Math.random() * Math.PI * 2;
  const r = Math.sqrt(Math.random()) * rMaxAtHeight; 

  return [
    r * Math.cos(angle),
    y,
    r * Math.sin(angle)
  ];
};

/**
 * 核心形状算法升级：更圆润的轮廓
 * 放弃线性分段，改用平滑曲线。
 */
export const getCustomRadiusScale = (hNorm: number) => {
  // 1. 基础锥形衰减 (使用 0.6 幂次，使底部更开阔)
  const baseTaper = Math.pow(1.0 - hNorm, 0.6);
  
  // 2. 增加中间的“肉感” (在中下部产生轻微的向外凸起)
  // 当 hNorm 在 0.2 左右时，sin 值达到最大，产生圆润饱满的视觉效果
  const bulge = 1.0 + 0.18 * Math.sin(hNorm * Math.PI * 0.9);
  
  // 3. 顶部修正：确保尖端依然收拢
  const tipRefine = hNorm > 0.9 ? (1.0 - hNorm) * 10.0 : 1.0;

  return baseTaper * bulge * tipRefine * 1.05;
};

const snapToLayer = (h: number): number => {
  // 减少层级感的生硬度，使层与层之间更圆滑
  let zoneMin, zoneMax, layers;
  if (h < 0.3) { zoneMin=0.0; zoneMax=0.3; layers=6; }
  else if (h < 0.7) { zoneMin=0.3; zoneMax=0.7; layers=7; }
  else { zoneMin=0.7; zoneMax=1.0; layers=5; }
  
  const step = (zoneMax - zoneMin) / layers;
  const localH = h - zoneMin;
  const layerIdx = Math.floor(localH / step);
  const centeredH = zoneMin + (layerIdx + 0.5) * step;
  // 稍微增加垂直抖动，使层级边缘看起来是圆润的团簇而非锋利的线
  const jitter = (Math.random() - 0.5) * (step * 0.6); 
  return Math.max(0, Math.min(1, centeredH + jitter));
};

export const generateOrnamentData = (count: number): DualPosition[] => {
  const data: DualPosition[] = [];
  const trunkYBase = -15;
  const foliageYBase = trunkYBase + TRUNK_HEIGHT - 2.5; 
  const foliageHeight = TREE_HEIGHT; 

  // --- GIFTS ---
  const giftCount = 5 + Math.floor(Math.random() * 4);
  for (let i = 0; i < giftCount; i++) {
    const hNorm = Math.random() * 0.4; 
    const y = foliageYBase + hNorm * foliageHeight;
    const maxR = TREE_RADIUS * getCustomRadiusScale(hNorm);
    const r = TRUNK_RADIUS * 2.0 + Math.random() * (maxR * 0.4); 
    const angle = (i / giftCount) * Math.PI * 2 + Math.random() * 0.5;
    data.push({
      tree: [r * Math.cos(angle), y, r * Math.sin(angle)],
      scatter: getRandomSpherePoint(SCATTER_RADIUS),
      scale: 1.8 + Math.random() * 0.6,
      rotation: [0, Math.random() * Math.PI, 0], 
      type: 'gift',
      color: COLORS.ACCENT_RED
    });
  }
  
  // --- MULTI-COLORED RIBBONS ---
  const ribbonCount = MATH_CONSTS.RIBBON_COUNT;
  const ribbonPalette = [
    "#8a0303", // Ruby Red
    "#FFD700", // Gold
    "#1a9c50", // Emerald
    "#0047AB", // Cobalt Blue
    "#9932CC", // Dark Orchid
    "#008080"  // Teal
  ];
  
  for (let i = 0; i < ribbonCount; i++) {
     const hNorm = 0.25 + Math.random() * 0.5; 
     const y = foliageYBase + hNorm * foliageHeight;
     const maxRadius = TREE_RADIUS * getCustomRadiusScale(hNorm);
     const r = maxRadius * (0.97 + Math.random() * 0.08); 
     const angle = (i / ribbonCount) * Math.PI * 2 * 3.0; 
     const rotY = -angle; 

     data.push({
        tree: [r * Math.cos(angle), y, r * Math.sin(angle)],
        scatter: getRandomSpherePoint(SCATTER_RADIUS),
        scale: 1.0 + Math.random() * 0.3,
        rotation: [Math.random() * 0.2, rotY, Math.random() * 0.2], 
        type: 'ribbon',
        color: ribbonPalette[i % ribbonPalette.length]
     });
  }

  // --- BELLS ---
  const bellCount = 5 + Math.floor(Math.random() * 4);
  for (let i = 0; i < bellCount; i++) {
     const hNorm = 0.05 + Math.random() * 0.45; 
     const snappedH = snapToLayer(hNorm);
     const y = foliageYBase + snappedH * foliageHeight;
     const maxRadius = TREE_RADIUS * getCustomRadiusScale(snappedH);
     const r = maxRadius * 0.92; 
     const angle = (i / bellCount) * Math.PI * 2 + Math.random(); 
     data.push({
        tree: [r * Math.cos(angle), y, r * Math.sin(angle)],
        scatter: getRandomSpherePoint(SCATTER_RADIUS),
        scale: 0.9 + Math.random() * 0.2,
        rotation: [0, Math.random() * Math.PI * 2, 0], 
        type: 'bell'
     });
  }

  // --- CANDIES ---
  const candyCount = 10 + Math.floor(Math.random() * 6);
  for (let i = 0; i < candyCount; i++) {
     const hNorm = 0.1 + Math.random() * 0.8; 
     const snappedH = snapToLayer(hNorm);
     const y = foliageYBase + snappedH * foliageHeight;
     const maxRadius = TREE_RADIUS * getCustomRadiusScale(snappedH);
     const r = maxRadius * (0.94 + Math.random() * 0.08);
     const angle = Math.random() * Math.PI * 2; 
     data.push({
        tree: [r * Math.cos(angle), y, r * Math.sin(angle)],
        scatter: getRandomSpherePoint(SCATTER_RADIUS),
        scale: 0.7 + Math.random() * 0.3,
        rotation: [Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI], 
        type: 'candy'
     });
  }

  // --- FILLER ---
  const usedCount = giftCount + ribbonCount + bellCount + candyCount;
  const remaining = Math.max(0, count - usedCount); 
  const smallGoldCount = Math.floor(remaining * 0.5);
  const glassCount = remaining - smallGoldCount;

  const getOrnamentPos = (minYRatio: number, maxYRatio: number, depth: number): [number, number, number] => {
    const rawH = minYRatio + Math.random() * (maxYRatio - minYRatio);
    const hNorm = snapToLayer(rawH);
    const y = foliageYBase + hNorm * foliageHeight;
    const maxRadius = TREE_RADIUS * getCustomRadiusScale(hNorm);
    const r = maxRadius * (depth + Math.random() * 0.1); 
    const angle = Math.random() * Math.PI * 2;
    return [r * Math.cos(angle), y, r * Math.sin(angle)];
  };

  for (let i = 0; i < smallGoldCount; i++) {
    data.push({
      tree: getOrnamentPos(0.1, 0.9, 0.96), 
      scatter: getRandomSpherePoint(SCATTER_RADIUS),
      scale: 0.4 + Math.random() * 0.3,
      rotation: [0, 0, 0],
      type: 'sphere-gold',
      color: COLORS.GOLD_METALLIC
    });
  }

  for (let i = 0; i < glassCount; i++) {
    data.push({
      tree: getOrnamentPos(0.0, 0.8, 0.92), 
      scatter: getRandomSpherePoint(SCATTER_RADIUS),
      scale: 0.5 + Math.random() * 0.4,
      rotation: [0, 0, 0],
      type: 'sphere-green',
      color: COLORS.EMERALD_LIGHT
    });
  }
  
  return data;
};

export const generateFoliageData = (totalCount: number) => {
  const treePositions = new Float32Array(totalCount * 3);
  const scatterPositions = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  const sizes = new Float32Array(totalCount);
  const cEmeraldDeep = new THREE.Color(COLORS.EMERALD_DEEP);
  const cEmeraldLight = new THREE.Color(COLORS.EMERALD_LIGHT);
  const cGold = new THREE.Color(COLORS.GOLD_METALLIC);
  const trunkYBase = -15;
  const foliageYBase = trunkYBase + TRUNK_HEIGHT - 2.5; 
  let globalIndex = 0;

  // 1. 内部填充：使树看起来更厚实（圆润的基础是丰满）
  const transitionCount = Math.floor(totalCount * 0.20); 
  for (let i = 0; i < transitionCount; i++) {
    const i3 = globalIndex * 3;
    const hNorm = Math.random() * 0.8;
    const y = foliageYBase + hNorm * TREE_HEIGHT;
    const maxR = TREE_RADIUS * getCustomRadiusScale(hNorm);
    // 内部粒子，填充树心
    const r = maxR * Math.pow(Math.random(), 0.5) * 0.7; 
    const angle = Math.random() * Math.PI * 2;
    treePositions[i3] = r * Math.cos(angle);
    treePositions[i3 + 1] = y;
    treePositions[i3 + 2] = r * Math.sin(angle);
    const [sx, sy, sz] = getRandomSpherePoint(SCATTER_RADIUS);
    scatterPositions[i3] = sx; scatterPositions[i3 + 1] = sy; scatterPositions[i3 + 2] = sz;
    colors[i3] = cEmeraldDeep.r; colors[i3 + 1] = cEmeraldDeep.g; colors[i3 + 2] = cEmeraldDeep.b;
    sizes[globalIndex] = 0.5 + Math.random() * 0.8;
    globalIndex++;
  }

  const remainingCount = totalCount - globalIndex;
  const zones = [
    { id: 'bottom', hMin: 0.0, hMax: 0.3, count: Math.floor(remainingCount * 0.40), sizeMult: 1.2, layerCount: 6 },
    { id: 'middle', hMin: 0.3, hMax: 0.7, count: Math.floor(remainingCount * 0.35), sizeMult: 1.0, layerCount: 7 },
    { id: 'top', hMin: 0.7, hMax: 1.0, count: Math.ceil(remainingCount * 0.25), sizeMult: 0.8, layerCount: 5 }
  ];

  zones.forEach(zone => {
    for (let i = 0; i < zone.count; i++) {
      if (globalIndex >= totalCount) break;
      const i3 = globalIndex * 3;
      let tx, ty, tz, hNorm, rNorm;

      const layerIdx = Math.floor(Math.random() * zone.layerCount);
      const layerStep = (zone.hMax - zone.hMin) / zone.layerCount;
      const layerBaseH = zone.hMin + layerIdx * layerStep;
      hNorm = layerBaseH + (layerStep * 0.5) + (Math.random() - 0.5) * layerStep * 0.5;
      hNorm = Math.max(zone.hMin, Math.min(zone.hMax, hNorm));
      
      const maxR = TREE_RADIUS * getCustomRadiusScale(hNorm);
      // 倾向于在边缘产生更多粒子，勾勒出圆润的弧线
      rNorm = 0.3 + 0.7 * Math.pow(Math.random(), 0.4); 
      const r = maxR * rNorm;
      const angle = Math.random() * Math.PI * 2;
      
      tx = r * Math.cos(angle);
      // 为外围粒子增加轻微的“下垂”偏移，模拟茂密的针叶向下垂落的丰满感
      const droop = (1.0 - hNorm) * rNorm * 0.6;
      ty = (foliageYBase + hNorm * TREE_HEIGHT) - droop;
      tz = r * Math.sin(angle);

      treePositions[i3] = tx; treePositions[i3 + 1] = ty; treePositions[i3 + 2] = tz;
      const [sx, sy, sz] = getRandomSpherePoint(SCATTER_RADIUS);
      scatterPositions[i3] = sx; scatterPositions[i3 + 1] = sy; scatterPositions[i3 + 2] = sz;
      
      const mixFactor = (rNorm * 0.7) + (hNorm * 0.3);
      let finalColor = cEmeraldDeep.clone().lerp(cEmeraldLight, mixFactor);
      if (Math.random() > 0.99) finalColor = cGold;
      colors[i3] = finalColor.r; colors[i3 + 1] = finalColor.g; colors[i3 + 2] = finalColor.b;
      sizes[globalIndex] = (0.8 + Math.random() * 1.5) * zone.sizeMult;
      globalIndex++;
    }
  });
  return { treePositions, scatterPositions, colors, sizes };
};

export const generateTrunkData = (totalCount: number) => {
  const treePositions = new Float32Array(totalCount * 3);
  const scatterPositions = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  const sizes = new Float32Array(totalCount);
  const trunkYBase = -15;
  const cTrunk = new THREE.Color(COLORS.TRUNK); 
  const cTrunkDark = new THREE.Color("#2A1A10"); 
  for (let i = 0; i < totalCount; i++) {
    const i3 = i * 3;
    const yRel = Math.random(); 
    const ty = trunkYBase + yRel * TRUNK_HEIGHT;
    const flare = 1.0 + Math.pow(Math.max(0, 1.0 - yRel * 4.0), 2.0) * 0.6; 
    const coreR = Math.sqrt(Math.random()); 
    const r = TRUNK_RADIUS * coreR * flare * (yRel > 0.8 ? 1.0 - (yRel - 0.8) * 3.0 : 1.0);
    const angle = Math.random() * Math.PI * 2;
    treePositions[i3] = r * Math.cos(angle); treePositions[i3 + 1] = ty; treePositions[i3 + 2] = r * Math.sin(angle);
    const [sx, sy, sz] = getRandomSpherePoint(SCATTER_RADIUS);
    scatterPositions[i3] = sx; scatterPositions[i3 + 1] = sy; scatterPositions[i3 + 2] = sz;
    let finalColor = cTrunkDark.clone().lerp(cTrunk, coreR * 0.8 + 0.2);
    colors[i3] = finalColor.r; colors[i3 + 1] = finalColor.g; colors[i3 + 2] = finalColor.b;
    sizes[i] = 0.8 + Math.random() * 0.7; 
  }
  return { treePositions, scatterPositions, colors, sizes };
};

export const generateLightsData = (totalCount: number) => {
  const treePositions = new Float32Array(totalCount * 3);
  const scatterPositions = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  const phases = new Float32Array(totalCount); 
  const spiralOffsets = new Float32Array(totalCount); 
  const sizes = new Float32Array(totalCount);
  const foliageYBase = -9.5; 
  for (let i = 0; i < totalCount; i++) {
    const i3 = i * 3;
    const t = i / totalCount;
    // 灯光也遵循圆润的轮廓
    const r = (getCustomRadiusScale(t) * TREE_RADIUS * 1.06); 
    const angle = t * 4.0 * Math.PI * 2;
    treePositions[i3] = r * Math.cos(angle); treePositions[i3 + 1] = foliageYBase + t * TREE_HEIGHT; treePositions[i3 + 2] = r * Math.sin(angle);
    const [sx, sy, sz] = getRandomSpherePoint(SCATTER_RADIUS);
    scatterPositions[i3] = sx; scatterPositions[i3 + 1] = sy; scatterPositions[i3 + 2] = sz;
    const c = new THREE.Color(LIGHT_COLORS[Math.floor(Math.random() * LIGHT_COLORS.length)]);
    colors[i3] = c.r; colors[i3 + 1] = c.g; colors[i3 + 2] = c.b;
    phases[i] = Math.random() * Math.PI * 2;
    spiralOffsets[i] = t * 4.0 * Math.PI * 2;
    sizes[i] = 1.8 + Math.random() * 1.5;
  }
  return { treePositions, scatterPositions, colors, phases, spiralOffsets, sizes };
};