import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import { INestApplication } from '@nestjs/common';
import {
  LanguagesEnum,
  NeighborhoodAmenitiesEnum,
  UserRoleEnum,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../../src/modules/app.module';
import { PrismaService } from '../../src/services/prisma.service';
import { jurisdictionFactory } from '../../prisma/seed-helpers/jurisdiction-factory';
import { JurisdictionCreate } from '../../src/dtos/jurisdictions/jurisdiction-create.dto';
import { JurisdictionUpdate } from '../../src/dtos/jurisdictions/jurisdiction-update.dto';
import { IdDTO } from '../../src/dtos/shared/id.dto';
import { userFactory } from '../../prisma/seed-helpers/user-factory';
import { Login } from '../../src/dtos/auth/login.dto';
import { ApplicationAccessibilityFeatureEnum } from '../../src/enums/applications/application-accessibility-feature-enum';
import { BrandRadiusEnum } from '../../src/enums/jurisdictions/brand-radius-enum';
import { HouseholdMemberRelationship } from '../../src/enums/applications/household-member-relationship-enum';

describe('Jurisdiction Controller Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let cookies = '';
  let jurisAdminCookies = '';
  let adminOnlyCookies = '';

  beforeAll(async () => {
    // The font check reads css from google; the responses are stubbed so the suite makes no
    // outbound request.
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(HttpService)
      .useValue({
        get: (url: string) =>
          url.includes('NotARealFont')
            ? throwError(() => ({ response: { status: 400 } }))
            : of({ data: "@font-face { font-family: 'Inter'; }" }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    app.use(cookieParser());
    await app.init();
    const storedUser = await prisma.userAccounts.create({
      data: await userFactory({
        roles: { isAdmin: true, isSuperAdmin: true },
        mfaEnabled: false,
        confirmedAt: new Date(),
      }),
    });
    const resLogIn = await request(app.getHttpServer())
      .post('/auth/login')
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .send({
        email: storedUser.email,
        password: 'Abcdef12345!',
      } as Login)
      .expect(201);

    cookies = resLogIn.headers['set-cookie'];

    const adminOnly = await prisma.userAccounts.create({
      data: await userFactory({
        roles: { isAdmin: true },
        mfaEnabled: false,
        confirmedAt: new Date(),
      }),
    });
    adminOnlyCookies = (
      await request(app.getHttpServer())
        .post('/auth/login')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({ email: adminOnly.email, password: 'Abcdef12345!' } as Login)
        .expect(201)
    ).headers['set-cookie'];

    const jurisAdmin = await prisma.userAccounts.create({
      data: await userFactory({
        roles: { isJurisdictionalAdmin: true },
        mfaEnabled: false,
        confirmedAt: new Date(),
      }),
    });
    jurisAdminCookies = (
      await request(app.getHttpServer())
        .post('/auth/login')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({ email: jurisAdmin.email, password: 'Abcdef12345!' } as Login)
        .expect(201)
    ).headers['set-cookie'];
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  it('nulls only the reference whose asset was deleted', async () => {
    const logo = await prisma.assets.create({
      data: { fileId: 'brand-logo-file', label: 'brandLogo' },
    });
    const favicon = await prisma.assets.create({
      data: { fileId: 'brand-favicon-file', label: 'brandFavicon' },
    });
    const jurisdiction = await prisma.jurisdictions.create({
      data: {
        ...jurisdictionFactory(),
        brand: { primary: { base: '#773E98' } },
        brandLogo: { connect: { id: logo.id } },
        brandFavicon: { connect: { id: favicon.id } },
      },
    });

    await prisma.assets.delete({ where: { id: logo.id } });

    const afterLogoDelete = await prisma.jurisdictions.findUnique({
      where: { id: jurisdiction.id },
    });
    expect(afterLogoDelete.brandLogoAssetId).toBeNull();
    expect(afterLogoDelete.brandFaviconAssetId).toEqual(favicon.id);

    await prisma.assets.delete({ where: { id: favicon.id } });

    const afterBothDeletes = await prisma.jurisdictions.findUnique({
      where: { id: jurisdiction.id },
    });
    expect(afterBothDeletes.brandFaviconAssetId).toBeNull();
    expect(afterBothDeletes.brand).toEqual({ primary: { base: '#773E98' } });
  });

  describe('brand', () => {
    const updateBody = (id: string, extra = {}) => ({
      id,
      name: `brand test ${id.slice(0, 8)}`,
      notificationsSignUpUrl: 'url',
      languages: [LanguagesEnum.en],
      partnerTerms: 'terms',
      publicUrl: 'publicUrl',
      emailFromAddress: 'emailFromAddress',
      rentalAssistanceDefault: 'rentalAssistanceDefault',
      whatToExpect: 'whatToExpect',
      whatToExpectAdditionalText: 'whatToExpectAdditionalText',
      whatToExpectUnderConstruction: 'whatToExpectUnderConstruction',
      enablePartnerSettings: true,
      allowSingleUseCodeLogin: true,
      listingApprovalPermissions: [],
      duplicateListingPermissions: [],
      requiredListingFields: [],
      visibleNeighborhoodAmenities: [],
      regions: [],
      visibleAccessibilityPriorityTypes: [],
      visibleApplicationAccessibilityFeatures: [],
      visibleSpokenLanguages: [],
      visibleHouseholdMemberRelationships: [],
      ...extra,
    });

    // The create path runs the same font and asset checks, so it is exercised too.
    const post = (extra = {}, as = cookies) => {
      const { id, ...body } = updateBody(randomUUID(), extra);
      void id;
      return request(app.getHttpServer())
        .post('/jurisdictions')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', as)
        .send(body);
    };

    const put = (id: string, extra = {}, as = cookies) =>
      request(app.getHttpServer())
        .put(`/jurisdictions/${id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', as)
        .send(updateBody(id, extra));

    it('completes the ramp and uppercases hex through the endpoints', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      await put(jurisdiction.id, {
        brand: { primary: { base: '#77aa33' } },
      }).expect(200);

      const res = await request(app.getHttpServer())
        .get(`/jurisdictions/byName/${updateBody(jurisdiction.id).name}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .expect(200);

      // Computed with python colorsys rather than with completeRamp, so the endpoint is checked
      // against the intended deltas rather than against itself.
      expect(res.body.brand.primary).toEqual({
        base: '#77AA33',
        dark: '#69962D',
        darker: '#4C6D21',
        light: '#EFF7E4',
        lighter: '#F8FCF4',
      });
      expect(res.headers['cache-control']).toContain('s-maxage');

      const stored = await prisma.jurisdictions.findUnique({
        where: { id: jurisdiction.id },
        select: { brand: true },
      });
      expect(stored.brand).toEqual({ primary: { base: '#77AA33' } });
    });

    it('returns explicit ramp values as stored', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      const res = await put(jurisdiction.id, {
        brand: {
          primary: { base: '#773E98', dark: '#6E2598' },
          secondary: { base: '#0077DA' },
        },
      }).expect(200);

      expect(res.body.brand.primary.dark).toEqual('#6E2598');
      expect(res.body.brand.secondary.base).toEqual('#0077DA');
    });

    it('rejects a brand that is not a brand', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      await put(jurisdiction.id, {
        brand: { primary: { base: 'rebeccapurple' } },
      }).expect(400);
      await put(jurisdiction.id, { brand: { fontFamily: 'Inter' } }).expect(
        400,
      );
      await put(jurisdiction.id, { brand: { primary: {} } }).expect(400);
      await put(jurisdiction.id, {
        brand: { primary: { base: '#773E98' }, secondary: {} },
      }).expect(400);
    });

    it('rejects a font url that is not hosted by google', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      await put(jurisdiction.id, {
        brand: {
          primary: { base: '#773E98' },
          fontFamily: 'Inter',
          fontUrl: 'https://fonts.example.test/css2?family=Inter',
        },
      }).expect(400);
      await put(jurisdiction.id, {
        brand: {
          primary: { base: '#773E98' },
          fontFamily: 'Inter',
          fontUrl: 'http://fonts.googleapis.com/css2?family=Inter',
        },
      }).expect(400);
    });

    it('rejects a font family google does not serve', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      await put(jurisdiction.id, {
        brand: {
          primary: { base: '#773E98' },
          fontFamily: 'NotARealFont',
          fontUrl: 'https://fonts.googleapis.com/css2?family=NotARealFont',
        },
      }).expect(400);
    });

    it('stores a google font the css confirms', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      const res = await put(jurisdiction.id, {
        brand: {
          primary: { base: '#773E98' },
          fontFamily: 'Inter',
          fontUrl:
            'https://fonts.googleapis.com/css2?family=Inter&display=swap',
        },
      }).expect(200);

      expect(res.body.brand.fontFamily).toEqual('Inter');
      expect(res.body.brand.fontUrl).toEqual(
        'https://fonts.googleapis.com/css2?family=Inter&display=swap',
      );
    });

    it('runs the font check when creating a jurisdiction', async () => {
      await post({
        brand: {
          primary: { base: '#773E98' },
          fontFamily: 'NotARealFont',
          fontUrl: 'https://fonts.googleapis.com/css2?family=NotARealFont',
        },
      }).expect(400);

      await post({
        brand: {
          primary: { base: '#773E98' },
          fontFamily: 'Inter',
          fontUrl: 'https://fonts.googleapis.com/css2?family=Inter',
        },
      }).expect(201);
    });

    it('rejects a gstatic url, which serves font files rather than stylesheets', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      await put(jurisdiction.id, {
        brand: {
          primary: { base: '#773E98' },
          fontFamily: 'Inter',
          fontUrl: 'https://fonts.gstatic.com/s/inter/v20/font.woff2',
        },
      }).expect(400);
    });

    it('stores a serif family and a button radius', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      // The mocked stylesheet names Inter, so that is the only family it can serve.
      const res = await put(jurisdiction.id, {
        brand: {
          primary: { base: '#773E98' },
          serifFontFamily: 'Inter',
          fontUrl: 'https://fonts.googleapis.com/css2?family=Inter',
          buttonRadius: BrandRadiusEnum.xl3,
        },
      }).expect(200);

      expect(res.body.brand.serifFontFamily).toEqual('Inter');
      expect(res.body.brand.buttonRadius).toEqual(BrandRadiusEnum.xl3);

      await put(jurisdiction.id, {
        brand: {
          primary: { base: '#773E98' },
          serifFontFamily: 'Noto Serif',
          fontUrl: 'https://fonts.googleapis.com/css2?family=Inter',
        },
      }).expect(400);

      await put(jurisdiction.id, {
        brand: { primary: { base: '#773E98' }, buttonRadius: 'pill' },
      }).expect(400);

      await put(jurisdiction.id, {
        brand: { primary: { base: '#773E98' }, serifFontFamily: 'Noto Serif ' },
      }).expect(400);
    });

    describe('the brand endpoint', () => {
      const putBrand = (id: string, body: object, cookie = cookies) =>
        request(app.getHttpServer())
          .put(`/jurisdictions/${id}/brand`)
          .set({ passkey: process.env.API_PASS_KEY || '' })
          .set('Cookie', cookie)
          .send(body);

      it('creates the asset rows and returns the built urls', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });

        const res = await putBrand(jurisdiction.id, {
          brand: { primary: { base: '#773E98' } },
          logoFileId: 'dev/bloom_logo.png',
          faviconFileId: 'dev/bloom_favicon.png',
        }).expect(200);

        expect(res.body.brand.logoUrl).toContain('dev/bloom_logo.png');
        expect(res.body.brand.faviconUrl).toContain('dev/bloom_favicon.png');

        const stored = await prisma.jurisdictions.findUnique({
          where: { id: jurisdiction.id },
          include: { brandLogo: true, brandFavicon: true },
        });
        expect(stored.brandLogo.label).toEqual('brandLogo');
        expect(stored.brandFavicon.label).toEqual('brandFavicon');
      });

      it('changes nothing else on the jurisdiction', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });

        await putBrand(jurisdiction.id, {
          brand: { primary: { base: '#773E98' } },
        }).expect(200);

        const stored = await prisma.jurisdictions.findUnique({
          where: { id: jurisdiction.id },
        });
        expect(stored.name).toEqual(jurisdiction.name);
        expect(stored.publicUrl).toEqual(jurisdiction.publicUrl);
      });

      it('leaves an asset connected when a later save omits it', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });
        await putBrand(jurisdiction.id, {
          logoFileId: 'dev/bloom_logo.png',
        }).expect(200);

        const res = await putBrand(jurisdiction.id, {
          brand: { primary: { base: '#0077DA' } },
        }).expect(200);

        expect(res.body.brand.logoUrl).toContain('dev/bloom_logo.png');
        expect(res.body.brand.primary.base).toEqual('#0077DA');
      });

      it('disconnects an asset when its file id is null', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });
        await putBrand(jurisdiction.id, {
          logoFileId: 'dev/bloom_logo.png',
        }).expect(200);

        const res = await putBrand(jurisdiction.id, {
          logoFileId: null,
        }).expect(200);

        expect(res.body.brand?.logoUrl).toBeUndefined();
      });

      it('rejects a file id the read path could not turn into a url', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });

        await putBrand(jurisdiction.id, {
          logoFileId: 'https://bloom-public.s3.us-west-2.amazonaws.com/abc',
        }).expect(400);
      });

      it('404s for a jurisdiction that does not exist', async () => {
        await putBrand(randomUUID(), { brand: null }).expect(404);
      });

      // Editing a brand is limited to superadmins.
      it('forbids a jurisdictional admin', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });

        await putBrand(
          jurisdiction.id,
          { brand: { primary: { base: '#773E98' } } },
          jurisAdminCookies,
        ).expect(403);
      });

      it('forbids an admin who is not a superadmin', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });

        await putBrand(
          jurisdiction.id,
          { brand: { primary: { base: '#773E98' } } },
          adminOnlyCookies,
        ).expect(403);

        const stored = await prisma.jurisdictions.findUnique({
          where: { id: jurisdiction.id },
          select: { brand: true },
        });
        expect(stored.brand).toBeNull();
      });

      it('forbids an anonymous request', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });

        await request(app.getHttpServer())
          .put(`/jurisdictions/${jurisdiction.id}/brand`)
          .set({ passkey: process.env.API_PASS_KEY || '' })
          .send({ brand: { primary: { base: '#773E98' } } })
          .expect(403);
      });
    });

    describe('for an admin who is not a superadmin', () => {
      it('forbids setting or clearing a brand through the jurisdiction update', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: {
            ...jurisdictionFactory(),
            brand: { primary: { base: '#773E98' } },
          },
        });

        await put(
          jurisdiction.id,
          { brand: { primary: { base: '#000000' } } },
          adminOnlyCookies,
        ).expect(403);
        await put(jurisdiction.id, { brand: null }, adminOnlyCookies).expect(
          403,
        );
        await put(
          jurisdiction.id,
          { brandLogoAssetId: randomUUID() },
          adminOnlyCookies,
        ).expect(403);

        const stored = await prisma.jurisdictions.findUnique({
          where: { id: jurisdiction.id },
          select: { brand: true },
        });
        expect(stored.brand).toEqual({ primary: { base: '#773E98' } });
      });

      it('forbids creating a jurisdiction with a brand', async () => {
        await post(
          { brand: { primary: { base: '#773E98' } } },
          adminOnlyCookies,
        ).expect(403);
      });
    });

    describe('configuration fields', () => {
      it('forbids a jurisdictional admin from updating a jurisdiction', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });

        await put(jurisdiction.id, {}, jurisAdminCookies).expect(403);
      });

      it('lets a superadmin save the configuration with the jurisdiction name', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: jurisdictionFactory(),
        });

        await put(
          jurisdiction.id,
          {
            name: jurisdiction.name,
            regions: ['North'],
            emailFromAddress: 'Bloomington <no-reply@example.com>',
            whatToExpectUnderConstruction: '<p>Coming soon</p>',
            allowSingleUseCodeLogin: false,
            duplicateListingPermissions: [UserRoleEnum.admin],
            raceEthnicityConfiguration: { options: [{ id: 'asian' }] },
          },
          cookies,
        ).expect(200);

        const stored = await prisma.jurisdictions.findUnique({
          where: { id: jurisdiction.id },
        });
        expect(stored.name).toEqual(jurisdiction.name);
        expect(stored.regions).toEqual(['North']);
        expect(stored.emailFromAddress).toEqual(
          'Bloomington <no-reply@example.com>',
        );
        expect(stored.whatToExpectUnderConstruction).toEqual(
          '<p>Coming soon</p>',
        );
        expect(stored.allowSingleUseCodeLogin).toEqual(false);
        expect(stored.duplicateListingPermissions).toEqual([
          UserRoleEnum.admin,
        ]);
        expect(stored.raceEthnicityConfiguration).toEqual({
          options: [{ id: 'asian' }],
        });
      });

      it('clears json configurations sent as null', async () => {
        const jurisdiction = await prisma.jurisdictions.create({
          data: {
            ...jurisdictionFactory(),
            raceEthnicityConfiguration: { options: [{ id: 'asian' }] },
          },
        });

        await put(
          jurisdiction.id,
          { name: jurisdiction.name, raceEthnicityConfiguration: null },
          cookies,
        ).expect(200);

        const stored = await prisma.jurisdictions.findUnique({
          where: { id: jurisdiction.id },
        });
        expect(stored.raceEthnicityConfiguration).toBeNull();
      });
    });

    it('rejects a branding asset id with no asset', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });
      const missing = randomUUID();

      const res = await put(jurisdiction.id, {
        brandLogoAssetId: missing,
      }).expect(400);

      expect(res.body.message).toContain(missing);
    });

    it('clears the brand when null is sent', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: {
          ...jurisdictionFactory(),
          brand: { primary: { base: '#773E98' } },
        },
      });

      await put(jurisdiction.id, { brand: null }).expect(200);

      const stored = await prisma.jurisdictions.findUnique({
        where: { id: jurisdiction.id },
        select: { brand: true },
      });
      expect(stored.brand).toBeNull();
    });

    it('returns a null brand for a jurisdiction that has none', async () => {
      const jurisdiction = await prisma.jurisdictions.create({
        data: jurisdictionFactory(),
      });

      const res = await request(app.getHttpServer())
        .get(`/jurisdictions/${jurisdiction.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .expect(200);

      expect(res.body.brand).toBeNull();
    });
  });

  it('testing list endpoint', async () => {
    const jurisdictionA = await prisma.jurisdictions.create({
      data: jurisdictionFactory(),
    });
    const jurisdictionB = await prisma.jurisdictions.create({
      data: jurisdictionFactory(),
    });

    const res = await request(app.getHttpServer())
      .get(`/jurisdictions?`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .expect(200);

    expect(res.body.length).toBeGreaterThanOrEqual(2);
    const jurisdictions = res.body.map((value) => value.name);
    expect(jurisdictions).toContain(jurisdictionA.name);
    expect(jurisdictions).toContain(jurisdictionB.name);
  });

  it("retrieve endpoint with id that doesn't exist should error", async () => {
    const id = randomUUID();
    const res = await request(app.getHttpServer())
      .get(`/jurisdictions/${id}`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .expect(404);
    expect(res.body.message).toEqual(
      `jurisdiction ${id} was requested but not found`,
    );
  });

  it('testing retrieve endpoint', async () => {
    const jurisdictionA = await prisma.jurisdictions.create({
      data: jurisdictionFactory(),
    });

    const res = await request(app.getHttpServer())
      .get(`/jurisdictions/${jurisdictionA.id}`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .expect(200);

    expect(res.body.name).toEqual(jurisdictionA.name);
  });

  it("retrieve endpoint with name that doesn't exist should error", async () => {
    const name = 'a nonexistant name';
    const res = await request(app.getHttpServer())
      .get(`/jurisdictions/byName/${name}`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .expect(404);
    expect(res.body.message).toEqual(
      `jurisdiction ${name} was requested but not found`,
    );
  });

  it('testing retrieveByName endpoint', async () => {
    const jurisdictionA = await prisma.jurisdictions.create({
      data: jurisdictionFactory(),
    });

    const res = await request(app.getHttpServer())
      .get(`/jurisdictions/byName/${jurisdictionA.name}`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .expect(200);

    expect(res.body.name).toEqual(jurisdictionA.name);
  });

  it('testing create endpoint', async () => {
    const createBody: JurisdictionCreate = {
      name: 'new jurisdiction',
      notificationsSignUpUrl: `notificationsSignUpUrl: 10`,
      languages: [LanguagesEnum.en],
      partnerTerms: `partnerTerms: 10`,
      publicUrl: `publicUrl: 10`,
      emailFromAddress: `emailFromAddress: 10`,
      rentalAssistanceDefault: `rentalAssistanceDefault: 10`,
      whatToExpect: `whatToExpect: 10`,
      whatToExpectAdditionalText: `whatToExpectAdditionalText: 10`,
      whatToExpectUnderConstruction: `whatToExpectUnderConstruction: 10`,
      enablePartnerSettings: true,
      allowSingleUseCodeLogin: true,
      listingApprovalPermissions: [],
      duplicateListingPermissions: [],
      requiredListingFields: [],
      visibleNeighborhoodAmenities: [
        NeighborhoodAmenitiesEnum.groceryStores,
        NeighborhoodAmenitiesEnum.pharmacies,
      ],
      regions: [],
      visibleAccessibilityPriorityTypes: [],
      visibleApplicationAccessibilityFeatures: [
        ApplicationAccessibilityFeatureEnum.mobility,
        ApplicationAccessibilityFeatureEnum.hearing,
        ApplicationAccessibilityFeatureEnum.vision,
      ],
      visibleSpokenLanguages: [],
      visibleHouseholdMemberRelationships: [
        HouseholdMemberRelationship.spousePartner,
        HouseholdMemberRelationship.girlfriendBoyfriend,
        HouseholdMemberRelationship.child,
        HouseholdMemberRelationship.parent,
        HouseholdMemberRelationship.friend,
        HouseholdMemberRelationship.brotherSister,
        HouseholdMemberRelationship.cousin,
        HouseholdMemberRelationship.auntUncle,
        HouseholdMemberRelationship.nephewNiece,
        HouseholdMemberRelationship.grandparentGreatGrandparent,
        HouseholdMemberRelationship.liveInAide,
        HouseholdMemberRelationship.other,
      ],
    };
    const res = await request(app.getHttpServer())
      .post('/jurisdictions')
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .send(createBody)
      .set('Cookie', cookies)
      .expect(201);

    expect(res.body.name).toEqual('new jurisdiction');
    expect(res.body.visibleHouseholdMemberRelationships).toEqual([
      'spousePartner',
      'girlfriendBoyfriend',
      'child',
      'parent',
      'friend',
      'brotherSister',
      'cousin',
      'auntUncle',
      'nephewNiece',
      'grandparentGreatGrandparent',
      'liveInAide',
      'other',
    ]);
  });

  it("update endpoint with id that doesn't exist should error", async () => {
    const id = randomUUID();
    const updateBody: JurisdictionUpdate = {
      id: id,
      name: 'updated name: 10',
      notificationsSignUpUrl: `notificationsSignUpUrl: 10`,
      languages: [LanguagesEnum.en],
      partnerTerms: `partnerTerms: 10`,
      publicUrl: `updated publicUrl: 11`,
      emailFromAddress: `emailFromAddress: 10`,
      rentalAssistanceDefault: `rentalAssistanceDefault: 10`,
      whatToExpect: `whatToExpect: 10`,
      whatToExpectAdditionalText: `whatToExpectAdditionalText: 10`,
      whatToExpectUnderConstruction: `whatToExpectUnderConstruction: 10`,
      enablePartnerSettings: true,
      allowSingleUseCodeLogin: true,
      listingApprovalPermissions: [],
      duplicateListingPermissions: [],
      requiredListingFields: [],
      visibleNeighborhoodAmenities: [
        NeighborhoodAmenitiesEnum.groceryStores,
        NeighborhoodAmenitiesEnum.pharmacies,
      ],
      regions: [],
      visibleAccessibilityPriorityTypes: [],
      visibleApplicationAccessibilityFeatures: [
        ApplicationAccessibilityFeatureEnum.mobility,
        ApplicationAccessibilityFeatureEnum.hearing,
        ApplicationAccessibilityFeatureEnum.vision,
      ],
      visibleSpokenLanguages: [],
      visibleHouseholdMemberRelationships: [
        HouseholdMemberRelationship.spouse,
        HouseholdMemberRelationship.child,
      ],
    };
    const res = await request(app.getHttpServer())
      .put(`/jurisdictions/${id}`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .send(updateBody)
      .set('Cookie', cookies)
      .expect(404);
    expect(res.body.message).toEqual(
      `jurisdictionId ${id} was requested but not found`,
    );
  });

  it('testing update endpoint', async () => {
    const jurisdictionA = await prisma.jurisdictions.create({
      data: jurisdictionFactory(),
    });

    const updateJurisdiction: JurisdictionUpdate = {
      id: jurisdictionA.id,
      name: 'updated name: 10',
      notificationsSignUpUrl: `notificationsSignUpUrl: 10`,
      languages: [LanguagesEnum.en],
      partnerTerms: `partnerTerms: 10`,
      publicUrl: `updated publicUrl: 10`,
      emailFromAddress: `emailFromAddress: 10`,
      rentalAssistanceDefault: `rentalAssistanceDefault: 10`,
      whatToExpect: `whatToExpect: 10`,
      whatToExpectAdditionalText: `whatToExpectAdditionalText: 10`,
      whatToExpectUnderConstruction: `whatToExpectUnderConstruction: 10`,
      enablePartnerSettings: true,
      allowSingleUseCodeLogin: true,
      listingApprovalPermissions: [],
      duplicateListingPermissions: [],
      requiredListingFields: [],
      visibleNeighborhoodAmenities: [
        NeighborhoodAmenitiesEnum.groceryStores,
        NeighborhoodAmenitiesEnum.pharmacies,
      ],
      regions: [],
      visibleAccessibilityPriorityTypes: [],
      visibleApplicationAccessibilityFeatures: [
        ApplicationAccessibilityFeatureEnum.mobility,
        ApplicationAccessibilityFeatureEnum.hearing,
        ApplicationAccessibilityFeatureEnum.vision,
      ],
      visibleSpokenLanguages: [],
      visibleHouseholdMemberRelationships: [
        HouseholdMemberRelationship.spousePartner,
        HouseholdMemberRelationship.child,
        HouseholdMemberRelationship.parent,
        HouseholdMemberRelationship.liveInAide,
        HouseholdMemberRelationship.other,
      ],
    };

    const res = await request(app.getHttpServer())
      .put(`/jurisdictions/${jurisdictionA.id}`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .send(updateJurisdiction)
      .set('Cookie', cookies)
      .expect(200);

    expect(res.body.name).toEqual('updated name: 10');
    expect(res.body.publicUrl).toEqual('updated publicUrl: 10');
    expect(res.body.visibleHouseholdMemberRelationships).toEqual([
      'spousePartner',
      'child',
      'parent',
      'liveInAide',
      'other',
    ]);
  });

  it("delete endpoint with id that doesn't exist should error", async () => {
    const id = randomUUID();
    const res = await request(app.getHttpServer())
      .delete(`/jurisdictions`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .send({
        id: id,
      } as IdDTO)
      .set('Cookie', cookies)
      .expect(404);
    expect(res.body.message).toEqual(
      `jurisdictionId ${id} was requested but not found`,
    );
  });

  it('testing delete endpoint', async () => {
    const jurisdictionA = await prisma.jurisdictions.create({
      data: jurisdictionFactory(),
    });

    const res = await request(app.getHttpServer())
      .delete(`/jurisdictions`)
      .set({ passkey: process.env.API_PASS_KEY || '' })
      .send({
        id: jurisdictionA.id,
      } as IdDTO)
      .set('Cookie', cookies)
      .expect(200);

    expect(res.body.success).toEqual(true);
  });
});
