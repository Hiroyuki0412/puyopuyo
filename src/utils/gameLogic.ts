import type { Board, FallingPair, PuyoColor, Rotation } from '../types/game';
import { BOARD_COLS, BOARD_ROWS, COLORS } from '../types/game';

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, () =>
    Array.from({ length: BOARD_COLS }, () => ({ color: null }))
  );
}

export function randomColor(): PuyoColor {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

export function randomPair(): { mainColor: PuyoColor; subColor: PuyoColor } {
  return { mainColor: randomColor(), subColor: randomColor() };
}

export function getSubPosition(pair: FallingPair): { x: number; y: number } {
  const { mainX, mainY, rotation } = pair;
  switch (rotation) {
    case 0: return { x: mainX, y: mainY - 1 };
    case 1: return { x: mainX + 1, y: mainY };
    case 2: return { x: mainX, y: mainY + 1 };
    case 3: return { x: mainX - 1, y: mainY };
  }
}

export function isValidPosition(board: Board, pair: FallingPair): boolean {
  const { mainX, mainY } = pair;
  const sub = getSubPosition(pair);

  if (mainX < 0 || mainX >= BOARD_COLS || mainY >= BOARD_ROWS) return false;
  if (sub.x < 0 || sub.x >= BOARD_COLS || sub.y >= BOARD_ROWS) return false;
  if (mainY >= 0 && board[mainY][mainX].color !== null) return false;
  if (sub.y >= 0 && board[sub.y][sub.x].color !== null) return false;
  return true;
}

export function movePair(board: Board, pair: FallingPair, dx: number, dy: number): FallingPair | null {
  const moved = { ...pair, mainX: pair.mainX + dx, mainY: pair.mainY + dy };
  return isValidPosition(board, moved) ? moved : null;
}

export function rotatePair(board: Board, pair: FallingPair, dir: 1 | -1): FallingPair {
  const newRotation = ((pair.rotation + dir + 4) % 4) as Rotation;
  let rotated = { ...pair, rotation: newRotation };

  if (isValidPosition(board, rotated)) return rotated;

  // Wall kick
  const kicks = [1, -1, 2, -2];
  for (const kick of kicks) {
    const kicked = { ...rotated, mainX: rotated.mainX + kick };
    if (isValidPosition(board, kicked)) return kicked;
  }

  return pair; // Can't rotate
}

export function lockPair(board: Board, pair: FallingPair): Board {
  const newBoard = board.map(row => row.map(cell => ({ ...cell })));
  const { mainX, mainY, mainColor, subColor } = pair;
  const sub = getSubPosition(pair);

  if (mainY >= 0 && mainY < BOARD_ROWS) newBoard[mainY][mainX] = { color: mainColor };
  if (sub.y >= 0 && sub.y < BOARD_ROWS) newBoard[sub.y][sub.x] = { color: subColor };

  return newBoard;
}

export function applyGravity(board: Board): Board {
  const newBoard = createEmptyBoard();
  for (let col = 0; col < BOARD_COLS; col++) {
    const stack: PuyoColor[] = [];
    for (let row = BOARD_ROWS - 1; row >= 0; row--) {
      if (board[row][col].color !== null) stack.push(board[row][col].color as PuyoColor);
    }
    for (let i = 0; i < stack.length; i++) {
      newBoard[BOARD_ROWS - 1 - i][col] = { color: stack[i] };
    }
  }
  return newBoard;
}

function floodFill(board: Board, visited: boolean[][], row: number, col: number, color: PuyoColor): Array<{ row: number; col: number }> {
  if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) return [];
  if (visited[row][col]) return [];
  if (board[row][col].color !== color) return [];

  visited[row][col] = true;
  const group = [{ row, col }];
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  for (const [dr, dc] of dirs) {
    group.push(...floodFill(board, visited, row + dr, col + dc, color));
  }
  return group;
}

export interface PopResult {
  board: Board;
  poppedCount: number;
  groups: Array<{ row: number; col: number }>[];
}

export function findAndPop(board: Board): PopResult {
  const visited = Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLS).fill(false));
  const allGroups: Array<{ row: number; col: number }>[] = [];

  for (let row = 0; row < BOARD_ROWS; row++) {
    for (let col = 0; col < BOARD_COLS; col++) {
      const color = board[row][col].color;
      if (color && !visited[row][col]) {
        const group = floodFill(board, visited, row, col, color);
        if (group.length >= 4) allGroups.push(group);
      }
    }
  }

  if (allGroups.length === 0) return { board, poppedCount: 0, groups: [] };

  const newBoard = board.map(row => row.map(cell => ({ ...cell })));
  let poppedCount = 0;

  allGroups.forEach((group, gi) => {
    group.forEach(({ row, col }, i) => {
      newBoard[row][col] = { ...newBoard[row][col], isPopping: true, popDelay: gi * 50 + i * 20 };
      poppedCount++;
    });
  });

  return { board: newBoard, poppedCount, groups: allGroups };
}

export function clearPopped(board: Board): Board {
  return board.map(row =>
    row.map(cell => cell.isPopping ? { color: null } : { color: cell.color })
  );
}

export function calcScore(chain: number, poppedCount: number): number {
  const chainPower = [0, 8, 16, 32, 64, 96, 128, 160, 192, 224, 256, 512, 1024][Math.min(chain, 12)];
  return 10 * poppedCount * Math.max(chainPower, 1);
}

export function isGameOver(board: Board): boolean {
  return board[1][2].color !== null || board[1][3].color !== null;
}

export function createInitialPair(): FallingPair {
  return {
    mainX: 2,
    mainY: 1,
    mainColor: randomColor(),
    subColor: randomColor(),
    rotation: 0,
  };
}
