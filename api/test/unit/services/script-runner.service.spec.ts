import { createHash } from 'crypto';
import {
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import { AxiosError } from 'axios';
import {
  LanguagesEnum,
  ListingsStatusEnum,
  MultiselectQuestionsApplicationSectionEnum,
  ReviewOrderTypeEnum,
  SiteEnum,
  TranslationOrigin,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { Request as ExpressRequest } from 'express';
import { User } from '../../../src/dtos/users/user.dto';
import { AmiChartService } from '../../../src/services/ami-chart.service';
import { EmailService } from '../../../src/services/email.service';
import { FeatureFlagService } from '../../../src/services/feature-flag.service';
import { JurisdictionService } from '../../../src/services/jurisdiction.service';
import { S3Service } from '../../../src/services/s3.service';
import { BrandRadiusEnum } from '../../../src/enums/jurisdictions/brand-radius-enum';
import { PrismaService } from '../../../src/services/prisma.service';
import { ScriptRunnerService } from '../../../src/services/script-runner.service';
import { MultiselectQuestionService } from '../../../src/services/multiselect-question.service';

describe('Testing script runner service', () => {
  let service: ScriptRunnerService;
  let jurisdictionService: JurisdictionService;
  let prisma: PrismaService;
  let emailService: EmailService;
  let multiselectQuestionService: MultiselectQuestionService;
  let mockConsoleLog;
  const httpServiceMock = { get: jest.fn() };
  const s3ServiceMock = { uploadToPublic: jest.fn() };

  beforeEach(() => {
    mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();
  });

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScriptRunnerService,
        PrismaService,
        {
          provide: EmailService,
          useValue: {
            applicationScriptRunner: jest.fn(),
          },
        },
        AmiChartService,
        FeatureFlagService,
        {
          provide: HttpService,
          useValue: httpServiceMock,
        },
        JurisdictionService,
        {
          provide: S3Service,
          useValue: s3ServiceMock,
        },
        Logger,
        {
          provide: MultiselectQuestionService,
          useValue: {
            create: jest.fn().mockResolvedValue({
              id: 'new id',
            }),
          },
        },
      ],
    }).compile();

    service = module.get<ScriptRunnerService>(ScriptRunnerService);
    jurisdictionService = module.get<JurisdictionService>(JurisdictionService);
    emailService = module.get<EmailService>(EmailService);
    prisma = module.get<PrismaService>(PrismaService);
    multiselectQuestionService = module.get<MultiselectQuestionService>(
      MultiselectQuestionService,
    );
  });

  afterEach(() => {
    mockConsoleLog.mockRestore();
    jest.restoreAllMocks();
  });

  it('should bulk resend application confirmations', async () => {
    const id = randomUUID();
    const scriptName = 'bulk application resend';
    const listingId = randomUUID();
    const jurisdictionId = randomUUID();
    const applicationId = randomUUID();

    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.listings.findUnique = jest.fn().mockResolvedValue({
      id: listingId,
      jurisdictions: {
        id: jurisdictionId,
      },
    });
    prisma.applications.findMany = jest.fn().mockResolvedValue([
      {
        id: applicationId,
        language: 'en',
        confirmationCode: 'conf code',
        applicant: {
          id: randomUUID(),
          emailAddress: 'example email address',
          firstName: 'example first name',
          middleName: 'example middle name',
          lastName: 'example last name',
        },
      },
    ]);

    const res = await service.bulkApplicationResend(
      {
        user: {
          id,
        } as unknown as User,
      } as unknown as ExpressRequest,
      {
        listingId,
      },
    );

    expect(res.success).toBe(true);

    expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
      where: {
        scriptName,
      },
    });
    expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
      data: {
        scriptName,
        triggeringUser: id,
      },
    });
    expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
      data: {
        didScriptRun: true,
        triggeringUser: id,
      },
      where: {
        scriptName,
      },
    });
    expect(prisma.listings.findUnique).toHaveBeenCalledWith({
      select: {
        id: true,
        jurisdictions: {
          select: {
            id: true,
          },
        },
      },
      where: {
        id: listingId,
      },
    });
    expect(prisma.applications.findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        language: true,
        confirmationCode: true,
        applicant: {
          select: {
            id: true,
            emailAddress: true,
            firstName: true,
            middleName: true,
            lastName: true,
          },
        },
      },
      where: {
        listingId: listingId,
        deletedAt: null,
        applicant: {
          emailAddress: {
            not: null,
          },
        },
      },
    });
    expect(emailService.applicationScriptRunner).toHaveBeenCalledWith(
      {
        id: applicationId,
        language: 'en',
        confirmationCode: 'conf code',
        applicant: {
          id: expect.anything(),
          emailAddress: 'example email address',
          firstName: 'example first name',
          middleName: 'example middle name',
          lastName: 'example last name',
        },
      },
      { id: jurisdictionId },
    );
  });

  it('should build ami chart import object', async () => {
    const id = randomUUID();
    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.amiChart.create = jest.fn().mockResolvedValue(null);

    const name = 'example name';
    const scriptName = `AMI Chart ${name}`;
    const jurisdictionId = 'example jurisdictionId';
    const valueItem =
      '15 18400 21000 23650 26250 28350 30450 32550 34650\n30 39150 44750 50350 55900 60400 64850 69350 73800\n50 65250 74600 83900 93200 100700 108150 115600 123050';
    const res = await service.amiChartImport(
      {
        user: {
          id,
        } as unknown as User,
      } as unknown as ExpressRequest,
      {
        values: valueItem,
        name,
        jurisdictionId,
      },
    );
    expect(res.success).toEqual(true);
    expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
      where: {
        scriptName,
      },
    });
    expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
      data: {
        scriptName,
        triggeringUser: id,
      },
    });
    expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
      data: {
        didScriptRun: true,
        triggeringUser: id,
      },
      where: {
        scriptName,
      },
    });
    expect(prisma.amiChart.create).toHaveBeenCalledWith({
      data: {
        name,
        items: [
          {
            percentOfAmi: 15,
            householdSize: 1,
            income: 18400,
          },
          {
            percentOfAmi: 15,
            householdSize: 2,
            income: 21000,
          },
          {
            percentOfAmi: 15,
            householdSize: 3,
            income: 23650,
          },
          {
            percentOfAmi: 15,
            householdSize: 4,
            income: 26250,
          },
          {
            percentOfAmi: 15,
            householdSize: 5,
            income: 28350,
          },
          {
            percentOfAmi: 15,
            householdSize: 6,
            income: 30450,
          },
          {
            percentOfAmi: 15,
            householdSize: 7,
            income: 32550,
          },
          {
            percentOfAmi: 15,
            householdSize: 8,
            income: 34650,
          },
          {
            percentOfAmi: 30,
            householdSize: 1,
            income: 39150,
          },
          {
            percentOfAmi: 30,
            householdSize: 2,
            income: 44750,
          },
          {
            percentOfAmi: 30,
            householdSize: 3,
            income: 50350,
          },
          {
            percentOfAmi: 30,
            householdSize: 4,
            income: 55900,
          },
          {
            percentOfAmi: 30,
            householdSize: 5,
            income: 60400,
          },
          {
            percentOfAmi: 30,
            householdSize: 6,
            income: 64850,
          },
          {
            percentOfAmi: 30,
            householdSize: 7,
            income: 69350,
          },
          {
            percentOfAmi: 30,
            householdSize: 8,
            income: 73800,
          },
          {
            percentOfAmi: 50,
            householdSize: 1,
            income: 65250,
          },
          {
            percentOfAmi: 50,
            householdSize: 2,
            income: 74600,
          },
          {
            percentOfAmi: 50,
            householdSize: 3,
            income: 83900,
          },
          {
            percentOfAmi: 50,
            householdSize: 4,
            income: 93200,
          },
          {
            percentOfAmi: 50,
            householdSize: 5,
            income: 100700,
          },
          {
            percentOfAmi: 50,
            householdSize: 6,
            income: 108150,
          },
          {
            percentOfAmi: 50,
            householdSize: 7,
            income: 115600,
          },
          {
            percentOfAmi: 50,
            householdSize: 8,
            income: 123050,
          },
        ],
        jurisdictions: {
          connect: {
            id: jurisdictionId,
          },
        },
      },
      include: {
        jurisdictions: true,
      },
    });
  });

  it('should update existing ami chart', async () => {
    const id = randomUUID();
    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.amiChart.findUnique = jest.fn().mockResolvedValue({
      id: id,
      name: 'example name',
    });
    prisma.amiChart.update = jest.fn().mockResolvedValue(null);

    const name = 'example name';
    const scriptName = `AMI Chart ${id} update ${new Date()}`;
    const valueItem =
      '15 18400 21000 23650 26250 28350 30450 32550 34650\n30 39150 44750 50350 55900 60400 64850 69350 73800\n50 65250 74600 83900 93200 100700 108150 115600 123050';
    const res = await service.amiChartUpdateImport(
      {
        user: {
          id,
        } as unknown as User,
      } as unknown as ExpressRequest,
      {
        amiId: id,
        values: valueItem,
      },
    );
    expect(res.success).toEqual(true);
    expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
      where: {
        scriptName,
      },
    });
    expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
      data: {
        scriptName,
        triggeringUser: id,
      },
    });
    expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
      data: {
        didScriptRun: true,
        triggeringUser: id,
      },
      where: {
        scriptName,
      },
    });
    expect(prisma.amiChart.update).toHaveBeenCalledWith({
      data: {
        id: undefined,
        items: [
          {
            percentOfAmi: 15,
            householdSize: 1,
            income: 18400,
          },
          {
            percentOfAmi: 15,
            householdSize: 2,
            income: 21000,
          },
          {
            percentOfAmi: 15,
            householdSize: 3,
            income: 23650,
          },
          {
            percentOfAmi: 15,
            householdSize: 4,
            income: 26250,
          },
          {
            percentOfAmi: 15,
            householdSize: 5,
            income: 28350,
          },
          {
            percentOfAmi: 15,
            householdSize: 6,
            income: 30450,
          },
          {
            percentOfAmi: 15,
            householdSize: 7,
            income: 32550,
          },
          {
            percentOfAmi: 15,
            householdSize: 8,
            income: 34650,
          },
          {
            percentOfAmi: 30,
            householdSize: 1,
            income: 39150,
          },
          {
            percentOfAmi: 30,
            householdSize: 2,
            income: 44750,
          },
          {
            percentOfAmi: 30,
            householdSize: 3,
            income: 50350,
          },
          {
            percentOfAmi: 30,
            householdSize: 4,
            income: 55900,
          },
          {
            percentOfAmi: 30,
            householdSize: 5,
            income: 60400,
          },
          {
            percentOfAmi: 30,
            householdSize: 6,
            income: 64850,
          },
          {
            percentOfAmi: 30,
            householdSize: 7,
            income: 69350,
          },
          {
            percentOfAmi: 30,
            householdSize: 8,
            income: 73800,
          },
          {
            percentOfAmi: 50,
            householdSize: 1,
            income: 65250,
          },
          {
            percentOfAmi: 50,
            householdSize: 2,
            income: 74600,
          },
          {
            percentOfAmi: 50,
            householdSize: 3,
            income: 83900,
          },
          {
            percentOfAmi: 50,
            householdSize: 4,
            income: 93200,
          },
          {
            percentOfAmi: 50,
            householdSize: 5,
            income: 100700,
          },
          {
            percentOfAmi: 50,
            householdSize: 6,
            income: 108150,
          },
          {
            percentOfAmi: 50,
            householdSize: 7,
            income: 115600,
          },
          {
            percentOfAmi: 50,
            householdSize: 8,
            income: 123050,
          },
        ],
        jurisdictions: undefined,
        name: name,
      },
      include: {
        jurisdictions: true,
      },
      where: {
        id: id,
      },
    });
  });

  it('should pass ordinal through on ami chart import', async () => {
    const id = randomUUID();
    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.amiChart.create = jest.fn().mockResolvedValue(null);

    await service.amiChartImport(
      {
        user: {
          id,
        } as unknown as User,
      } as unknown as ExpressRequest,
      {
        values: '15 18400',
        name: 'ordinal import',
        jurisdictionId: 'example jurisdictionId',
        ordinal: 5,
      },
    );

    const createArgs = (prisma.amiChart.create as jest.Mock).mock.calls[0][0];
    expect(createArgs.data.ordinal).toEqual(5);
  });

  it('should pass ordinal through on ami chart update import', async () => {
    const id = randomUUID();
    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.amiChart.findUnique = jest.fn().mockResolvedValue({
      id,
      name: 'example name',
    });
    prisma.amiChart.update = jest.fn().mockResolvedValue(null);

    await service.amiChartUpdateImport(
      {
        user: {
          id,
        } as unknown as User,
      } as unknown as ExpressRequest,
      {
        amiId: id,
        values: '15 18400',
        ordinal: 7,
      },
    );

    const updateArgs = (prisma.amiChart.update as jest.Mock).mock.calls[0][0];
    expect(updateArgs.data.ordinal).toEqual(7);
  });

  it('should not overwrite ordinal on ami chart update import when omitted', async () => {
    const id = randomUUID();
    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.amiChart.findUnique = jest.fn().mockResolvedValue({
      id,
      name: 'example name',
    });
    prisma.amiChart.update = jest.fn().mockResolvedValue(null);

    await service.amiChartUpdateImport(
      {
        user: {
          id,
        } as unknown as User,
      } as unknown as ExpressRequest,
      {
        amiId: id,
        values: '15 18400',
      },
    );

    const updateArgs = (prisma.amiChart.update as jest.Mock).mock.calls[0][0];
    expect(updateArgs.data.ordinal).toBeUndefined();
  });

  it('should transfer data', async () => {
    prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 1 });

    const id = randomUUID();
    const res = await service.optOutExistingLotteries({
      user: {
        id,
      } as unknown as User,
    } as unknown as ExpressRequest);

    expect(res.success).toBe(true);

    expect(prisma.listings.updateMany).toHaveBeenCalledWith({
      data: { lotteryOptIn: false },
      where: {
        reviewOrderType: ReviewOrderTypeEnum.lottery,
        lotteryOptIn: null,
      },
    });
    expect(mockConsoleLog).toHaveBeenCalledWith(
      'updated lottery opt in for 1 listings',
    );
  });

  it('should hide programs from listing detail page', async () => {
    const id = randomUUID();
    const scriptName = 'hideProgramsFromListings';

    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.multiselectQuestions.updateMany = jest.fn().mockResolvedValue(null);

    const res = await service.hideProgramsFromListings({
      user: {
        id,
      } as unknown as User,
    } as unknown as ExpressRequest);

    expect(res.success).toBe(true);

    expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
      where: {
        scriptName,
      },
    });
    expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
      data: {
        scriptName,
        triggeringUser: id,
      },
    });
    expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
      data: {
        didScriptRun: true,
        triggeringUser: id,
      },
      where: {
        scriptName,
      },
    });
    expect(prisma.multiselectQuestions.updateMany).toHaveBeenCalledWith({
      data: {
        hideFromListing: true,
      },
      where: {
        applicationSection: MultiselectQuestionsApplicationSectionEnum.programs,
      },
    });
  });

  it('should create 16 feature flags', async () => {
    const id = randomUUID();
    const scriptName = 'add feature flags';

    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.featureFlags.create = jest.fn().mockResolvedValue({ id: 'new id' });

    const res = await service.addFeatureFlags({
      user: {
        id,
      } as unknown as User,
    } as unknown as ExpressRequest);

    expect(res.success).toBe(true);

    expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
      where: {
        scriptName,
      },
    });
    expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
      data: {
        scriptName,
        triggeringUser: id,
      },
    });
    expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
      data: {
        didScriptRun: true,
        triggeringUser: id,
      },
      where: {
        scriptName,
      },
    });
    expect(prisma.featureFlags.create).toHaveBeenCalledTimes(17);
    expect(mockConsoleLog).toHaveBeenCalledWith(
      'Number of feature flags created: 17',
    );
  });

  it('should migrate preferences and programs to the multiselect question table', async () => {
    const id = randomUUID();
    const scriptName = 'migrate Detroit to multiselect questions';

    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.$queryRawUnsafe = jest.fn().mockResolvedValue([
      {
        id: 'example id',
        title: 'example title',
        subtitle: 'example subtitle',
        description: 'example description',
        links: [{ url: 'https://www.example.com', title: 'Link Title' }],
        form_metadata: {
          key: 'liveWork',
          options: [
            { key: 'live', extraData: [] },
            { key: 'work', extraData: [] },
          ],
          hideFromListing: true,
        },
        name: 'example name',
        listing_id: 'example listing_id',
        ordinal: 1,
      },
    ]);
    prisma.multiselectQuestions.create = jest.fn().mockResolvedValue({
      id: 'new id',
    });
    prisma.listings.update = jest.fn().mockResolvedValue(null);

    // The command fetches six override files; stub them so the suite stays off the network.
    jest.spyOn(service, 'getTranslationFile').mockResolvedValue({});

    const res = await service.migrateDetroitToMultiselectQuestions({
      user: {
        id,
      } as unknown as User,
    } as unknown as ExpressRequest);

    expect(res.success).toBe(true);

    expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
      where: {
        scriptName,
      },
    });
    expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
      data: {
        scriptName,
        triggeringUser: id,
      },
    });
    expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
      data: {
        didScriptRun: true,
        triggeringUser: id,
      },
      where: {
        scriptName,
      },
    });
    expect(prisma.$queryRawUnsafe).toHaveBeenCalledTimes(5);
    expect(multiselectQuestionService.create).toHaveBeenCalledTimes(2);
    expect(prisma.listings.update).toHaveBeenCalledWith({
      data: {
        listingMultiselectQuestions: {
          create: {
            ordinal: 1,
            multiselectQuestionId: 'new id',
          },
        },
      },
      where: {
        id: 'example listing_id',
      },
    });
  });

  it('should migrate multiselect data to refactored schema', async () => {
    const id = randomUUID();
    const scriptName = 'migrate multiselect data to refactor';

    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([
      {
        id: 'question1',
        listings: [{ listings: { status: ListingsStatusEnum.active } }],
        optOutText: 'No',
        options: [{ exclusive: true, ordinal: 1, text: 'option name' }],
      },
    ]);
    prisma.multiselectQuestions.update = jest.fn().mockResolvedValue(null);
    prisma.multiselectOptions.createMany = jest.fn().mockResolvedValue(null);
    prisma.multiselectOptions.create = jest.fn().mockResolvedValue(null);

    const res = await service.migrateMultiselectDataToRefactor({
      user: {
        id,
      } as unknown as User,
    } as unknown as ExpressRequest);

    expect(res.success).toBe(true);

    expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
      where: {
        scriptName,
      },
    });
    expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
      data: {
        scriptName,
        triggeringUser: id,
      },
    });
    expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
      data: {
        didScriptRun: true,
        triggeringUser: id,
      },
      where: {
        scriptName,
      },
    });

    expect(prisma.multiselectQuestions.findMany).toBeCalledWith({
      include: {
        listings: {
          include: {
            listings: {
              select: {
                status: true,
              },
            },
          },
        },
      },
    });

    expect(prisma.multiselectQuestions.update).toHaveBeenCalledWith({
      data: { isExclusive: true, status: 'active' },
      where: { id: 'question1' },
    });
    expect(prisma.multiselectOptions.createMany).toHaveBeenCalledWith({
      data: [
        {
          isOptOut: false,
          multiselectQuestionId: 'question1',
          name: 'option name',
          ordinal: 1,
        },
      ],
    });
    expect(prisma.multiselectOptions.create).toHaveBeenCalledWith({
      data: {
        isOptOut: true,
        multiselectQuestionId: 'question1',
        name: 'No',
        ordinal: 2,
      },
    });
  });

  it('should migrate application msq selection data to refactored schema', async () => {
    const id = randomUUID();
    const scriptName =
      'migrate multiselect application data to refactor with page 1 of size 5000';

    prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
    prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
    prisma.applications.findMany = jest.fn().mockResolvedValue([
      {
        id: 'application1',
        listings: { jurisdictions: { name: 'jurisdiction name' } },
        preferences: [
          {
            claimed: true,
            key: 'questiom name',
            multiselectQuestionId: 'question1',
            options: [
              {
                checked: true,
                extraData: [
                  {
                    key: 'addressHolderAddress',
                    value: {
                      city: 'city',
                      state: 'state',
                      street: 'street',
                      zipCode: 'zipCode',
                    },
                  },
                  {
                    key: 'addressHolderName',
                    value: 'name',
                  },
                  {
                    key: 'addressHolderRelationship',
                    value: 'spouse',
                  },
                  {
                    key: 'geocodingVerified',
                    value: true,
                  },
                ],
                key: 'option name',
              },
            ],
          },
        ],
        programs: [],
      },
    ]);
    prisma.multiselectQuestions.findFirst = jest.fn().mockResolvedValue({
      id: 'question1',
      multiselectOptions: [{ id: 'option1', ordinal: 1, name: 'option name' }],
    });
    prisma.address.create = jest.fn().mockResolvedValue({ id: 'address1' });
    prisma.applicationSelections.create = jest.fn().mockResolvedValue(null);

    const res = await service.migrateMultiselectApplicationDataToRefactor({
      user: {
        id,
      } as unknown as User,
    } as unknown as ExpressRequest);

    expect(res.success).toBe(true);

    expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
      where: {
        scriptName,
      },
    });
    expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
      data: {
        scriptName,
        triggeringUser: id,
      },
    });
    expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
      data: {
        didScriptRun: true,
        triggeringUser: id,
      },
      where: {
        scriptName,
      },
    });

    expect(prisma.applications.findMany).toBeCalledWith({
      include: {
        listings: {
          include: {
            jurisdictions: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      where: {
        OR: [
          {
            AND: [
              { preferences: { not: null } },
              { preferences: { not: {} } },
              { preferences: { not: [] } },
              { preferences: { not: '{}' } },
              { preferences: { not: '[]' } },
            ],
          },
          {
            AND: [
              { programs: { not: null } },
              { programs: { not: {} } },
              { programs: { not: [] } },
              { programs: { not: '{}' } },
              { programs: { not: '[]' } },
            ],
          },
        ],
      },
      skip: 0,
      take: 5_000,
      orderBy: { createdAt: 'asc' },
    });

    expect(prisma.multiselectQuestions.findFirst).toHaveBeenCalledWith({
      include: { multiselectOptions: true },
      where: { id: 'question1' },
    });

    expect(prisma.applicationSelections.create).toHaveBeenCalledWith({
      data: {
        applicationId: 'application1',
        hasOptedOut: false,
        multiselectQuestionId: 'question1',
        selections: {
          createMany: {
            data: [
              {
                addressHolderAddressId: 'address1',
                addressHolderName: 'name',
                addressHolderRelationship: 'spouse',
                isGeocodingVerified: true,
                multiselectOptionId: 'option1',
              },
            ],
          },
        },
      },
    });
  });

  describe('migrateJurisdictionBranding', () => {
    const jurisdictionId = randomUUID();
    const userId = randomUUID();
    let updateBrand: jest.SpyInstance;

    const SCSS = `:root {
      --seeds-font-sans: "Montserrat", "Helvetica", "sans-serif";
      --seeds-color-primary: #297e73;
      --seeds-color-primary-dark: #1f6058;
      .seeds-button {
        --button-border-radius-md: var(--seeds-rounded-3xl);
      }
      .lakeview {
        --seeds-color-primary: #773e98;
      }
    }`;

    const request = (isSuperAdmin = true) =>
      ({
        user: { id: userId, userRoles: { isSuperAdmin } } as unknown as User,
      } as unknown as ExpressRequest);

    const body = (overrides = {}) => ({
      jurisdictionName: 'Bloomington',
      commit: false,
      ...overrides,
    });

    const writtenBrand = () => updateBrand.mock.calls[0][1];

    const assetKey = (name: string, bytes = 'image bytes') => {
      const [kind, extension] = name.split('.');
      const hash = createHash('sha256')
        .update(Buffer.from(bytes))
        .digest('hex')
        .slice(0, 12);
      return `brand/${jurisdictionId}/${kind}-${hash}.${extension}`;
    };

    beforeEach(() => {
      process.env.S3_PUBLIC_BUCKET = 'fake-public';
      s3ServiceMock.uploadToPublic.mockClear();
      prisma.jurisdictions.findFirst = jest
        .fn()
        .mockResolvedValue({ id: jurisdictionId, brand: null });
      prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
      prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
      prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
      jest.spyOn(service, 'getSourceText').mockResolvedValue(SCSS);
      jest
        .spyOn(service, 'getSourceImage')
        .mockResolvedValue(Buffer.from('image bytes'));
      updateBrand = jest
        .spyOn(jurisdictionService, 'updateBrand')
        .mockResolvedValue(null);
    });

    it('forbids an admin who is not a superadmin', async () => {
      await expect(
        service.migrateJurisdictionBranding(request(false), body()),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.jurisdictions.findFirst).not.toHaveBeenCalled();
    });

    it('writes what the stylesheet declares', async () => {
      await service.migrateJurisdictionBranding(
        request(),
        body({ commit: true }),
      );

      expect(writtenBrand().brand).toEqual(
        expect.objectContaining({
          primary: { base: '#297E73', dark: '#1F6058' },
          buttonRadius: BrandRadiusEnum.xl3,
        }),
      );
    });

    it('takes the request body over the parse, field by field', async () => {
      await service.migrateJurisdictionBranding(
        request(),
        body({ commit: true, brand: { buttonRadius: BrandRadiusEnum.full } }),
      );

      expect(writtenBrand().brand.buttonRadius).toEqual(BrandRadiusEnum.full);
      expect(writtenBrand().brand.primary.base).toEqual('#297E73');
    });

    // Every slot, not just fontFamily: a fork declares all three and dropping one would leave the
    // brand naming a font the stylesheet never loads.
    it('drops every parsed family when no font url is supplied', async () => {
      jest.spyOn(service, 'getSourceText').mockResolvedValue(`:root {
        --seeds-font-sans: "Montserrat", sans-serif;
        --seeds-font-alt-sans: "Playfair Display", sans-serif;
        --seeds-font-serif: "Noto Serif", serif;
      }`);

      await service.migrateJurisdictionBranding(
        request(),
        body({ commit: true }),
      );

      expect(writtenBrand().brand.fontFamily).toBeUndefined();
      expect(writtenBrand().brand.headingFontFamily).toBeUndefined();
      expect(writtenBrand().brand.serifFontFamily).toBeUndefined();
    });

    // A fork serves its font from its own files, and a brand font has to be a google fonts url.
    it('drops a parsed family when no font url is supplied', async () => {
      await service.migrateJurisdictionBranding(
        request(),
        body({ commit: true }),
      );

      expect(writtenBrand().brand.fontFamily).toBeUndefined();
    });

    it('keeps the family when the body supplies a font url', async () => {
      await service.migrateJurisdictionBranding(
        request(),
        body({
          commit: true,
          brand: {
            fontUrl: 'https://fonts.googleapis.com/css2?family=Montserrat',
          },
        }),
      );

      expect(writtenBrand().brand.fontFamily).toEqual('Montserrat');
    });

    it('keeps a stored field the migration does not set', async () => {
      prisma.jurisdictions.findFirst = jest.fn().mockResolvedValue({
        id: jurisdictionId,
        brand: { fontUrl: 'https://fonts.googleapis.com/css2?family=Inter' },
      });

      await service.migrateJurisdictionBranding(
        request(),
        body({ commit: true }),
      );

      expect(writtenBrand().brand.fontUrl).toEqual(
        'https://fonts.googleapis.com/css2?family=Inter',
      );
    });

    describe('assets', () => {
      it('uploads under a key derived from the jurisdiction and the image contents', async () => {
        await service.migrateJurisdictionBranding(
          request(),
          body({
            commit: true,
            logoPath: 'sites/public/public/images/logo.png',
          }),
        );

        expect(s3ServiceMock.uploadToPublic).toHaveBeenCalledWith(
          assetKey('logo.png'),
          expect.any(Buffer),
          'image/png',
        );
        expect(writtenBrand().logoFileId).toEqual(assetKey('logo.png'));
      });

      it('uploads a changed image under a new key and links it', async () => {
        prisma.jurisdictions.findFirst = jest.fn().mockResolvedValue({
          id: jurisdictionId,
          brand: null,
          brandLogo: { fileId: assetKey('logo.png', 'old bytes') },
        });

        await service.migrateJurisdictionBranding(
          request(),
          body({ commit: true, logoPath: 'images/logo.png' }),
        );

        expect(s3ServiceMock.uploadToPublic).toHaveBeenCalledWith(
          assetKey('logo.png'),
          expect.any(Buffer),
          'image/png',
        );
        expect(writtenBrand().logoFileId).toEqual(assetKey('logo.png'));
      });

      // The type is taken from the path rather than the response, so a fork repository cannot
      // decide what the bucket serves.
      it.each([
        ['logo.png', 'image/png'],
        ['logo.svg', 'image/svg+xml'],
        ['logo.webp', 'image/webp'],
      ])('stores %s as %s', async (file, contentType) => {
        await service.migrateJurisdictionBranding(
          request(),
          body({ commit: true, logoPath: `images/${file}` }),
        );

        expect(s3ServiceMock.uploadToPublic).toHaveBeenCalledWith(
          expect.any(String),
          expect.any(Buffer),
          contentType,
        );
      });

      it.each(['images/logo.gif', 'images/logo', 'images/logo.'])(
        'refuses %s, which the branding page would not accept either',
        async (logoPath) => {
          await expect(
            service.migrateJurisdictionBranding(
              request(),
              body({ commit: true, logoPath }),
            ),
          ).rejects.toThrow(BadRequestException);

          expect(s3ServiceMock.uploadToPublic).not.toHaveBeenCalled();
        },
      );

      it.each(['images/favicon.svg', 'images/favicon.webp'])(
        'refuses the favicon %s, which the branding page would not accept',
        async (faviconPath) => {
          await expect(
            service.migrateJurisdictionBranding(
              request(),
              body({ commit: true, faviconPath }),
            ),
          ).rejects.toThrow(BadRequestException);

          expect(s3ServiceMock.uploadToPublic).not.toHaveBeenCalled();
        },
      );

      it('uploads nothing when a later image cannot be fetched', async () => {
        jest
          .spyOn(service, 'getSourceImage')
          .mockResolvedValueOnce(Buffer.from('logo bytes'))
          .mockRejectedValueOnce(new BadRequestException('not an image'));

        await expect(
          service.migrateJurisdictionBranding(
            request(),
            body({
              commit: true,
              logoPath: 'images/logo.png',
              faviconPath: 'images/favicon.png',
            }),
          ),
        ).rejects.toThrow(BadRequestException);

        expect(s3ServiceMock.uploadToPublic).not.toHaveBeenCalled();
        expect(updateBrand).not.toHaveBeenCalled();
      });

      it('uploads both images when both can be fetched', async () => {
        await service.migrateJurisdictionBranding(
          request(),
          body({
            commit: true,
            logoPath: 'images/logo.png',
            faviconPath: 'images/favicon.png',
          }),
        );

        expect(s3ServiceMock.uploadToPublic).toHaveBeenCalledTimes(2);
        expect(writtenBrand().logoFileId).toEqual(assetKey('logo.png'));
        expect(writtenBrand().faviconFileId).toEqual(assetKey('favicon.png'));
      });

      // brandAssetWrite always creates an assets row, so re-linking the same key would orphan the
      // previous one on every run.
      it('does not upload or re-link an image the jurisdiction already points at', async () => {
        prisma.jurisdictions.findFirst = jest.fn().mockResolvedValue({
          id: jurisdictionId,
          brand: null,
          brandLogo: { fileId: assetKey('logo.png') },
        });

        await service.migrateJurisdictionBranding(
          request(),
          body({
            commit: true,
            logoPath: 'sites/public/public/images/logo.png',
          }),
        );

        expect(s3ServiceMock.uploadToPublic).not.toHaveBeenCalled();
        expect(writtenBrand().logoFileId).toBeUndefined();
      });

      it('leaves the stored assets alone when no paths are given', async () => {
        await service.migrateJurisdictionBranding(
          request(),
          body({ commit: true }),
        );

        expect(s3ServiceMock.uploadToPublic).not.toHaveBeenCalled();
        expect(writtenBrand().logoFileId).toBeUndefined();
        expect(writtenBrand().faviconFileId).toBeUndefined();
      });

      // There is no server-side upload on a cloudinary install, so it refuses rather than writing
      // half a brand.
      it('refuses to migrate an asset with no bucket configured', async () => {
        delete process.env.S3_PUBLIC_BUCKET;

        await expect(
          service.migrateJurisdictionBranding(
            request(),
            body({ commit: true, logoPath: 'images/logo.png' }),
          ),
        ).rejects.toThrow(BadRequestException);
        expect(updateBrand).not.toHaveBeenCalled();
      });
    });

    describe('a dry run', () => {
      it('writes nothing, uploads nothing and records nothing', async () => {
        await service.migrateJurisdictionBranding(
          request(),
          body({ logoPath: 'sites/public/public/images/logo.png' }),
        );

        expect(updateBrand).not.toHaveBeenCalled();
        expect(s3ServiceMock.uploadToPublic).not.toHaveBeenCalled();
        expect(prisma.scriptRuns.create).not.toHaveBeenCalled();
      });

      it('reports what it would write', async () => {
        const log = jest.spyOn(service['logger'], 'log').mockImplementation();

        await service.migrateJurisdictionBranding(request(), body());

        const report = log.mock.calls[0][0] as string;
        expect(report).toContain('Dry run');
        // The change lines, not the "Parsed from the stylesheet" line, which names the same fields.
        expect(report).toContain('primary: base #297E73');
        expect(report).toContain('buttonRadius: 3xl');
        expect(report).not.toContain('Nothing to write.');
      });
    });

    it('rejects an unknown jurisdiction without consuming a script name', async () => {
      prisma.jurisdictions.findFirst = jest.fn().mockResolvedValue(null);

      await expect(
        service.migrateJurisdictionBranding(request(), body({ commit: true })),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.scriptRuns.create).not.toHaveBeenCalled();
    });

    // Named per run, so migrating the same fork again is allowed rather than returning a 400.
    it('records each run under its own name', async () => {
      await service.migrateJurisdictionBranding(
        request(),
        body({ commit: true }),
      );

      expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
        data: {
          scriptName: expect.stringContaining(
            'migrate branding for Bloomington',
          ),
          triggeringUser: userId,
        },
      });
      expect(prisma.scriptRuns.update).toHaveBeenCalled();
    });
  });

  describe('migrateTranslationOverridesToKeyRows', () => {
    const jurisdictionId = randomUUID();
    const userId = randomUUID();
    const scriptName =
      'migrate translation overrides to key rows for Bloomington';

    const request = () =>
      ({
        user: { id: userId } as unknown as User,
      } as unknown as ExpressRequest);

    const body = (overrides = {}) => ({
      jurisdictionName: 'Bloomington',
      commit: false,
      skipExisting: false,
      languages: [LanguagesEnum.en],
      ...overrides,
    });

    beforeEach(() => {
      prisma.jurisdictions.findFirst = jest
        .fn()
        .mockResolvedValue({ id: jurisdictionId });
      prisma.translationStrings.findMany = jest.fn().mockResolvedValue([]);
      prisma.translationStrings.createMany = jest.fn().mockResolvedValue(null);
      prisma.translationStrings.updateMany = jest.fn().mockResolvedValue(null);
      prisma.$transaction = jest.fn().mockResolvedValue([]);
      prisma.scriptRuns.findUnique = jest.fn().mockResolvedValue(null);
      prisma.scriptRuns.create = jest.fn().mockResolvedValue(null);
      prisma.scriptRuns.update = jest.fn().mockResolvedValue(null);
      jest
        .spyOn(service, 'getTranslationFile')
        .mockResolvedValue({ 'region.name': 'Bloomington' });
    });

    it('updates a stored row whose value differs', async () => {
      prisma.translationStrings.findMany = jest.fn().mockResolvedValue([
        {
          jurisdictionId,
          language: LanguagesEnum.en,
          site: SiteEnum.public,
          key: 'region.name',
          value: 'Something else',
          sourceHash: null,
        },
      ]);

      await service.migrateTranslationOverridesToKeyRows(
        request(),
        body({ commit: true }),
      );

      expect(prisma.translationStrings.updateMany).toHaveBeenCalledWith({
        where: {
          jurisdictionId,
          language: LanguagesEnum.en,
          site: SiteEnum.public,
          key: 'region.name',
        },
        data: { value: 'Bloomington', sourceHash: null },
      });
    });

    it('leaves a row added since the diff as it was set', async () => {
      await service.migrateTranslationOverridesToKeyRows(
        request(),
        body({ commit: true }),
      );

      expect(prisma.translationStrings.createMany).toHaveBeenCalledWith(
        expect.objectContaining({ skipDuplicates: true }),
      );
    });

    it('issues the create and the updates as one transaction', async () => {
      prisma.translationStrings.findMany = jest.fn().mockResolvedValue([
        {
          jurisdictionId,
          language: LanguagesEnum.en,
          site: SiteEnum.public,
          key: 'region.name',
          value: 'Something else',
          sourceHash: null,
        },
      ]);

      await service.migrateTranslationOverridesToKeyRows(
        request(),
        body({ commit: true }),
      );

      const issued =
        (prisma.translationStrings.createMany as jest.Mock).mock.calls.length +
        (prisma.translationStrings.updateMany as jest.Mock).mock.calls.length;

      expect(issued).toBe(2);
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect((prisma.$transaction as jest.Mock).mock.calls[0][0]).toHaveLength(
        issued,
      );
    });

    it('reads each section against its own scope', async () => {
      await service.migrateTranslationOverridesToKeyRows(request(), body());

      expect(prisma.translationStrings.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { jurisdictionId: null, site: SiteEnum.partners },
        }),
      );
      expect(prisma.translationStrings.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { jurisdictionId, site: SiteEnum.public },
        }),
      );
    });

    it('fetches from the repository and ref it was given', async () => {
      await service.migrateTranslationOverridesToKeyRows(
        request(),
        body({
          repositoryUrl: 'https://raw.githubusercontent.com/acme/fork',
          gitRef: 'abc123',
        }),
      );

      const urls = (service.getTranslationFile as jest.Mock).mock.calls.map(
        (call) => call[0],
      );
      expect(urls).toEqual([
        'https://raw.githubusercontent.com/acme/fork/abc123/sites/public/page_content/locale_overrides/general.json',
        'https://raw.githubusercontent.com/acme/fork/abc123/sites/partners/page_content/overrides/general.json',
      ]);
    });

    it('names a tolerated missing file in the report', async () => {
      const log = jest.spyOn(service['logger'], 'log').mockImplementation();
      jest
        .spyOn(service, 'getTranslationFile')
        .mockImplementation((url: string) =>
          url.endsWith('es.json')
            ? Promise.reject(new Error('failed fetching x: status code 404'))
            : Promise.resolve({ 'region.name': 'Bloomington' }),
        );

      await service.migrateTranslationOverridesToKeyRows(
        request(),
        body({ languages: [LanguagesEnum.es] }),
      );

      expect(log.mock.calls[0][0]).toContain('no file at');
      expect(log.mock.calls[0][0]).toContain('es.json');
    });

    it('rejects an unknown jurisdiction without consuming the script name', async () => {
      prisma.jurisdictions.findFirst = jest.fn().mockResolvedValue(null);

      await expect(
        service.migrateTranslationOverridesToKeyRows(request(), body()),
      ).rejects.toThrow('Jurisdiction Bloomington does not exist');
      expect(prisma.scriptRuns.create).not.toHaveBeenCalled();
    });

    it('writes partners rows for every jurisdiction and public rows for the named one', async () => {
      await service.migrateTranslationOverridesToKeyRows(
        request(),
        body({ commit: true }),
      );

      const written = (
        prisma.translationStrings.createMany as jest.Mock
      ).mock.calls.flatMap((call) => call[0].data);

      expect(
        written.find((row) => row.site === SiteEnum.partners).jurisdictionId,
      ).toBeNull();
      expect(
        written.find((row) => row.site === SiteEnum.public).jurisdictionId,
      ).toEqual(jurisdictionId);
      expect(
        written.every((row) => row.origin === TranslationOrigin.human),
      ).toBe(true);
    });

    it('records the run only once it writes', async () => {
      await service.migrateTranslationOverridesToKeyRows(
        request(),
        body({ commit: true }),
      );

      expect(prisma.scriptRuns.findUnique).toHaveBeenCalledWith({
        where: { scriptName },
      });
      expect(prisma.scriptRuns.create).toHaveBeenCalledWith({
        data: { scriptName, triggeringUser: userId },
      });
      expect(prisma.scriptRuns.update).toHaveBeenCalledWith({
        data: { didScriptRun: true, triggeringUser: userId },
        where: { scriptName },
      });
    });

    it('writes nothing and records nothing on a dry run', async () => {
      await service.migrateTranslationOverridesToKeyRows(request(), body());

      expect(prisma.translationStrings.createMany).not.toHaveBeenCalled();
      expect(prisma.translationStrings.updateMany).not.toHaveBeenCalled();
      expect(prisma.scriptRuns.create).not.toHaveBeenCalled();
    });

    it('leaves an existing row alone when asked to', async () => {
      prisma.translationStrings.findMany = jest.fn().mockResolvedValue([
        {
          jurisdictionId,
          language: LanguagesEnum.en,
          site: SiteEnum.public,
          key: 'region.name',
          value: 'Edited by an admin',
          sourceHash: null,
        },
      ]);

      await service.migrateTranslationOverridesToKeyRows(
        request(),
        body({ commit: true, skipExisting: true }),
      );

      expect(prisma.translationStrings.updateMany).not.toHaveBeenCalled();
    });

    it('tolerates a missing translation, and stops on a missing english file', async () => {
      jest
        .spyOn(service, 'getTranslationFile')
        .mockImplementation((url: string) =>
          url.endsWith('es.json')
            ? Promise.reject(new Error('failed fetching x: status code 404'))
            : Promise.resolve({ 'region.name': 'Bloomington' }),
        );

      await expect(
        service.migrateTranslationOverridesToKeyRows(
          request(),
          body({ languages: [LanguagesEnum.es] }),
        ),
      ).resolves.toEqual({ success: true });

      jest
        .spyOn(service, 'getTranslationFile')
        .mockRejectedValue(new Error('failed fetching x: status code 404'));

      await expect(
        service.migrateTranslationOverridesToKeyRows(request(), body()),
      ).rejects.toThrow('404');
    });

    it('stops on a value the editor would refuse, rather than treating it as missing', async () => {
      jest
        .spyOn(service, 'getTranslationFile')
        .mockImplementation((url: string) =>
          Promise.resolve(
            url.endsWith('es.json')
              ? { 'region.name': '<script>alert(1)</script>' }
              : { 'region.name': 'Bloomington' },
          ),
        );

      await expect(
        service.migrateTranslationOverridesToKeyRows(
          request(),
          body({ languages: [LanguagesEnum.es] }),
        ),
      ).rejects.toThrow('region.name value contains executable markup');
    });

    it('stops before writing when a fetch fails outright', async () => {
      jest
        .spyOn(service, 'getTranslationFile')
        .mockRejectedValue(
          new Error('failed fetching x: timed out after 30ms'),
        );

      await expect(
        service.migrateTranslationOverridesToKeyRows(
          request(),
          body({ commit: true }),
        ),
      ).rejects.toThrow('timed out');
      expect(prisma.translationStrings.createMany).not.toHaveBeenCalled();
      expect(prisma.scriptRuns.create).not.toHaveBeenCalled();
    });
  });

  // | ---------- HELPER TESTS BELOW ---------- | //

  describe('getSourceText', () => {
    const respondWith = (data: unknown) =>
      httpServiceMock.get.mockReturnValue(of({ data }));

    it('returns the body as text', async () => {
      respondWith(':root { --seeds-color-primary: #297e73; }');

      await expect(service.getSourceText('https://x/a.scss')).resolves.toEqual(
        ':root { --seeds-color-primary: #297e73; }',
      );
    });

    // A redirect must not move the request off the allowlisted host the url was checked against.
    it('follows no redirects and caps the response', async () => {
      respondWith('');

      await service.getSourceText('https://x/a.scss');

      expect(httpServiceMock.get).toHaveBeenCalledWith('https://x/a.scss', {
        signal: expect.any(AbortSignal),
        maxRedirects: 0,
        responseType: 'text',
        maxContentLength: expect.any(Number),
      });
    });

    it('reports a failed fetch against the url it asked for', async () => {
      httpServiceMock.get.mockReturnValue(
        throwError(() => ({ message: 'Request failed with status code 404' })),
      );

      await expect(service.getSourceText('https://x/a.scss')).rejects.toThrow(
        /failed fetching https:\/\/x\/a\.scss.*404/,
      );
    });

    it('names the timeout rather than reporting a cancelled request', async () => {
      httpServiceMock.get.mockReturnValue(
        throwError(() => ({ code: 'ERR_CANCELED', message: 'canceled' })),
      );

      await expect(service.getSourceText('https://x/a.scss')).rejects.toThrow(
        /timed out after \d+ms/,
      );
    });
  });

  describe('getSourceImage', () => {
    const serve = (contentType: string, data: unknown = Buffer.from('bytes')) =>
      httpServiceMock.get.mockReturnValue(
        of({ data, headers: { 'content-type': contentType } }),
      );

    it('returns the bytes', async () => {
      serve('image/png', Buffer.from('png bytes'));

      await expect(service.getSourceImage('https://x/a.png')).resolves.toEqual(
        Buffer.from('png bytes'),
      );
    });

    it('accepts a content type with a charset on it', async () => {
      serve('image/svg+xml; charset=utf-8');

      await expect(
        service.getSourceImage('https://x/a.svg'),
      ).resolves.toBeInstanceOf(Buffer);
    });

    // GitHub serves a missing path as an html page, which would otherwise be stored as an image.
    it.each(['text/html', 'application/json', ''])(
      'refuses a response served as %s',
      async (contentType) => {
        serve(contentType);

        await expect(service.getSourceImage('https://x/a.png')).rejects.toThrow(
          /rather than an image/,
        );
      },
    );

    it('follows no redirects and caps the response', async () => {
      serve('image/png');

      await service.getSourceImage('https://x/a.png');

      expect(httpServiceMock.get).toHaveBeenCalledWith('https://x/a.png', {
        signal: expect.any(AbortSignal),
        maxRedirects: 0,
        responseType: 'arraybuffer',
        maxContentLength: expect.any(Number),
      });
    });

    it('names the timeout rather than reporting a cancelled request', async () => {
      httpServiceMock.get.mockReturnValue(
        throwError(() => ({ code: 'ERR_CANCELED', message: 'canceled' })),
      );

      await expect(service.getSourceImage('https://x/a.png')).rejects.toThrow(
        /timed out after \d+ms/,
      );
    });
  });

  describe('getTranslationFile', () => {
    const respondWith = (data: unknown) => {
      httpServiceMock.get.mockReturnValue(of({ data }));
    };

    const failWith = (error: Partial<AxiosError>) => {
      httpServiceMock.get.mockReturnValue(throwError(() => error));
    };

    it('returns the parsed body', async () => {
      respondWith({ a: 'b' });

      await expect(
        service.getTranslationFile('https://x/f.json'),
      ).resolves.toEqual({ a: 'b' });
    });

    it('requests the url it was given, under a deadline', async () => {
      respondWith({});

      await service.getTranslationFile('https://x/f.json', 1234);

      expect(httpServiceMock.get).toHaveBeenCalledWith('https://x/f.json', {
        signal: expect.any(AbortSignal),
        maxRedirects: 0,
      });
    });

    it('rejects when the file is missing', async () => {
      failWith({ message: 'Request failed with status code 404' });

      await expect(
        service.getTranslationFile('https://x/f.json'),
      ).rejects.toThrow(/failed fetching https:\/\/x\/f\.json.*404/);
    });

    it('does not treat a redirect as a missing file', async () => {
      failWith({ message: 'Request failed with status code 302' });

      await expect(
        service.getTranslationFile('https://x/f.json'),
      ).rejects.toThrow(/failed fetching https:\/\/x\/f\.json.*302/);
    });

    it('rejects when the response is cut short', async () => {
      failWith({ message: 'stream has been aborted' });

      await expect(
        service.getTranslationFile('https://x/f.json'),
      ).rejects.toThrow(/failed fetching https:\/\/x\/f\.json.*aborted/);
    });

    it('names the deadline rather than reporting a cancellation', async () => {
      failWith({ code: 'ERR_CANCELED', message: 'canceled' });

      await expect(
        service.getTranslationFile('https://x/f.json', 250),
      ).rejects.toThrow(
        'failed fetching https://x/f.json: timed out after 250ms',
      );
    });

    it('rejects a body that is not json, which axios resolves as a string', async () => {
      respondWith('<html>rate limited</html>');

      await expect(
        service.getTranslationFile('https://x/f.json'),
      ).rejects.toThrow('https://x/f.json did not return json');
    });

    it('rejects an empty body', async () => {
      respondWith('');

      await expect(
        service.getTranslationFile('https://x/f.json'),
      ).rejects.toThrow('https://x/f.json did not return json');
    });
  });

  describe('migrateDetroitToMultiselectQuestions helpers', () => {
    const translations = {
      generalCore: {
        'application.type.core.translationKey': 'general core translation',
        't.preferNotToSay': 'general core prefer not to say',
      },
      generalPartners: {
        'application.type.partners.translationKey':
          'general partners translation',
      },
      generalPublic: {
        'application.type.public.translationKey': 'general public translation',
      },
      detroitCore: {
        'application.type.core.translationKey': 'detroit core translation',
      },
      detroitPartners: {
        'application.type.partners.translationKey':
          'detroit partners translation',
      },
      detroitPublic: {
        'application.type.public.translationKey': 'detroit public translation',
        'application.preferences.liveWork.live.label': 'Live in city',
        'application.preferences.liveWork.work.label': 'Work in city',
        'application.preferences.PBV.residency.label': 'Residency',
        'application.preferences.PBV.homeless.label': 'Homeless',
        'application.preferences.PBV.homeless.description':
          'Unhoused or in temporary housing',
        'application.preferences.PBV.noneApplyButConsider.label':
          'None Apply But Consider',
        'application.preferences.PBV.doNotConsider.label': 'Do Not Consider',
      },
    };

    describe('test resolvehideFromListing', () => {
      it('should find hideFromListing in object and return true', () => {
        const pref = { form_metadata: { hideFromListing: true } };

        const res = service.resolveHideFromListings(pref);

        expect(res).toBe(true);
      });

      it('should find hideFromListing in object and return false', () => {
        const pref = { form_metadata: { hideFromListing: false } };

        const res = service.resolveHideFromListings(pref);

        expect(res).toBe(false);
      });

      it('should not find hideFromListing in object and return null', () => {
        const pref1 = {};

        const res1 = service.resolveHideFromListings(pref1);

        expect(res1).toBeNull();

        const pref2 = { form_metadata: {} };

        const res2 = service.resolveHideFromListings(pref2);

        expect(res2).toBeNull();
      });
    });

    describe('test resolveOptionValues', () => {
      it('should resolve simple option values', () => {
        const formMetaData = {
          key: 'liveWork',
          options: [
            { key: 'live', extraData: [] },
            { key: 'work', extraData: [] },
          ],
        };

        const res = service.resolveOptionValues(
          formMetaData,
          'preferences',
          'Detroit',
          translations,
        );

        expect(res).toStrictEqual({
          optOutText: null,
          options: [
            { ordinal: 1, text: 'Live in city' },
            { ordinal: 2, text: 'Work in city' },
          ],
        });
      });

      it('should resolve complex option values', () => {
        const formMetaData = {
          key: 'PBV',
          options: [
            {
              key: 'residency',
              extraData: [
                { key: 'name', type: 'text' },
                { key: 'address', type: 'address' },
              ],
            },
            { key: 'homeless', extraData: [], description: true },
            {
              key: 'noneApplyButConsider',
              exclusive: true,
              extraData: [],
            },
            {
              key: 'doNotConsider',
              exclusive: true,
              extraData: [],
              description: false,
            },
          ],
          hideGenericDecline: true,
        };

        const res = service.resolveOptionValues(
          formMetaData,
          'preferences',
          'Detroit',
          translations,
        );

        expect(res).toStrictEqual({
          optOutText: 'Do Not Consider',
          options: [
            { ordinal: 1, text: 'Residency', collectAddress: true },
            {
              ordinal: 2,
              text: 'Homeless',
              description: 'Unhoused or in temporary housing',
            },
            { ordinal: 3, text: 'None Apply But Consider', exclusive: true },
          ],
        });
      });
    });

    describe('test getTranslated', () => {
      it('should return no translation when no searchkey is matched', () => {
        const res = service.getTranslated('', '', '', '', translations);

        expect(res).toBe('no translation');
      });

      it('should return preferNotToSay when translationKey is preferNotToSay', () => {
        const res = service.getTranslated(
          '',
          '',
          'preferNotToSay',
          '',
          translations,
        );

        expect(res).toBe('general core prefer not to say');
      });

      it('should return jurisdiction specific translation if found', () => {
        const res = service.getTranslated(
          'type',
          'core',
          'translationKey',
          'Detroit',
          translations,
        );

        expect(res).toBe('detroit core translation');
      });

      it('should return generic translation if jurisdiction not found', () => {
        const res = service.getTranslated(
          'type',
          'core',
          'translationKey',
          'juris',
          translations,
        );

        expect(res).toBe('general core translation');
      });

      it('should return translation based on full searchkey', () => {
        const generalPartnersRes = service.getTranslated(
          'type',
          'partners',
          'translationKey',
          '',
          translations,
        );

        expect(generalPartnersRes).toBe('general partners translation');

        const generalPublicRes = service.getTranslated(
          'type',
          'public',
          'translationKey',
          '',
          translations,
        );

        expect(generalPublicRes).toBe('general public translation');

        const detroitPartnersRes = service.getTranslated(
          'type',
          'partners',
          'translationKey',
          'Detroit',
          translations,
        );

        expect(detroitPartnersRes).toBe('detroit partners translation');

        const detroitPublicRes = service.getTranslated(
          'type',
          'public',
          'translationKey',
          'Detroit',
          translations,
        );

        expect(detroitPublicRes).toBe('detroit public translation');
      });
    });
  });
});
