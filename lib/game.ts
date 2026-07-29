import type { CellValue, Game, GameState, GridSize, Move, Player } from './types';

export type CellPosition = {
  row: number;
  col: number;
};

type GameResult = {
  winner: Player | null;
  isDraw: boolean;
  isCompleted: boolean;
};

export function createEmptyGrid(gridSize: GridSize): CellValue[][] {
  return Array.from({ length: gridSize }, () => Array<CellValue>(gridSize).fill(null));
}

export function createGridFromMoves(moves: Move[], gridSize: GridSize): CellValue[][] {
  const grid = createEmptyGrid(gridSize);

  for (const move of moves) {
    grid[move.row][move.col] = move.player;
  }

  return grid;
}

function getCurrentPlayer(moves: Move[]): Player {
  return moves.length % 2 === 0 ? 'X' : 'O';
}

function isPlayerTurn(game: Game, player: Player): boolean {
  return getCurrentPlayer(game.moves) === player;
}

function isInBounds(row: number, col: number, gridSize: GridSize): boolean {
  return row >= 0 && row < gridSize && col >= 0 && col < gridSize;
}

function isGridFull(grid: CellValue[][]): boolean {
  return grid.every(row => row.every(cell => cell !== null));
}

function checkLine(grid: CellValue[][], cells: CellPosition[]): Player | null {
  const firstCell = grid[cells[0].row][cells[0].col];

  if (firstCell === null) {
    return null;
  }

  const allCellsMatch = cells.every(cell => grid[cell.row][cell.col] === firstCell);
  return allCellsMatch ? firstCell : null;
}

function getRowCells(row: number, gridSize: GridSize): CellPosition[] {
  return Array.from({ length: gridSize }, (_, col) => ({ row, col }));
}

function getColumnCells(col: number, gridSize: GridSize): CellPosition[] {
  return Array.from({ length: gridSize }, (_, row) => ({ row, col }));
}

export function checkWinner(grid: CellValue[][], gridSize: GridSize): Player | null {
  for (let row = 0; row < gridSize; row++) {
    const winner = checkLine(grid, getRowCells(row, gridSize));
    if (winner) return winner;
  }

  for (let col = 0; col < gridSize; col++) {
    const winner = checkLine(grid, getColumnCells(col, gridSize));
    if (winner) return winner;
  }

  const mainDiagonal = Array.from({ length: gridSize }, (_, index) => ({ row: index, col: index }));
  const antiDiagonal = Array.from({ length: gridSize }, (_, index) => ({
    row: index,
    col: gridSize - 1 - index,
  }));

  return checkLine(grid, mainDiagonal) ?? checkLine(grid, antiDiagonal);
}

function getGameResult(grid: CellValue[][], gridSize: GridSize): GameResult {
  const winner = checkWinner(grid, gridSize);
  const draw = winner === null && isGridFull(grid);

  return {
    winner,
    isDraw: draw,
    isCompleted: winner !== null || draw,
  };
}

function isGameCompleted(game: Game, grid: CellValue[][]): boolean {
  return game.isCompleted || getGameResult(grid, game.gridSize).isCompleted;
}

export function isDraw(grid: CellValue[][], gridSize: GridSize): boolean {
  return checkWinner(grid, gridSize) === null && isGridFull(grid);
}

export function makePlayerMove(game: Game, row: number, col: number, player: Player): Game | null {
  if (!isPlayerTurn(game, player)) {
    return null;
  }

  return makeMove(game, row, col);
}

export function makeMove(game: Game, row: number, col: number): Game | null {
  const { moves, gridSize } = game;

  if (!isInBounds(row, col, gridSize)) {
    return null;
  }

  const grid = createGridFromMoves(moves, gridSize);
  const cellIsOccupied = grid[row][col] !== null;

  if (isGameCompleted(game, grid) || cellIsOccupied) {
    return null;
  }

  const currentPlayer = getCurrentPlayer(moves);
  const newMove: Move = { row, col, player: currentPlayer };
  const newMoves = [...moves, newMove];

  grid[row][col] = currentPlayer;

  const result = getGameResult(grid, gridSize);

  return {
    ...game,
    moves: newMoves,
    ...result,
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
  const grid = createGridFromMoves(game.moves, game.gridSize);
  const result = getGameResult(grid, game.gridSize);

  return {
    currentPlayer: getCurrentPlayer(game.moves),
    moves: game.moves,
    winner: result.winner,
    isDraw: result.isDraw,
    isCompleted: result.isCompleted || game.moves.length >= game.gridSize * game.gridSize,
    gridSize: game.gridSize,
  };
}

export function getRandomMoveForPlayer(game: Game, player: Player): CellPosition | null {
  const grid = createGridFromMoves(game.moves, game.gridSize);

  if (isGameCompleted(game, grid) || !isPlayerTurn(game, player)) {
    return null;
  }

  return getRandomMoveFromGrid(grid, game.gridSize);
}

export function getRandomMove(game: Game): CellPosition | null {
  const grid = createGridFromMoves(game.moves, game.gridSize);

  if (isGameCompleted(game, grid)) {
    return null;
  }

  return getRandomMoveFromGrid(grid, game.gridSize);
}

function getRandomMoveFromGrid(grid: CellValue[][], gridSize: GridSize): CellPosition | null {
  const emptyCells = getEmptyCells(grid, gridSize);

  if (emptyCells.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * emptyCells.length);
  return emptyCells[randomIndex];
}

function getEmptyCells(grid: CellValue[][], gridSize: GridSize): CellPosition[] {
  const emptyCells: CellPosition[] = [];

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      if (grid[row][col] === null) {
        emptyCells.push({ row, col });
      }
    }
  }

  return emptyCells;
}
