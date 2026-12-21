import { randomBytes } from 'node:crypto';
import { LanguagesEnum, PrismaClient } from '@prisma/client';
import { createAllFeatureFlags } from './seed-helpers/feature-flag-factory';
import { jurisdictionFactory } from './seed-helpers/jurisdiction-factory';
import {
  jurisdictionContentFactory,
  upsertJurisdictionContent,
} from './seed-helpers/jurisdiction-content-factory';
import { reservedCommunityTypeFactoryAll } from './seed-helpers/reserved-community-type-factory';
import { upsertEmailTranslations } from './seed-helpers/translation-factory';
import { unitRentTypeFactoryAll } from './seed-helpers/unit-rent-type-factory';
import { unitTypeFactoryAll } from './seed-helpers/unit-type-factory';
import { userFactory } from './seed-helpers/user-factory';

export type ProductionSeedOptions = {
  jurisdictionName: string;
  publicSiteBaseURL?: string;
  languages?: LanguagesEnum[];
  emailFromAddress?: string;
  featureFlags?: string[];
  adminEmail?: string;
  // Used only when the admin is created; see ensureAdmin.
  adminPassword?: string;
};

// Sets up a real jurisdiction: the lookup tables every jurisdiction needs, the jurisdiction itself
// and, optionally, its first admin. No sample listings or users.
//
// Safe to run again (for example after bumping the dbseed run number): rows that already exist are
// left as they are, so settings changed in the partners site are not reset. Only feature flags and
// the jurisdiction's email strings are re-applied.
export const productionSeed = async (
  prisma: PrismaClient,
  options: ProductionSeedOptions,
) => {
  const { jurisdictionName } = options;
  if (!jurisdictionName?.trim()) {
    throw new Error(
      'A production seed needs a jurisdiction name: set DBSEED_JURISDICTION_NAME (or pass --jurisdictionName).',
    );
  }

  // Lookup tables shared by every jurisdiction. Each helper only creates rows that are missing.
  await createAllFeatureFlags(prisma);
  await unitTypeFactoryAll(prisma);
  await unitRentTypeFactoryAll(prisma);

  let jurisdiction = await prisma.jurisdictions.findUnique({
    where: { name: jurisdictionName },
  });
  if (jurisdiction) {
    console.log(
      `Jurisdiction "${jurisdictionName}" already exists, keeping it.`,
    );
  } else {
    const data = jurisdictionFactory(jurisdictionName, {
      publicSiteBaseURL: options.publicSiteBaseURL,
      languages: options.languages,
    });
    if (options.emailFromAddress) {
      data.emailFromAddress = options.emailFromAddress;
    }
    jurisdiction = await prisma.jurisdictions.create({ data });
    console.log(`Created jurisdiction "${jurisdictionName}".`);
  }

  if (options.featureFlags?.length) {
    await prisma.jurisdictions.update({
      where: { id: jurisdiction.id },
      data: {
        featureFlags: {
          connect: options.featureFlags.map((name) => ({ name })),
        },
      },
    });
  }

  await reservedCommunityTypeFactoryAll(jurisdiction.id, prisma);
  await upsertEmailTranslations(prisma, {
    id: jurisdiction.id,
    name: jurisdiction.name,
  });

  // Starter content is a placeholder for the jurisdiction to edit, so never overwrite it.
  const content = await prisma.jurisdictionContent.findFirst({
    where: { jurisdictionId: jurisdiction.id },
  });
  if (!content) {
    await upsertJurisdictionContent(
      prisma,
      jurisdictionContentFactory({
        jurisdiction: { id: jurisdiction.id, name: jurisdiction.name },
      }),
    );
  }

  if (options.adminEmail) {
    await ensureAdmin(
      prisma,
      options.adminEmail,
      options.adminPassword,
      jurisdiction.id,
    );
  }
};

// The admin's password is DBSEED_ADMIN_PASSWORD (from Secrets Manager in a deployment). Without one
// they get a random password nobody knows, and set their own with "Forgot password" on the partners
// site. The password is only set when the admin is created: a re-run never resets a password the
// admin has since changed, even if the secret has changed.
const ensureAdmin = async (
  prisma: PrismaClient,
  email: string,
  password: string | undefined,
  jurisdictionId: string,
) => {
  const existing = await prisma.userAccounts.findUnique({
    where: { email: email.toLocaleLowerCase() },
  });
  if (existing) {
    await prisma.userAccounts.update({
      where: { id: existing.id },
      data: { jurisdictions: { connect: { id: jurisdictionId } } },
    });
    console.log(
      `Admin ${email} already exists, added to the jurisdiction. Their password was not changed.`,
    );
    return;
  }
  await prisma.userAccounts.create({
    data: await userFactory({
      roles: { isSuperAdmin: true, isAdmin: true },
      email,
      firstName: 'Admin',
      lastName: 'User',
      middleName: '',
      confirmedAt: new Date(),
      jurisdictionIds: [jurisdictionId],
      password: password ?? `${randomBytes(24).toString('base64url')}aA1!`,
    }),
  });
  console.log(
    password
      ? `Created admin ${email} with the password from DBSEED_ADMIN_PASSWORD.`
      : `Created admin ${email}. Use "Forgot password" on the partners site to set a password.`,
  );
};
