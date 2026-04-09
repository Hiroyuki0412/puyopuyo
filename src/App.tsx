import { useEffect, useState } from 'react';
import { GameBoard }  from './components/GameBoard';
import { NextPiece }  from './components/NextPiece';
import { ScorePanel } from './components/ScorePanel';
import { ChainPopup } from './components/ChainPopup';
import { useGame }    from './hooks/useGame';
import './App.css';

export default function App() {
  const { state, displayBoard, start, isLanding, landingCells, chainEvent } = useGame();
  const [board, setBoard] = useState(state.board);

  useEffect(() => {
    setBoard(displayBoard());
  }, [state, displayBoard]);

  const isIdle = state.phase === 'idle';
  const isOver = state.phase === 'gameover';

  return (
    <div className="app">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />

      <div className="game-container">
        <header className="game-header">
          <h1 className="logo">ぷよぷよ</h1>
          <div className="logo-sub">PUYO PUYO</div>
        </header>

        <div className="game-layout">
          <ScorePanel
            score={state.score}
            chain={state.chain}
            maxChain={state.maxChain}
            level={state.level}
          />

          <div className="board-wrap">
            <GameBoard
              board={board}
              isPopping={state.isPopping}
              isLanding={isLanding}
              landingCells={landingCells}
            />

            {/* Chain popup — key rerenders on each new chain event */}
            {chainEvent && (
              <ChainPopup key={chainEvent.id} chain={chainEvent.chain} id={chainEvent.id} />
            )}

            {(isIdle || isOver) && (
              <div className="overlay">
                <div className="overlay-content">
                  {isOver ? (
                    <>
                      <div className="overlay-title">GAME OVER</div>
                      <div className="overlay-score">{state.score.toLocaleString()} pts</div>
                      {state.maxChain > 0 && (
                        <div className="overlay-chain">Best Chain: {state.maxChain}×</div>
                      )}
                    </>
                  ) : (
                    <div className="overlay-title">ぷよぷよ</div>
                  )}
                  <button className="start-btn" onClick={start}>
                    {isOver ? 'RETRY' : 'START'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="side-panel">
            <NextPiece
              mainColor={state.nextPair.mainColor}
              subColor={state.nextPair.subColor}
            />
            <div className="controls-hint">
              <div className="hint-title">CONTROLS</div>
              <div className="hint-row"><kbd>← →</kbd> Move</div>
              <div className="hint-row"><kbd>↑</kbd> / <kbd>Z</kbd> Rotate CW</div>
              <div className="hint-row"><kbd>X</kbd> Rotate CCW</div>
              <div className="hint-row"><kbd>↓</kbd> Soft drop</div>
              <div className="hint-row"><kbd>Space</kbd> Hard drop</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
