import { validateEnvironment } from './environment';

describe('validateEnvironment', () => {
  it('provides safe local defaults', () => {
    const environment = validateEnvironment({});

    expect(environment.NODE_ENV).toBe('development');
    expect(environment.PORT).toBe(3000);
    expect(environment.CORS_ORIGINS).toEqual(['http://localhost:8081']);
  });

  it('parses configured values', () => {
    const environment = validateEnvironment({
      NODE_ENV: 'production',
      PORT: '4000',
      CORS_ORIGINS: 'https://app.example.com, https://admin.example.com',
      SWAGGER_ENABLED: 'false',
    });

    expect(environment.PORT).toBe(4000);
    expect(environment.CORS_ORIGINS).toHaveLength(2);
    expect(environment.SWAGGER_ENABLED).toBe(false);
  });

  it('rejects an invalid port', () => {
    expect(() => validateEnvironment({ PORT: '70000' })).toThrow(
      'Invalid environment',
    );
  });

  it('rejects fixed OTP codes in production', () => {
    expect(() =>
      validateEnvironment({ NODE_ENV: 'production', OTP_FIXED_CODE: '123456' }),
    ).toThrow('OTP_FIXED_CODE is forbidden in production');
  });
});
