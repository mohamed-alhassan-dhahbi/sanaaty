import { validateEnv } from './env.schema';

describe('validateEnv', () => {
  it('applies safe defaults for optional values', () => {
    const config = validateEnv({});
    expect(config.PORT).toBe(3001);
    expect(config.AI_PROVIDER).toBe('gemini');
    expect(config.AI_REQUEST_TIMEOUT_MS).toBe(8000);
    expect(config.AI_MAX_QUERY_LENGTH).toBe(500);
    expect(config.AI_RATE_LIMIT_MAX).toBe(20);
    expect(config.CORS_ALLOWED_ORIGINS).toBe('');
  });

  it('rejects out-of-range timeout or invalid URL without echoing secret values', () => {
    expect(() =>
      validateEnv({
        AI_REQUEST_TIMEOUT_MS: '100',
        GEMINI_API_KEY: 'super-secret-value',
      }),
    ).toThrow(/AI_REQUEST_TIMEOUT_MS/);

    expect(() =>
      validateEnv({
        SPRING_BOOT_BASE_URL: 'not-a-url',
      }),
    ).toThrow(/SPRING_BOOT_BASE_URL/);
  });

  it('never leaks secret value in validation error message', () => {
    let message = '';
    try {
      validateEnv({
        AI_PROVIDER: 'unknown',
        GEMINI_API_KEY: 'super-secret-key',
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toContain('AI_PROVIDER');
    expect(message).not.toContain('super-secret-key');
  });
});
