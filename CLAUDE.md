# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server (localhost:5173)
npm run build    # Type-check + production build → dist/
npm run preview  # Serve the production build locally
```

## Architecture

React + TypeScript + Vite. No external game libraries — all logic is pure TypeScript.

### Data flow

```
useGame (hook)
  ├── GameState (phase machine: idle → falling → locking → popping → dropping → gameover)
  ├── auto-drop timer fires → movePair down or lockAndProcess()
  ├── lockAndProcess() → lockPair() → processChain() loop
  │     processChain: applyGravity → findAndPop → (if popped) setTimeout → clearPopped → repeat
  │                                              → (if none)  spawn next pair
  └── keyboard handler → movePair / rotatePair / hard drop
```

### Key files

| File | Purpose |
|------|---------|
| `src/types/game.ts` | All types + board constants (`BOARD_COLS=6`, `BOARD_ROWS=13`, `VISIBLE_ROWS=12`) |
| `src/utils/gameLogic.ts` | Pure functions: movement, rotation, gravity, flood-fill group detection, scoring |
| `src/hooks/useGame.ts` | All game state + timers; `displayBoard()` overlays the falling pair + ghost piece onto board snapshot |
| `src/components/GameBoard.tsx` | Renders 12×6 grid; hidden row 0 is sliced off before rendering |

### Board model

`Board` is a `Cell[][]` with `BOARD_ROWS=13` rows. Row 0 is hidden (spawn zone). Puyos fall from row 1. `displayBoard()` returns `board.slice(1)` with the active pair and ghost overlaid for rendering — the actual `state.board` never holds the falling pair.

### Phase machine

- `idle` → user clicks START → `falling`
- `falling` → pair locks → `locking` → `processChain` runs
- `processChain` animates pops (`popping` phase, 600 ms), then re-applies gravity and re-checks — chain counter increments each pass
- When no groups ≥ 4 remain → back to `falling` (new pair spawns after 300 ms)
- `gameover` when row 1 cols 2-3 are occupied at spawn time

### Scoring

`calcScore(chain, poppedCount)` = `10 × poppedCount × chainPower[chain]`  
Chain powers: `[0, 8, 16, 32, 64, 96, 128 …]` (doubles each step after 5)

### Rotation system

4 orientations (0=sub above, 1=sub right, 2=sub below, 3=sub left). `rotatePair` tries wall kicks `±1, ±2` columns before giving up.

---

## 要件定義

### 1. プロジェクト概要

| 項目 | 内容 |
|------|------|
| プロダクト名 | ぷよぷよ (Puyo Puyo) |
| 種別 | ブラウザ動作型パズルゲーム |
| 技術スタック | React 19 / TypeScript / Vite |
| 対象環境 | モダンブラウザ（Chrome / Firefox / Safari / Edge 最新版） |

---

### 2. 機能要件

#### 2-1. ゲームボード

| # | 要件 |
|---|------|
| F-01 | ボードは **6列 × 12行**（表示）とする。行0は非表示のスポーン専用領域 |
| F-02 | 各セルは「色付きぷよ」または「空」の2状態を持つ |
| F-03 | ぷよは常に重力に従い最下部へ落下する |

#### 2-2. ぷよペア

| # | 要件 |
|---|------|
| F-04 | 1操作単位は **メインぷよ + サブぷよ** の2個ペア |
| F-05 | ぷよの色は **赤・青・緑・黄・紫** の5色からランダム生成 |
| F-06 | スポーン位置はボード上部の列2〜3（0-indexed）とする |
| F-07 | ペアは4方向（上下左右）に回転可能（時計回り・反時計回り） |
| F-08 | 壁際での回転時はウォールキック（±1, ±2列）を試みる |
| F-09 | NEXT表示エリアに次のペアを1つ先まで表示する |

#### 2-3. 操作

| キー | 動作 |
|------|------|
| `←` / `→` | ペアを左右に1マス移動 |
| `↑` / `Z` | 時計回りに90°回転 |
| `X` | 反時計回りに90°回転 |
| `↓` | ソフトドロップ（1マス即時落下） |
| `Space` | ハードドロップ（最下部まで即時落下） |

#### 2-4. 消去・連鎖

| # | 要件 |
|---|------|
| F-10 | 同色のぷよが **4個以上隣接**（上下左右）した場合に消去する |
| F-11 | 消去後に上部のぷよが重力落下し、再度消去条件を満たした場合は **連鎖**とする |
| F-12 | 連鎖数に上限はない |
| F-13 | 消去アニメーション中は操作を受け付けない |

#### 2-5. スコア

| # | 要件 |
|---|------|
| F-14 | スコア計算式: `10 × 消去ぷよ数 × 連鎖係数` |
| F-15 | 連鎖係数: 1連鎖=8, 2連鎖=16, 3連鎖=32, 4連鎖=64, 5連鎖=96, 6連鎖=128… |
| F-16 | 現在のスコア・レベル・連鎖数・最大連鎖数を常時表示する |

#### 2-6. レベル・難易度

| # | 要件 |
|---|------|
| F-17 | 消去したぷよの累計数が **20個ごと**にレベルアップする |
| F-18 | 落下インターバル: `max(150ms, 800ms − level × 60ms)` |
| F-19 | 最大落下速度は **150ms/マス**（レベル11相当）で頭打ちとする |

#### 2-7. ゲームオーバー・リスタート

| # | 要件 |
|---|------|
| F-20 | スポーン位置（行1・列2〜3）にぷよが存在する状態でペアを生成しようとした場合にゲームオーバー |
| F-21 | ゲームオーバー画面で最終スコアと最大連鎖数を表示する |
| F-22 | RETRY ボタンで全状態をリセットしてゲームを再開できる |

---

### 3. 非機能要件

#### 3-1. パフォーマンス

| # | 要件 |
|---|------|
| NF-01 | 60fps を維持する（アニメーションに CSS Animation を使用し JS ループに依存しない） |
| NF-02 | 初回ロード時間 3秒以内（本番ビルド時） |

#### 3-2. UI / UX

| # | 要件 |
|---|------|
| NF-03 | ダークテーマ（背景 `#06060f`）を基調とし、ネオングロー配色でぷよを表現する |
| NF-04 | ぷよの出現・消滅に CSS アニメーションを付与し視覚的フィードバックを提供する |
| NF-05 | ゴーストピース（落下予測位置）を常時表示する |
| NF-06 | 連鎖発生時に画面フラッシュ演出を行う |
| NF-07 | キーボード操作のみでゲームが完結できること |

