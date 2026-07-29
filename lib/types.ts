export type Player = 'X' | 'O';

export type CellValue = Player | null;

export type GridSize = 3 | 4;

export interface Move {
  row: number;
  col: number;
  player: Player;
}

export interface Game {
  id: string;
  moves: Move[];
  winner: Player | null;
  isDraw: boolean;
  isCompleted: boolean;
  gridSize: GridSize;
  createdAt: string;
}

export interface GameState {
  currentPlayer: Player;
  moves: Move[];
  winner: Player | null;
  isDraw: boolean;
  isCompleted: boolean;
  gridSize: GridSize;
}