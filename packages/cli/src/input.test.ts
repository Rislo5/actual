import { readFileSync } from 'fs';

import { readJsonInput } from './input';

vi.mock('fs', () => ({ readFileSync: vi.fn() }));

describe('readJsonInput', () => {
  it.each([
    ['transactions.json', 'transactions.json'],
    ['-', 0],
  ] as const)('accepts a UTF-8 BOM from --file %s', (file, source) => {
    vi.mocked(readFileSync).mockReturnValueOnce('\uFEFF[{"amount":-2500}]');

    expect(readJsonInput({ file })).toEqual([{ amount: -2500 }]);
    expect(readFileSync).toHaveBeenLastCalledWith(source, 'utf-8');
  });

  it('preserves a byte order mark inside a JSON string', () => {
    vi.mocked(readFileSync).mockReturnValueOnce('{"notes":"a\uFEFFb"}');

    expect(readJsonInput({ file: '-' })).toEqual({ notes: 'a\uFEFFb' });
  });

  it('still rejects malformed JSON after a byte order mark', () => {
    vi.mocked(readFileSync).mockReturnValueOnce('\uFEFF[{');

    expect(() => readJsonInput({ file: '-' })).toThrow(SyntaxError);
  });
});