#### 3-3. 保守性

| # | 要件 |
|---|------|
| NF-08 | ゲームロジックは純粋関数として `gameLogic.ts` に分離し、React に依存しない |
| NF-09 | フェーズ管理は `GameState.phase` の状態機械として一元管理する |
| NF-10 | ボードサイズ・色数・速度定数は `types/game.ts` の定数として変更可能な形で定義する |

---

### 4. 状態遷移図

```
[idle]
  │ START クリック
  ▼
[falling] ──── ペアが底or既存ぷよに到達 ────▶ [locking]
  ▲                                               │
  │                                               │ lockPair()
  │                                         [processChain]
  │                                          │        │
  │                              消去なし    │        │ 消去あり
  │                              ◀──────────┘        ▼
  │                              スポーン        [popping] 600ms
  └────────────────────────────────────────        │
       新ペア生成(300ms後)                    clearPopped()
                                                   │
                                             applyGravity()
                                                   │
                                             ──▶ [processChain] (chain+1)

  ※ スポーン時に行1・列2〜3 が埋まっている場合
  ▼
[gameover]
```

---

### 5. 今後の拡張候補（対象外）

以下は現バージョンのスコープ外とする。実装する場合は本要件定義を更新すること。

- タッチ / スワイプ操作対応
- BGM・効果音
- ハイスコアのローカル永続化（`localStorage`）
- ぷよぷよ通ルールへの対応（おじゃまぷよ）
- 2人対戦モード
