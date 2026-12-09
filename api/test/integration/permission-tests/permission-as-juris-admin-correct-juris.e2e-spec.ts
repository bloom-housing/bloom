import cookieParser from 'cookie-parser';
import { randomUUID } from 'crypto';
import { of } from 'rxjs';
import { stringify } from 'qs';
import request from 'supertest';
import { HttpService } from '@nestjs/axios';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  FlaggedSetStatusEnum,
  MultiselectQuestionsStatusEnum,
  RuleEnum,
  UnitTypeEnum,
} from '@prisma/client';
import {
  generateJurisdiction,
  buildAmiChartCreateMock,
  buildAmiChartUpdateMock,
  buildPresignedEndpointMock,
  buildJurisdictionCreateMock,
  buildJurisdictionUpdateMock,
  buildReservedCommunityTypeCreateMock,
  buildReservedCommunityTypeUpdateMock,
  buildMultiselectQuestionCreateMock,
  buildMultiselectQuestionUpdateMock,
  buildUserCreateMock,
  buildUserInviteMock,
  buildApplicationCreateMock,
  buildApplicationUpdateMock,
  constructFullListingData,
  createSimpleApplication,
  createSimpleListing,
  seedLotteryRun,
  waitForMockCall,
} from './helpers';
import { addressFactory } from '../../../prisma/seed-helpers/address-factory';
import { amiChartFactory } from '../../../prisma/seed-helpers/ami-chart-factory';
import { applicationFactory } from '../../../prisma/seed-helpers/application-factory';
import { createAllFeatureFlags } from '../../../prisma/seed-helpers/feature-flag-factory';
import { jurisdictionFactory } from '../../../prisma/seed-helpers/jurisdiction-factory';
import { listingFactory } from '../../../prisma/seed-helpers/listing-factory';
import { multiselectQuestionFactory } from '../../../prisma/seed-helpers/multiselect-question-factory';
import {
  reservedCommunityTypeFactoryAll,
  reservedCommunityTypeFactoryGet,
} from '../../../prisma/seed-helpers/reserved-community-type-factory';
import { translationFactory } from '../../../prisma/seed-helpers/translation-factory';

import { unitRentTypeFactory } from '../../../prisma/seed-helpers/unit-rent-type-factory';
import {
  unitTypeFactoryAll,
  unitTypeFactorySingle,
} from '../../../prisma/seed-helpers/unit-type-factory';
import { userFactory } from '../../../prisma/seed-helpers/user-factory';
import { AddressCreate } from '../../../src/dtos/addresses/address-create.dto';
import { AmiChartQueryParams } from '../../../src/dtos/ami-charts/ami-chart-query-params.dto';
import { AfsResolve } from '../../../src/dtos/application-flagged-sets/afs-resolve.dto';
import { Login } from '../../../src/dtos/auth/login.dto';
import { IdDTO } from '../../../src/dtos/shared/id.dto';
import { UnitRentTypeCreate } from '../../../src/dtos/unit-rent-types/unit-rent-type-create.dto';
import { UnitRentTypeUpdate } from '../../../src/dtos/unit-rent-types/unit-rent-type-update.dto';
import { UnitTypeCreate } from '../../../src/dtos/unit-types/unit-type-create.dto';
import { UnitTypeUpdate } from '../../../src/dtos/unit-types/unit-type-update.dto';
import { ConfirmationRequest } from '../../../src/dtos/users/confirmation-request.dto';
import { EmailAndAppUrl } from '../../../src/dtos/users/email-and-app-url.dto';
import { PublicUserUpdate } from '../../../src/dtos/users/public-user-update.dto';
import { FeatureFlagEnum } from '../../../src/enums/feature-flags/feature-flags-enum';
import { permissionActions } from '../../../src/enums/permissions/permission-actions-enum';
import { AppModule } from '../../../src/modules/app.module';
import { CronJobService } from '../../../src/services/cron-job.service';
import { EmailService } from '../../../src/services/email.service';
import { PrismaService } from '../../../src/services/prisma.service';
import { UserService } from '../../../src/services/user.service';

const testCronJobService = {
  startCronJob: jest.fn().mockResolvedValue(undefined),
  markCronJobAsStarted: jest.fn().mockResolvedValue(undefined),
};

const testEmailService = {
  automatedWaitlistComplete: jest.fn(),
  automatedWaitlistBulkUpdateComplete: jest.fn(),
  automatedWaitlistBulkUpdateFailed: jest.fn(),
  confirmation: jest.fn(),
  welcome: jest.fn(),
  invitePartnerUser: jest.fn(),
  changeEmail: jest.fn(),
  forgotPassword: jest.fn(),
  sendMfaCode: jest.fn(),
  sendCSV: jest.fn(),
  applicationConfirmation: jest.fn(),
  lotteryPublishedAdmin: jest.fn(),
  lotteryPublishedApplicant: jest.fn(),
  listingPublishNotification: jest.fn(),
  listingPublished: jest.fn(),
};

