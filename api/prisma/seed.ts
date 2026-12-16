import { parseArgs } from 'node:util';
import { env } from 'node:process';
import { PrismaService } from '../src/services/prisma.service';
import { jurisdictionFactory } from './seed-helpers/jurisdiction-factory';
import { stagingSeed } from './seed-staging';
import { devSeeding } from './seed-dev';
import { unitTypeFactoryAll } from './seed-helpers/unit-type-factory';
import { reservedCommunityTypeFactoryAll } from './seed-helpers/reserved-community-type-factory';

const options: { [name: string]: { type: 'string' | 'boolean' } } = {
  environment: { type: 'string' },
  jurisdictionName: { type: 'string' },
  asRegion: { type: 'boolean' },
};

const prisma = new PrismaService();
async function main() {
  const {
    values: { environment, jurisdictionName, asRegion },
  } = parseArgs({ options });
  const publicSiteBaseURL = env.DBSEED_PUBLIC_SITE_BASE_URL;
  const seedJurisdiction = env.DBSEED_JURISDICTION;
  const seedJurisdictionName = env.DBSEED_JURISDICTION_NAME ?? jurisdictionName;
  const seedEnvironmentType = env.DBSEED_ENVIRONMENT_TYPE ?? environment;

  switch (seedEnvironmentType) {
    case 'production':
      // Setting up a production database we would just need the bare minimum such as jurisdiction
      const jurisdictionId = await prisma.jurisdictions.create({
        data: jurisdictionFactory(seedJurisdictionName as string, {
          publicSiteBaseURL: publicSiteBaseURL,
        }),
      });
      await unitTypeFactoryAll(prisma);
      await reservedCommunityTypeFactoryAll(jurisdictionId.id, prisma);
      break;
    case 'staging':
      // Staging setup should have realistic looking data with a preset list of listings
      // along with all of the required tables (ami, users, etc)
      stagingSeed(prisma, {
        jurisdictionName: seedJurisdictionName as string,
        publicSiteBaseURL: publicSiteBaseURL,
        asRegion: asRegion as boolean,
        jurisdiction: seedJurisdiction,
      });
      break;
    case 'development':
    default:
      // Development is less realistic data, but can be more experimental and also should
      // be partially randomized so we cover all bases
      devSeeding(prisma, jurisdictionName as string);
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
