import { Game, GameState, Move, Player, GridSize, CellValue } from './types';

export function createEmptyGrid(gridSize: GridSize): CellValue[][] {
  return Array(gridSize).fill(null).map(() => Array(gridSize).fill(null));
}

export function checkWinner(grid: CellValue[][], gridSize: GridSize): Player | null {
  // Check rows
  for (let i = 0; i < gridSize; i++) {
    const row = grid[i];
    if (row.every(cell => cell === 'X')) return 'X';
    if (row.every(cell => cell === 'O')) return 'O';
  }

  // Check columns
  for (let j = 0; j < gridSize; j++) {
    const column = grid.map(row => row[j]);
    if (column.every(cell => cell === 'X')) return 'X';
    if (column.every(cell => cell === 'O')) return 'O';
  }

  // Check diagonals
  const diagonal1: CellValue[] = [];
  const diagonal2: CellValue[] = [];
  for (let i = 0; i < gridSize; i++) {
    diagonal1.push(grid[i][i]);
    diagonal2.push(grid[i][gridSize - 1 - i]);
  }

  if (diagonal1.every(cell => cell === 'X')) return 'X';
  if (diagonal1.every(cell => cell === 'O')) return 'O';
  if (diagonal2.every(cell => cell === 'X')) return 'X';
  if (diagonal2.every(cell => cell === 'O')) return 'O';

  return null;
}

export function isDraw(grid: CellValue[][], gridSize: GridSize): boolean {
  // If there's a winner, it's not a draw
  if (checkWinner(grid, gridSize)) return false;
  
  // If there are empty cells, it's not a draw
  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      if (grid[i][j] === null) return false;
    }
  }
  
  return true;
}

export function makeMove(game: Game, row: number, col: number): Game | null {
  const { moves, gridSize, isCompleted } = game;
  
  // Can't make a move if game is completed
  if (isCompleted) return null;
  
  // Validate row and col are within bounds
  if (row < 0 || row >= gridSize || col < 0 || col >= gridSize) return null;
  
  // Check if cell is already occupied
  const grid = createEmptyGrid(gridSize);
  for (const move of moves) {
    grid[move.row][move.col] = move.player;
  }
  
  if (grid[row][col] !== null) return null;
  
  // Determine current player
  const currentPlayer = moves.length % 2 === 0 ? 'X' : 'O';
  
  const newMove: Move = { row, col, player: currentPlayer };
  const newMoves = [...moves, newMove];
  
  // Update grid with new move
  grid[row][col] = currentPlayer;
  
  // Check for winner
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
  const grid = createEmptyGrid(game.gridSize);
  for (const move of game.moves) {
    grid[move.row][move.col] = move.player;
  }
  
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
  const grid = createEmptyGrid(game.gridSize);
  for (const move of game.moves) {
    grid[move.row][move.col] = move.player;
  }
  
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