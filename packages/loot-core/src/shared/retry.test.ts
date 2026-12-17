import { retry } from './retry';

describe('retry', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('backs off between attempts up to the configured maximum', async () => {
    vi.useFakeTimers({ now: 0 });
    const attempts: number[] = [];
    const result = retry(
      async (tryAgain, attempt) => {
        attempts.push(Date.now());
        if (attempt < 4) {
          tryAgain(new Error('busy'));
        }
        return attempt;
      },
      { retries: 3, minTimeout: 10, factor: 3, maxTimeout: 45 },
    );

    await vi.runAllTimersAsync();

    await expect(result).resolves.toBe(4);
    expect(attempts).toEqual([0, 10, 40, 85]);
  });

  it('rejects with the last error when retries are exhausted', async () => {
    vi.useFakeTimers();
    const first = new Error('first');
    const last = new Error('last');
    const write = vi.fn().mockRejectedValueOnce(first).mockRejectedValue(last);
    const result = retry(tryAgain => write().catch(tryAgain), { retries: 1 });
    const rejected = expect(result).rejects.toBe(last);

    await vi.runAllTimersAsync();

    await rejected;
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('tries once when retries are disabled', async () => {
    const error = new Error('busy');
    const write = vi.fn().mockRejectedValue(error);

    await expect(
      retry(tryAgain => write().catch(tryAgain), { retries: 0 }),
    ).rejects.toBe(error);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('propagates an ordinary rejection immediately', async () => {
    const error = new Error('invalid path');
    const write = vi.fn().mockRejectedValue(error);

    await expect(retry(write)).rejects.toBe(error);
    expect(write).toHaveBeenCalledTimes(1);
  });
});
