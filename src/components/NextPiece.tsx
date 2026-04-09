import type { PuyoColor } from '../types/game';
import './NextPiece.css';

const COLOR_MAP: Record<string, string> = {
  red: '#ff4466', blue: '#4488ff', green: '#44ee88',
  yellow: '#ffdd22', purple: '#cc44ff',
};

interface Props {
  mainColor: PuyoColor;
  subColor: PuyoColor;
}

export function NextPiece({ mainColor, subColor }: Props) {
  return (
    <div className="next-piece">
      <div className="next-label">NEXT</div>
      <div className="next-preview">
        <div className="next-puyo" style={{ '--c': COLOR_MAP[subColor] } as React.CSSProperties} />
        <div className="next-puyo" style={{ '--c': COLOR_MAP[mainColor] } as React.CSSProperties} />
      </div>
    </div>
  );
}
