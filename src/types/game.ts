export type PuyoColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple';
export type Cell = { color: PuyoColor | null; isPopping?: boolean; popDelay?: number; isGhost?: boolean };
export type Board = Cell[][];

export type Rotation = 0 | 1 | 2 | 3;

export interface FallingPair {
  mainX: number;
  mainY: number;
  mainColor: PuyoColor;
  subColor: PuyoColor;
  rotation: Rotation; // 0=sub above, 1=sub right, 2=sub below, 3=sub left
}

export interface GameState {
  board: Board;
  fallingPair: FallingPair | null;
  nextPair: { mainColor: PuyoColor; subColor: PuyoColor };
  score: number;
  chain: number;
  maxChain: number;
  level: number;
  lines: number;
  phase: 'falling' | 'locking' | 'popping' | 'gameover' | 'idle';
  isPopping: boolean;
}

export const BOARD_COLS = 6;
export const BOARD_ROWS = 13; // 12 visible + 1 hidden top
export const VISIBLE_ROWS = 12;
export const COLORS: PuyoColor[] = ['red', 'blue', 'green', 'yellow', 'purple'];
