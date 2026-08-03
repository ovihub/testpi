import { 
  createEmptyGrid, 
  checkWinner, 
  isDraw, 
  makeMove, 
  makePlayerMove,
  initializeGame, 
  getGameState,
  getRandomMove,
  getRandomMoveForPlayer,
  getAvailableMoves
} from '../lib/game';
import { Game, Player, GridSize, CellValue } from '../lib/types';

describe('Tic-Tac-Toe Game Logic', () => {
  describe('createEmptyGrid', () => {
    it('should create a 3x3 grid filled with nulls', () => {
      const grid = createEmptyGrid(3);
      expect(grid).toHaveLength(3);
      expect(grid[0]).toHaveLength(3);
      expect(grid.every(row => row.every(cell => cell === null))).toBe(true);
    });

    it('should create a 4x4 grid filled with nulls', () => {
      const grid = createEmptyGrid(4);
      expect(grid).toHaveLength(4);
      expect(grid[0]).toHaveLength(4);
      expect(grid.every(row => row.every(cell => cell === null))).toBe(true);
    });
  });

  describe('checkWinner', () => {
    it('should return null when no winner exists', () => {
      const grid = createEmptyGrid(3);
      expect(checkWinner(grid, 3)).toBeNull();
    });

    it('should detect X winner on first row', () => {
      const grid: CellValue[][] = [
        ['X', 'X', 'X'],
        [null, null, null],
        [null, null, null],
      ];
      expect(checkWinner(grid, 3)).toBe('X');
    });

    it('should detect O winner on first column', () => {
      const grid: CellValue[][] = [
        ['O', null, null],
        ['O', null, null],
        ['O', null, null],
      ];
      expect(checkWinner(grid, 3)).toBe('O');
    });

    it('should detect X winner on main diagonal', () => {
      const grid: CellValue[][] = [
        ['X', null, null],
        [null, 'X', null],
        [null, null, 'X'],
      ];
      expect(checkWinner(grid, 3)).toBe('X');
    });

    it('should detect O winner on anti-diagonal', () => {
      const grid: CellValue[][] = [
        [null, null, 'O'],
        [null, 'O', null],
        ['O', null, null],
      ];
      expect(checkWinner(grid, 3)).toBe('O');
    });

    it('should detect X winner on 4x4 grid', () => {
      const grid: CellValue[][] = [
        ['X', 'X', 'X', 'X'],
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
      ];
      expect(checkWinner(grid, 4)).toBe('X');
    });
  });

  describe('isDraw', () => {
    it('should return false when grid has empty cells', () => {
      const grid: CellValue[][] = [
        ['X', null, null],
        [null, 'O', null],
        [null, null, null],
      ];
      expect(isDraw(grid, 3)).toBe(false);
    });

    it('should return true when grid is full with no winner', () => {
      const grid: CellValue[][] = [
        ['X', 'O', 'X'],
        ['X', 'O', 'O'],
        ['O', 'X', 'X'],
      ];
      expect(isDraw(grid, 3)).toBe(true);
    });

    it('should return false when there is a winner', () => {
      const grid: CellValue[][] = [
        ['X', 'X', 'X'],
        ['O', 'O', null],
        [null, null, 'O'],
      ];
      expect(isDraw(grid, 3)).toBe(false);
    });
  });

  describe('makePlayerMove', () => {
    it('should reject a move when the requested player is not the current turn', () => {
      const game = initializeGame(3);

      expect(makePlayerMove(game, 0, 0, 'O')).toBeNull();

      const afterXMove = makePlayerMove(game, 0, 0, 'X');
      expect(afterXMove).not.toBeNull();
      expect(afterXMove!.moves[0]).toEqual({ row: 0, col: 0, player: 'X' });
      expect(makePlayerMove(afterXMove!, 0, 1, 'X')).toBeNull();
    });
  });

  describe('makeMove', () => {
    it('should make a valid move and return updated game', () => {
      const game = initializeGame(3);
      const updated = makeMove(game, 0, 0);
      expect(updated).not.toBeNull();
      expect(updated!.moves).toHaveLength(1);
      expect(updated!.moves[0]).toEqual({ row: 0, col: 0, player: 'X' });
    });

    it('should alternate players correctly', () => {
      const game = initializeGame(3);
      const afterFirstMove = makeMove(game, 0, 0);
      const afterSecondMove = makeMove(afterFirstMove!, 0, 1);
      expect(afterSecondMove!.moves[1].player).toBe('O');
    });

    it('should return null when trying to overwrite a cell', () => {
      const game = initializeGame(3);
      const afterFirstMove = makeMove(game, 0, 0);
      const overwriteAttempt = makeMove(afterFirstMove!, 0, 0);
      expect(overwriteAttempt).toBeNull();
    });

    it('should return null when game is completed', () => {
      const game = initializeGame(3);
      // Fill entire board with no winner (draw) - specific sequence that results in a draw
      const moves: { row: number; col: number }[] = [
        { row: 0, col: 0 }, { row: 0, col: 1 },
        { row: 1, col: 0 }, { row: 0, col: 2 },
        { row: 1, col: 1 }, { row: 2, col: 0 },
        { row: 1, col: 2 }, { row: 2, col: 1 },
        { row: 2, col: 2 },
      ];
      
      let currentGame: Game | null = game;
      for (const move of moves) {
        if (currentGame === null || currentGame.isCompleted) break;
        currentGame = makeMove(currentGame, move.row, move.col);
      }
      
      // The game should be completed after all moves
      expect(currentGame).not.toBeNull();
      expect(currentGame!.isCompleted).toBe(true);
      const afterCompletion = makeMove(currentGame!, 0, 0);
      expect(afterCompletion).toBeNull();
    });

    it('should reject moves when existing moves already complete the game', () => {
      const staleIncompleteGame: Game = {
        ...initializeGame(3),
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 0, player: 'O' },
          { row: 0, col: 1, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
        ],
        winner: null,
        isCompleted: false,
      };

      expect(makeMove(staleIncompleteGame, 2, 2)).toBeNull();
    });

    it('should detect winner and mark game as completed', () => {
      const game = initializeGame(3);
      let currentGame = game;
      currentGame = makeMove(currentGame, 0, 0)!; // X
      currentGame = makeMove(currentGame, 1, 0)!; // O
      currentGame = makeMove(currentGame, 0, 1)!; // X
      currentGame = makeMove(currentGame, 1, 1)!; // O
      currentGame = makeMove(currentGame, 0, 2)!; // X wins
      
      expect(currentGame!.winner).toBe('X');
      expect(currentGame!.isCompleted).toBe(true);
    });

    it('should return null for out of bounds moves', () => {
      const game = initializeGame(3);
      expect(makeMove(game, -1, 0)).toBeNull();
      expect(makeMove(game, 3, 0)).toBeNull();
      expect(makeMove(game, 0, -1)).toBeNull();
      expect(makeMove(game, 0, 3)).toBeNull();
    });
  });

  describe('initializeGame', () => {
    it('should create a new game with default 3x3 grid', () => {
      const game = initializeGame();
      expect(game.moves).toHaveLength(0);
      expect(game.winner).toBeNull();
      expect(game.isDraw).toBe(false);
      expect(game.isCompleted).toBe(false);
      expect(game.gridSize).toBe(3);
      expect(game.id).toBeDefined();
      expect(game.createdAt).toBeDefined();
    });

    it('should create a new game with 4x4 grid', () => {
      const game = initializeGame(4);
      expect(game.gridSize).toBe(4);
    });
  });

  describe('getGameState', () => {
    it('should return correct state for empty game', () => {
      const game = initializeGame(3);
      const state = getGameState(game);
      expect(state.currentPlayer).toBe('X');
      expect(state.moves).toHaveLength(0);
      expect(state.winner).toBeNull();
      expect(state.isDraw).toBe(false);
      expect(state.isCompleted).toBe(false);
    });

    it('should return correct state after one move', () => {
      const game = initializeGame(3);
      let currentGame = game;
      currentGame = makeMove(currentGame, 0, 0)!;
      
      const state = getGameState(currentGame);
      // After 1 move, next player should be 'O'
      expect(state.currentPlayer).toBe('O');
      expect(state.moves).toHaveLength(1);
    });

    it('should return correct state after two moves', () => {
      const game = initializeGame(3);
      let currentGame = game;
      currentGame = makeMove(currentGame, 0, 0)!; // X
      currentGame = makeMove(currentGame, 1, 1)!; // O
      
      const state = getGameState(currentGame);
      // After 2 moves, next player should be 'X'
      expect(state.currentPlayer).toBe('X');
      expect(state.moves).toHaveLength(2);
    });
  });

  describe('getAvailableMoves', () => {
    it('should return every empty cell in row-major order for an empty 3x3 board', () => {
      const game = initializeGame(3);

      expect(getAvailableMoves(game)).toEqual([
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
        { row: 1, col: 2 },
        { row: 2, col: 0 },
        { row: 2, col: 1 },
        { row: 2, col: 2 },
      ]);
    });

    it('should return unoccupied cells in row-major order for a partially occupied 4x4 board', () => {
      const game: Game = {
        ...initializeGame(4),
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 2, player: 'O' },
          { row: 3, col: 3, player: 'X' },
        ],
      };

      expect(getAvailableMoves(game)).toEqual([
        { row: 0, col: 1 },
        { row: 0, col: 2 },
        { row: 0, col: 3 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
        { row: 1, col: 3 },
        { row: 2, col: 0 },
        { row: 2, col: 1 },
        { row: 2, col: 2 },
        { row: 2, col: 3 },
        { row: 3, col: 0 },
        { row: 3, col: 1 },
        { row: 3, col: 2 },
      ]);
    });

    it('should return no cells for completed games with a winner or draw', () => {
      const winningGame: Game = {
        ...initializeGame(4),
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 0, player: 'O' },
          { row: 0, col: 1, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
          { row: 1, col: 2, player: 'O' },
          { row: 0, col: 3, player: 'X' },
        ],
        winner: 'X',
        isCompleted: true,
      };
      const drawGame: Game = {
        ...initializeGame(3),
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 0, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
          { row: 1, col: 0, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 1, col: 2, player: 'O' },
          { row: 2, col: 0, player: 'O' },
          { row: 2, col: 1, player: 'X' },
          { row: 2, col: 2, player: 'X' },
        ],
        isDraw: true,
        isCompleted: true,
      };

      expect(getAvailableMoves(winningGame)).toEqual([]);
      expect(getAvailableMoves(drawGame)).toEqual([]);
    });
  });

  describe('getRandomMoveForPlayer', () => {
    it('should only return a move when it is the requested player turn', () => {
      const game = initializeGame(3);

      expect(getRandomMoveForPlayer(game, 'O')).toBeNull();

      const afterHumanMove = makeMove(game, 0, 0)!;
      const aiMove = getRandomMoveForPlayer(afterHumanMove, 'O');

      expect(aiMove).not.toBeNull();
      expect(aiMove).not.toEqual({ row: 0, col: 0 });
    });

    it('should reject random player moves when existing moves already complete the game', () => {
      const staleIncompleteGame: Game = {
        ...initializeGame(3),
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 0, player: 'O' },
          { row: 0, col: 1, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
        ],
        winner: null,
        isCompleted: false,
      };

      expect(getRandomMoveForPlayer(staleIncompleteGame, 'O')).toBeNull();
    });
  });

  describe('getRandomMove', () => {
    it('should return null when the game is already completed', () => {
      const completedGame: Game = {
        ...initializeGame(3),
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 0, player: 'O' },
          { row: 0, col: 1, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
        ],
        winner: 'X',
        isCompleted: true,
      };

      expect(getRandomMove(completedGame)).toBeNull();
    });

    it('should return null when no empty cells exist', () => {
      const game = initializeGame(3);
      // Create a full board game manually
      const fullGame: Game = {
        ...game,
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 0, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
          { row: 1, col: 0, player: 'O' },
          { row: 1, col: 1, player: 'X' },
          { row: 1, col: 2, player: 'O' },
          { row: 2, col: 0, player: 'X' },
          { row: 2, col: 1, player: 'O' },
          { row: 2, col: 2, player: 'X' },
        ],
      };
      expect(getRandomMove(fullGame)).toBeNull();
    });

    it('should return a valid move for an empty board', () => {
      const game = initializeGame(3);
      const move = getRandomMove(game);
      expect(move).not.toBeNull();
      expect(move!.row).toBeGreaterThanOrEqual(0);
      expect(move!.row).toBeLessThan(3);
      expect(move!.col).toBeGreaterThanOrEqual(0);
      expect(move!.col).toBeLessThan(3);
    });
  });
});