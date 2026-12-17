import { readSeedConfig } from '../../../prisma/seed-config';

describe('readSeedConfig', () => {
  it('prefers DBSEED_* env vars over command line flags', () => {
    const config = readSeedConfig(
      {
        DBSEED_ENVIRONMENT_TYPE: 'production',
        DBSEED_JURISDICTION_NAME: 'Test West',
      },
      { environment: 'staging', jurisdictionName: 'Bloomington' },
    );
    expect(config.environment).toBe('production');
    expect(config.jurisdictionName).toBe('Test West');
  });

  it('falls back to flags, then development', () => {
    expect(
      readSeedConfig({}, { environment: 'staging', jurisdictionName: 'B' }),
    ).toMatchObject({ environment: 'staging', jurisdictionName: 'B' });
    expect(readSeedConfig({}, {}).environment).toBe('development');
  });

  it('treats blank env vars as unset', () => {
    const config = readSeedConfig(
      { DBSEED_ENVIRONMENT_TYPE: ' ', DBSEED_JURISDICTION_NAME: '' },
      { environment: 'staging', jurisdictionName: 'Bloomington' },
    );
    expect(config).toMatchObject({
      environment: 'staging',
      jurisdictionName: 'Bloomington',
    });
  });

  it('rejects an unknown environment', () => {
    expect(() =>
      readSeedConfig({ DBSEED_ENVIRONMENT_TYPE: 'prod' }, {}),
    ).toThrow(/DBSEED_ENVIRONMENT_TYPE must be one of/);
  });

  it('rejects a staging template that does not exist, pointing at DBSEED_JURISDICTION_NAME', () => {
    expect(() =>
      readSeedConfig(
        {
          DBSEED_ENVIRONMENT_TYPE: 'staging',
          DBSEED_JURISDICTION: 'bloomberg-w1',
        },
        {},
      ),
    ).toThrow(/DBSEED_JURISDICTION_NAME/);
  });

  it('accepts a known staging template with a custom name', () => {
    const config = readSeedConfig(
      {
        DBSEED_ENVIRONMENT_TYPE: 'staging',
        DBSEED_JURISDICTION: 'Bloomington',
        DBSEED_JURISDICTION_NAME: 'Test West',
      },
      {},
    );
    expect(config).toMatchObject({
      stagingTemplate: 'Bloomington',
      jurisdictionName: 'Test West',
    });
  });

  it('requires a jurisdiction name for production', () => {
    expect(() =>
      readSeedConfig({ DBSEED_ENVIRONMENT_TYPE: 'production' }, {}),
    ).toThrow(/DBSEED_JURISDICTION_NAME/);
  });

  it('parses production lists and rejects unknown values', () => {
    const config = readSeedConfig(
      {
        DBSEED_ENVIRONMENT_TYPE: 'production',
        DBSEED_JURISDICTION_NAME: 'Test West',
        DBSEED_LANGUAGES: 'en, es ,zh',
        DBSEED_FEATURE_FLAGS: 'enableFaq',
        DBSEED_ADMIN_EMAIL: 'admin@example.org',
      },
      {},
    );
    expect(config.languages).toEqual(['en', 'es', 'zh']);
    expect(config.featureFlags).toEqual(['enableFaq']);
    expect(config.adminEmail).toBe('admin@example.org');

    expect(() =>
      readSeedConfig(
        {
          DBSEED_ENVIRONMENT_TYPE: 'production',
          DBSEED_JURISDICTION_NAME: 'Test West',
          DBSEED_LANGUAGES: 'en,xx',
        },
        {},
      ),
    ).toThrow(/xx/);
    expect(() =>
      readSeedConfig(
        {
          DBSEED_ENVIRONMENT_TYPE: 'production',
          DBSEED_JURISDICTION_NAME: 'Test West',
          DBSEED_FEATURE_FLAGS: 'notAFlag',
        },
        {},
      ),
    ).toThrow(/notAFlag/);
  });
});
