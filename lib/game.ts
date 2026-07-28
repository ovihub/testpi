import { Game, GameState, Move, Player, GridSize, CellValue } from './types';

export function createEmptyGrid(gridSize: GridSize): CellValue[][] {
  return Array(gridSize).fill(null).map(() => Array(gridSize).fill(null));
}

function buildGridFromMoves(moves: Move[], gridSize: GridSize): CellValue[][] {
  const grid = createEmptyGrid(gridSize);
  for (const move of moves) {
    grid[move.row][move.col] = move.player;
  }
  return grid;
}

function getCellValue(grid: CellValue[][], row: number, col: number): CellValue {
  return grid[row][col];
}

function checkLine(grid: CellValue[][], cells: { row: number; col: number }[]): Player | null {
  const values = cells.map(c => getCellValue(grid, c.row, c.col));
  if (values.every(cell => cell === 'X')) return 'X';
  if (values.every(cell => cell === 'O')) return 'O';
  return null;
}

export function checkWinner(grid: CellValue[][], gridSize: GridSize): Player | null {
  // Check rows
  for (let i = 0; i < gridSize; i++) {
    const cells = Array.from({ length: gridSize }, (_, j) => ({ row: i, col: j }));
    const winner = checkLine(grid, cells);
    if (winner) return winner;
  }

  // Check columns
  for (let j = 0; j < gridSize; j++) {
    const cells = Array.from({ length: gridSize }, (_, i) => ({ row: i, col: j }));
    const winner = checkLine(grid, cells);
    if (winner) return winner;
  }

  // Check diagonals
  const diagonal1 = Array.from({ length: gridSize }, (_, i) => ({ row: i, col: i }));
  const diagonal2 = Array.from({ length: gridSize }, (_, i) => ({ row: i, col: gridSize - 1 - i }));

  const winner1 = checkLine(grid, diagonal1);
  if (winner1) return winner1;
  return checkLine(grid, diagonal2);
}

export function isDraw(grid: CellValue[][], gridSize: GridSize): boolean {
  if (checkWinner(grid, gridSize)) return false;
  return !grid.some(row => row.some(cell => cell === null));
}

export function makeMove(game: Game, row: number, col: number): Game | null {
  const { moves, gridSize, isCompleted } = game;

  if (isCompleted) return null;

  if (row < 0 || row >= gridSize || col < 0 || col >= gridSize) return null;

  const grid = buildGridFromMoves(moves, gridSize);

  if (grid[row][col] !== null) return null;

  const currentPlayer = moves.length % 2 === 0 ? 'X' : 'O';
  const newMove: Move = { row, col, player: currentPlayer };
  const newMoves = [...moves, newMove];

  grid[row][col] = currentPlayer;

  const winner = checkWinner(grid, gridSize);
  const draw = isDraw(grid, gridSize);
  const completed = winner !== null || draw;

  return {
    ...game,
    moves: newMoves,
    winner,
    isDraw: draw,
    isCompleted: completed,
  };
}

export function initializeGame(gridSize: GridSize = 3): Game {
  return {
    id: crypto.randomUUID(),
    moves: [],
    winner: null,
    isDraw: false,
    isCompleted: false,
    gridSize,
    createdAt: new Date().toISOString(),
  };
}

export function getGameState(game: Game): GameState {
  const grid = buildGridFromMoves(game.moves, game.gridSize);

  const currentPlayer = game.moves.length % 2 === 0 ? 'X' : 'O';
  const winner = checkWinner(grid, game.gridSize);
  const draw = isDraw(grid, game.gridSize);
  const completed = winner !== null || draw || game.moves.length >= game.gridSize * game.gridSize;

  return {
    currentPlayer,
    moves: game.moves,
    winner,
    isDraw: draw,
    isCompleted: completed,
    gridSize: game.gridSize,
  };
}

export function getRandomMove(game: Game): { row: number; col: number } | null {
  const grid = buildGridFromMoves(game.moves, game.gridSize);

  const emptyCells: { row: number; col: number }[] = [];
  for (let i = 0; i < game.gridSize; i++) {
    for (let j = 0; j < game.gridSize; j++) {
      if (grid[i][j] === null) {
        emptyCells.push({ row: i, col: j });
      }
    }
  }

  if (emptyCells.length === 0) return null;

  const randomIndex = Math.floor(Math.random() * emptyCells.length);
  return emptyCells[randomIndex];
}