import type { CSSProperties } from 'react';
import './ChainPopup.css';

interface Props {
  chain: number;
  id: number;
}

// Colors escalate with chain count
const CHAIN_COLORS = [
  '#44aaff',  // 1 — cool blue
  '#44ffcc',  // 2 — cyan-green
  '#ffdd22',  // 3 — gold
  '#ff8844',  // 4 — orange
  '#ff4488',  // 5 — hot pink
  '#cc44ff',  // 6+ — purple
];

export function ChainPopup({ chain, id }: Props) {
  const color     = CHAIN_COLORS[Math.min(chain - 1, CHAIN_COLORS.length - 1)];
  const excl      = '!'.repeat(Math.min(chain, 5));
  const fontSize  = Math.min(32 + chain * 7, 86);

  return (
    <div
      key={id}
      className="chain-popup"
      style={{ '--cp-color': color, fontSize: `${fontSize}px` } as CSSProperties}
    >
      <span className="chain-num">{chain}</span>
      <span className="chain-word"> Chain{excl}</span>
    </div>
  );
}