const testHttpService = {
  pipe: jest.fn(),
  get: jest.fn(() => {
    const response = {
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {
        headers: undefined,
      },
      data: {
        jurisdictions: [
          {
            id: 'externalJurisdictionId',
            name: 'externalJurisdictionName',
          },
        ],
        listings: [],
        reservedCommunityTypes: [],
        unitRentTypes: [],
        unitTypes: [],
      },
    };

    return of(response);
  }),
};

describe('Testing Permission-ing of endpoints as Jurisdictional Admin in the correct jurisdiction', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userService: UserService;
  let cookies = '';
  let jurisdictionId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CronJobService)
      .useValue(testCronJobService)
      .overrideProvider(EmailService)
      .useValue(testEmailService)
      .overrideProvider(HttpService)
      .useValue(testHttpService)
      .compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    userService = moduleFixture.get<UserService>(UserService);
    app.use(cookieParser());
    await app.init();
    await createAllFeatureFlags(prisma);

    jurisdictionId = await generateJurisdiction(
      prisma,
      'correct jadmin permission juris',
    );
    await reservedCommunityTypeFactoryAll(jurisdictionId, prisma);

    const storedUser = await prisma.userAccounts.create({
      data: await userFactory({
        roles: { isJurisdictionalAdmin: true },
        jurisdictionIds: [jurisdictionId],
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
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  describe('Testing ami-chart endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await prisma.amiChart.create({
        data: amiChartFactory(10, jurisdictionId),
      });
      const queryParams: AmiChartQueryParams = {
        jurisdictionId: jurisdictionId,
      };
      const query = stringify(queryParams as any);

      await request(app.getHttpServer())
        .get(`/amiCharts?${query}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const amiChartA = await prisma.amiChart.create({
        data: amiChartFactory(10, jurisdictionId),
      });

      await request(app.getHttpServer())
        .get(`/amiCharts/${amiChartA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for create endpoint', async () => {
      await request(app.getHttpServer())
        .post('/amiCharts')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildAmiChartCreateMock(jurisdictionId))
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for update endpoint', async () => {
      const amiChartA = await prisma.amiChart.create({
        data: amiChartFactory(10, jurisdictionId),
      });

      await request(app.getHttpServer())
        .put(`/amiCharts/${amiChartA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildAmiChartUpdateMock(amiChartA.id))
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for delete endpoint', async () => {
      const amiChartA = await prisma.amiChart.create({
        data: amiChartFactory(10, jurisdictionId),
      });

      await request(app.getHttpServer())
        .delete(`/amiCharts`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: amiChartA.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(200);
    });
  });

  describe('Testing app endpoints', () => {
    it('should succeed for heartbeat endpoint', async () => {
      request(app.getHttpServer()).get('/').expect(200);
    });
  });

  describe('Testing application endpoints', () => {
    beforeAll(async () => {
      await unitTypeFactoryAll(prisma);
      await prisma.translations.create({
        data: translationFactory(),
      });
    });

    it('should succeed for list endpoint', async () => {
      const listing1 = await listingFactory(jurisdictionId, prisma);
      const listing1Created = await prisma.listings.create({
        data: listing1,
      });

      await request(app.getHttpServer())
        .get(`/applications?listingId=${listing1Created.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const unitTypeA = await unitTypeFactorySingle(
        prisma,
        UnitTypeEnum.oneBdrm,
      );

      const listing1 = await listingFactory(jurisdictionId, prisma);
      const listing1Created = await prisma.listings.create({
        data: listing1,
      });

      const applicationA = await prisma.applications.create({
        data: await applicationFactory({
          unitTypeId: unitTypeA.id,
          listingId: listing1Created.id,
        }),
        include: {
          applicant: true,
        },
      });

      await request(app.getHttpServer())
        .get(`/applications/${applicationA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for delete endpoint & create an activity log entry', async () => {
      const unitTypeA = await unitTypeFactorySingle(
        prisma,
        UnitTypeEnum.oneBdrm,
      );
      const listing1 = await listingFactory(jurisdictionId, prisma);
      const listing1Created = await prisma.listings.create({
        data: listing1,
      });
      const applicationA = await prisma.applications.create({
        data: await applicationFactory({
          unitTypeId: unitTypeA.id,
          listingId: listing1Created.id,
        }),
        include: {
          applicant: true,
        },
      });

      await request(app.getHttpServer())
        .delete(`/applications/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: applicationA.id,
        })
        .set('Cookie', cookies)
        .expect(200);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'application',
          action: permissionActions.delete,
          recordId: applicationA.id,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });

    it('should succeed for public create endpoint', async () => {
      const unitTypeA = await unitTypeFactorySingle(
        prisma,
        UnitTypeEnum.oneBdrm,
      );

      const listing1 = await listingFactory(jurisdictionId, prisma, {
        digitalApp: true,
      });
      const listing1Created = await prisma.listings.create({
        data: listing1,
      });

      const exampleAddress = addressFactory() as AddressCreate;
      await request(app.getHttpServer())
        .post(`/applications/submit`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(
          buildApplicationCreateMock(
            exampleAddress,
            listing1Created.id,
            unitTypeA.id,
            new Date(),
          ),
        )
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for partner create endpoint & create an activity log entry', async () => {
      const unitTypeA = await unitTypeFactorySingle(
        prisma,
        UnitTypeEnum.oneBdrm,
      );

      const listing1 = await listingFactory(jurisdictionId, prisma, {
        digitalApp: true,
      });
      const listing1Created = await prisma.listings.create({
        data: listing1,
      });

      const exampleAddress = addressFactory() as AddressCreate;
      const res = await request(app.getHttpServer())
        .post(`/applications/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(
          buildApplicationCreateMock(
            exampleAddress,
            listing1Created.id,
            unitTypeA.id,
            new Date(),
          ),
        )
        .set('Cookie', cookies)
        .expect(201);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'application',
          action: permissionActions.create,
          recordId: res.body.id,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });

    it('should succeed for update endpoint & create an activity log entry', async () => {
      const unitTypeA = await unitTypeFactorySingle(
        prisma,
        UnitTypeEnum.oneBdrm,
      );
      const listing1 = await listingFactory(jurisdictionId, prisma);
      const listing1Created = await prisma.listings.create({
        data: listing1,
      });

      const applicationA = await prisma.applications.create({
        data: await applicationFactory({
          unitTypeId: unitTypeA.id,
          listingId: listing1Created.id,
        }),
        include: {
          applicant: true,
        },
      });
      const exampleAddress = addressFactory() as AddressCreate;
      await request(app.getHttpServer())
        .put(`/applications/${applicationA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(
          buildApplicationUpdateMock(
            applicationA.id,
            exampleAddress,
            listing1Created.id,
            unitTypeA.id,
            new Date(),
          ),
        )
        .set('Cookie', cookies)
        .expect(200);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'application',
          action: permissionActions.update,
          recordId: applicationA.id,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });

    it('should succeed for verify endpoint', async () => {
      const unitTypeA = await unitTypeFactorySingle(
        prisma,
        UnitTypeEnum.oneBdrm,
      );
      const listing1 = await listingFactory(jurisdictionId, prisma);
      const listing1Created = await prisma.listings.create({
        data: listing1,
      });

      const exampleAddress = addressFactory() as AddressCreate;

      await request(app.getHttpServer())
        .post(`/applications/verify`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(
          buildApplicationCreateMock(
            exampleAddress,
            listing1Created.id,
            unitTypeA.id,
            new Date(),
          ),
        )
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for csv endpoint & create an activity log entry', async () => {
      const application = await applicationFactory();
      const listing1 = await listingFactory(jurisdictionId, prisma, {
        applications: [application],
      });
      const listing1Created = await prisma.listings.create({
        data: listing1,
      });
      await request(app.getHttpServer())
        .get(`/applications/csv?id=${listing1Created.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'application',
          action: 'export',
          recordId: listing1Created.id,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });
  });

  describe('Testing asset endpoints', () => {
    it('should succeed for presigned endpoint', async () => {
      await request(app.getHttpServer())
        .post('/assets/presigned-upload-metadata/')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildPresignedEndpointMock())
        .set('Cookie', cookies)
        .expect(201);
    });
  });

  describe('Testing jurisdiction endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/jurisdictions?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/jurisdictions/${jurisdictionId}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve by name endpoint', async () => {
      const jurisdictionA = await prisma.jurisdictions.findFirst({
        where: {
          id: jurisdictionId,
        },
      });

      await request(app.getHttpServer())
        .get(`/jurisdictions/byName/${jurisdictionA.name}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should error as forbidden for create endpoint', async () => {
      await request(app.getHttpServer())
        .post('/jurisdictions')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildJurisdictionCreateMock('new permission jurisdiction 2'))
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for update endpoint', async () => {
      await request(app.getHttpServer())
        .put(`/jurisdictions/${jurisdictionId}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(
          buildJurisdictionUpdateMock(jurisdictionId, 'permission juris 9:3'),
        )
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for delete endpoint', async () => {
      const jurisdictionA = await generateJurisdiction(
        prisma,
        'correct jadmin permission juris delete',
      );

      await request(app.getHttpServer())
        .delete(`/jurisdictions`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: jurisdictionA,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(403);
    });
  });

  describe('Testing reserved community types endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/reservedCommunityTypes`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const reservedCommunityTypeA = await reservedCommunityTypeFactoryGet(
        prisma,
        jurisdictionId,
      );

      await request(app.getHttpServer())
        .get(`/reservedCommunityTypes/${reservedCommunityTypeA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should error as forbidden for create endpoint', async () => {
      await request(app.getHttpServer())
        .post('/reservedCommunityTypes')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildReservedCommunityTypeCreateMock(jurisdictionId))
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for update endpoint', async () => {
      const reservedCommunityTypeA = await reservedCommunityTypeFactoryGet(
        prisma,
        jurisdictionId,
      );

      await request(app.getHttpServer())
        .put(`/reservedCommunityTypes/${reservedCommunityTypeA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildReservedCommunityTypeUpdateMock(reservedCommunityTypeA.id))
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for delete endpoint', async () => {
      const reservedCommunityTypeA = await reservedCommunityTypeFactoryGet(
        prisma,
        jurisdictionId,
      );

      await request(app.getHttpServer())
        .delete(`/reservedCommunityTypes`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: reservedCommunityTypeA.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(403);
    });
  });

  describe('Testing unit rent types endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/unitRentTypes?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const unitRentTypeA = await prisma.unitRentTypes.create({
        data: unitRentTypeFactory(),
      });

      await request(app.getHttpServer())
        .get(`/unitRentTypes/${unitRentTypeA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should error as forbidden for create endpoint', async () => {
      const name = unitRentTypeFactory().name;
      await request(app.getHttpServer())
        .post('/unitRentTypes')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          name: name,
        } as UnitRentTypeCreate)
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for update endpoint', async () => {
      const unitRentTypeA = await prisma.unitRentTypes.create({
        data: unitRentTypeFactory(),
      });
      const name = unitRentTypeFactory().name;
      await request(app.getHttpServer())
        .put(`/unitRentTypes/${unitRentTypeA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: unitRentTypeA.id,
          name: name,
        } as UnitRentTypeUpdate)
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for delete endpoint', async () => {
      const unitRentTypeA = await prisma.unitRentTypes.create({
        data: unitRentTypeFactory(),
      });

      await request(app.getHttpServer())
        .delete(`/unitRentTypes`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: unitRentTypeA.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(403);
    });
  });

  describe('Testing unit types endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/unitTypes?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const unitTypeA = await unitTypeFactorySingle(
        prisma,
        UnitTypeEnum.oneBdrm,
      );

      await request(app.getHttpServer())
        .get(`/unitTypes/${unitTypeA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should error as forbidden for create endpoint', async () => {
      const name = UnitTypeEnum.twoBdrm;
      await request(app.getHttpServer())
        .post('/unitTypes')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          name: name,
          numBedrooms: 10,
        } as UnitTypeCreate)
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for update endpoint', async () => {
      const unitTypeA = await unitTypeFactorySingle(prisma, UnitTypeEnum.SRO);
      const name = UnitTypeEnum.SRO;
      await request(app.getHttpServer())
        .put(`/unitTypes/${unitTypeA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: unitTypeA.id,
          name: name,
          numBedrooms: 11,
        } as UnitTypeUpdate)
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for delete endpoint', async () => {
      const unitTypeA = await unitTypeFactorySingle(
        prisma,
        UnitTypeEnum.oneBdrm,
      );

      await request(app.getHttpServer())
        .delete(`/unitTypes`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: unitTypeA.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(403);
    });
  });

  describe('Testing multiselect questions endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/multiselectQuestions?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const multiselectQuestionA = await prisma.multiselectQuestions.create({
        data: multiselectQuestionFactory(jurisdictionId),
      });

      await request(app.getHttpServer())
        .get(`/multiselectQuestions/${multiselectQuestionA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for create endpoint', async () => {
      await request(app.getHttpServer())
        .post('/multiselectQuestions')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildMultiselectQuestionCreateMock(jurisdictionId))
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for update endpoint', async () => {
      const multiselectQuestionA = await prisma.multiselectQuestions.create({
        data: multiselectQuestionFactory(jurisdictionId),
      });

      await request(app.getHttpServer())
        .put('/multiselectQuestions')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(
          buildMultiselectQuestionUpdateMock(
            jurisdictionId,
            multiselectQuestionA.id,
          ),
        )
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for delete endpoint & create an activity log entry', async () => {
      const multiselectQuestionA = await prisma.multiselectQuestions.create({
        data: multiselectQuestionFactory(jurisdictionId),
      });

      await request(app.getHttpServer())
        .delete(`/multiselectQuestions`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: multiselectQuestionA.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(200);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'multiselectQuestion',
          action: permissionActions.delete,
          recordId: multiselectQuestionA.id,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });

    it('should succeed for reActivate endpoint', async () => {
      const multiselectQuestionA = await prisma.multiselectQuestions.create({
        data: multiselectQuestionFactory(
          jurisdictionId,
          {
            multiselectQuestion: {
              status: MultiselectQuestionsStatusEnum.toRetire,
            },
          },
          true,
        ),
      });

      await request(app.getHttpServer())
        .put('/multiselectQuestions/reActivate')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: multiselectQuestionA.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retire endpoint', async () => {
      const multiselectQuestionA = await prisma.multiselectQuestions.create({
        data: multiselectQuestionFactory(
          jurisdictionId,
          {
            multiselectQuestion: {
              status: MultiselectQuestionsStatusEnum.active,
            },
          },
          true,
        ),
      });

      await request(app.getHttpServer())
        .put('/multiselectQuestions/retire')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: multiselectQuestionA.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retireMultiselectQuestions endpoint', async () => {
      await request(app.getHttpServer())
        .put('/multiselectQuestions/retireMultiselectQuestions')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });
  });

  describe('Testing user endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/user/list?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory({ jurisdictionIds: [jurisdictionId] }),
      });

      await request(app.getHttpServer())
        .get(`/user/${userA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for update endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory({ jurisdictionIds: [jurisdictionId] }),
      });

      await request(app.getHttpServer())
        .put(`/user/public`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: userA.id,
          firstName: 'New User First Name',
          lastName: 'New User Last Name',
          jurisdictions: [{ id: jurisdictionId } as IdDTO],
        } as PublicUserUpdate)
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for delete endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory({
          jurisdictionIds: [jurisdictionId],
          roles: { isJurisdictionalAdmin: true },
        }),
      });

      await request(app.getHttpServer())
        .delete(`/user/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: userA.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for public resend confirmation endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory(),
      });

      await request(app.getHttpServer())
        .post(`/user/resend-confirmation/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          email: userA.email,
          appUrl: 'https://www.google.com',
        } as EmailAndAppUrl)
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for partner resend confirmation endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory(),
      });
      await request(app.getHttpServer())
        .post(`/user/resend-partner-confirmation/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          email: userA.email,
          appUrl: 'https://www.google.com',
        } as EmailAndAppUrl)
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for verify token endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory(),
      });

      const confToken = await userService.createConfirmationToken(
        userA.id,
        userA.email,
      );
      await prisma.userAccounts.update({
        where: {
          id: userA.id,
        },
        data: {
          confirmationToken: confToken,
          confirmedAt: null,
        },
      });
      await request(app.getHttpServer())
        .post(`/user/is-confirmation-token-valid/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          token: confToken,
        } as ConfirmationRequest)
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for resetToken endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory(),
      });
      await request(app.getHttpServer())
        .put(`/user/forgot-password/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          email: userA.email,
        } as EmailAndAppUrl)
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for public create endpoint', async () => {
      const juris = await generateJurisdiction(
        prisma,
        'correct jadmin permission juris create',
      );

      const data = await applicationFactory();
      data.applicant.create.emailAddress = 'publicuser@email.com';
      await prisma.applications.create({
        data,
      });

      await request(app.getHttpServer())
        .post(`/user/public`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildUserCreateMock(juris, 'publicUser+jurisCorrect@email.com'))
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for partner create endpoint', async () => {
      await request(app.getHttpServer())
        .post(`/user/partner`)
        .send(
          buildUserInviteMock(
            jurisdictionId,
            'partnerUser+jurisCorrect@email.com',
            false,
          ),
        )
        .set('Cookie', cookies)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .expect(201);
    });

    it('should error as forbidden for partner create endpoint trying to create admin', async () => {
      await request(app.getHttpServer())
        .post(`/user/partner`)
        .send(
          // builds an invite for an admin
          buildUserInviteMock(
            jurisdictionId,
            'partnerUser+jurisCorrect@email.com',
          ),
        )
        .set('Cookie', cookies)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .expect(403);
    });

    it('should succeed for csv export endpoint & create an activity log entry', async () => {
      await request(app.getHttpServer())
        .get('/user/csv')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'user',
          action: 'export',
          recordId: null,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });
  });

  describe('Testing user endpoints with enableOnlyAdminCanManageUsers as true', () => {
    let cookies2 = '';
    let jurisdictionId2 = '';

    beforeAll(async () => {
      const jurisdiction2 = await prisma.jurisdictions.create({
        data: jurisdictionFactory(
          'correct jadmin permission juris enableOnlyAdminCanManageUsers',
          {
            featureFlags: [FeatureFlagEnum.enableOnlyAdminCanManageUsers],
          },
        ),
      });
      jurisdictionId2 = jurisdiction2.id;
      await reservedCommunityTypeFactoryAll(jurisdictionId2, prisma);

      const storedUser = await prisma.userAccounts.create({
        data: await userFactory({
          roles: { isJurisdictionalAdmin: true },
          jurisdictionIds: [jurisdictionId2],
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

      cookies2 = resLogIn.headers['set-cookie'];
    });
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/user/list?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies2)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory({ jurisdictionIds: [jurisdictionId2] }),
      });

      await request(app.getHttpServer())
        .get(`/user/${userA.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies2)
        .expect(200);
    });

    it('should error as forbidden for update endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory({ jurisdictionIds: [jurisdictionId2] }),
      });

      await request(app.getHttpServer())
        .put(`/user/public`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: userA.id,
          firstName: 'New User First Name',
          lastName: 'New User Last Name',
          jurisdictions: [{ id: jurisdictionId2 } as IdDTO],
        } as PublicUserUpdate)
        .set('Cookie', cookies2)
        .expect(403);
    });

    it('should error as forbidden for delete endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory({
          jurisdictionIds: [jurisdictionId2],
          roles: { isJurisdictionalAdmin: true },
        }),
      });

      await request(app.getHttpServer())
        .delete(`/user/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: userA.id,
        } as IdDTO)
        .set('Cookie', cookies2)
        .expect(403);
    });

    it('should succeed for public resend confirmation endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory(),
      });

      await request(app.getHttpServer())
        .post(`/user/resend-confirmation/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          email: userA.email,
          appUrl: 'https://www.google.com',
        } as EmailAndAppUrl)
        .set('Cookie', cookies2)
        .expect(201);
    });

    it('should succeed for partner resend confirmation endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory(),
      });
      await request(app.getHttpServer())
        .post(`/user/resend-partner-confirmation/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          email: userA.email,
          appUrl: 'https://www.google.com',
        } as EmailAndAppUrl)
        .set('Cookie', cookies2)
        .expect(201);
    });

    it('should succeed for verify token endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory(),
      });

      const confToken = await userService.createConfirmationToken(
        userA.id,
        userA.email,
      );
      await prisma.userAccounts.update({
        where: {
          id: userA.id,
        },
        data: {
          confirmationToken: confToken,
          confirmedAt: null,
        },
      });
      await request(app.getHttpServer())
        .post(`/user/is-confirmation-token-valid/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          token: confToken,
        } as ConfirmationRequest)
        .set('Cookie', cookies2)
        .expect(201);
    });

    it('should succeed for resetToken endpoint', async () => {
      const userA = await prisma.userAccounts.create({
        data: await userFactory(),
      });
      await request(app.getHttpServer())
        .put(`/user/forgot-password/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          email: userA.email,
        } as EmailAndAppUrl)
        .set('Cookie', cookies2)
        .expect(200);
    });

    it('should succeed for public create endpoint', async () => {
      const juris = await generateJurisdiction(
        prisma,
        'correct jadmin permission juris create enableOnlyAdminCanManageUsers',
      );

      const data = await applicationFactory();
      data.applicant.create.emailAddress = 'publicuser@email.com';
      await prisma.applications.create({
        data,
      });

      await request(app.getHttpServer())
        .post(`/user/public`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(buildUserCreateMock(juris, 'publicUser+jurisCorrect@email.com'))
        .set('Cookie', cookies2)
        .expect(201);
    });

    it('should error as forbidden for partner create endpoint', async () => {
      await request(app.getHttpServer())
        .post(`/user/partner`)
        .send(
          // builds an invite for an admin
          buildUserInviteMock(
            jurisdictionId2,
            'partnerUser+jurisCorrect@email.com',
            false,
          ),
        )
        .set('Cookie', cookies2)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .expect(403);
    });

    it('should error as forbidden for partner create endpoint trying to create admin', async () => {
      await request(app.getHttpServer())
        .post(`/user/partner`)
        .send(
          // builds an invite for an admin
          buildUserInviteMock(
            jurisdictionId2,
            'partnerUser+jurisCorrect@email.com',
          ),
        )
        .set('Cookie', cookies2)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .expect(403);
    });

    it('should succeed for csv export endpoint & create an activity log entry', async () => {
      await request(app.getHttpServer())
        .get('/user/csv')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies2)
        .expect(200);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'user',
          action: 'export',
          recordId: null,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });
  });

  describe('Testing listing endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/listings?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for filterableList endpoint', async () => {
      await request(app.getHttpServer())
        .post(`/listings/list`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .send({})
        .expect(201);
    });

    it('should succeed for retrieveListings endpoint', async () => {
      const multiselectQuestion1 = await prisma.multiselectQuestions.create({
        data: multiselectQuestionFactory(jurisdictionId, {
          multiselectQuestion: {
            text: 'example a',
          },
        }),
      });
      const listingA = await listingFactory(jurisdictionId, prisma, {
        multiselectQuestions: [multiselectQuestion1],
      });
      const listingACreated = await prisma.listings.create({
        data: listingA,
        include: {
          listingMultiselectQuestions: true,
        },
      });
      await request(app.getHttpServer())
        .get(
          `/listings/byMultiselectQuestion/${listingACreated.listingMultiselectQuestions[0].multiselectQuestionId}`,
        )
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for external listing endpoint', async () => {
      const listingA = await listingFactory(jurisdictionId, prisma);
      const listingACreated = await prisma.listings.create({
        data: listingA,
        include: {
          listingMultiselectQuestions: true,
        },
      });
      await request(app.getHttpServer())
        .get(`/listings/external/${listingACreated.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for delete endpoint & create an activity log entry', async () => {
      const listingData = await listingFactory(jurisdictionId, prisma, {
        noImage: true,
      });
      const listing = await prisma.listings.create({
        data: listingData,
      });

      await request(app.getHttpServer())
        .delete(`/listings/`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: listing.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(200);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'listing',
          action: permissionActions.delete,
          recordId: listing.id,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });

    it('should succeed for update endpoint & create an activity log entry', async () => {
      const listingData = await listingFactory(jurisdictionId, prisma);
      const listing = await prisma.listings.create({
        data: listingData,
      });

      const val = await constructFullListingData(
        prisma,
        listing.id,
        jurisdictionId,
      );

      await request(app.getHttpServer())
        .put(`/listings/${listing.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(val)
        .set('Cookie', cookies)
        .expect(200);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'listing',
          action: permissionActions.update,
          recordId: listing.id,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });

    it('should succeed for create endpoint & create an activity log entry', async () => {
      const val = await constructFullListingData(
        prisma,
        undefined,
        jurisdictionId,
      );

      const res = await request(app.getHttpServer())
        .post('/listings')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(val)
        .set('Cookie', cookies)
        .expect(201);

      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'listing',
          action: permissionActions.create,
          recordId: res.body.id,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });

    it('should succeed for duplicate endpoint', async () => {
      const listingData = await listingFactory(jurisdictionId, prisma);
      const listing = await prisma.listings.create({
        data: listingData,
      });

      await request(app.getHttpServer())
        .post('/listings/duplicate')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          includeUnits: true,
          name: 'name',
          storedListing: {
            id: listing.id,
          },
        })
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for process endpoint', async () => {
      await request(app.getHttpServer())
        .put(`/listings/closeListings`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for csv endpoint & create an activity log entry', async () => {
      await request(app.getHttpServer())
        .get(`/listings/csv`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
      const activityLogResult = await prisma.activityLog.findFirst({
        where: {
          module: 'listing',
          action: 'export',
          recordId: null,
        },
      });

      expect(activityLogResult).not.toBeNull();
    });

    it('should succeed for mapMarkers endpoint', async () => {
      await request(app.getHttpServer())
        .post(`/listings/mapMarkers`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(201);
    });
  });

  describe('Testing application flagged set endpoints', () => {
    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/applicationFlaggedSets?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for meta endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/applicationFlaggedSets/meta?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      const listing = await createSimpleListing(prisma, jurisdictionId);
      const applicationA = await createSimpleApplication(prisma);
      const applicationB = await createSimpleApplication(prisma);

      const resolvedAFS = await prisma.applicationFlaggedSet.create({
        data: {
          rule: RuleEnum.email,
          ruleKey: `example rule key ${listing}`,
          showConfirmationAlert: false,
          status: FlaggedSetStatusEnum.resolved,
          listings: {
            connect: {
              id: listing,
            },
          },
          applications: {
            connect: [{ id: applicationA }, { id: applicationB }],
          },
        },
      });

      await request(app.getHttpServer())
        .get(`/applicationFlaggedSets/${resolvedAFS.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for resolve endpoint', async () => {
      const listing = await createSimpleListing(prisma, jurisdictionId);
      const applicationA = await createSimpleApplication(prisma);
      const applicationB = await createSimpleApplication(prisma);

      const afs = await prisma.applicationFlaggedSet.create({
        data: {
          rule: RuleEnum.email,
          ruleKey: `example rule key ${listing}`,
          showConfirmationAlert: false,
          status: FlaggedSetStatusEnum.pending,
          listings: {
            connect: {
              id: listing,
            },
          },
          applications: {
            connect: [{ id: applicationA }, { id: applicationB }],
          },
        },
      });

      await request(app.getHttpServer())
        .post(`/applicationFlaggedSets/resolve`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          afsId: afs.id,
          status: FlaggedSetStatusEnum.resolved,
          applications: [
            {
              id: applicationA,
            },
          ],
        } as AfsResolve)
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for reset confirmation endpoint', async () => {
      const listing = await createSimpleListing(prisma, jurisdictionId);
      const applicationA = await createSimpleApplication(prisma);
      const applicationB = await createSimpleApplication(prisma);

      const afs = await prisma.applicationFlaggedSet.create({
        data: {
          rule: RuleEnum.email,
          ruleKey: `example rule key ${listing}`,
          showConfirmationAlert: true,
          status: FlaggedSetStatusEnum.resolved,
          listings: {
            connect: {
              id: listing,
            },
          },
          applications: {
            connect: [{ id: applicationA }, { id: applicationB }],
          },
        },
      });

      await request(app.getHttpServer())
        .put(`/applicationFlaggedSets/${afs.id}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: afs.id,
        } as IdDTO)
        .set('Cookie', cookies)
        .expect(200);
    });
  });

  describe('Testing lottery endpoints', () => {
    it('should succeed for expireLotteries endpoint', async () => {
      await request(app.getHttpServer())
        .put(`/lottery/expireLotteries`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should error as forbidden for lottery status endpoint', async () => {
      const listingData = await listingFactory(jurisdictionId, prisma, {
        status: 'closed',
      });
      const listing = await prisma.listings.create({
        data: listingData,
      });

      await request(app.getHttpServer())
        .put('/lottery/lotteryStatus')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          id: listing.id,
          lotteryStatus: 'ran',
        })
        .set('Cookie', cookies)
        .expect(403);
    });
  });

  describe('Testing feature flag endpoints', () => {
    it('should error as forbidden for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/featureFlags`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for create endpoint', async () => {
      await request(app.getHttpServer())
        .post(`/featureFlags`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({})
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for update endpoint', async () => {
      await request(app.getHttpServer())
        .put(`/featureFlags`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({})
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for delete endpoint', async () => {
      await request(app.getHttpServer())
        .delete(`/featureFlags`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({})
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for associate jurisdictions endpoint', async () => {
      await request(app.getHttpServer())
        .put(`/featureFlags/associateJurisdictions`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({})
        .set('Cookie', cookies)
        .expect(403);
    });

    it('should error as forbidden for retrieve endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/featureFlags/example`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(403);
    });
  });

  describe('Testing property endpoints', () => {
    let propertyId: string;

    beforeAll(async () => {
      // Create a test property for use in the tests
      const propertyData = {
        name: 'Test Property',
        jurisdictions: {
          id: jurisdictionId,
        },
      };

      const res = await prisma.properties.create({
        data: {
          name: propertyData.name,
          jurisdictions: {
            connect: {
              id: propertyData.jurisdictions.id,
            },
          },
        },
      });

      if (res.id) {
        propertyId = res.id;
      }
    });

    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/properties?`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      if (!propertyId) {
        throw new Error('Property ID not set up for test');
      }

      await request(app.getHttpServer())
        .get(`/properties/${propertyId}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for create endpoint', async () => {
      const propertyData = {
        name: 'New Test Property',
        jurisdictions: {
          id: jurisdictionId,
        },
      };

      await request(app.getHttpServer())
        .post('/properties')
        .send(propertyData)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for filterable list endpoint', async () => {
      await request(app.getHttpServer())
        .post(`/properties/list`)
        .send({})
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for update endpoint', async () => {
      if (!propertyId) {
        throw new Error('Property ID not set up for test');
      }

      const propertyUpdateData = {
        id: propertyId,
        name: 'Updated Test Property',
        jurisdictions: {
          id: jurisdictionId,
        },
      };

      await request(app.getHttpServer())
        .put(`/properties`)
        .send(propertyUpdateData)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for delete endpoint', async () => {
      const propertyData = {
        name: 'Property to Delete',
        jurisdictions: {
          id: jurisdictionId,
        },
      };

      const res = await prisma.properties.create({
        data: {
          name: propertyData.name,
          jurisdictions: {
            connect: {
              id: propertyData.jurisdictions.id,
            },
          },
        },
      });

      const deleteId = res.id;

      await request(app.getHttpServer())
        .delete(`/properties`)
        .send({
          id: deleteId,
        } as IdDTO)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });
  });

  describe('Testing agencies endpoints', () => {
    let agencyId: string;

    beforeAll(async () => {
      const agencyData = {
        name: 'Test Agency',
        jurisdictions: {
          id: jurisdictionId,
        },
      };

      const res = await prisma.agency.create({
        data: {
          name: agencyData.name,
          jurisdictions: {
            connect: {
              id: agencyData.jurisdictions.id,
            },
          },
        },
      });

      if (res.id) {
        agencyId = res.id;
      }
    });

    it('should succeed for list endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/agency`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for retrieve endpoint', async () => {
      if (!agencyId) {
        throw new Error('Agency ID not set up for test');
      }

      await request(app.getHttpServer())
        .get(`/agency/${agencyId}`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for create endpoint', async () => {
      const agencyData = {
        name: 'New Test Agency',
        jurisdictions: {
          id: jurisdictionId,
        },
      };

      await request(app.getHttpServer())
        .post('/agency')
        .send(agencyData)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(201);
    });

    it('should succeed for update endpoint', async () => {
      if (!agencyId) {
        throw new Error('Agency ID not set up for test');
      }

      const agencyUpdateData = {
        id: agencyId,
        name: 'Updated Test Agency',
        jurisdictions: {
          id: jurisdictionId,
        },
      };

      await request(app.getHttpServer())
        .put(`/agency`)
        .send(agencyUpdateData)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should succeed for delete endpoint', async () => {
      const agencyData = {
        name: 'Agency to Delete',
        jurisdictions: {
          id: jurisdictionId,
        },
      };

      const res = await prisma.agency.create({
        data: {
          name: agencyData.name,
          jurisdictions: {
            connect: {
              id: agencyData.jurisdictions.id,
            },
          },
        },
      });
      const deleteId = res.id;

      await request(app.getHttpServer())
        .delete(`/agency`)
        .send({
          id: deleteId,
        } as IdDTO)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });
  });

  describe('Testing external listing endpoints', () => {
    it('should succeed for externalize endpoint', async () => {
      await request(app.getHttpServer())
        .get(`/externalListings`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .set('Cookie', cookies)
        .expect(200);
    });

    it('should error as forbidden for ingest endpoint', async () => {
      const body = {
        externalURL: 'externalJurisdictionName.com',
        jurisdictionId: randomUUID(),
        targetName: 'externalJurisdictionName',
      };

      await request(app.getHttpServer())
        .put(`/externalListings/ingest`)
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send(body)
        .set('Cookie', cookies)
        .expect(403);
    });
  });

  describe('Testing automated waitlist endpoints', () => {
    it('should succeed for waitlistApplications endpoint', async () => {
      const listing = await prisma.listings.create({
        data: await listingFactory(jurisdictionId, prisma, {
          status: 'closed',
        }),
      });
      await seedLotteryRun(prisma, listing.id);
      testEmailService.automatedWaitlistComplete.mockClear();

      await request(app.getHttpServer())
        .put('/automatedWaitlist/waitlistApplications')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({ listingId: listing.id })
        .set('Cookie', cookies)
        .expect(200);

      await waitForMockCall(testEmailService.automatedWaitlistComplete);
    });

    it('should succeed for bulkUpdateStatus endpoint', async () => {
      const listing = await prisma.listings.create({
        data: await listingFactory(jurisdictionId, prisma, {
          status: 'closed',
        }),
      });
      const applicationId = await seedLotteryRun(prisma, listing.id);
      testEmailService.automatedWaitlistBulkUpdateComplete.mockClear();

      await request(app.getHttpServer())
        .put('/automatedWaitlist/bulkUpdateStatus')
        .set({ passkey: process.env.API_PASS_KEY || '' })
        .send({
          listingId: listing.id,
          status: 'declined',
          applications: [{ id: applicationId }],
        })
        .set('Cookie', cookies)
        .expect(200);

      await waitForMockCall(
        testEmailService.automatedWaitlistBulkUpdateComplete,
      );
    });
  });
});
