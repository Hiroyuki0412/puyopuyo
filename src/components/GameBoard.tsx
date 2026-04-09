import type { Board, PuyoColor } from '../types/game';
import type { LandingCell } from '../hooks/useGame';
import { ParticleCanvas } from './ParticleCanvas';
import type { PoppingCell } from './ParticleCanvas';
import './GameBoard.css';

const COLOR_MAP: Record<string, string> = {
  red:    '#ff4466',
  blue:   '#4488ff',
  green:  '#44ee88',
  yellow: '#ffdd22',
  purple: '#cc44ff',
};

interface Props {
  board: Board;
  isPopping: boolean;
  isLanding: boolean;
  landingCells: LandingCell[];
}

export function GameBoard({ board, isPopping, isLanding, landingCells }: Props) {
  const visibleRows = board.slice(1); // skip hidden row 0

  // Build landing set for O(1) lookup
  const landingSet = new Set(landingCells.map(({ row, col }) => `${row},${col}`));

  // Extract popping cells (with color) for particles
  const poppingCells: PoppingCell[] = [];
  visibleRows.forEach((row, ri) =>
    row.forEach((cell, ci) => {
      if (cell.isPopping && cell.color)
        poppingCells.push({ row: ri, col: ci, color: cell.color as PuyoColor });
    })
  );

  return (
    <div className={`game-board${isLanding ? ' shaking' : ''}`}>
      <div className="board-grid">
        {visibleRows.map((row, ri) =>
          row.map((cell, ci) => {
            const color    = cell.color ? COLOR_MAP[cell.color] : null;
            const isGhost  = !!cell.isGhost;
            const isFilled = !!cell.color && !isGhost;
            const isLand   = landingSet.has(`${ri},${ci}`);

            const cls = [
              'cell',
              isFilled            ? 'filled'  : '',
              isGhost             ? 'ghost'   : '',
              cell.isPopping      ? 'popping' : '',
              isLand && isFilled  ? 'landing' : '',
            ].filter(Boolean).join(' ');

            return (
              <div
                key={`${ri}-${ci}`}
                className={cls}
                style={color ? {
                  '--puyo-color': color,
                  '--pop-delay':  `${cell.popDelay ?? 0}ms`,
                } as React.CSSProperties : {}}
              />
            );
          })
        )}
      </div>

      <ParticleCanvas poppingCells={poppingCells} />
      {isPopping && <div className="chain-flash" />}
    </div>
  );
}
