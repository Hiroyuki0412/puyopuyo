import './ScorePanel.css';

interface Props {
  score: number;
  chain: number;
  maxChain: number;
  level: number;
}

export function ScorePanel({ score, chain, maxChain, level }: Props) {
  return (
    <div className="score-panel">
      <Stat label="SCORE" value={score.toLocaleString()} highlight={chain > 0} />
      <Stat label="LEVEL" value={String(level)} />
      <Stat label="CHAIN" value={chain > 0 ? `${chain}×` : '-'} highlight={chain >= 1} glow={chain >= 2} />
      <Stat label="BEST CHAIN" value={maxChain > 0 ? `${maxChain}×` : '-'} />
    </div>
  );
}

function Stat({ label, value, highlight, glow }: { label: string; value: string; highlight?: boolean; glow?: boolean }) {
  return (
    <div className={`stat${highlight ? ' highlight' : ''}${glow ? ' glow' : ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}
