import { PrismaClient } from '@prisma/client';
import { productionSeed } from '../../../prisma/seed-production';
import { passwordToHash } from '../../../src/utilities/password-helpers';

jest.mock('../../../src/utilities/password-helpers', () => ({
  passwordToHash: jest.fn().mockResolvedValue('hash'),
}));

const mockPrisma = (existing: {
  jurisdiction?: { id: string; name: string };
  content?: boolean;
  user?: { id: string };
}) => {
  const created = { id: 'new-jurisdiction', name: 'Test West' };
  return {
    featureFlags: { createMany: jest.fn() },
    unitTypes: {
      findMany: jest.fn().mockResolvedValue([]),
      createMany: jest.fn(),
    },
    unitRentTypes: {
      findMany: jest.fn().mockResolvedValue([]),
      createMany: jest.fn(),
    },
    jurisdictions: {
      findUnique: jest.fn().mockResolvedValue(existing.jurisdiction ?? null),
      create: jest.fn().mockResolvedValue(created),
      update: jest.fn(),
    },
    reservedCommunityTypes: {
      findFirst: jest.fn().mockResolvedValue({ id: 'rct' }),
      create: jest.fn(),
    },
    translationStrings: { upsert: jest.fn() },
    jurisdictionContent: {
      findFirst: jest
        .fn()
        .mockResolvedValue(existing.content ? { id: 'c' } : null),
      upsert: jest.fn(),
    },
    userAccounts: {
      findUnique: jest.fn().mockResolvedValue(existing.user ?? null),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
};

describe('productionSeed', () => {
  beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => null));

  it('creates the jurisdiction, its content and an admin', async () => {
    const prisma = mockPrisma({});
    await productionSeed(prisma as unknown as PrismaClient, {
      jurisdictionName: 'Test West',
      publicSiteBaseURL: 'https://west.example.org',
      languages: ['en', 'zh'] as any,
      emailFromAddress: 'West <no-reply@west.example.org>',
      featureFlags: ['enableFaq'],
      adminEmail: 'Admin@West.example.org',
    });

    const data = prisma.jurisdictions.create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      name: 'Test West',
      publicUrl: 'https://west.example.org',
      languages: ['en', 'zh'],
      emailFromAddress: 'West <no-reply@west.example.org>',
    });
    expect(prisma.jurisdictions.update).toHaveBeenCalledWith({
      where: { id: 'new-jurisdiction' },
      data: { featureFlags: { connect: [{ name: 'enableFaq' }] } },
    });
    expect(prisma.jurisdictionContent.upsert).toHaveBeenCalled();
    const user = prisma.userAccounts.create.mock.calls[0][0].data;
    expect(user.email).toBe('admin@west.example.org');
    expect(user.userRoles.create).toMatchObject({
      isAdmin: true,
      isSuperAdmin: true,
    });
  });

  it('keeps an existing jurisdiction, content and admin on a re-run', async () => {
    const prisma = mockPrisma({
      jurisdiction: { id: 'existing', name: 'Test West' },
      content: true,
      user: { id: 'user' },
    });
    await productionSeed(prisma as unknown as PrismaClient, {
      jurisdictionName: 'Test West',
      adminEmail: 'admin@west.example.org',
    });

    expect(prisma.jurisdictions.create).not.toHaveBeenCalled();
    expect(prisma.jurisdictionContent.upsert).not.toHaveBeenCalled();
    expect(prisma.userAccounts.create).not.toHaveBeenCalled();
    expect(prisma.userAccounts.update).toHaveBeenCalledWith({
      where: { id: 'user' },
      data: { jurisdictions: { connect: { id: 'existing' } } },
    });
  });

  it('fails without a jurisdiction name', async () => {
    await expect(
      productionSeed(mockPrisma({}) as unknown as PrismaClient, {
        jurisdictionName: ' ',
      }),
    ).rejects.toThrow(/DBSEED_JURISDICTION_NAME/);
  });

  it('creates the admin with DBSEED_ADMIN_PASSWORD when given', async () => {
    const prisma = mockPrisma({});
    await productionSeed(prisma as unknown as PrismaClient, {
      jurisdictionName: 'Test West',
      adminEmail: 'admin@west.example.org',
      adminPassword: 'Abcdefgh123!',
    });
    expect(passwordToHash).toHaveBeenCalledWith('Abcdefgh123!');
    expect(prisma.userAccounts.create).toHaveBeenCalled();
  });

  it('does not reset an existing admin password', async () => {
    const prisma = mockPrisma({ user: { id: 'user' } });
    await productionSeed(prisma as unknown as PrismaClient, {
      jurisdictionName: 'Test West',
      adminEmail: 'admin@west.example.org',
      adminPassword: 'Abcdefgh123!',
    });
    const update = prisma.userAccounts.update.mock.calls[0][0];
    expect(update.data).not.toHaveProperty('passwordHash');
    expect(prisma.userAccounts.create).not.toHaveBeenCalled();
  });
});
