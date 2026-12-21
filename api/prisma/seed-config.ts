import { LanguagesEnum } from '@prisma/client';
import { FeatureFlagEnum } from '../src/enums/feature-flags/feature-flags-enum';
import { passwordRegex } from '../src/utilities/password-regex';

export const seedEnvironments = [
  'production',
  'staging',
  'development',
] as const;
export type SeedEnvironment = (typeof seedEnvironments)[number];

// The jurisdictions a staging seed knows how to build, with their sample listings.
export const stagingJurisdictionTemplates = [
  'Bloomington',
  'Bridge Bay',
  'Lakeview',
  'Angelopolis',
  'NadaHill',
] as const;

export type SeedConfig = {
  environment: SeedEnvironment;
  jurisdictionName?: string;
  stagingTemplate?: string;
  asRegion: boolean;
  publicSiteBaseURL?: string;
  languages?: LanguagesEnum[];
  emailFromAddress?: string;
  featureFlags?: string[];
  adminEmail?: string;
  adminPassword?: string;
};

const blankToUndefined = (value?: string) =>
  value?.trim() ? value.trim() : undefined;

const list = (value?: string) =>
  blankToUndefined(value)
    ?.split(',')
    .map((item) => item.trim())
    .filter(Boolean);

// Settings come from DBSEED_* environment variables, which a deployment sets, falling back to the
// command line flags used by the yarn db:seed:* scripts. Throws on any value that would otherwise
// fail halfway through the seed.
export const readSeedConfig = (
  env: NodeJS.ProcessEnv,
  args: { environment?: string; jurisdictionName?: string; asRegion?: boolean },
): SeedConfig => {
  const environment = (blankToUndefined(env.DBSEED_ENVIRONMENT_TYPE) ??
    args.environment ??
    'development') as SeedEnvironment;
  if (!seedEnvironments.includes(environment)) {
    throw new Error(
      `DBSEED_ENVIRONMENT_TYPE must be one of ${seedEnvironments.join(
        ', ',
      )}, got "${environment}".`,
    );
  }

  const stagingTemplate = blankToUndefined(env.DBSEED_JURISDICTION);
  if (
    environment === 'staging' &&
    stagingTemplate &&
    !(stagingJurisdictionTemplates as readonly string[]).includes(
      stagingTemplate,
    )
  ) {
    throw new Error(
      `DBSEED_JURISDICTION picks which sample jurisdiction a staging seed builds and must be one of ${stagingJurisdictionTemplates.join(
        ', ',
      )}, got "${stagingTemplate}". Set the jurisdiction's own name with DBSEED_JURISDICTION_NAME.`,
    );
  }

  const languages = list(env.DBSEED_LANGUAGES);
  const unknownLanguages = languages?.filter(
    (language) => !(language in LanguagesEnum),
  );
  if (unknownLanguages?.length) {
    throw new Error(
      `DBSEED_LANGUAGES has unsupported languages: ${unknownLanguages.join(
        ', ',
      )}. Supported: ${Object.values(LanguagesEnum).join(', ')}.`,
    );
  }

  const featureFlags = list(env.DBSEED_FEATURE_FLAGS);
  const unknownFlags = featureFlags?.filter(
    (flag) => !(flag in FeatureFlagEnum),
  );
  if (unknownFlags?.length) {
    throw new Error(
      `DBSEED_FEATURE_FLAGS has unknown flags: ${unknownFlags.join(', ')}.`,
    );
  }

  const config: SeedConfig = {
    environment,
    jurisdictionName:
      blankToUndefined(env.DBSEED_JURISDICTION_NAME) ?? args.jurisdictionName,
    stagingTemplate,
    asRegion: !!args.asRegion,
    publicSiteBaseURL: blankToUndefined(env.DBSEED_PUBLIC_SITE_BASE_URL),
    languages: languages as LanguagesEnum[] | undefined,
    emailFromAddress: blankToUndefined(env.DBSEED_EMAIL_FROM_ADDRESS),
    featureFlags,
    adminEmail: blankToUndefined(env.DBSEED_ADMIN_EMAIL),
    // Not trimmed: spaces may be part of the password.
    adminPassword: env.DBSEED_ADMIN_PASSWORD || undefined,
  };

  // The messages never include the password, since they end up in the task's logs.
  if (config.adminPassword && !config.adminEmail) {
    throw new Error(
      'DBSEED_ADMIN_PASSWORD is set but DBSEED_ADMIN_EMAIL is not, so there is no admin to give it to.',
    );
  }
  if (config.adminPassword && !passwordRegex.test(config.adminPassword)) {
    throw new Error(
      'DBSEED_ADMIN_PASSWORD does not meet the password rules: at least 12 characters with an uppercase letter, a lowercase letter, a number and one of #?!@$%^&*-.',
    );
  }

  if (environment === 'production' && !config.jurisdictionName) {
    throw new Error(
      'A production seed needs a jurisdiction name: set DBSEED_JURISDICTION_NAME (or pass --jurisdictionName).',
    );
  }
  return config;
};
