
export enum TreeState {
  SCATTERED = 'SCATTERED',
  TREE_SHAPE = 'TREE_SHAPE'
}

export interface PositionData {
  vec: [number, number, number];
}

export interface DualPosition {
  tree: [number, number, number];
  scatter: [number, number, number];
  scale: number;
  rotation: [number, number, number];
  color?: string;
  type?: 'gift' | 'sphere-gold' | 'sphere-green' | 'ribbon' | 'star' | 'bell' | 'candy';
}
