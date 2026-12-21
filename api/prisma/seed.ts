import { parseArgs } from 'node:util';
import { env } from 'node:process';
import { PrismaService } from '../src/services/prisma.service';
import { readSeedConfig } from './seed-config';
import { productionSeed } from './seed-production';
import { stagingSeed } from './seed-staging';
import { devSeeding } from './seed-dev';

const options: { [name: string]: { type: 'string' | 'boolean' } } = {
  environment: { type: 'string' },
  jurisdictionName: { type: 'string' },
  asRegion: { type: 'boolean' },
};

const prisma = new PrismaService();
async function main() {
  const { values } = parseArgs({ options });
  // Validate everything before touching the database, so bad settings fail fast.
  const config = readSeedConfig(env, {
    environment: values.environment as string,
    jurisdictionName: values.jurisdictionName as string,
    asRegion: values.asRegion as boolean,
  });
  console.log(
    `Seeding a ${config.environment} database${
      config.jurisdictionName ? ` for "${config.jurisdictionName}"` : ''
    }.`,
  );

  switch (config.environment) {
    case 'production':
      // A real jurisdiction: lookup tables, the jurisdiction and its first admin. No sample data.
      await productionSeed(prisma, {
        jurisdictionName: config.jurisdictionName,
        publicSiteBaseURL: config.publicSiteBaseURL,
        languages: config.languages,
        emailFromAddress: config.emailFromAddress,
        featureFlags: config.featureFlags,
        adminEmail: config.adminEmail,
        adminPassword: config.adminPassword,
      });
      break;
    case 'staging':
      // Staging setup should have realistic looking data with a preset list of listings
      // along with all of the required tables (ami, users, etc)
      await stagingSeed(prisma, {
        jurisdictionName: config.jurisdictionName,
        publicSiteBaseURL: config.publicSiteBaseURL,
        asRegion: config.asRegion,
        jurisdiction: config.stagingTemplate,
      });
      break;
    case 'development':
    default:
      // Development is less realistic data, but can be more experimental and also should
      // be partially randomized so we cover all bases
      await devSeeding(prisma, config.jurisdictionName);
      break;
  }
}
main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
