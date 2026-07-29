import { readFileSync } from 'fs';
import { join } from 'path';

function readProjectFile(path: string): string {
  return readFileSync(join(process.cwd(), path), 'utf8');
}

describe('Next.js App Router structure', () => {
  it('keeps the route page as a server component that delegates client gameplay', () => {
    const page = readProjectFile('app/page.tsx');
    const client = readProjectFile('app/TicTacToeClient.tsx');

    expect(page.startsWith("'use client';")).toBe(false);
    expect(page).toContain("import TicTacToeClient from './TicTacToeClient';");
    expect(client.startsWith("'use client';")).toBe(true);
  });
});
