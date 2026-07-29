import packageJson from '../package.json';

describe('package scripts', () => {
  it('uses TypeScript compiler for typecheck', () => {
    expect(packageJson.scripts.typecheck).toBe('tsc --noEmit');
  });
});
