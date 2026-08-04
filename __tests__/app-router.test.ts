import { readFileSync } from 'fs';
import { join } from 'path';

function readProjectFile(relativePath: string): string {
  return readFileSync(join(process.cwd(), relativePath), 'utf8');
}

describe('Next.js App Router structure', () => {
  it('keeps the route page as a server component that delegates client gameplay', () => {
    const page = readProjectFile('app/page.tsx');
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(page.startsWith("'use client';")).toBe(false);
    expect(page).toContain("import TicTacToeClient from './TicTacToeClient';");
    expect(client.startsWith("'use client';")).toBe(true);
  });

  it('labels board cells for accessible quick play', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('function getCellAriaLabel(row: number, col: number, value: Player | null): string');
    expect(client).toContain('return `Row ${row + 1}, column ${col + 1}, ${cellValue}`;');
    expect(client).toContain('aria-label={getCellAriaLabel(row, col, value)}');
  });

  it('styles occupied or waiting board cells as unavailable so move validation is clear', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('function getCellClass(value: Player | null, isDisabled: boolean): string');
    expect(client).toContain("const interactionClass = isDisabled ? 'cursor-not-allowed' : 'hover:scale-105 active:scale-95';");
    expect(client).toContain('getCellClass(value, isCellDisabled)');
  });

  it('shows grid-size-aware quick-play instructions so testers can complete a match quickly', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('function getQuickPlayInstructions(gridSize: GridSize): string');
    expect(client).toContain('return `Get ${gridSize} in a row to win. X always starts.`;');
    expect(client).toContain('{getQuickPlayInstructions(game.gridSize)}');
  });

  it('constrains the responsive app shell while keeping controls mobile-first', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full');
    expect(client).toContain('flex flex-col sm:flex-row gap-4 justify-center mb-6');
    expect(client).toContain('max-w-[80px] sm:max-w-[100px]');
  });

  it('declares a mobile viewport for responsive App Router rendering', () => {
    const layout = readProjectFile('app/layout.tsx');

    expect(layout).toContain("import type { Metadata, Viewport } from 'next';");
    expect(layout).toContain('export const viewport: Viewport = {');
    expect(layout).toContain('width: \'device-width\'');
    expect(layout).toContain('initialScale: 1');
  });

  it('starts a new game with the currently selected grid size', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('setGame(previousGame => initializeGame(previousGame.gridSize));');
  });

  it('shows completed-game move counts in recent history cards', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('Move count');
    expect(client).toContain('{game.moves.length} moves');
  });

  it('shows an empty completed-game history state', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('No completed games yet. Finish a match to save it here.');
    expect(client).toContain('recentGames.length === 0');
  });

  it('clarifies that AI mode makes the player use X against random O moves', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('AI Mode (play X vs random O)');
  });

  it('shows a clear waiting message while the random AI is choosing a move', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('function getStatusMessage(state: GameState, isWaitingForAI: boolean): string');
    expect(client).toContain("return 'AI is choosing a move…';");
    expect(client).toContain('const statusMessage = getStatusMessage(state, isWaitingForAI);');
  });

  it('announces turn and result changes without requiring visual scanning', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('role="status"');
    expect(client).toContain('aria-live="polite"');
    expect(client).toContain('{statusMessage}');
  });

  it('labels the board region with the active grid size for assistive technology', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('function getBoardAriaLabel(gridSize: GridSize): string');
    expect(client).toContain('return `${gridSize} by ${gridSize} tic-tac-toe board`;');
    expect(client).toContain('role="group"');
    expect(client).toContain('aria-label={getBoardAriaLabel(game.gridSize)}');
  });

  it('wraps gameplay content in a main landmark for the App Router page', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('<main className="min-h-screen');
    expect(client).toContain('</main>');
  });

  it('uses modern Tailwind surfaces with visible focus states for the refreshed game UI', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('from-slate-950 via-indigo-950 to-sky-900');
    expect(client).toContain('backdrop-blur');
    expect(client).toContain('focus-visible:ring');
    expect(client).toContain('Next up');
  });

  it('lets completed history cards restore a saved board', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('onRestoreGame: (game: Game) => void;');
    expect(client).toContain('onClick={() => onRestoreGame(game)}');
    expect(client).toContain('setGame(savedGame);');
    expect(client).toContain('Restore saved board');
  });

  it('summarizes saved game details in restore labels for easier retrieval', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('function getRestoreGameAriaLabel(game: Game, createdAtLabel: string, resultLabel: string): string');
    expect(client).toContain('return `Restore saved board from ${createdAtLabel}: ${resultLabel}, ${game.gridSize} by ${game.gridSize}, ${game.moves.length} moves`;');
    expect(client).toContain('aria-label={getRestoreGameAriaLabel(game, createdAtLabel, result.label)}');
  });

  it('labels history controls as completed games so persistence is easy to understand', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain('View Completed Games');
    expect(client).toContain('Hide Completed Games');
    expect(client).toContain('Recent Completed Games');
  });

  it('exposes the completed games history toggle state to assistive technology', () => {
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(client).toContain("const COMPLETED_GAMES_HISTORY_ID = 'completed-games-history';");
    expect(client).toContain('aria-expanded={showGameHistory}');
    expect(client).toContain('aria-controls={COMPLETED_GAMES_HISTORY_ID}');
    expect(client).toContain('id={COMPLETED_GAMES_HISTORY_ID}');
  });
});
