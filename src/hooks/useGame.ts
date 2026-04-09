import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameState, FallingPair } from '../types/game';
import { BOARD_ROWS } from '../types/game';
import {
  createEmptyBoard, randomPair, movePair, rotatePair,
  lockPair, applyGravity, findAndPop, clearPopped,
  calcScore, isGameOver, createInitialPair, getSubPosition,
} from '../utils/gameLogic';

const BASE_INTERVAL = 800;
const MIN_INTERVAL = 150;

export interface LandingCell { row: number; col: number }
export interface ChainEvent  { chain: number; id: number }

function getDropInterval(level: number): number {
  return Math.max(MIN_INTERVAL, BASE_INTERVAL - level * 60);
}

export function useGame() {
  const [state, setState] = useState<GameState>(() => {
    const next = randomPair();
    return {
      board: createEmptyBoard(),
      fallingPair: null,
      nextPair: next,
      score: 0,
      chain: 0,
      maxChain: 0,
      level: 1,
      lines: 0,
      phase: 'idle',
      isPopping: false,
    };
  });

  // --- effect states (UI only, not game logic) ---
  const [isLanding, setIsLanding]       = useState(false);
  const [landingCells, setLandingCells] = useState<LandingCell[]>([]);
  const [chainEvent, setChainEvent]     = useState<ChainEvent | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const dropTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chainTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const landTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (dropTimer.current)  clearTimeout(dropTimer.current);
    if (chainTimer.current) clearTimeout(chainTimer.current);
    if (landTimer.current)  clearTimeout(landTimer.current);
  }, []);

  const spawnPair = useCallback(() => {
    const s = stateRef.current;
    const pair: FallingPair = {
      ...createInitialPair(),
      mainColor: s.nextPair.mainColor,
      subColor:  s.nextPair.subColor,
    };
    const next = randomPair();

    if (isGameOver(s.board)) {
      setState(prev => ({ ...prev, phase: 'gameover' }));
      return;
    }

    setChainEvent(null);
    setState(prev => ({
      ...prev,
      fallingPair: pair,
      nextPair: next,
      chain: 0,
      phase: 'falling',
    }));
  }, []);

  const processChain = useCallback((board: ReturnType<typeof createEmptyBoard>, chain: number) => {
    const gravity = applyGravity(board);
    const { board: popped, poppedCount } = findAndPop(gravity);

    if (poppedCount === 0) {
      if (isGameOver(gravity)) {
        setState(prev => ({ ...prev, board: gravity, phase: 'gameover', fallingPair: null }));
        return;
      }
      setState(prev => ({
        ...prev,
        board: gravity,
        phase: 'falling',
        isPopping: false,
        maxChain: Math.max(prev.maxChain, chain - 1),
      }));
      chainTimer.current = setTimeout(spawnPair, 300);
      return;
    }

    // Fire chain popup event
    setChainEvent({ chain, id: Date.now() });

    const earned = calcScore(chain, poppedCount);
    setState(prev => {
      const totalLines = prev.lines + poppedCount;
      const level = Math.floor(totalLines / 20) + 1;
      return {
        ...prev,
        board: popped,
        score: prev.score + earned,
        chain,
        lines: totalLines,
        level,
        phase: 'popping',
        isPopping: true,
      };
    });

    chainTimer.current = setTimeout(() => {
      const cleared = clearPopped(popped);
      processChain(cleared, chain + 1);
    }, 600);
  }, [spawnPair]);

  const lockAndProcess = useCallback(() => {
    const s = stateRef.current;
    if (!s.fallingPair) return;

    // Collect landing cell positions (visible row = board row - 1)
    const { mainX, mainY } = s.fallingPair;
    const sub = getSubPosition(s.fallingPair);
    const lands: LandingCell[] = [];
    if (mainY >= 1) lands.push({ row: mainY - 1, col: mainX });
    if (sub.y >= 1) lands.push({ row: sub.y - 1,  col: sub.x  });

    setIsLanding(true);
    setLandingCells(lands);
    if (landTimer.current) clearTimeout(landTimer.current);
    landTimer.current = setTimeout(() => {
      setIsLanding(false);
      setLandingCells([]);
    }, 350);

    const locked = lockPair(s.board, s.fallingPair);
    setState(prev => ({ ...prev, board: locked, fallingPair: null, phase: 'locking' }));
    chainTimer.current = setTimeout(() => processChain(locked, 1), 100);
  }, [processChain]);

  // Auto-drop
  useEffect(() => {
    if (state.phase !== 'falling' || !state.fallingPair) return;

    const interval = getDropInterval(state.level);
    dropTimer.current = setTimeout(() => {
      const s = stateRef.current;
      if (!s.fallingPair || s.phase !== 'falling') return;

      const moved = movePair(s.board, s.fallingPair, 0, 1);
      if (moved) {
        setState(prev => prev.fallingPair ? { ...prev, fallingPair: moved } : prev);
      } else {
        lockAndProcess();
      }
    }, interval);

    return () => { if (dropTimer.current) clearTimeout(dropTimer.current); };
  }, [state.phase, state.fallingPair, state.level, lockAndProcess]);

  const handleKey = useCallback((e: KeyboardEvent) => {
    const s = stateRef.current;
    if (s.phase !== 'falling' || !s.fallingPair) return;

    switch (e.code) {
      case 'ArrowLeft': {
        e.preventDefault();
        const moved = movePair(s.board, s.fallingPair, -1, 0);
        if (moved) setState(prev => ({ ...prev, fallingPair: moved }));
        break;
      }
      case 'ArrowRight': {
        e.preventDefault();
        const moved = movePair(s.board, s.fallingPair, 1, 0);
        if (moved) setState(prev => ({ ...prev, fallingPair: moved }));
        break;
      }
      case 'ArrowDown': {
        e.preventDefault();
        const moved = movePair(s.board, s.fallingPair, 0, 1);
        if (moved) {
          setState(prev => ({ ...prev, fallingPair: moved }));
        } else {
          lockAndProcess();
        }
        break;
      }
      case 'ArrowUp':
      case 'KeyZ': {
        e.preventDefault();
        const rotated = rotatePair(s.board, s.fallingPair, 1);
        setState(prev => ({ ...prev, fallingPair: rotated }));
        break;
      }
      case 'KeyX': {
        e.preventDefault();
        const rotated = rotatePair(s.board, s.fallingPair, -1);
        setState(prev => ({ ...prev, fallingPair: rotated }));
        break;
      }
      case 'Space': {
        e.preventDefault();
        let pair = s.fallingPair;
        let moved = movePair(s.board, pair, 0, 1);
        while (moved) { pair = moved; moved = movePair(s.board, pair, 0, 1); }
        setState(prev => ({ ...prev, fallingPair: pair }));
        setTimeout(lockAndProcess, 50);
        break;
      }
    }
  }, [lockAndProcess]);

  const start = useCallback(() => {
    clearTimers();
    setIsLanding(false);
    setLandingCells([]);
    setChainEvent(null);
    const next = randomPair();
    const pair: FallingPair = {
      ...createInitialPair(),
      mainColor: next.mainColor,
      subColor:  next.subColor,
    };
    const nextNext = randomPair();
    setState({
      board: createEmptyBoard(),
      fallingPair: pair,
      nextPair: nextNext,
      score: 0,
      chain: 0,
      maxChain: 0,
      level: 1,
      lines: 0,
      phase: 'falling',
      isPopping: false,
    });
  }, [clearTimers]);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  // Render board with falling pair + ghost overlaid
  const displayBoard = useCallback(() => {
    const s = stateRef.current;
    const board = s.board.map(row => row.map(cell => ({ ...cell })));
    if (s.fallingPair) {
      const { mainX, mainY, mainColor, subColor } = s.fallingPair;
      const sub = getSubPosition(s.fallingPair);
      if (mainY >= 0 && mainY < BOARD_ROWS) board[mainY][mainX] = { color: mainColor };
      if (sub.y >= 0 && sub.y < BOARD_ROWS)  board[sub.y][sub.x]  = { color: subColor };

      // Ghost piece
      let ghost = s.fallingPair;
      let next = movePair(s.board, ghost, 0, 1);
      while (next) { ghost = next; next = movePair(s.board, ghost, 0, 1); }
      if (ghost.mainY !== mainY || ghost.mainX !== mainX) {
        const gSub = getSubPosition(ghost);
        if (ghost.mainY >= 0 && !board[ghost.mainY][ghost.mainX].color)
          board[ghost.mainY][ghost.mainX] = { color: mainColor, isGhost: true };
        if (gSub.y >= 0 && !board[gSub.y][gSub.x].color)
          board[gSub.y][gSub.x] = { color: subColor, isGhost: true };
      }
    }
    return board;
  }, []);

  return { state, displayBoard, start, isLanding, landingCells, chainEvent };
}
