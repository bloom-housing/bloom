import { Test, TestingModule } from '@nestjs/testing';
import {
  ApplicationAddressTypeEnum,
  ApplicationMethodsTypeEnum,
  HomeTypeEnum,
  LanguagesEnum,
  ListingEventsTypeEnum,
  ListingsStatusEnum,
  MarketingTypeEnum,
  MonthlyRentDeterminationTypeEnum,
  MultiselectQuestionsStatusEnum,
  RegionEnum,
  ReviewOrderTypeEnum,
  UnitTypeEnum,
  UserRoleEnum,
} from '@prisma/client';
import { Logger } from '@nestjs/common';
import dayjs from 'dayjs';
import { SchedulerRegistry } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { HttpModule, HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import { PrismaService } from '../../../src/services/prisma.service';
import {
  ListingService,
  includeViews,
} from '../../../src/services/listing.service';
import { ListingsQueryParams } from '../../../src/dtos/listings/listings-query-params.dto';
import { ListingOrderByKeys } from '../../../src/enums/listings/order-by-enum';
import { OrderByEnum } from '../../../src/enums/shared/order-by-enum';
import { ListingFilterKeys } from '../../../src/enums/listings/filter-key-enum';
import { Compare } from '../../../src/dtos/shared/base-filter.dto';
import { ListingFilterParams } from '../../../src/dtos/listings/listings-filter-params.dto';
import { Unit } from '../../../src/dtos/units/unit.dto';
import { UnitGroup } from '../../../src/dtos/unit-groups/unit-group.dto';
import { UnitTypeSort } from '../../../src/utilities/unit-utilities';
import { Listing } from '../../../src/dtos/listings/listing.dto';
import { ListingViews } from '../../../src/enums/listings/view-enum';
import { TranslationService } from '../../../src/services/translation.service';
import { ListingCreate } from '../../../src/dtos/listings/listing-create.dto';
import { ListingUpdate } from '../../../src/dtos/listings/listing-update.dto';
import { GoogleTranslateService } from '../../../src/services/google-translate.service';
import { ApplicationFlaggedSetService } from '../../../src/services/application-flagged-set.service';
import { User } from '../../../src/dtos/users/user.dto';
import { EmailService } from '../../../src/services/email.service';
import { PermissionService } from '../../../src/services/permission.service';
import { permissionActions } from '../../../src/enums/permissions/permission-actions-enum';
import { FeatureFlagEnum } from '../../../src/enums/feature-flags/feature-flags-enum';
import { ApplicationService } from '../../../src/services/application.service';
import { GeocodingService } from '../../../src/services/geocoding.service';
import { FilterAvailabilityEnum } from '../../../src/enums/listings/filter-availability-enum';
import { CronJobService } from '../../../src/services/cron-job.service';
import { MultiselectQuestionService } from '../../../src/services/multiselect-question.service';
import { UnitAccessibilityPriorityTypeEnum } from '../../../src/enums/units/accessibility-priority-type-enum';
import { SnapshotCreateService } from '../../../src/services/snapshot-create.service';

/*
  generates a super simple mock listing for us to test logic with
*/
const mockListing = (
  pos: number,
  genUnits?: { numberToMake: number; date: Date },
  useUnitGroups = false,
) => {
  const toReturn = {
    id: pos,
    name: `listing ${pos + 1}`,
    units: [],
    unitGroups: [],
  };
  if (genUnits) {
    const { numberToMake, date } = genUnits;
    if (useUnitGroups) {
      const unitGroups: UnitGroup[] = [];
      for (let i = 0; i < numberToMake; i++) {
        unitGroups.push({
          id: `unitGroup ${i}`,
          createdAt: date,
          updatedAt: date,
          maxOccupancy: i + 2,
          minOccupancy: i + 1,
          openWaitlist: i % 2 === 0,
          totalCount: 10,
          totalAvailable: 5,
          bathroomMin: i,
          bathroomMax: i + 1,
          floorMin: i,
          floorMax: i + 1,
          sqFeetMin: i * 100,
          sqFeetMax: i * 100 + 100,
          unitTypes: [
            {
              id: `unitType ${i}`,
              createdAt: date,
              updatedAt: date,
              name: UnitTypeSort[i % UnitTypeSort.length] as UnitTypeEnum,
              numBedrooms: i,
            },
          ],
          unitGroupAmiLevels: [
            {
              id: `unitGroupAmiLevel ${i}`,
              createdAt: date,
              updatedAt: date,
              amiPercentage: i * 10,
              monthlyRentDeterminationType:
                MonthlyRentDeterminationTypeEnum.percentageOfIncome,
              percentageOfIncomeValue: (i * 10) % 100,
              amiChart: {
                id: `AMI${i}`,
                items: [],
                name: `AMI Name ${i}`,
                createdAt: date,
                updatedAt: date,
                jurisdictions: {
                  id: 'jurisdiction ID',
                },
              },
            },
            {
              id: `unitGroupAmiLevel ${i} 2`,
              createdAt: date,
              updatedAt: date,
              amiPercentage: 30 + i * 10,
              monthlyRentDeterminationType:
                MonthlyRentDeterminationTypeEnum.percentageOfIncome,
              percentageOfIncomeValue: 30 + ((i * 10) % 100),
              amiChart: {
                id: `AMI${i}`,
                items: [],
                name: `AMI Name ${i}`,
                createdAt: date,
                updatedAt: date,
                jurisdictions: {
                  id: 'jurisdiction ID',
                },
              },
            },
          ],
        });
      }
      toReturn.unitGroups = unitGroups;
    } else {
      const units: Unit[] = [];
      for (let i = 0; i < numberToMake; i++) {
        units.push({
          id: `unit ${i}`,
          createdAt: date,
          updatedAt: date,
          amiPercentage: `${i}`,
          annualIncomeMin: `${i}`,
          monthlyIncomeMin: `${i}`,
          floor: i,
          annualIncomeMax: `${i}`,
          maxOccupancy: i,
          minOccupancy: i,
          monthlyRent: `${i}`,
          numBathrooms: i,
          numBedrooms: i,
          number: `unit ${i}`,
          sqFeet: `${i}`,
          monthlyRentAsPercentOfIncome: `${i % UnitTypeSort.length}`,
          bmrProgramChart: !(i % 2),
          unitTypes: {
            id: `unitType ${i}`,
            createdAt: date,
            updatedAt: date,
            name: UnitTypeSort[i % UnitTypeSort.length] as UnitTypeEnum,
            numBedrooms: i,
          },
          unitAmiChartOverrides: {
            id: `unitAmiChartOverrides ${i}`,
            createdAt: date,
            updatedAt: date,
            items: [
              {
                percentOfAmi: i,
                householdSize: i,
                income: i,
              },
            ],
          },
          accessibilityPriorityType: UnitAccessibilityPriorityTypeEnum.mobility,
          amiChart: {
            id: `AMI${i}`,
            items: [],
            name: `AMI Name ${i}`,
            createdAt: date,
            updatedAt: date,
            jurisdictions: {
              id: 'jurisdiction ID',
            },
          },
        });
      }
      toReturn.units = units;
    }
  }

  return toReturn;
};

const mockListingSet = (
  pos: number,
  genUnits?: { numberToMake: number; date: Date },
  useUnitGroups = false,
) => {
  const toReturn = [];
  for (let i = 0; i < pos; i++) {
    toReturn.push(mockListing(i, genUnits, useUnitGroups));
  }
  return toReturn;
};

const requestApprovalMock = jest.fn();
const changesRequestedMock = jest.fn();
const listingApprovedMock = jest.fn();
const listingScheduledMock = jest.fn();
const listingPublishedMock = jest.fn();
const lotteryReleasedMock = jest.fn();
const lotteryPublishedAdminMock = jest.fn();
const lotteryPublishedApplicantMock = jest.fn();
const listingPublishNotificationMock = jest.fn();
const listingPublishNotificationViaGovDeliveryMock = jest.fn();

const canOrThrowMock = jest.fn();

describe('Testing listing service', () => {
  let service: ListingService;
  let prisma: PrismaService;
  let config: ConfigService;

  const user = new User();
  user.firstName = 'Test';
  user.lastName = 'User';
  user.email = 'test@example.com';

  const googleTranslateServiceMock = {
    isConfigured: () => true,
    fetch: jest.fn(),
  };

  const httpServiceMock = {
    request: jest.fn().mockReturnValue(
      of({
        status: 200,
        statusText: 'OK',
      }),
    ),
  };

  const afsMock = {
    process: jest.fn().mockResolvedValue(true),
    processDuplicates: jest.fn().mockResolvedValue(true),
  };

  const multiselectQuestionServiceMock = {
    activateMany: jest.fn(),
    retireMultiselectQuestions: jest.fn(),
  };

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListingService,
        PrismaService,
        TranslationService,
        ApplicationService,
        GeocodingService,
        {
          provide: GoogleTranslateService,
          useValue: googleTranslateServiceMock,
        },
        {
          provide: HttpService,
          useValue: httpServiceMock,
        },
        {
          provide: ApplicationFlaggedSetService,
          useValue: afsMock,
        },
        {
          provide: EmailService,
          useValue: {
            requestApproval: requestApprovalMock,
            changesRequested: changesRequestedMock,
            listingApproved: listingApprovedMock,
            listingScheduled: listingScheduledMock,
            listingPublished: listingPublishedMock,
            lotteryReleased: lotteryReleasedMock,
            lotteryPublishedAdmin: lotteryPublishedAdminMock,
            lotteryPublishedApplicant: lotteryPublishedApplicantMock,
            listingPublishNotification: listingPublishNotificationMock,
            listingPublishNotificationViaGovDelivery:
              listingPublishNotificationViaGovDeliveryMock,
          },
        },
        {
          provide: PermissionService,
          useValue: {
            canOrThrow: canOrThrowMock,
          },
        },
        {
          provide: MultiselectQuestionService,
          useValue: multiselectQuestionServiceMock,
        },
        ConfigService,
        Logger,
        SchedulerRegistry,
        CronJobService,
        SnapshotCreateService,
      ],
      imports: [HttpModule],
    }).compile();

    service = module.get<ListingService>(ListingService);
    prisma = module.get<PrismaService>(PrismaService);
    config = module.get<ConfigService>(ConfigService);
    process.env.APPLICATION_DAYS_TILL_EXPIRY = null;
  });

  afterAll(() => {
    process.env.PROXY_URL = undefined;
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  const exampleAddress = {
    city: 'Exygy',
    state: 'CA',
    zipCode: '94104',
    street: '548 Market St',
  };

  const exampleAsset = {
    fileId: randomUUID(),
    label: 'example asset label',
  };

  const constructFullListingData = (
    listingId?: string,
    useUnitGroups = false,
  ): ListingCreate | ListingUpdate => {
    return {
      id: listingId ?? undefined,
      listingsBuildingAddress: exampleAddress,
      depositMin: '1000',
      depositMax: '5000',
      developer: 'example developer',
      digitalApplication: true,
      listingImages: [
        {
          ordinal: 0,
          assets: exampleAsset,
        },
      ],
      leasingAgentEmail: 'leasingAgent@exygy.com',
      leasingAgentName: 'Leasing Agent',
      leasingAgentPhone: '520-750-8811',
      name: 'example listing',
      paperApplication: false,
      referralOpportunity: false,
      rentalAssistance: 'rental assistance',
      reviewOrderType: ReviewOrderTypeEnum.firstComeFirstServe,
      units: useUnitGroups
        ? []
        : [
            {
              amiPercentage: '1',
              annualIncomeMin: '2',
              monthlyIncomeMin: '3',
              floor: 4,
              annualIncomeMax: '5',
              maxOccupancy: 6,
              minOccupancy: 7,
              monthlyRent: '8',
              numBathrooms: 9,
              numBedrooms: 10,
              number: '11',
              sqFeet: '12',
              monthlyRentAsPercentOfIncome: '13',
              bmrProgramChart: true,
              unitTypes: {
                id: randomUUID(),
              },
              amiChart: {
                id: randomUUID(),
              },
              accessibilityPriorityType:
                UnitAccessibilityPriorityTypeEnum.mobility,
              unitRentTypes: {
                id: randomUUID(),
              },
              unitAmiChartOverrides: {
                items: [
                  {
                    percentOfAmi: 10,
                    householdSize: 20,
                    income: 30,
                  },
                ],
              },
            },
          ],
      unitGroups: useUnitGroups
        ? [
            {
              totalAvailable: 5,
              totalCount: 10,
              floorMin: 1,
              floorMax: 5,
              maxOccupancy: 3,
              minOccupancy: 1,
              sqFeetMin: 500,
              sqFeetMax: 800,
              bathroomMin: 1,
              bathroomMax: 2,
              openWaitlist: false,
              unitTypes: [
                {
                  id: randomUUID(),
                },
              ],
              unitGroupAmiLevels: [
                {
                  amiPercentage: 10,
                  monthlyRentDeterminationType:
                    MonthlyRentDeterminationTypeEnum.percentageOfIncome,
                  percentageOfIncomeValue: 10,
                  amiChart: {
                    id: randomUUID(),
                  },
                },
              ],
            },
          ]
        : [],
      section8Acceptance: true,
      listingMultiselectQuestions: [
        {
          id: randomUUID(),
          ordinal: 0,
        },
      ],
      applicationMethods: [
        {
          type: ApplicationMethodsTypeEnum.Internal,
          label: 'example label',
          externalReference: 'example reference',
          acceptsPostmarkedApplications: false,
          phoneNumber: '520-750-8811',
          paperApplications: [
            {
              language: LanguagesEnum.en,
              assets: exampleAsset,
            },
          ],
        },
      ],
      unitsSummary: !useUnitGroups
        ? [
            {
              unitTypes: {
                id: randomUUID(),
              },
              monthlyRentMin: 1,
              monthlyRentMax: 2,
              monthlyRentAsPercentOfIncome: '3',
              amiPercentage: 4,
              minimumIncomeMin: '5',
              minimumIncomeMax: '6',
              maxOccupancy: 7,
              minOccupancy: 8,
              floorMin: 9,
              floorMax: 10,
              sqFeetMin: '11',
              sqFeetMax: '12',
              accessibilityPriorityType:
                UnitAccessibilityPriorityTypeEnum.mobility,
              totalCount: 13,
              totalAvailable: 14,
            },
          ]
        : [],
      listingsApplicationPickUpAddress: exampleAddress,
      listingsApplicationMailingAddress: exampleAddress,
      listingsApplicationDropOffAddress: exampleAddress,
      listingsLeasingAgentAddress: exampleAddress,
      listingsBuildingSelectionCriteriaFile: exampleAsset,
      listingsResult: exampleAsset,
      marketingFlyer: 'https://example.com/marketing-flyer.pdf',
      accessibleMarketingFlyer: undefined,
      listingsMarketingFlyerFile: null,
      listingsAccessibleMarketingFlyerFile: exampleAsset,
      listingEvents: [
        {
          type: ListingEventsTypeEnum.openHouse,
          startDate: new Date(),
          startTime: new Date(),
          endTime: new Date(),
          url: 'https://www.google.com',
          note: 'example note',
          label: 'example label',
          assets: exampleAsset,
        },
      ],
      additionalApplicationSubmissionNotes: 'app submission notes',
      commonDigitalApplication: true,
      accessibility: 'accessibility string',
      amenities: 'amenities string',
      buildingTotalUnits: 5,
      householdSizeMax: 9,
      householdSizeMin: 1,
      neighborhood: 'neighborhood string',
      petPolicy: 'we love pets',
      smokingPolicy: 'smoking policy string',
      unitsAvailable: 15,
      unitAmenities: 'unit amenity string',
      servicesOffered: 'services offered string',
      yearBuilt: 2023,
      applicationDueDate: new Date(),
      applicationOpenDate: new Date(),
      applicationFee: 'application fee string',
      applicationOrganization: 'app organization string',
      applicationPickUpAddressOfficeHours: 'pick up office hours string',
      applicationPickUpAddressType: ApplicationAddressTypeEnum.leasingAgent,
      applicationDropOffAddressOfficeHours: 'drop off office hours string',
      applicationDropOffAddressType: ApplicationAddressTypeEnum.leasingAgent,
      applicationMailingAddressType: ApplicationAddressTypeEnum.leasingAgent,
      buildingSelectionCriteria: 'https://selection-criteria.com',
      costsNotIncluded: 'all costs included',
      creditHistory: 'credit history',
      criminalBackground: 'criminal background',
      depositHelperText: 'deposit helper text',
      disableUnitsAccordion: false,
      leasingAgentOfficeHours: 'leasing agent office hours',
      leasingAgentTitle: 'leasing agent title',
      postmarkedApplicationsReceivedByDate: new Date(),
      programRules: 'program rules',
      rentalHistory: 'rental history',
      requiredDocuments: 'required docs',
      specialNotes: 'special notes',
      waitlistCurrentSize: 0,
      waitlistMaxSize: 100,
      whatToExpect: 'what to expect',
      status: ListingsStatusEnum.active,
      displayWaitlistSize: true,
      reservedCommunityDescription: 'reserved community description',
      reservedCommunityMinAge: 66,
      resultLink: 'result link',
      isWaitlistOpen: true,
      waitlistOpenSpots: 100,
      customMapPin: false,
      jurisdictions: {
        id: randomUUID(),
      },
      reservedCommunityTypes: {
        id: randomUUID(),
      },
      listingFeatures: {
        elevator: true,
        wheelchairRamp: false,
        serviceAnimalsAllowed: true,
        accessibleParking: false,
        parkingOnSite: true,
        inUnitWasherDryer: false,
        laundryInBuilding: true,
        barrierFreeEntrance: false,
        rollInShower: true,
        grabBars: false,
        heatingInUnit: true,
        acInUnit: false,
        hearing: true,
        visual: false,
        mobility: true,
        barrierFreeUnitEntrance: false,
        loweredLightSwitch: true,
        barrierFreeBathroom: false,
        wideDoorways: true,
        loweredCabinets: false,
      },
      parkType: {
        onStreet: false,
        offStreet: false,
        garage: false,
        carport: false,
      },
      listingUtilities: {
        water: false,
        gas: true,
        trash: false,
        sewer: true,
        electricity: false,
        cable: true,
        phone: false,
        internet: true,
      },
      homeType: 'apartment',
      isVerified: true,
      listingNeighborhoodAmenities: {
        groceryStores: 'stores',
        pharmacies: 'pharmacies',
        healthCareResources: 'health care',
        parksAndCommunityCenters: 'parks',
        schools: 'schools',
        publicTransportation: 'public transportation',
        busStops: 'bus stops',
        hospitals: 'hospitals',
        playgrounds: 'playgrounds',
        recreationalFacilities: 'recreational facilities',
        seniorCenters: 'senior centers',
        shoppingVenues: 'shopping venues',
      },
      marketingType: undefined,
    };
  };

  describe('Test list endpoint', () => {
    it('should handle call to list() with no params sent', async () => {
      prisma.listings.findMany = jest
        .fn()
        .mockResolvedValue(mockListingSet(10));

      prisma.listings.count = jest.fn().mockResolvedValue(10);

      const params: ListingsQueryParams = {};

      await service.list(params);

      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: undefined,
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
          ],
        },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          property: true,
          lastUpdatedByUser: true,
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingFeatures: true,
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingsResult: true,
          listingsLeasingAgentAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationMailingAddress: true,
          parkType: true,
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitTypes: true,
              unitRentTypes: true,
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      expect(prisma.listings.count).toHaveBeenCalledWith({
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
          ],
        },
      });
    });

    it('should handle call to list() with params sent', async () => {
      prisma.listings.findMany = jest
        .fn()
        .mockResolvedValue(mockListingSet(10));

      prisma.listings.count = jest.fn().mockResolvedValue(20);

      const params: ListingsQueryParams = {
        view: ListingViews.base,
        page: 2,
        limit: 10,
        orderBy: [ListingOrderByKeys.name],
        orderDir: [OrderByEnum.ASC],
        search: 'simple search',
        filter: [
          {
            [ListingFilterKeys.name]: 'Listing,name',
            $comparison: Compare.IN,
          },
          {
            [ListingFilterKeys.bedrooms]: 2,
            $comparison: Compare['>='],
          },
        ],
      };

      await service.list(params);

      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        skip: 10,
        take: 10,
        orderBy: [
          {
            name: 'asc',
          },
          {
            name: 'asc',
          },
        ],
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
            {
              OR: [
                {
                  name: {
                    in: ['listing', 'name'],
                    mode: 'insensitive',
                  },
                },
              ],
            },
            {
              OR: [
                {
                  units: {
                    some: {
                      numBedrooms: {
                        gte: 2,
                      },
                    },
                  },
                },
                {
                  unitGroups: {
                    some: {
                      unitTypes: {
                        some: {
                          numBedrooms: {
                            gte: 2,
                          },
                        },
                      },
                    },
                  },
                },
              ],
            },
            {
              OR: [
                {
                  name: {
                    contains: 'simple search',
                    mode: 'insensitive',
                  },
                },
                {
                  listingFileNumber: {
                    contains: 'simple search',
                    mode: 'insensitive',
                  },
                },
              ],
            },
          ],
        },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          reservedCommunityTypes: true,
          listingImages: {
            include: {
              assets: true,
            },
          },

          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: true,
            },
          },
          listingFeatures: true,
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      expect(prisma.listings.count).toHaveBeenCalledWith({
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
            {
              OR: [
                {
                  name: {
                    in: ['listing', 'name'],
                    mode: 'insensitive',
                  },
                },
              ],
            },
            {
              OR: [
                {
                  units: {
                    some: {
                      numBedrooms: {
                        gte: 2,
                      },
                    },
                  },
                },
                {
                  unitGroups: {
                    some: {
                      unitTypes: {
                        some: {
                          numBedrooms: {
                            gte: 2,
                          },
                        },
                      },
                    },
                  },
                },
              ],
            },
            {
              OR: [
                {
                  name: {
                    contains: 'simple search',
                    mode: 'insensitive',
                  },
                },
                {
                  listingFileNumber: {
                    contains: 'simple search',
                    mode: 'insensitive',
                  },
                },
              ],
            },
          ],
        },
      });
    });

    it('should return first page if params are more than count', async () => {
      prisma.listings.findMany = jest
        .fn()
        .mockResolvedValue(mockListingSet(10));

      prisma.listings.count = jest.fn().mockResolvedValue(20);

      const params: ListingsQueryParams = {
        view: ListingViews.base,
        page: 2,
        limit: 30,
        orderBy: [ListingOrderByKeys.name],
        orderDir: [OrderByEnum.ASC],
      };

      await service.list(params);

      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 30,
        orderBy: [
          {
            name: 'asc',
          },
          {
            name: 'asc',
          },
        ],
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
          ],
        },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          reservedCommunityTypes: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: true,
            },
          },
          listingFeatures: true,
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      expect(prisma.listings.count).toHaveBeenCalledWith({
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
          ],
        },
      });
    });

    it('should build where clause when only params sent', async () => {
      const params: ListingFilterParams[] = [
        {
          [ListingFilterKeys.name]: 'Listing,name',
          $comparison: Compare.IN,
        },
        {
          [ListingFilterKeys.bedrooms]: 2,
          $comparison: Compare['>='],
        },
      ];

      expect(service.buildWhereClause(params)).toEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                name: {
                  in: ['listing', 'name'],
                  mode: 'insensitive',
                },
              },
            ],
          },
          {
            OR: [
              {
                units: {
                  some: {
                    numBedrooms: {
                      gte: 2,
                    },
                  },
                },
              },
              {
                unitGroups: {
                  some: {
                    unitTypes: {
                      some: {
                        numBedrooms: {
                          gte: 2,
                        },
                      },
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should build where clause when only search param sent', async () => {
      expect(service.buildWhereClause(null, 'simple search')).toEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                name: {
                  contains: 'simple search',
                  mode: 'insensitive',
                },
              },
              {
                listingFileNumber: {
                  contains: 'simple search',
                  mode: 'insensitive',
                },
              },
            ],
          },
        ],
      });
    });

    it('should build where clause when params, and search param sent', async () => {
      const params: ListingFilterParams[] = [
        {
          [ListingFilterKeys.name]: 'Listing,name',
          $comparison: Compare.IN,
        },
        {
          [ListingFilterKeys.bedrooms]: 2,
          $comparison: Compare['>='],
        },
      ];

      expect(service.buildWhereClause(params, 'simple search')).toEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                name: {
                  in: ['listing', 'name'],
                  mode: 'insensitive',
                },
              },
            ],
          },
          {
            OR: [
              {
                units: {
                  some: {
                    numBedrooms: {
                      gte: 2,
                    },
                  },
                },
              },
              {
                unitGroups: {
                  some: {
                    unitTypes: {
                      some: { numBedrooms: { gte: 2 } },
                    },
                  },
                },
              },
            ],
          },
          {
            OR: [
              {
                name: {
                  contains: 'simple search',
                  mode: 'insensitive',
                },
              },
              {
                listingFileNumber: {
                  contains: 'simple search',
                  mode: 'insensitive',
                },
              },
            ],
          },
        ],
      });
    });

    it('should get records from list() with params and units', async () => {
      const date = new Date();

      prisma.listings.findMany = jest
        .fn()
        .mockResolvedValue([mockListing(9, { numberToMake: 9, date })]);

      prisma.listings.count = jest.fn().mockResolvedValue(20);

      const params: ListingsQueryParams = {
        view: ListingViews.base,
        page: 2,
        limit: 10,
        orderBy: [ListingOrderByKeys.name],
        orderDir: [OrderByEnum.ASC],
        search: 'simple search',
        filter: [
          {
            [ListingFilterKeys.name]: 'Listing,name',
            $comparison: Compare.IN,
          },
          {
            [ListingFilterKeys.bedrooms]: 2,
            $comparison: Compare['>='],
          },
        ],
      };

      const res = await service.list(params);

      expect(res.items[0].name).toEqual(`listing ${10}`);
      expect(res.items[0].units).toEqual(
        mockListing(9, { numberToMake: 9, date }).units,
      );
      expect(res.items[0].unitsSummarized).toEqual({
        byUnitTypeAndRent: [
          {
            areaRange: { min: 0, max: 0 },
            minIncomeRange: { min: '$0', max: '$0' },
            occupancyRange: { min: 0, max: 0 },
            rentRange: { min: '$0', max: '$0' },
            rentAsPercentIncomeRange: { min: 0, max: 0 },
            floorRange: { min: 0, max: 0 },
            unitTypes: {
              id: 'unitType 0',
              createdAt: date,
              updatedAt: date,
              name: 'SRO',
              numBedrooms: 0,
            },
            totalAvailable: 1,
          },
          {
            areaRange: { min: 1, max: 1 },
            minIncomeRange: { min: '$1', max: '$1' },
            occupancyRange: { min: 1, max: 1 },
            rentRange: { min: '$1', max: '$1' },
            rentAsPercentIncomeRange: { min: 1, max: 1 },
            floorRange: { min: 1, max: 1 },
            unitTypes: {
              id: 'unitType 1',
              createdAt: date,
              updatedAt: date,
              name: 'studio',
              numBedrooms: 1,
            },
            totalAvailable: 1,
          },
          {
            areaRange: { min: 2, max: 2 },
            minIncomeRange: { min: '$2', max: '$2' },
            occupancyRange: { min: 2, max: 2 },
            rentRange: { min: '$2', max: '$2' },
            rentAsPercentIncomeRange: { min: 2, max: 2 },
            floorRange: { min: 2, max: 2 },
            unitTypes: {
              id: 'unitType 2',
              createdAt: date,
              updatedAt: date,
              name: 'oneBdrm',
              numBedrooms: 2,
            },
            totalAvailable: 1,
          },
          {
            areaRange: { min: 3, max: 3 },
            minIncomeRange: { min: '$3', max: '$3' },
            occupancyRange: { min: 3, max: 3 },
            rentRange: { min: '$3', max: '$3' },
            rentAsPercentIncomeRange: { min: 3, max: 3 },
            floorRange: { min: 3, max: 3 },
            unitTypes: {
              id: 'unitType 3',
              createdAt: date,
              updatedAt: date,
              name: 'twoBdrm',
              numBedrooms: 3,
            },
            totalAvailable: 1,
          },
          {
            areaRange: { min: 4, max: 4 },
            minIncomeRange: { min: '$4', max: '$4' },
            occupancyRange: { min: 4, max: 4 },
            rentRange: { min: '$4', max: '$4' },
            rentAsPercentIncomeRange: { min: 4, max: 4 },
            floorRange: { min: 4, max: 4 },
            unitTypes: {
              id: 'unitType 4',
              createdAt: date,
              updatedAt: date,
              name: 'threeBdrm',
              numBedrooms: 4,
            },
            totalAvailable: 1,
          },
          {
            areaRange: { min: 5, max: 5 },
            minIncomeRange: { min: '$5', max: '$5' },
            occupancyRange: { min: 5, max: 5 },
            rentRange: { min: '$5', max: '$5' },
            rentAsPercentIncomeRange: { min: 5, max: 5 },
            floorRange: { min: 5, max: 5 },
            unitTypes: {
              id: 'unitType 5',
              createdAt: date,
              updatedAt: date,
              name: 'fourBdrm',
              numBedrooms: 5,
            },
            totalAvailable: 1,
          },
          {
            areaRange: { min: 6, max: 6 },
            minIncomeRange: { min: '$6', max: '$6' },
            occupancyRange: { min: 6, max: 6 },
            rentRange: { min: '$6', max: '$6' },
            rentAsPercentIncomeRange: { min: 6, max: 6 },
            floorRange: { min: 6, max: 6 },
            unitTypes: {
              id: 'unitType 6',
              createdAt: date,
              updatedAt: date,
              name: 'fiveBdrm',
              numBedrooms: 6,
            },
            totalAvailable: 1,
          },
          {
            areaRange: { min: 7, max: 7 },
            minIncomeRange: { min: '$7', max: '$7' },
            occupancyRange: { min: 7, max: 7 },
            rentRange: { min: '$7', max: '$7' },
            rentAsPercentIncomeRange: { min: 7, max: 7 },
            floorRange: { min: 7, max: 7 },
            unitTypes: {
              id: 'unitType 7',
              createdAt: date,
              updatedAt: date,
              name: 'sixBdrm',
              numBedrooms: 7,
            },
            totalAvailable: 1,
          },
          {
            areaRange: { min: 8, max: 8 },
            minIncomeRange: { min: '$8', max: '$8' },
            occupancyRange: { min: 8, max: 8 },
            rentRange: { min: '$8', max: '$8' },
            rentAsPercentIncomeRange: { min: 8, max: 8 },
            floorRange: { min: 8, max: 8 },
            unitTypes: {
              id: 'unitType 8',
              createdAt: date,
              updatedAt: date,
              name: 'sevenBdrm',
              numBedrooms: 8,
            },
            totalAvailable: 1,
          },
        ],
        priorityTypes: [UnitAccessibilityPriorityTypeEnum.mobility],
      });

      expect(res.meta).toEqual({
        currentPage: 2,
        itemCount: 1,
        itemsPerPage: 10,
        totalItems: 20,
        totalPages: 2,
      });

      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        skip: 10,
        take: 10,
        orderBy: [
          {
            name: 'asc',
          },
          {
            name: 'asc',
          },
        ],
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
            {
              OR: [
                {
                  name: {
                    in: ['listing', 'name'],
                    mode: 'insensitive',
                  },
                },
              ],
            },
            {
              OR: [
                {
                  units: {
                    some: {
                      numBedrooms: {
                        gte: 2,
                      },
                    },
                  },
                },
                {
                  unitGroups: {
                    some: {
                      unitTypes: { some: { numBedrooms: { gte: 2 } } },
                    },
                  },
                },
              ],
            },
            {
              OR: [
                {
                  name: {
                    contains: 'simple search',
                    mode: 'insensitive',
                  },
                },
                {
                  listingFileNumber: {
                    contains: 'simple search',
                    mode: 'insensitive',
                  },
                },
              ],
            },
          ],
        },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          reservedCommunityTypes: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: true,
            },
          },
          listingFeatures: true,
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      expect(prisma.listings.count).toHaveBeenCalledWith({
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
            {
              OR: [
                {
                  name: {
                    in: ['listing', 'name'],
                    mode: 'insensitive',
                  },
                },
              ],
            },
            {
              OR: [
                {
                  units: {
                    some: {
                      numBedrooms: {
                        gte: 2,
                      },
                    },
                  },
                },
                {
                  unitGroups: {
                    some: {
                      unitTypes: { some: { numBedrooms: { gte: 2 } } },
                    },
                  },
                },
              ],
            },
            {
              OR: [
                {
                  name: {
                    contains: 'simple search',
                    mode: 'insensitive',
                  },
                },
                {
                  listingFileNumber: {
                    contains: 'simple search',
                    mode: 'insensitive',
                  },
                },
              ],
            },
          ],
        },
      });
    });

    it('should build select for map view', async () => {
      prisma.listings.findMany = jest
        .fn()
        .mockResolvedValue(mockListingSet(10));

      prisma.listings.count = jest.fn().mockResolvedValue(10);

      const params: ListingsQueryParams = {
        view: ListingViews.map,
      };

      await service.list(params);

      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: undefined,
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
          ],
        },
        select: {
          name: true,
          id: true,
          property: true,
          jurisdictions: {
            select: {
              id: true,
              name: true,
            },
          },
          listingsBuildingAddress: true,
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          reservedCommunityTypes: true,
          units: {
            select: {
              monthlyRent: true,
              monthlyRentAsPercentOfIncome: true,
              unitTypes: {
                select: { numBedrooms: true, name: true },
              },
              accessibilityPriorityType: true,
            },
          },
        },
      });

      expect(prisma.listings.count).toHaveBeenCalledWith({
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
          ],
        },
      });
    });
  });

  describe('Test buildWhereClause helper', () => {
    it('should return a where clause for filter availabilities - closedWaitlist', () => {
      const filter = [
        {
          $comparison: 'IN',
          availabilities: [FilterAvailabilityEnum.closedWaitlist],
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                AND: [
                  {
                    unitGroups: {
                      some: { openWaitlist: { equals: false } },
                    },
                  },
                  {
                    marketingType: {
                      not: { equals: MarketingTypeEnum.comingSoon },
                    },
                  },
                ],
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availabilities - comingSoon', () => {
      const filter = [
        {
          $comparison: 'IN',
          availabilities: [FilterAvailabilityEnum.comingSoon],
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                marketingType: {
                  equals: MarketingTypeEnum.comingSoon,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availabilities - openWaitlist', () => {
      const filter = [
        {
          $comparison: 'IN',
          availabilities: [FilterAvailabilityEnum.openWaitlist],
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                AND: [
                  {
                    unitGroups: {
                      some: { openWaitlist: { equals: true } },
                    },
                  },
                  {
                    marketingType: {
                      not: { equals: MarketingTypeEnum.comingSoon },
                    },
                  },
                ],
              },
              {
                AND: [
                  { unitGroups: { none: {} } },
                  {
                    reviewOrderType: {
                      in: [
                        ReviewOrderTypeEnum.waitlist,
                        ReviewOrderTypeEnum.waitlistLottery,
                      ],
                    },
                  },
                  {
                    marketingType: {
                      not: { equals: MarketingTypeEnum.comingSoon },
                    },
                  },
                ],
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availabilities - waitlistOpen', () => {
      const filter = [
        {
          $comparison: 'IN',
          availabilities: [FilterAvailabilityEnum.waitlistOpen],
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                reviewOrderType: {
                  in: [
                    ReviewOrderTypeEnum.waitlist,
                    ReviewOrderTypeEnum.waitlistLottery,
                  ],
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availabilities - unitsAvailable', () => {
      const filter = [
        {
          $comparison: 'IN',
          availabilities: [FilterAvailabilityEnum.unitsAvailable],
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                unitsAvailable: {
                  gte: 1,
                },
              },
              {
                unitGroups: {
                  some: {
                    totalAvailable: {
                      gte: 1,
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availabilities - multiple', () => {
      const filter = [
        {
          $comparison: 'IN',
          availabilities: [
            FilterAvailabilityEnum.openWaitlist,
            FilterAvailabilityEnum.unitsAvailable,
          ],
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                AND: [
                  {
                    unitGroups: {
                      some: { openWaitlist: { equals: true } },
                    },
                  },
                  {
                    marketingType: {
                      not: { equals: MarketingTypeEnum.comingSoon },
                    },
                  },
                ],
              },
              {
                AND: [
                  { unitGroups: { none: {} } },
                  {
                    reviewOrderType: {
                      in: [
                        ReviewOrderTypeEnum.waitlist,
                        ReviewOrderTypeEnum.waitlistLottery,
                      ],
                    },
                  },
                  {
                    marketingType: {
                      not: { equals: MarketingTypeEnum.comingSoon },
                    },
                  },
                ],
              },
              {
                unitsAvailable: {
                  gte: 1,
                },
              },
              {
                unitGroups: {
                  some: {
                    totalAvailable: {
                      gte: 1,
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availability - closedWaitlist', () => {
      const filter = [
        {
          $comparison: '=',
          availability: FilterAvailabilityEnum.closedWaitlist,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                AND: [
                  {
                    unitGroups: {
                      some: { openWaitlist: { equals: false } },
                    },
                  },
                  {
                    marketingType: {
                      not: { equals: MarketingTypeEnum.comingSoon },
                    },
                  },
                ],
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availability - comingSoon', () => {
      const filter = [
        {
          $comparison: '=',
          availability: FilterAvailabilityEnum.comingSoon,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                marketingType: {
                  equals: MarketingTypeEnum.comingSoon,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availability - openWaitlist', () => {
      const filter = [
        {
          $comparison: '=',
          availability: FilterAvailabilityEnum.openWaitlist,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                AND: [
                  {
                    unitGroups: {
                      some: { openWaitlist: { equals: true } },
                    },
                  },
                  {
                    marketingType: {
                      not: { equals: MarketingTypeEnum.comingSoon },
                    },
                  },
                ],
              },
              {
                AND: [
                  { unitGroups: { none: {} } },
                  {
                    reviewOrderType: {
                      in: [
                        ReviewOrderTypeEnum.waitlist,
                        ReviewOrderTypeEnum.waitlistLottery,
                      ],
                    },
                  },
                  {
                    marketingType: {
                      not: { equals: MarketingTypeEnum.comingSoon },
                    },
                  },
                ],
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availability - waitlistOpen', () => {
      const filter = [
        {
          $comparison: '=',
          availability: FilterAvailabilityEnum.waitlistOpen,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                reviewOrderType: {
                  in: [
                    ReviewOrderTypeEnum.waitlist,
                    ReviewOrderTypeEnum.waitlistLottery,
                  ],
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter availability - unitsAvailable', () => {
      const filter = [
        {
          $comparison: '>=',
          availability: FilterAvailabilityEnum.unitsAvailable,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                unitsAvailable: {
                  gte: 1,
                },
              },
              {
                unitGroups: {
                  some: {
                    totalAvailable: {
                      gte: 1,
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter bathrooms', () => {
      const filter = [
        { $comparison: '>=', bathrooms: 2 } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                units: {
                  some: {
                    numBathrooms: {
                      gte: 2,
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter bedrooms', () => {
      const filter = [{ $comparison: '=', bedrooms: 2 } as ListingFilterParams];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                units: {
                  some: {
                    numBedrooms: {
                      equals: 2,
                    },
                  },
                },
              },
              {
                unitGroups: {
                  some: {
                    unitTypes: {
                      some: {
                        numBedrooms: {
                          equals: 2,
                        },
                      },
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter bedroomTypes', () => {
      const filter = [
        { $comparison: 'IN', bedroomTypes: [2, 4] } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                units: {
                  some: {
                    numBedrooms: {
                      in: [2, 4],
                    },
                  },
                },
              },
              {
                unitGroups: {
                  some: {
                    unitTypes: {
                      some: {
                        numBedrooms: {
                          in: [2, 4],
                        },
                      },
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter city', () => {
      const cityName = 'cityName';
      const filter = [
        { $comparison: '=', city: cityName } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                listingsBuildingAddress: {
                  city: {
                    equals: cityName,
                    mode: 'insensitive',
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter homeTypes', () => {
      const homeTypes = [HomeTypeEnum.apartment, HomeTypeEnum.house];
      const filter = [
        {
          $comparison: 'IN',
          homeTypes: homeTypes,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                homeType: {
                  in: homeTypes,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter parkingType', () => {
      const parkingTypes = ['garage', 'offStreet'];
      const filter = [
        {
          $comparison: '=',
          parkingType: parkingTypes,
        } as unknown as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                parkType: {
                  garage: true,
                },
              },
              {
                parkType: {
                  offStreet: true,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter parkingType single value', () => {
      const parkingTypes = ['carport'];
      const filter = [
        {
          $comparison: '=',
          parkingType: parkingTypes,
        } as unknown as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                parkType: {
                  carport: true,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter ids', () => {
      const uuids = [randomUUID(), randomUUID()];
      const filter = [
        {
          $comparison: 'IN',
          ids: uuids,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                id: {
                  in: uuids,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return an empty where clause for filter includeExternal', () => {
      const filter = [
        {
          $comparison: '=',
          includeExternal: true,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [],
      });
    });

    it('should return a where clause for filter isVerified', () => {
      const filter = [
        {
          $comparison: '=',
          isVerified: false,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                isVerified: {
                  equals: false,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter jurisdiction', () => {
      const jurisdictionId = randomUUID();
      const filter = [
        {
          $comparison: '=',
          jurisdiction: jurisdictionId,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                jurisdictionId: {
                  equals: jurisdictionId,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter leasingAgent', () => {
      const leasingAgentId = randomUUID();
      const filter = [
        {
          $comparison: '=',
          leasingAgent: leasingAgentId,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                userAccounts: {
                  some: {
                    id: {
                      equals: leasingAgentId,
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter listingFeatures', () => {
      const listingFeatures = ['hearing', 'acInUnit'];
      const filter = [
        {
          $comparison: '=',
          listingFeatures: listingFeatures,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            AND: [
              {
                listingFeatures: {
                  hearing: true,
                },
              },
              {
                listingFeatures: {
                  acInUnit: true,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter accessibilityPriorityTypes with single type', () => {
      const types = [UnitAccessibilityPriorityTypeEnum.mobility];
      const filter = [
        {
          $comparison: 'IN',
          accessibilityPriorityTypes: types,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              { units: { some: { accessibilityPriorityType: 'mobility' } } },
              {
                unitGroups: { some: { accessibilityPriorityType: 'mobility' } },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter accessibilityPriorityTypes with multiple types', () => {
      const types = [
        UnitAccessibilityPriorityTypeEnum.mobility,
        UnitAccessibilityPriorityTypeEnum.hearing,
      ];
      const filter = [
        {
          $comparison: 'IN',
          accessibilityPriorityTypes: types,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              { units: { some: { accessibilityPriorityType: 'mobility' } } },
              {
                unitGroups: { some: { accessibilityPriorityType: 'mobility' } },
              },
              { units: { some: { accessibilityPriorityType: 'hearing' } } },
              {
                unitGroups: { some: { accessibilityPriorityType: 'hearing' } },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter monthlyRent', () => {
      const monthlyRent = '1500';
      const filter = [
        { $comparison: '=', monthlyRent: monthlyRent } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                units: {
                  some: {
                    monthlyRent: {
                      equals: monthlyRent,
                    },
                  },
                },
              },
              {
                unitGroups: {
                  some: {
                    unitGroupAmiLevels: {
                      some: {
                        OR: [
                          {
                            flatRentValue: {
                              equals: monthlyRent,
                            },
                          },
                          {
                            percentageOfIncomeValue: {
                              not: null,
                            },
                          },
                        ],
                      },
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter multiselectQuestions', () => {
      const uuids = [randomUUID(), randomUUID()];
      const filter = [
        {
          $comparison: 'IN',
          multiselectQuestions: uuids,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                listingMultiselectQuestions: {
                  some: {
                    multiselectQuestionId: {
                      in: uuids,
                    },
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter name', () => {
      const name = 'listingName';
      const filter = [
        { $comparison: 'LIKE', name: name } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                name: {
                  contains: name,
                  mode: 'insensitive',
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter neighborhood', () => {
      const neighborhood = 'neighborhoodName';
      const filter = [
        { $comparison: '=', neighborhood: neighborhood } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                neighborhood: {
                  equals: neighborhood,
                  mode: 'insensitive',
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter regions', () => {
      const regions = [RegionEnum.Eastside, RegionEnum.Greater_Downtown];
      const filter = [
        { $comparison: 'IN', regions: regions } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                region: {
                  in: regions,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter reservedCommunityTypes', () => {
      const reservedCommunityTypes = ['Seniors', 'Veterans'];
      const reservedLowerCase = reservedCommunityTypes.map((rct) =>
        rct.toLowerCase(),
      );
      const filter = [
        {
          $comparison: 'IN',
          reservedCommunityTypes: reservedCommunityTypes,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                reservedCommunityTypes: {
                  name: {
                    in: reservedLowerCase,
                    mode: 'insensitive',
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter section8Acceptance', () => {
      const filter = [
        {
          $comparison: '=',
          section8Acceptance: false,
        } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                section8Acceptance: {
                  equals: false,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter status', () => {
      const status = ListingsStatusEnum.active;
      const filter = [
        { $comparison: '=', status: status } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                status: {
                  equals: status,
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for filter zipCode', () => {
      const zipCode = '10101';
      const filter = [
        { $comparison: '=', zipCode: zipCode } as ListingFilterParams,
      ];
      const whereClause = service.buildWhereClause(filter, '');

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                listingsBuildingAddress: {
                  zipCode: {
                    equals: zipCode,
                    mode: 'insensitive',
                  },
                },
              },
            ],
          },
        ],
      });
    });

    it('should return a where clause for search', () => {
      const search = 'searchName';

      const whereClause = service.buildWhereClause([], search);

      expect(whereClause).toStrictEqual({
        AND: [
          {
            externalListingId: {
              equals: null,
            },
          },
          {
            OR: [
              {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
              {
                listingFileNumber: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            ],
          },
        ],
      });
    });
  });

  describe('Test findOne endpoint', () => {
    it('should return records from findOne() with base view', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue(mockListing(0));

      await service.findOne('listingId', LanguagesEnum.en, ListingViews.base);

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'listingId',
        },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          reservedCommunityTypes: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: true,
            },
          },
          listingFeatures: true,
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
    });

    it('should return records from findOne() with name view', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue(mockListing(0));

      await service.findOne('listingId', LanguagesEnum.en, ListingViews.name);

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'listingId',
        },
        select: {
          id: true,
          name: true,
          property: true,
          jurisdictions: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    });

    it('should handle no records returned when findOne() is called with full view', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue(null);

      await expect(
        async () =>
          await service.findOne(
            'a different listingId',
            LanguagesEnum.en,
            ListingViews.full,
          ),
      ).rejects.toThrowError();

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'a different listingId',
        },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          lastUpdatedByUser: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingFeatures: true,
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingsResult: true,
          property: true,
          listingsLeasingAgentAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationMailingAddress: true,
          parkType: true,
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitTypes: true,
              unitRentTypes: true,
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
    });
    it('should get records from findOne() with base view found and units', async () => {
      const date = new Date();

      const mockedListing = mockListing(0, { numberToMake: 10, date });

      prisma.listings.findUnique = jest.fn().mockResolvedValue(mockedListing);

      prisma.amiChart.findMany = jest.fn().mockResolvedValue([
        {
          id: 'AMI0',
          items: [],
          name: '`AMI Name 0`',
        },
        {
          id: 'AMI1',
          items: [],
          name: '`AMI Name 1`',
        },
      ]);

      const listing: Listing = await service.findOne(
        'listingId',
        LanguagesEnum.en,
        ListingViews.base,
      );

      expect(listing.id).toEqual('0');
      expect(listing.name).toEqual('listing 1');
      expect(listing.units).toEqual(mockedListing.units);
      expect(listing.unitsSummarized.amiPercentages).toEqual([
        '0',
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7',
        '8',
        '9',
      ]);
      expect(listing.unitsSummarized?.byAMI).toEqual([
        {
          percent: '0',
          byUnitType: [
            {
              areaRange: { min: 0, max: 0 },
              minIncomeRange: { min: '$0', max: '$0' },
              occupancyRange: { min: 0, max: 0 },
              rentRange: { min: '$0', max: '$0' },
              rentAsPercentIncomeRange: { min: 0, max: 0 },
              floorRange: { min: 0, max: 0 },
              unitTypes: {
                id: 'unitType 0',
                createdAt: date,
                updatedAt: date,
                name: 'SRO',
                numBedrooms: 0,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '1',
          byUnitType: [
            {
              areaRange: { min: 1, max: 1 },
              minIncomeRange: { min: '$1', max: '$1' },
              occupancyRange: { min: 1, max: 1 },
              rentRange: { min: '$1', max: '$1' },
              rentAsPercentIncomeRange: { min: 1, max: 1 },
              floorRange: { min: 1, max: 1 },
              unitTypes: {
                id: 'unitType 1',
                createdAt: date,
                updatedAt: date,
                name: 'studio',
                numBedrooms: 1,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '2',
          byUnitType: [
            {
              areaRange: { min: 2, max: 2 },
              minIncomeRange: { min: '$2', max: '$2' },
              occupancyRange: { min: 2, max: 2 },
              rentRange: { min: '$2', max: '$2' },
              rentAsPercentIncomeRange: { min: 2, max: 2 },
              floorRange: { min: 2, max: 2 },
              unitTypes: {
                id: 'unitType 2',
                createdAt: date,
                updatedAt: date,
                name: 'oneBdrm',
                numBedrooms: 2,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '3',
          byUnitType: [
            {
              areaRange: { min: 3, max: 3 },
              minIncomeRange: { min: '$3', max: '$3' },
              occupancyRange: { min: 3, max: 3 },
              rentRange: { min: '$3', max: '$3' },
              rentAsPercentIncomeRange: { min: 3, max: 3 },
              floorRange: { min: 3, max: 3 },
              unitTypes: {
                id: 'unitType 3',
                createdAt: date,
                updatedAt: date,
                name: 'twoBdrm',
                numBedrooms: 3,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '4',
          byUnitType: [
            {
              areaRange: { min: 4, max: 4 },
              minIncomeRange: { min: '$4', max: '$4' },
              occupancyRange: { min: 4, max: 4 },
              rentRange: { min: '$4', max: '$4' },
              rentAsPercentIncomeRange: { min: 4, max: 4 },
              floorRange: { min: 4, max: 4 },
              unitTypes: {
                id: 'unitType 4',
                createdAt: date,
                updatedAt: date,
                name: 'threeBdrm',
                numBedrooms: 4,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '5',
          byUnitType: [
            {
              areaRange: { min: 5, max: 5 },
              minIncomeRange: { min: '$5', max: '$5' },
              occupancyRange: { min: 5, max: 5 },
              rentRange: { min: '$5', max: '$5' },
              rentAsPercentIncomeRange: { min: 5, max: 5 },
              floorRange: { min: 5, max: 5 },
              unitTypes: {
                id: 'unitType 5',
                createdAt: date,
                updatedAt: date,
                name: 'fourBdrm',
                numBedrooms: 5,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '6',
          byUnitType: [
            {
              areaRange: { min: 6, max: 6 },
              minIncomeRange: { min: '$6', max: '$6' },
              occupancyRange: { min: 6, max: 6 },
              rentRange: { min: '$6', max: '$6' },
              rentAsPercentIncomeRange: { min: 6, max: 6 },
              floorRange: { min: 6, max: 6 },
              unitTypes: {
                id: 'unitType 6',
                createdAt: date,
                updatedAt: date,
                name: 'fiveBdrm',
                numBedrooms: 6,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '7',
          byUnitType: [
            {
              areaRange: { min: 7, max: 7 },
              minIncomeRange: { min: '$7', max: '$7' },
              occupancyRange: { min: 7, max: 7 },
              rentRange: { min: '$7', max: '$7' },
              rentAsPercentIncomeRange: { min: 7, max: 7 },
              floorRange: { min: 7, max: 7 },
              unitTypes: {
                id: 'unitType 7',
                createdAt: date,
                updatedAt: date,
                name: 'sixBdrm',
                numBedrooms: 7,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '8',
          byUnitType: [
            {
              areaRange: { min: 8, max: 8 },
              minIncomeRange: { min: '$8', max: '$8' },
              occupancyRange: { min: 8, max: 8 },
              rentRange: { min: '$8', max: '$8' },
              rentAsPercentIncomeRange: { min: 8, max: 8 },
              floorRange: { min: 8, max: 8 },
              unitTypes: {
                id: 'unitType 8',
                createdAt: date,
                updatedAt: date,
                name: 'sevenBdrm',
                numBedrooms: 8,
              },
              totalAvailable: 1,
            },
          ],
        },
        {
          percent: '9',
          byUnitType: [
            {
              areaRange: { min: 9, max: 9 },
              minIncomeRange: { min: '$9', max: '$9' },
              occupancyRange: { min: 9, max: 9 },
              rentRange: { min: '$9', max: '$9' },
              rentAsPercentIncomeRange: { min: 0, max: 0 },
              floorRange: { min: 9, max: 9 },
              unitTypes: {
                id: 'unitType 9',
                createdAt: date,
                updatedAt: date,
                name: 'SRO',
                numBedrooms: 9,
              },
              totalAvailable: 1,
            },
          ],
        },
      ]);
      expect(listing.unitsSummarized.unitTypes).toEqual([
        {
          createdAt: date,
          id: 'unitType 0',
          name: 'SRO',
          numBedrooms: 0,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 1',
          name: 'studio',
          numBedrooms: 1,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 2',
          name: 'oneBdrm',
          numBedrooms: 2,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 3',
          name: 'twoBdrm',
          numBedrooms: 3,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 4',
          name: 'threeBdrm',
          numBedrooms: 4,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 5',
          name: 'fourBdrm',
          numBedrooms: 5,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 6',
          name: 'fiveBdrm',
          numBedrooms: 6,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 7',
          name: 'sixBdrm',
          numBedrooms: 7,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 8',
          name: 'sevenBdrm',
          numBedrooms: 8,
          updatedAt: date,
        },
        {
          createdAt: date,
          id: 'unitType 9',
          name: 'SRO',
          numBedrooms: 9,
          updatedAt: date,
        },
      ]);

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'listingId',
        },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          reservedCommunityTypes: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: true,
            },
          },
          listingFeatures: true,
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      expect(prisma.amiChart.findMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: mockedListing.units.map((unit) => unit.amiChart.id),
          },
        },
      });
    });

    it('should get records from findOne() with full view found and units', async () => {
      const date = new Date();

      const mockedListing = mockListing(0, { numberToMake: 1, date });

      prisma.listings.findUnique = jest.fn().mockResolvedValue(mockedListing);

      prisma.amiChart.findMany = jest.fn().mockResolvedValue([
        {
          id: 'AMI0',
          items: [],
          name: '`AMI Name 0`',
        },
        {
          id: 'AMI1',
          items: [],
          name: '`AMI Name 1`',
        },
      ]);

      const listing: Listing = await service.findOne(
        'listingId',
        LanguagesEnum.en,
        ListingViews.full,
      );

      expect(listing.id).toEqual('0');
      expect(listing.name).toEqual('listing 1');
      expect(listing.units).toEqual(mockedListing.units);
      expect(listing.unitsSummarized.amiPercentages).toEqual(['0']);
      expect(listing.unitsSummarized?.byAMI).toEqual([
        {
          percent: '0',
          byUnitType: [
            {
              areaRange: { min: 0, max: 0 },
              minIncomeRange: { min: '$0', max: '$0' },
              occupancyRange: { min: 0, max: 0 },
              rentRange: { min: '$0', max: '$0' },
              rentAsPercentIncomeRange: { min: 0, max: 0 },
              floorRange: { min: 0, max: 0 },
              unitTypes: {
                id: 'unitType 0',
                createdAt: date,
                updatedAt: date,
                name: 'SRO',
                numBedrooms: 0,
              },
              totalAvailable: 1,
            },
          ],
        },
      ]);
      expect(listing.unitsSummarized.unitTypes).toEqual([
        {
          createdAt: date,
          id: 'unitType 0',
          name: 'SRO',
          numBedrooms: 0,
          updatedAt: date,
        },
      ]);

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'listingId',
        },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          requestedChangesUser: true,
          lastUpdatedByUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingFeatures: true,
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingsResult: true,
          property: true,
          listingsLeasingAgentAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationMailingAddress: true,
          parkType: true,
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitTypes: true,
              unitRentTypes: true,
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      expect(prisma.amiChart.findMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: mockedListing.units.map((unit) => unit.amiChart.id),
          },
        },
      });
    });

    it('should get records from findOne() with base view found and unitGroups', async () => {
      const date = new Date();
      const mockedListing = mockListing(
        0,
        {
          numberToMake: 10,
          date,
        },
        true,
      );

      prisma.listings.findUnique = jest.fn().mockResolvedValue(mockedListing);

      const listing: Listing = await service.findOne(
        'listingId',
        LanguagesEnum.en,
        ListingViews.base,
      );

      expect(listing.unitGroups).toEqual(mockedListing.unitGroups);
      expect(listing.unitGroupsSummarized.unitGroupSummary[0]).toEqual({
        unitTypes: [
          {
            id: 'unitType 0',
            createdAt: date,
            updatedAt: date,
            name: 'SRO',
            numBedrooms: 0,
          },
        ],
        rentAsPercentIncomeRange: {
          min: 0,
          max: 30,
        },
        amiPercentageRange: {
          min: 0,
          max: 30,
        },
        openWaitlist: true,
        unitVacancies: 5,
        bathroomRange: {
          min: 0,
          max: 1,
        },
        floorRange: {
          min: 0,
          max: 1,
        },
        sqFeetRange: {
          min: 0,
          max: 100,
        },
      });
      expect(listing.unitGroupsSummarized.unitGroupSummary[2]).toEqual({
        unitTypes: [
          {
            id: 'unitType 2',
            createdAt: date,
            updatedAt: date,
            name: 'oneBdrm',
            numBedrooms: 2,
          },
        ],
        rentAsPercentIncomeRange: {
          min: 20,
          max: 50,
        },
        amiPercentageRange: {
          min: 20,
          max: 50,
        },
        openWaitlist: true,
        unitVacancies: 5,
        bathroomRange: {
          min: 2,
          max: 3,
        },
        floorRange: {
          min: 2,
          max: 3,
        },
        sqFeetRange: {
          min: 200,
          max: 300,
        },
      });

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: { id: 'listingId' },
        include: {
          jurisdictions: true,
          listingsBuildingAddress: true,
          reservedCommunityTypes: true,
          listingImages: { include: { assets: true } },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: true,
            },
          },
          listingNeighborhoodAmenities: true,
          listingFeatures: true,
          listingUtilities: true,
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
          units: {
            include: {
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
        },
      });
    });
  });

  describe('Test findListingsWithMultiSelectQuestion endpoint', () => {
    it('should return listings from findListingsWithMultiSelectQuestion()', async () => {
      prisma.listings.findMany = jest.fn().mockResolvedValue([
        {
          id: 'example id',
          name: 'example name',
        },
      ]);

      const listings = await service.findListingsWithMultiSelectQuestion(
        'multiselectQuestionId 1',
      );

      expect(listings.length).toEqual(1);
      expect(listings[0].id).toEqual('example id');
      expect(listings[0].name).toEqual('example name');

      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          name: true,
        },
        where: {
          listingMultiselectQuestions: {
            some: {
              multiselectQuestionId: 'multiselectQuestionId 1',
            },
          },
        },
      });
    });
  });

  describe('Test create endpoint', () => {
    it('should create a simple listing', async () => {
      prisma.listings.create = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
      });

      await service.create(
        {
          name: 'example listing name',
          depositMin: '5',
          jurisdictions: {
            id: randomUUID(),
          },
          status: ListingsStatusEnum.pending,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          isVerified: true,
        } as ListingCreate,
        user,
      );

      expect(prisma.listings.create).toHaveBeenCalledWith({
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          lastUpdatedByUser: true,
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsApplicationMailingAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
        data: {
          name: 'example listing name',
          contentUpdatedAt: expect.anything(),
          scheduledPublishAt: null,
          scheduledApplicationOpenAt: null,
          lastUpdatedByUser: {
            connect: {
              id: user.id,
            },
          },
          depositMin: '5',
          assets: {},
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          section8Acceptance: false,
          status: ListingsStatusEnum.pending,
          displayWaitlistSize: false,
          unitsSummary: undefined,
          unitsAvailable: 0,
          listingEvents: {
            create: [],
          },
          isVerified: true,
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.create,
        {
          jurisdictionId: expect.anything(),
        },
      );
    });

    it('should create a complete listing', async () => {
      prisma.listings.create = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
      });
      const val = constructFullListingData();

      await service.create(val as ListingCreate, user);

      expect(prisma.listings.create).toHaveBeenCalledWith({
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          lastUpdatedByUser: true,
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsApplicationMailingAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
        data: {
          ...val,
          isVerified: true,
          contentUpdatedAt: expect.anything(),
          lastUpdatedByUser: {
            connect: {
              id: user.id,
            },
          },
          publishedAt: expect.anything(),
          assets: {},
          applicationMethods: {
            create: [
              {
                type: ApplicationMethodsTypeEnum.Internal,
                label: 'example label',
                externalReference: 'example reference',
                acceptsPostmarkedApplications: false,
                phoneNumber: '520-750-8811',
                paperApplications: {
                  create: [
                    {
                      language: LanguagesEnum.en,
                      assets: {
                        create: {
                          ...exampleAsset,
                        },
                      },
                    },
                  ],
                },
              },
            ],
          },
          listingEvents: {
            create: [
              {
                type: ListingEventsTypeEnum.openHouse,
                startDate: expect.anything(),
                startTime: expect.anything(),
                endTime: expect.anything(),
                url: 'https://www.google.com',
                note: 'example note',
                label: 'example label',
                assets: {
                  create: {
                    ...exampleAsset,
                  },
                },
              },
            ],
          },
          listingImages: {
            create: [
              {
                assets: {
                  create: {
                    ...exampleAsset,
                  },
                },
                ordinal: 0,
              },
            ],
          },
          listingMultiselectQuestions: {
            create: [
              {
                ordinal: 0,
                multiselectQuestions: {
                  connect: {
                    id: expect.anything(),
                  },
                },
              },
            ],
          },
          listingsApplicationDropOffAddress: {
            create: {
              ...exampleAddress,
            },
          },
          reservedCommunityTypes: {
            connect: {
              id: expect.anything(),
            },
          },
          listingsBuildingSelectionCriteriaFile: {
            create: {
              ...exampleAsset,
            },
          },
          listingsMarketingFlyerFile: undefined,
          listingsAccessibleMarketingFlyerFile: {
            create: {
              ...exampleAsset,
            },
          },
          listingUtilities: {
            create: {
              water: false,
              gas: true,
              trash: false,
              sewer: true,
              electricity: false,
              cable: true,
              phone: false,
              internet: true,
            },
          },
          parkType: {
            create: {
              carport: false,
              garage: false,
              offStreet: false,
              onStreet: false,
            },
          },
          listingsApplicationMailingAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingsLeasingAgentAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingFeatures: {
            create: {
              elevator: true,
              wheelchairRamp: false,
              serviceAnimalsAllowed: true,
              accessibleParking: false,
              parkingOnSite: true,
              inUnitWasherDryer: false,
              laundryInBuilding: true,
              barrierFreeEntrance: false,
              rollInShower: true,
              grabBars: false,
              heatingInUnit: true,
              acInUnit: false,
              hearing: true,
              visual: false,
              mobility: true,
              barrierFreeUnitEntrance: false,
              loweredLightSwitch: true,
              barrierFreeBathroom: false,
              wideDoorways: true,
              loweredCabinets: false,
            },
          },
          listingNeighborhoodAmenities: {
            create: {
              groceryStores: 'stores',
              pharmacies: 'pharmacies',
              healthCareResources: 'health care',
              parksAndCommunityCenters: 'parks',
              schools: 'schools',
              publicTransportation: 'public transportation',
              busStops: 'bus stops',
              hospitals: 'hospitals',
              playgrounds: 'playgrounds',
              recreationalFacilities: 'recreational facilities',
              seniorCenters: 'senior centers',
              shoppingVenues: 'shopping venues',
            },
          },
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          listingsApplicationPickUpAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingsBuildingAddress: {
            create: {
              ...exampleAddress,
            },
          },
          units: {
            create: [
              {
                amiPercentage: '1',
                annualIncomeMin: '2',
                monthlyIncomeMin: '3',
                floor: 4,
                annualIncomeMax: '5',
                maxOccupancy: 6,
                minOccupancy: 7,
                monthlyRent: '8',
                numBathrooms: 9,
                numBedrooms: 10,
                number: '11',
                sqFeet: '12',
                monthlyRentAsPercentOfIncome: '13',
                bmrProgramChart: true,
                unitTypes: {
                  connect: {
                    id: expect.anything(),
                  },
                },
                amiChart: {
                  connect: {
                    id: expect.anything(),
                  },
                },
                unitAmiChartOverrides: {
                  create: {
                    items: [
                      {
                        percentOfAmi: 10,
                        householdSize: 20,
                        income: 30,
                      },
                    ],
                  },
                },
                accessibilityPriorityType:
                  UnitAccessibilityPriorityTypeEnum.mobility,
                unitRentTypes: {
                  connect: {
                    id: expect.anything(),
                  },
                },
              },
            ],
          },
          unitGroups: {
            create: [],
          },
          section8Acceptance: true,
          unitsSummary: {
            create: [
              {
                monthlyRentMin: 1,
                monthlyRentMax: 2,
                monthlyRentAsPercentOfIncome: '3',
                amiPercentage: 4,
                minimumIncomeMin: '5',
                minimumIncomeMax: '6',
                maxOccupancy: 7,
                minOccupancy: 8,
                floorMin: 9,
                floorMax: 10,
                sqFeetMin: '11',
                sqFeetMax: '12',
                totalCount: 13,
                totalAvailable: 14,
                unitTypes: {
                  connect: {
                    id: expect.anything(),
                  },
                },
                accessibilityPriorityType:
                  UnitAccessibilityPriorityTypeEnum.mobility,
              },
            ],
          },
          listingsResult: {
            create: {
              ...exampleAsset,
            },
          },
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.create,
        {
          jurisdictionId: val.jurisdictions.id,
        },
      );
    });

    it('should create a simple, duplicate listing', async () => {
      prisma.listings.create = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });

      await service.create(
        {
          name: 'example listing name',
          depositMin: '5',
          jurisdictions: {
            id: randomUUID(),
          },
          status: ListingsStatusEnum.pending,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          isVerified: false,
        } as ListingCreate,
        user,
        'original id',
      );

      expect(prisma.listings.create).toHaveBeenCalledWith({
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          lastUpdatedByUser: true,
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsApplicationMailingAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
        data: {
          name: 'example listing name',
          contentUpdatedAt: expect.anything(),
          scheduledPublishAt: null,
          scheduledApplicationOpenAt: null,
          depositMin: '5',
          lastUpdatedByUser: {
            connect: {
              id: user.id,
            },
          },
          assets: {},
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          isVerified: false,
          status: ListingsStatusEnum.pending,
          displayWaitlistSize: false,
          unitsSummary: undefined,
          unitsAvailable: 0,
          listingEvents: {
            create: [],
          },
          section8Acceptance: false,
          copyOf: {
            connect: {
              id: expect.anything(),
            },
          },
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.create,
        {
          jurisdictionId: expect.anything(),
        },
      );
    });

    it('should create a listing with unit groups when enableUnitGroups is true', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        featureFlags: [
          {
            name: FeatureFlagEnum.enableUnitGroups,
            active: true,
          },
        ],
      });

      prisma.listings.create = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });

      const val = constructFullListingData(undefined, true);

      await service.create(val as ListingCreate, user);

      expect(prisma.listings.create).toHaveBeenCalledWith({
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          lastUpdatedByUser: true,
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },

          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsApplicationMailingAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
        data: {
          ...val,
          isVerified: true,
          contentUpdatedAt: expect.anything(),
          lastUpdatedByUser: {
            connect: { id: user.id },
          },
          publishedAt: expect.anything(),
          assets: {},
          applicationMethods: {
            create: [
              {
                type: ApplicationMethodsTypeEnum.Internal,
                label: 'example label',
                externalReference: 'example reference',
                acceptsPostmarkedApplications: false,
                phoneNumber: '520-750-8811',
                paperApplications: {
                  create: [
                    {
                      language: LanguagesEnum.en,
                      assets: {
                        create: {
                          ...exampleAsset,
                        },
                      },
                    },
                  ],
                },
              },
            ],
          },
          listingEvents: {
            create: [
              {
                type: ListingEventsTypeEnum.openHouse,
                startDate: expect.anything(),
                startTime: expect.anything(),
                endTime: expect.anything(),
                url: 'https://www.google.com',
                note: 'example note',
                label: 'example label',
                assets: {
                  create: {
                    ...exampleAsset,
                  },
                },
              },
            ],
          },
          listingImages: {
            create: [
              {
                assets: {
                  create: {
                    ...exampleAsset,
                  },
                },
                ordinal: 0,
              },
            ],
          },
          listingMultiselectQuestions: {
            create: [
              {
                ordinal: 0,
                multiselectQuestions: {
                  connect: {
                    id: expect.anything(),
                  },
                },
              },
            ],
          },
          listingsApplicationDropOffAddress: {
            create: {
              ...exampleAddress,
            },
          },
          reservedCommunityTypes: {
            connect: {
              id: expect.anything(),
            },
          },
          listingsBuildingSelectionCriteriaFile: {
            create: {
              ...exampleAsset,
            },
          },
          listingsMarketingFlyerFile: undefined,
          listingsAccessibleMarketingFlyerFile: {
            create: {
              ...exampleAsset,
            },
          },
          listingUtilities: {
            create: {
              water: false,
              gas: true,
              trash: false,
              sewer: true,
              electricity: false,
              cable: true,
              phone: false,
              internet: true,
            },
          },
          parkType: {
            create: {
              carport: false,
              garage: false,
              offStreet: false,
              onStreet: false,
            },
          },
          listingsApplicationMailingAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingsLeasingAgentAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingFeatures: {
            create: {
              elevator: true,
              wheelchairRamp: false,
              serviceAnimalsAllowed: true,
              accessibleParking: false,
              parkingOnSite: true,
              inUnitWasherDryer: false,
              laundryInBuilding: true,
              barrierFreeEntrance: false,
              rollInShower: true,
              grabBars: false,
              heatingInUnit: true,
              acInUnit: false,
              hearing: true,
              visual: false,
              mobility: true,
              barrierFreeUnitEntrance: false,
              loweredLightSwitch: true,
              barrierFreeBathroom: false,
              wideDoorways: true,
              loweredCabinets: false,
            },
          },
          listingNeighborhoodAmenities: {
            create: {
              groceryStores: 'stores',
              pharmacies: 'pharmacies',
              healthCareResources: 'health care',
              parksAndCommunityCenters: 'parks',
              schools: 'schools',
              publicTransportation: 'public transportation',
              busStops: 'bus stops',
              hospitals: 'hospitals',
              playgrounds: 'playgrounds',
              recreationalFacilities: 'recreational facilities',
              seniorCenters: 'senior centers',
              shoppingVenues: 'shopping venues',
            },
          },
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          listingsApplicationPickUpAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingsBuildingAddress: {
            create: {
              ...exampleAddress,
            },
          },
          units: {
            create: [],
          },
          unitGroups: {
            create: [
              {
                totalAvailable: 5,
                totalCount: 10,
                floorMin: 1,
                floorMax: 5,
                maxOccupancy: 3,
                minOccupancy: 1,
                sqFeetMin: 500,
                sqFeetMax: 800,
                bathroomMin: 1,
                bathroomMax: 2,
                openWaitlist: false,
                unitTypes: {
                  connect: [
                    {
                      id: expect.anything(),
                    },
                  ],
                },

                unitGroupAmiLevels: {
                  create: [
                    {
                      amiPercentage: 10,
                      monthlyRentDeterminationType:
                        MonthlyRentDeterminationTypeEnum.percentageOfIncome,
                      percentageOfIncomeValue: 10,
                      flatRentValue: undefined,
                      amiChart: {
                        connect: { id: expect.anything() },
                      },
                    },
                  ],
                },
              },
            ],
          },
          section8Acceptance: true,
          unitsSummary: {
            create: [],
          },
          listingsResult: {
            create: {
              ...exampleAsset,
            },
          },
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.create,
        {
          jurisdictionId: expect.any(String),
        },
      );
    });

    it('should create a listing with an active multiselectQuestion when enableV2MSQ is true', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        featureFlags: [
          {
            name: FeatureFlagEnum.enableV2MSQ,
            active: true,
          },
        ],
      });

      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([]);
      prisma.userAccounts.findMany = jest.fn().mockResolvedValue([]);

      prisma.listings.create = jest.fn().mockResolvedValue({
        id: 'example id',
        jurisdictions: { id: 'jurisdiction-id' },
        listingMultiselectQuestions: [
          {
            id: randomUUID(),
            multiselectQuestions: {
              id: randomUUID(),
              status: MultiselectQuestionsStatusEnum.active,
            },
            ordinal: 1,
          },
        ],
        name: 'example name',
        status: ListingsStatusEnum.active,
      });

      const val = constructFullListingData();

      await service.create(val as ListingCreate, user);

      expect(prisma.listings.create).toHaveBeenCalledWith({
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          lastUpdatedByUser: true,
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsApplicationMailingAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
        data: {
          ...val,
          isVerified: true,
          contentUpdatedAt: expect.anything(),
          lastUpdatedByUser: {
            connect: {
              id: user.id,
            },
          },
          publishedAt: expect.anything(),
          assets: {},
          applicationMethods: {
            create: [
              {
                type: ApplicationMethodsTypeEnum.Internal,
                label: 'example label',
                externalReference: 'example reference',
                acceptsPostmarkedApplications: false,
                phoneNumber: '520-750-8811',
                paperApplications: {
                  create: [
                    {
                      language: LanguagesEnum.en,
                      assets: {
                        create: {
                          ...exampleAsset,
                        },
                      },
                    },
                  ],
                },
              },
            ],
          },
          listingEvents: {
            create: [
              {
                type: ListingEventsTypeEnum.openHouse,
                startDate: expect.anything(),
                startTime: expect.anything(),
                endTime: expect.anything(),
                url: 'https://www.google.com',
                note: 'example note',
                label: 'example label',
                assets: {
                  create: {
                    ...exampleAsset,
                  },
                },
              },
            ],
          },
          listingImages: {
            create: [
              {
                assets: {
                  create: {
                    ...exampleAsset,
                  },
                },
                ordinal: 0,
              },
            ],
          },
          listingMultiselectQuestions: {
            create: [
              {
                ordinal: 0,
                multiselectQuestions: {
                  connect: {
                    id: expect.anything(),
                  },
                },
              },
            ],
          },
          listingsApplicationDropOffAddress: {
            create: {
              ...exampleAddress,
            },
          },
          reservedCommunityTypes: {
            connect: {
              id: expect.anything(),
            },
          },
          listingsBuildingSelectionCriteriaFile: {
            create: {
              ...exampleAsset,
            },
          },
          listingsMarketingFlyerFile: undefined,
          listingsAccessibleMarketingFlyerFile: {
            create: {
              ...exampleAsset,
            },
          },
          listingUtilities: {
            create: {
              water: false,
              gas: true,
              trash: false,
              sewer: true,
              electricity: false,
              cable: true,
              phone: false,
              internet: true,
            },
          },
          parkType: {
            create: {
              carport: false,
              garage: false,
              offStreet: false,
              onStreet: false,
            },
          },
          listingsApplicationMailingAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingsLeasingAgentAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingFeatures: {
            create: {
              elevator: true,
              wheelchairRamp: false,
              serviceAnimalsAllowed: true,
              accessibleParking: false,
              parkingOnSite: true,
              inUnitWasherDryer: false,
              laundryInBuilding: true,
              barrierFreeEntrance: false,
              rollInShower: true,
              grabBars: false,
              heatingInUnit: true,
              acInUnit: false,
              hearing: true,
              visual: false,
              mobility: true,
              barrierFreeUnitEntrance: false,
              loweredLightSwitch: true,
              barrierFreeBathroom: false,
              wideDoorways: true,
              loweredCabinets: false,
            },
          },
          listingNeighborhoodAmenities: {
            create: {
              groceryStores: 'stores',
              pharmacies: 'pharmacies',
              healthCareResources: 'health care',
              parksAndCommunityCenters: 'parks',
              schools: 'schools',
              publicTransportation: 'public transportation',
              busStops: 'bus stops',
              hospitals: 'hospitals',
              playgrounds: 'playgrounds',
              recreationalFacilities: 'recreational facilities',
              seniorCenters: 'senior centers',
              shoppingVenues: 'shopping venues',
            },
          },
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          listingsApplicationPickUpAddress: {
            create: {
              ...exampleAddress,
            },
          },
          listingsBuildingAddress: {
            create: {
              ...exampleAddress,
            },
          },
          units: {
            create: [
              {
                amiPercentage: '1',
                annualIncomeMin: '2',
                monthlyIncomeMin: '3',
                floor: 4,
                annualIncomeMax: '5',
                maxOccupancy: 6,
                minOccupancy: 7,
                monthlyRent: '8',
                numBathrooms: 9,
                numBedrooms: 10,
                number: '11',
                sqFeet: '12',
                monthlyRentAsPercentOfIncome: '13',
                bmrProgramChart: true,
                unitTypes: {
                  connect: {
                    id: expect.anything(),
                  },
                },
                amiChart: {
                  connect: {
                    id: expect.anything(),
                  },
                },
                unitAmiChartOverrides: {
                  create: {
                    items: [
                      {
                        percentOfAmi: 10,
                        householdSize: 20,
                        income: 30,
                      },
                    ],
                  },
                },
                accessibilityPriorityType:
                  UnitAccessibilityPriorityTypeEnum.mobility,
                unitRentTypes: {
                  connect: {
                    id: expect.anything(),
                  },
                },
              },
            ],
          },
          unitGroups: {
            create: [],
          },
          section8Acceptance: true,
          unitsSummary: {
            create: [
              {
                monthlyRentMin: 1,
                monthlyRentMax: 2,
                monthlyRentAsPercentOfIncome: '3',
                amiPercentage: 4,
                minimumIncomeMin: '5',
                minimumIncomeMax: '6',
                maxOccupancy: 7,
                minOccupancy: 8,
                floorMin: 9,
                floorMax: 10,
                sqFeetMin: '11',
                sqFeetMax: '12',
                totalCount: 13,
                totalAvailable: 14,
                unitTypes: {
                  connect: {
                    id: expect.anything(),
                  },
                },
                accessibilityPriorityType:
                  UnitAccessibilityPriorityTypeEnum.mobility,
              },
            ],
          },
          listingsResult: {
            create: {
              ...exampleAsset,
            },
          },
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.create,
        {
          jurisdictionId: val.jurisdictions.id,
        },
      );

      expect(multiselectQuestionServiceMock.activateMany).toHaveBeenCalledWith([
        {
          id: expect.anything(),
          status: MultiselectQuestionsStatusEnum.active,
        },
      ]);
    });

    it('should send listingPublished and public notification when creating directly as active', async () => {
      prisma.listings.create = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.active,
        listingMultiselectQuestions: [],
        units: [],
      });
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        publicUrl: 'public.housing.gov',
        listingApprovalPermissions: [],
      });
      jest
        .spyOn(service, 'getUserEmailInfo')
        .mockResolvedValueOnce({ emails: ['partner@email.com'] });
      jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValueOnce(undefined);

      await service.create(
        {
          name: 'listing name',
          depositMin: '5',
          jurisdictions: { id: 'jurisdiction-id' },
          status: ListingsStatusEnum.active,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          isVerified: true,
        } as ListingCreate,
        user,
      );

      expect(listingPublishedMock).toHaveBeenCalledWith(
        { id: 'jurisdiction-id' },
        { id: 'listing-id', name: 'listing name' },
        ['partner@email.com'],
        'public.housing.gov',
      );
      expect(service.sendListingPublishNotification).toHaveBeenCalled();
    });
  });

  describe('Test duplicate endpoint', () => {
    it('should duplicate a listing, including units', async () => {
      const listing = mockListing(1, { numberToMake: 2, date: new Date() });

      const newName = 'duplicate name';

      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
      });

      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        ...listing,
        jurisdictions: {
          id: randomUUID(),
        },
      });

      prisma.listings.create = jest.fn().mockResolvedValue({
        ...listing,
        id: 'duplicate id',
        name: newName,
      });

      const newListing = await service.duplicate(
        {
          includeUnits: true,
          name: newName,
          storedListing: {
            id: listing.id.toString(),
          },
        },
        user,
      );

      expect(newListing.name).toBe(newName);
      expect(newListing.units).toEqual(listing.units);

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: listing.id.toString(),
        },
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          lastUpdatedByUser: true,
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsApplicationMailingAddress: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
    });

    it('should duplicate a listing, excluding units', async () => {
      const listing = mockListing(1, { numberToMake: 2, date: new Date() });

      const newName = 'duplicate name';

      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
      });

      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        ...listing,
        jurisdictions: {
          id: randomUUID(),
        },
      });

      prisma.listings.create = jest.fn().mockResolvedValue({
        ...listing,
        id: 'duplicate id',
        name: newName,
        units: [],
      });

      const newListing = await service.duplicate(
        {
          includeUnits: false,
          name: newName,
          storedListing: {
            id: listing.id.toString(),
          },
        },
        user,
      );

      expect(newListing.name).toBe(newName);
      expect(newListing.units).toEqual([]);

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: listing.id.toString(),
        },
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          lastUpdatedByUser: true,
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsApplicationMailingAddress: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
    });

    it('should fail to duplicate a listing with the same name', async () => {
      const listing = mockListing(1, { numberToMake: 2, date: new Date() });

      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        ...listing,
        jurisdictions: {
          id: randomUUID(),
        },
      });

      await expect(
        async () =>
          await service.duplicate(
            {
              includeUnits: false,
              name: listing.name,
              storedListing: {
                id: listing.id.toString(),
              },
            },
            user,
          ),
      ).rejects.toThrowError();

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: listing.id.toString(),
        },
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          lastUpdatedByUser: true,
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsApplicationMailingAddress: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
    });

    it('should do a complete listing update', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
        reservedCommunityTypes: {
          id: randomUUID(),
        },
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingEvents.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.assets.delete = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.userAccounts.findMany = jest.fn().mockResolvedValue([]);
      const updateMock = jest
        .fn()
        .mockResolvedValue({ id: 'example id', name: 'example name' });

      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'example snapshot id' });

      prisma.$transaction = jest
        .fn()
        .mockResolvedValue([
          jest.fn(),
          jest.fn(),
          jest.fn(),
          jest.fn(),
          jest.fn(),
          updateMock,
        ]);

      const val = constructFullListingData(randomUUID());
      prisma.assets.create = jest.fn().mockResolvedValue({ id: randomUUID() });
      prisma.address.create = jest.fn().mockResolvedValue({ id: randomUUID() });
      val.reservedCommunityTypes = null;

      await service.update(val as ListingUpdate, user);

      const nestedUtilitiesUpdate = {
        water: false,
        gas: true,
        trash: false,
        sewer: true,
        electricity: false,
        cable: true,
        phone: false,
        internet: true,
      };
      const nestedFeaturesUpdate = {
        elevator: true,
        wheelchairRamp: false,
        serviceAnimalsAllowed: true,
        accessibleParking: false,
        parkingOnSite: true,
        inUnitWasherDryer: false,
        laundryInBuilding: true,
        barrierFreeEntrance: false,
        rollInShower: true,
        grabBars: false,
        heatingInUnit: true,
        acInUnit: false,
        hearing: true,
        visual: false,
        mobility: true,
        barrierFreeUnitEntrance: false,
        loweredLightSwitch: true,
        barrierFreeBathroom: false,
        wideDoorways: true,
        loweredCabinets: false,
      };
      const nestedNeighborhoodAmenities = {
        groceryStores: 'stores',
        pharmacies: 'pharmacies',
        healthCareResources: 'health care',
        parksAndCommunityCenters: 'parks',
        schools: 'schools',
        publicTransportation: 'public transportation',
        busStops: 'bus stops',
        hospitals: 'hospitals',
        playgrounds: 'playgrounds',
        recreationalFacilities: 'recreational facilities',
        seniorCenters: 'senior centers',
        shoppingVenues: 'shopping venues',
      };

      const calculatedUnitsAvailable = service.calculateUnitsAvailable(
        val.reviewOrderType,
        val.units,
        val.unitGroups,
      );

      // Capture mock call arguments instead of using expect.anything()
      expect(prisma.listings.update).toHaveBeenCalledTimes(1);
      const updateCall = (prisma.listings.update as jest.Mock).mock.calls[0][0];

      // Test key properties
      expect(updateCall.data.unitsAvailable).toBe(calculatedUnitsAvailable);
      expect(updateCall.data.publishedAt).toBeInstanceOf(Date);
      expect(updateCall.data.contentUpdatedAt).toBeInstanceOf(Date);
      expect(updateCall.data.section8Acceptance).toBe(true);
      expect(updateCall.data.isVerified).toBe(true);

      // Test nested structures
      expect(updateCall.data.applicationMethods.create).toHaveLength(1);
      expect(updateCall.data.applicationMethods.create[0].type).toBe(
        ApplicationMethodsTypeEnum.Internal,
      );
      expect(updateCall.data.listingEvents.create).toHaveLength(1);
      expect(updateCall.data.listingEvents.create[0].type).toBe(
        ListingEventsTypeEnum.openHouse,
      );
      expect(updateCall.data.units.create).toHaveLength(1);
      expect(updateCall.data.units.create[0].amiPercentage).toBe('1');
      expect(updateCall.data.units.create[0].bmrProgramChart).toBe(true);
      expect(updateCall.data.unitGroups.create).toEqual([]);
      expect(updateCall.data.listingUtilities.upsert.create).toEqual(
        nestedUtilitiesUpdate,
      );
      expect(updateCall.data.listingUtilities.upsert.update).toEqual(
        nestedUtilitiesUpdate,
      );
      expect(updateCall.data.listingFeatures.upsert.create).toEqual(
        nestedFeaturesUpdate,
      );
      expect(updateCall.data.listingFeatures.upsert.update).toEqual(
        nestedFeaturesUpdate,
      );
      expect(
        updateCall.data.listingNeighborhoodAmenities.upsert.create,
      ).toEqual(nestedNeighborhoodAmenities);
      expect(
        updateCall.data.listingNeighborhoodAmenities.upsert.update,
      ).toEqual(nestedNeighborhoodAmenities);
      expect(updateCall.data.unitsSummary.create).toHaveLength(1);
      expect(updateCall.data.unitsSummary.create[0].monthlyRentMin).toBe(1);
      expect(updateCall.data.unitsSummary.create[0].totalCount).toBe(13);

      // Test ID types instead of exact values
      expect(typeof updateCall.where.id).toBe('string');
      expect(typeof updateCall.data.units.create[0].unitTypes.connect.id).toBe(
        'string',
      );
      expect(
        typeof updateCall.data.unitsSummary.create[0].unitTypes.connect.id,
      ).toBe('string');

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.update,
        {
          id: 'example id',
        },
      );
      expect(prisma.listingSnapshot.create).toHaveBeenCalled();
    });

    describe('scheduledPublishAt validation on create', () => {
      const mockJurisdictionWithAutopublish = () => {
        prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
          id: 'jurisdiction-id',
          featureFlags: [
            { name: FeatureFlagEnum.enableAutopublish, active: true },
          ],
        });
      };

      it('should throw when creating a listing with a past scheduledPublishAt', async () => {
        mockJurisdictionWithAutopublish();

        await expect(
          service.create(
            {
              name: 'listing name',
              depositMin: '5',
              jurisdictions: { id: randomUUID() },
              status: ListingsStatusEnum.pending,
              displayWaitlistSize: false,
              unitsSummary: null,
              listingEvents: [],
              isVerified: true,
              scheduledPublishAt: new Date('2020-01-01T00:00:00.000Z'),
            } as ListingCreate,
            user,
          ),
        ).rejects.toMatchObject({
          response: { message: ['scheduledPublishAt must be in the future'] },
        });
      });

      it('should not throw when creating a listing with a future scheduledPublishAt', async () => {
        jest
          .useFakeTimers()
          .setSystemTime(new Date('2020-01-01T00:00:00.000Z'));
        mockJurisdictionWithAutopublish();
        prisma.listings.create = jest.fn().mockResolvedValue({
          id: 'example id',
          name: 'example name',
        });
        prisma.listingSnapshot.create = jest
          .fn()
          .mockResolvedValue({ id: 'snapshot-id' });

        await expect(
          service.create(
            {
              name: 'listing name',
              depositMin: '5',
              jurisdictions: { id: randomUUID() },
              status: ListingsStatusEnum.pending,
              displayWaitlistSize: false,
              unitsSummary: null,
              listingEvents: [],
              isVerified: true,
              scheduledPublishAt: new Date('2030-01-01T00:00:00.000Z'),
            } as ListingCreate,
            user,
          ),
        ).resolves.not.toThrow();
        jest.useRealTimers();
      });

      it('should ignore scheduledApplicationOpenAt when enableAutoOpenDate is disabled', async () => {
        mockJurisdictionWithAutopublish();
        prisma.listings.create = jest.fn().mockResolvedValue({
          id: 'example id',
          name: 'example name',
        });
        prisma.listingSnapshot.create = jest
          .fn()
          .mockResolvedValue({ id: 'snapshot-id' });

        await expect(
          service.create(
            {
              name: 'listing name',
              depositMin: '5',
              jurisdictions: { id: randomUUID() },
              status: ListingsStatusEnum.pending,
              displayWaitlistSize: false,
              unitsSummary: null,
              listingEvents: [],
              isVerified: true,
              scheduledApplicationOpenAt: new Date('2020-01-01T00:00:00.000Z'),
            } as ListingCreate,
            user,
          ),
        ).resolves.not.toThrow();
      });

      it('should normalize and save scheduledApplicationOpenAt when enableAutoOpenDate is enabled without autopublish', async () => {
        jest
          .useFakeTimers()
          .setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
        prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
          id: 'jurisdiction-id',
          featureFlags: [
            { name: FeatureFlagEnum.enableAutoOpenDate, active: true },
          ],
          listingApprovalPermissions: [],
          publicUrl: '',
        });
        prisma.listings.create = jest.fn().mockResolvedValue({
          id: 'example id',
          name: 'example name',
          scheduledApplicationOpenAt: new Date('2026-05-15T16:00:00.000Z'),
        });
        prisma.listingSnapshot.create = jest
          .fn()
          .mockResolvedValue({ id: 'snapshot-id' });

        await expect(
          service.create(
            {
              name: 'listing name',
              depositMin: '5',
              jurisdictions: { id: randomUUID() },
              status: ListingsStatusEnum.pending,
              displayWaitlistSize: false,
              unitsSummary: null,
              listingEvents: [],
              isVerified: true,
              scheduledApplicationOpenAt: new Date('2026-05-15T00:00:00.000Z'),
            } as ListingCreate,
            user,
          ),
        ).resolves.not.toThrow();

        const createCall = (prisma.listings.create as jest.Mock).mock
          .calls[0][0];
        expect(createCall.data.scheduledApplicationOpenAt.toISOString()).toBe(
          '2026-05-15T16:00:00.000Z',
        );
        jest.useRealTimers();
      });
    });
  });

  describe('Test delete endpoint', () => {
    it('should delete a listing', async () => {
      const id = randomUUID();
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id,
      });
      prisma.listings.delete = jest.fn().mockResolvedValue({
        id,
      });

      await service.delete(id, {
        id: 'requestingUser id',
        userRoles: { isAdmin: true },
      } as unknown as User);

      expect(canOrThrowMock).toHaveBeenCalledWith(
        {
          id: 'requestingUser id',
          userRoles: { isAdmin: true },
        } as unknown as User,
        'listing',
        permissionActions.delete,
        {
          id,
        },
      );

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: id,
        },
      });

      expect(prisma.listings.delete).toHaveBeenCalledWith({
        where: {
          id: id,
        },
      });
    });

    it('should error when nonexistent id is passed to delete()', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue(null);
      prisma.listings.delete = jest.fn().mockResolvedValue(null);

      await expect(
        async () =>
          await service.delete(randomUUID(), {
            id: 'requestingUser id',
            userRoles: { isAdmin: true },
          } as unknown as User),
      ).rejects.toThrowError();

      expect(canOrThrowMock).not.toHaveBeenCalled();

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: expect.anything(),
        },
      });

      expect(prisma.listings.delete).not.toHaveBeenCalled();
    });
  });

  describe('Test findOrThrow endpoint', () => {
    it('should return listing from call to findOrThrow()', async () => {
      const id = randomUUID();
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id,
      });

      await service.findOrThrow(id, ListingViews.fundamentals);

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        include: {
          jurisdictions: true,
        },
        where: {
          id: id,
        },
      });
    });

    it('should error when nonexistent id is passed to findOrThrow()', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue(null);

      await expect(
        async () => await service.findOrThrow(randomUUID()),
      ).rejects.toThrowError();

      expect(prisma.listings.findUnique).toHaveBeenCalledWith({
        where: {
          id: expect.anything(),
        },
      });
    });

    it('should allow isSupportAdmin to duplicate listing with jurisdiction permissions', async () => {
      const listing = mockListing(1, { numberToMake: 2, date: new Date() });
      const newName = 'duplicate name';
      const jurisdictionId = randomUUID();

      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        ...listing,
        jurisdictions: {
          id: jurisdictionId,
        },
        jurisdictionId,
      });

      prisma.listings.create = jest.fn().mockResolvedValue({
        ...listing,
        id: 'duplicate id',
        name: newName,
      });

      const supportAdminUser = {
        id: 'support-admin-id',
        userRoles: {
          isSupportAdmin: true,
          isAdmin: false,
          isJurisdictionalAdmin: false,
          isLimitedJurisdictionalAdmin: false,
          isPartner: false,
        },
        jurisdictions: [
          {
            id: jurisdictionId,
            duplicateListingPermissions: [UserRoleEnum.supportAdmin],
          },
        ],
      };

      const newListing = await service.duplicate(
        {
          includeUnits: true,
          name: newName,
          storedListing: {
            id: listing.id.toString(),
          },
        },
        supportAdminUser as any,
      );

      expect(newListing.name).toBe(newName);
      expect(newListing.units).toEqual(listing.units);
    });
  });

  describe('Test update endpoint', () => {
    it('should update a simple listing', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingEvents.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.assets.delete = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'example snapshot id' });
      prisma.$transaction = jest
        .fn()
        .mockResolvedValue([{ id: 'example id', name: 'example name' }]);

      await service.update(
        {
          id: randomUUID(),
          name: 'example listing name',
          depositMin: '5',
          jurisdictions: {
            id: randomUUID(),
          },
          status: ListingsStatusEnum.pending,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(prisma.listings.update).toHaveBeenCalledWith({
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          lastUpdatedByUser: true,
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsApplicationMailingAddress: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
        data: {
          name: 'example listing name',
          contentUpdatedAt: expect.anything(),
          scheduledPublishAt: null,
          scheduledApplicationOpenAt: null,
          lastUpdatedByUser: {
            connect: {
              id: user.id,
            },
          },
          depositMin: '5',
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          status: ListingsStatusEnum.pending,
          displayWaitlistSize: false,
          unitsSummary: undefined,
          listingEvents: {
            create: [],
          },
          listingsBuildingSelectionCriteriaFile: {
            disconnect: true,
          },
          listingsMarketingFlyerFile: {
            disconnect: true,
          },
          listingsAccessibleMarketingFlyerFile: {
            disconnect: true,
          },
          listingNeighborhoodAmenities: {
            upsert: {
              create: {
                groceryStores: null,
                healthCareResources: null,
                parksAndCommunityCenters: null,
                pharmacies: null,
                publicTransportation: null,
                schools: null,
                busStops: null,
                hospitals: null,
                playgrounds: null,
                recreationalFacilities: null,
                seniorCenters: null,
                shoppingVenues: null,
              },
              update: {
                groceryStores: null,
                healthCareResources: null,
                parksAndCommunityCenters: null,
                pharmacies: null,
                publicTransportation: null,
                schools: null,
                busStops: null,
                hospitals: null,
                playgrounds: null,
                recreationalFacilities: null,
                seniorCenters: null,
                shoppingVenues: null,
              },
              where: {
                id: undefined,
              },
            },
          },
          section8Acceptance: false,
          unitsAvailable: 0,
          isVerified: false,
          publishedAt: null,
        },
        where: {
          id: expect.anything(),
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.update,
        {
          id: 'example id',
        },
      );
      expect(prisma.listingSnapshot.create).toHaveBeenCalled();
    });

    it('should update a listing with unit groups when enableUnitGroups is true', async () => {
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingEvents.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.assets.delete = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.applications.updateMany = jest
        .fn()
        .mockResolvedValue({ count: 10 });
      prisma.$transaction = jest
        .fn()
        .mockResolvedValue([{ id: 'example id', name: 'example name' }]);
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        featureFlags: [
          {
            name: FeatureFlagEnum.enableUnitGroups,
            active: true,
          },
        ],
      });
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'example snapshot id' });

      const unitTypes = [
        {
          id: 'unit-type-1',
          name: UnitTypeEnum.studio,
          numBedrooms: 0,
        },
      ];

      await service.update(
        {
          id: randomUUID(),
          name: 'example listing name',
          depositMin: '5',
          jurisdictions: {
            id: randomUUID(),
          },
          status: ListingsStatusEnum.pending,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          unitGroups: [
            {
              totalAvailable: 5,
              totalCount: 10,
              floorMin: 1,
              floorMax: 5,
              maxOccupancy: 3,
              minOccupancy: 1,
              sqFeetMin: 500,
              sqFeetMax: 800,
              bathroomMin: 1,
              bathroomMax: 2,
              openWaitlist: false,
              unitTypes: unitTypes,
              unitGroupAmiLevels: [
                {
                  amiPercentage: 80,
                  monthlyRentDeterminationType:
                    MonthlyRentDeterminationTypeEnum.flatRent,
                  percentageOfIncomeValue: null,
                  flatRentValue: 1000,
                  amiChart: { id: 'ami-chart-id' },
                },
              ],
            },
          ],
        } as ListingUpdate,
        user,
      );

      expect(prisma.listings.update).toHaveBeenCalledWith({
        include: includeViews.full,
        data: {
          name: 'example listing name',
          contentUpdatedAt: expect.anything(),
          scheduledPublishAt: null,
          scheduledApplicationOpenAt: null,
          depositMin: '5',
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          lastUpdatedByUser: {
            connect: {
              id: user.id,
            },
          },
          listingNeighborhoodAmenities: {
            upsert: {
              create: {
                groceryStores: null,
                healthCareResources: null,
                parksAndCommunityCenters: null,
                pharmacies: null,
                publicTransportation: null,
                schools: null,
                busStops: null,
                hospitals: null,
                playgrounds: null,
                recreationalFacilities: null,
                seniorCenters: null,
                shoppingVenues: null,
              },
              update: {
                groceryStores: null,
                healthCareResources: null,
                parksAndCommunityCenters: null,
                pharmacies: null,
                publicTransportation: null,
                schools: null,
                busStops: null,
                hospitals: null,
                playgrounds: null,
                recreationalFacilities: null,
                seniorCenters: null,
                shoppingVenues: null,
              },
              where: {
                id: undefined,
              },
            },
          },
          status: ListingsStatusEnum.pending,
          displayWaitlistSize: false,
          unitsSummary: undefined,
          listingEvents: {
            create: [],
          },
          listingsBuildingSelectionCriteriaFile: {
            disconnect: true,
          },
          listingsMarketingFlyerFile: {
            disconnect: true,
          },
          listingsAccessibleMarketingFlyerFile: {
            disconnect: true,
          },
          unitsAvailable: 5,
          unitGroups: {
            create: [
              {
                totalAvailable: 5,
                totalCount: 10,
                floorMin: 1,
                floorMax: 5,
                maxOccupancy: 3,
                minOccupancy: 1,
                sqFeetMin: 500,
                sqFeetMax: 800,
                bathroomMin: 1,
                bathroomMax: 2,
                openWaitlist: false,
                unitTypes: {
                  connect: [{ id: 'unit-type-1' }],
                },
                unitGroupAmiLevels: {
                  create: [
                    {
                      amiPercentage: 80,
                      monthlyRentDeterminationType:
                        MonthlyRentDeterminationTypeEnum.flatRent,
                      percentageOfIncomeValue: null,
                      flatRentValue: 1000,
                      amiChart: {
                        connect: { id: 'ami-chart-id' },
                      },
                    },
                  ],
                },
              },
            ],
          },
          isVerified: false,
          section8Acceptance: false,
          publishedAt: null,
        },
        where: {
          id: expect.anything(),
        },
      });

      expect(prisma.applications.updateMany).toHaveBeenCalledTimes(0);

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.update,
        {
          id: 'example id',
        },
      );
      expect(prisma.listingSnapshot.create).toHaveBeenCalled();
    });

    it('should process duplicates and expire applications on listing close', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2025-11-22T12:25:00.000Z'));
      process.env.APPLICATION_DAYS_TILL_EXPIRY = '90';
      const listingId = randomUUID();
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: listingId,
        name: 'example name',
        status: ListingsStatusEnum.active,
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: listingId,
        name: 'example name',
        status: ListingsStatusEnum.closed,
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingEvents.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.assets.delete = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: listingId,
          name: 'example name',
          status: ListingsStatusEnum.closed,
        },
      ]);
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
      });

      prisma.applications.updateMany = jest
        .fn()
        .mockResolvedValue({ count: 10 });

      await service.update(
        {
          id: listingId,
          name: 'example listing name',
          depositMin: '5',
          jurisdictions: {
            id: randomUUID(),
          },
          status: ListingsStatusEnum.closed,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(afsMock.processDuplicates).toHaveBeenCalledWith(listingId);
      expect(prisma.applications.updateMany).toHaveBeenCalledWith({
        data: {
          expireAfter: new Date('2026-02-20T12:25:00.000Z'),
        },
        where: {
          listingId: listingId,
        },
      });
      process.env.APPLICATION_DAYS_TILL_EXPIRY = null;
    });

    it('should update a simple listing with an active multiselectQuestion when enableV2MSQ is true', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        featureFlags: [
          {
            name: FeatureFlagEnum.enableV2MSQ,
            active: true,
          },
        ],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id',
        listingMultiselectQuestions: [
          {
            id: randomUUID(),
            multiselectQuestions: {
              id: randomUUID(),
              status: MultiselectQuestionsStatusEnum.active,
            },
            ordinal: 1,
          },
        ],
        name: 'example name',
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'example id',
        listingMultiselectQuestions: [
          {
            id: randomUUID(),
            multiselectQuestions: {
              id: randomUUID(),
              status: MultiselectQuestionsStatusEnum.active,
            },
            ordinal: 1,
          },
        ],
        name: 'example name',
        status: ListingsStatusEnum.active,
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingEvents.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([]);
      prisma.assets.delete = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.userAccounts.findMany = jest.fn().mockResolvedValue([]);
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: 'example id',
          listingMultiselectQuestions: [
            {
              id: randomUUID(),
              multiselectQuestions: {
                id: randomUUID(),
                status: MultiselectQuestionsStatusEnum.active,
              },
              ordinal: 1,
            },
          ],
          name: 'example name',
          status: ListingsStatusEnum.active,
        },
      ]);

      await service.update(
        {
          id: randomUUID(),
          name: 'example listing name',
          depositMin: '5',
          jurisdictions: {
            id: randomUUID(),
          },
          listingMultiselectQuestions: [
            {
              id: randomUUID(),
              ordinal: 1,
            },
          ],
          status: ListingsStatusEnum.active,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(prisma.listings.update).toHaveBeenCalledWith({
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          lastUpdatedByUser: true,
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsApplicationMailingAddress: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
        data: {
          name: 'example listing name',
          contentUpdatedAt: expect.anything(),
          scheduledPublishAt: null,
          scheduledApplicationOpenAt: null,
          lastUpdatedByUser: {
            connect: {
              id: user.id,
            },
          },
          depositMin: '5',
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          status: ListingsStatusEnum.active,
          displayWaitlistSize: false,
          unitsSummary: undefined,
          listingEvents: {
            create: [],
          },
          listingMultiselectQuestions: {
            create: [
              {
                multiselectQuestionId: expect.anything(),
                ordinal: 1,
              },
            ],
          },
          listingsBuildingSelectionCriteriaFile: {
            disconnect: true,
          },
          listingsMarketingFlyerFile: {
            disconnect: true,
          },
          listingsAccessibleMarketingFlyerFile: {
            disconnect: true,
          },
          listingNeighborhoodAmenities: {
            upsert: {
              create: {
                groceryStores: null,
                healthCareResources: null,
                parksAndCommunityCenters: null,
                pharmacies: null,
                publicTransportation: null,
                schools: null,
                busStops: null,
                hospitals: null,
                playgrounds: null,
                recreationalFacilities: null,
                seniorCenters: null,
                shoppingVenues: null,
              },
              update: {
                groceryStores: null,
                healthCareResources: null,
                parksAndCommunityCenters: null,
                pharmacies: null,
                publicTransportation: null,
                schools: null,
                busStops: null,
                hospitals: null,
                playgrounds: null,
                recreationalFacilities: null,
                seniorCenters: null,
                shoppingVenues: null,
              },
              where: {
                id: undefined,
              },
            },
          },
          publishedAt: expect.anything(),
          section8Acceptance: false,
          unitsAvailable: 0,
          isVerified: false,
        },
        where: {
          id: expect.anything(),
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.update,
        {
          id: 'example id',
        },
      );

      expect(multiselectQuestionServiceMock.activateMany).toHaveBeenCalledWith([
        {
          id: expect.anything(),
          status: MultiselectQuestionsStatusEnum.active,
        },
      ]);

      expect(
        multiselectQuestionServiceMock.retireMultiselectQuestions,
      ).toHaveBeenCalled();
    });

    it('should update a simple listing to closed with a toRetire multiselectQuestion when enableV2MSQ is true', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        featureFlags: [
          {
            name: FeatureFlagEnum.enableV2MSQ,
            active: true,
          },
        ],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id',
        listingMultiselectQuestions: [
          {
            id: randomUUID(),
            multiselectQuestions: {
              id: randomUUID(),
              status: MultiselectQuestionsStatusEnum.active,
            },
            ordinal: 1,
          },
        ],
        name: 'example name',
        status: ListingsStatusEnum.active,
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'example id',
        listingMultiselectQuestions: [
          {
            id: randomUUID(),
            multiselectQuestions: {
              id: randomUUID(),
              status: MultiselectQuestionsStatusEnum.toRetire,
            },
            ordinal: 1,
          },
        ],
        name: 'example name',
        status: ListingsStatusEnum.closed,
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingEvents.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([]);
      prisma.assets.delete = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
      });
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: 'example id',
          listingMultiselectQuestions: [
            {
              id: randomUUID(),
              multiselectQuestions: {
                id: randomUUID(),
                status: MultiselectQuestionsStatusEnum.active,
              },
              ordinal: 1,
            },
          ],
          name: 'example name',
          status: ListingsStatusEnum.closed,
        },
      ]);

      await service.update(
        {
          id: randomUUID(),
          name: 'example listing name',
          depositMin: '5',
          jurisdictions: {
            id: randomUUID(),
          },
          listingMultiselectQuestions: [
            {
              id: randomUUID(),
              ordinal: 1,
            },
          ],
          status: ListingsStatusEnum.closed,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(prisma.listings.update).toHaveBeenCalledWith({
        include: {
          applicationMethods: {
            include: {
              paperApplications: {
                include: {
                  assets: true,
                },
              },
            },
          },
          jurisdictions: true,
          listingEvents: {
            include: {
              assets: true,
            },
          },
          lastUpdatedByUser: true,
          listingFeatures: true,
          listingImages: {
            include: {
              assets: true,
            },
          },
          listingMultiselectQuestions: {
            orderBy: {
              ordinal: 'asc',
            },
            include: {
              multiselectQuestions: {
                include: {
                  multiselectOptions: {
                    orderBy: {
                      ordinal: 'asc',
                    },
                  },
                },
              },
            },
          },
          listingUtilities: true,
          listingNeighborhoodAmenities: true,
          listingsApplicationDropOffAddress: true,
          listingsApplicationPickUpAddress: true,
          listingsBuildingAddress: true,
          listingsBuildingSelectionCriteriaFile: true,
          listingsMarketingFlyerFile: true,
          listingsAccessibleMarketingFlyerFile: true,
          listingsApplicationMailingAddress: true,
          listingsLeasingAgentAddress: true,
          listingsResult: true,
          property: true,
          requestedChangesUser: true,
          reservedCommunityTypes: true,
          requiredDocumentsList: true,
          parkType: true,
          units: {
            include: {
              amiChart: {
                include: {
                  jurisdictions: true,
                  unitGroupAmiLevels: true,
                },
              },
              unitAmiChartOverrides: true,
              unitRentTypes: true,
              unitTypes: true,
            },
          },
          unitGroups: {
            include: {
              unitTypes: true,
              unitGroupAmiLevels: {
                include: {
                  amiChart: {
                    include: {
                      jurisdictions: true,
                    },
                  },
                },
              },
            },
          },
        },
        data: {
          name: 'example listing name',
          contentUpdatedAt: expect.anything(),
          closedAt: expect.anything(),
          publishedAt: null,
          scheduledPublishAt: null,
          scheduledApplicationOpenAt: null,
          lastUpdatedByUser: {
            connect: {
              id: user.id,
            },
          },
          depositMin: '5',
          jurisdictions: {
            connect: {
              id: expect.anything(),
            },
          },
          status: ListingsStatusEnum.closed,
          displayWaitlistSize: false,
          unitsSummary: undefined,
          listingEvents: {
            create: [],
          },
          listingMultiselectQuestions: {
            create: [
              {
                multiselectQuestionId: expect.anything(),
                ordinal: 1,
              },
            ],
          },
          listingsBuildingSelectionCriteriaFile: {
            disconnect: true,
          },
          listingsMarketingFlyerFile: {
            disconnect: true,
          },
          listingsAccessibleMarketingFlyerFile: {
            disconnect: true,
          },
          listingNeighborhoodAmenities: {
            upsert: {
              create: {
                groceryStores: null,
                healthCareResources: null,
                parksAndCommunityCenters: null,
                pharmacies: null,
                publicTransportation: null,
                schools: null,
                busStops: null,
                hospitals: null,
                playgrounds: null,
                recreationalFacilities: null,
                seniorCenters: null,
                shoppingVenues: null,
              },
              update: {
                groceryStores: null,
                healthCareResources: null,
                parksAndCommunityCenters: null,
                pharmacies: null,
                publicTransportation: null,
                schools: null,
                busStops: null,
                hospitals: null,
                playgrounds: null,
                recreationalFacilities: null,
                seniorCenters: null,
                shoppingVenues: null,
              },
              where: {
                id: undefined,
              },
            },
          },
          section8Acceptance: false,
          unitsAvailable: 0,
          isVerified: false,
        },
        where: {
          id: expect.anything(),
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.update,
        {
          id: 'example id',
        },
      );

      expect(
        multiselectQuestionServiceMock.retireMultiselectQuestions,
      ).toHaveBeenCalled();
    });

    describe('scheduledPublishAt validation bypasses on publishing or unpublishing', () => {
      const pastDate = new Date('2020-01-01T00:00:00.000Z');
      const futureDate = new Date('2030-01-01T00:00:00.000Z');

      beforeAll(() => {
        jest
          .useFakeTimers()
          .setSystemTime(new Date('2025-01-01T00:00:00.000Z'));
      });

      afterAll(() => {
        jest.useRealTimers();
      });

      const baseDto = (
        incomingStatus: ListingsStatusEnum,
        scheduledPublishAt: Date,
      ) =>
        ({
          id: 'listing-id',
          name: 'listing name',
          depositMin: '5',
          jurisdictions: { id: 'jurisdiction-id' },
          status: incomingStatus,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
          scheduledPublishAt,
        } as ListingUpdate);

      const mockStoredListing = (status: ListingsStatusEnum) => {
        prisma.listings.findUnique = jest.fn().mockResolvedValue({
          id: 'listing-id',
          status,
          listingMultiselectQuestions: [],
        });
      };

      const mockJurisdictionWithAutopublish = () => {
        prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
          id: 'jurisdiction-id',
          featureFlags: [
            { name: FeatureFlagEnum.enableAutopublish, active: true },
          ],
          listingApprovalPermissions: [],
        });
      };

      const mockListingUpdate = (resultStatus: ListingsStatusEnum) => {
        prisma.listings.update = jest.fn().mockResolvedValue({
          id: 'listing-id',
          status: resultStatus,
          listingMultiselectQuestions: [],
          units: [],
        });
        prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
        prisma.$transaction = jest.fn().mockResolvedValue([
          {
            id: 'listing-id',
            listingMultiselectQuestions: [],
            units: [],
          },
        ]);
      };

      it('should throw when updating a non-active listing with no status change and a past scheduledPublishAt', async () => {
        mockStoredListing(ListingsStatusEnum.pending);
        mockJurisdictionWithAutopublish();

        await expect(
          service.update(baseDto(ListingsStatusEnum.pending, pastDate), user),
        ).rejects.toMatchObject({
          response: { message: ['scheduledPublishAt must be in the future'] },
        });
      });

      it('should throw when transitioning from non-active to pendingReview with a past scheduledPublishAt', async () => {
        mockStoredListing(ListingsStatusEnum.pending);
        mockJurisdictionWithAutopublish();

        await expect(
          service.update(
            baseDto(ListingsStatusEnum.pendingReview, pastDate),
            user,
          ),
        ).rejects.toMatchObject({
          response: { message: ['scheduledPublishAt must be in the future'] },
        });
      });

      it('should not throw when publishing (status → active) with a past scheduledPublishAt', async () => {
        mockStoredListing(ListingsStatusEnum.pending);
        mockJurisdictionWithAutopublish();
        mockListingUpdate(ListingsStatusEnum.active);
        jest
          .spyOn(service, 'getUserEmailInfo')
          .mockResolvedValueOnce({ emails: [] });
        jest
          .spyOn(service, 'sendListingPublishNotification')
          .mockResolvedValueOnce(undefined);

        await expect(
          service.update(baseDto(ListingsStatusEnum.active, pastDate), user),
        ).resolves.not.toThrow();
      });

      it('should not throw when unpublishing (active → pending) with a past scheduledPublishAt', async () => {
        mockStoredListing(ListingsStatusEnum.active);
        mockJurisdictionWithAutopublish();
        mockListingUpdate(ListingsStatusEnum.pending);

        await expect(
          service.update(baseDto(ListingsStatusEnum.pending, pastDate), user),
        ).resolves.not.toThrow();
      });

      it('should not throw when an active listing stays active with a past scheduledPublishAt', async () => {
        mockStoredListing(ListingsStatusEnum.active);
        mockJurisdictionWithAutopublish();
        mockListingUpdate(ListingsStatusEnum.active);
        jest
          .spyOn(service, 'sendListingPublishNotification')
          .mockResolvedValueOnce(undefined);

        await expect(
          service.update(baseDto(ListingsStatusEnum.active, pastDate), user),
        ).resolves.not.toThrow();
      });

      it('should not throw when updating a non-active listing with a future scheduledPublishAt', async () => {
        mockStoredListing(ListingsStatusEnum.pending);
        mockJurisdictionWithAutopublish();
        mockListingUpdate(ListingsStatusEnum.pending);

        await expect(
          service.update(baseDto(ListingsStatusEnum.pending, futureDate), user),
        ).resolves.not.toThrow();
      });

      it('should ignore scheduledApplicationOpenAt on update when enableAutoOpenDate is disabled', async () => {
        mockStoredListing(ListingsStatusEnum.pending);
        mockJurisdictionWithAutopublish();
        mockListingUpdate(ListingsStatusEnum.pending);

        await expect(
          service.update(
            {
              ...baseDto(ListingsStatusEnum.pending, futureDate),
              scheduledApplicationOpenAt: pastDate,
            },
            user,
          ),
        ).resolves.not.toThrow();
      });

      it('should normalize and validate scheduledApplicationOpenAt when enableAutoOpenDate is enabled without autopublish', async () => {
        jest
          .useFakeTimers()
          .setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
        prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
          id: 'jurisdiction-id',
          featureFlags: [
            { name: FeatureFlagEnum.enableAutoOpenDate, active: true },
          ],
          listingApprovalPermissions: [],
        });
        mockStoredListing(ListingsStatusEnum.pending);
        mockListingUpdate(ListingsStatusEnum.pending);

        const scheduledApplicationOpenAt = new Date('2026-05-15T14:30:00.000Z');

        await expect(
          service.update(
            {
              ...baseDto(ListingsStatusEnum.pending, futureDate),
              scheduledApplicationOpenAt,
            },
            user,
          ),
        ).resolves.not.toThrow();

        const updateMock = prisma.listings.update as jest.Mock;
        const updateCall = updateMock.mock.calls[0][0];
        expect(updateCall.data.scheduledApplicationOpenAt.toISOString()).toBe(
          '2026-05-15T16:00:00.000Z',
        );
        jest.useRealTimers();
      });
    });

    it('should call listingPublishNotificationViaGovDelivery when enableListingOpportunity flag is on', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        publicUrl: 'public.housing.gov',
        featureFlags: [
          { name: FeatureFlagEnum.enableListingOpportunity, active: true },
        ],
        listingApprovalPermissions: [],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.pending,
        jurisdictionId: 'jurisdiction-id',
        listingMultiselectQuestions: [],
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.active,
        listingMultiselectQuestions: [],
        units: [],
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'snapshot-id' });
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: 'listing-id',
          name: 'listing name',
          status: ListingsStatusEnum.active,
          listingMultiselectQuestions: [],
          units: [],
        },
      ]);
      jest
        .spyOn(service, 'getUserEmailInfo')
        .mockResolvedValueOnce({ emails: ['partner@email.com'] });
      jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValueOnce(undefined);

      await service.update(
        {
          id: 'listing-id',
          name: 'listing name',
          depositMin: '5',
          assets: [],
          jurisdictions: { id: 'jurisdiction-id' },
          status: ListingsStatusEnum.active,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(listingPublishNotificationViaGovDeliveryMock).toHaveBeenCalledWith(
        { id: 'jurisdiction-id' },
        expect.objectContaining({ id: 'listing-id' }),
        [],
        'standard',
      );
    });

    it('should not call listingPublishNotificationViaGovDelivery when sendListingOpportunityEmail is false', async () => {
      listingPublishNotificationViaGovDeliveryMock.mockClear();
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        publicUrl: 'public.housing.gov',
        featureFlags: [
          { name: FeatureFlagEnum.enableListingOpportunity, active: true },
        ],
        listingApprovalPermissions: [],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.pending,
        jurisdictionId: 'jurisdiction-id',
        listingMultiselectQuestions: [],
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.active,
        listingMultiselectQuestions: [],
        units: [],
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'snapshot-id' });
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: 'listing-id',
          name: 'listing name',
          status: ListingsStatusEnum.active,
          listingMultiselectQuestions: [],
          units: [],
        },
      ]);
      jest
        .spyOn(service, 'getUserEmailInfo')
        .mockResolvedValueOnce({ emails: ['partner@email.com'] });
      jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValueOnce(undefined);

      await service.update(
        {
          id: 'listing-id',
          name: 'listing name',
          depositMin: '5',
          assets: [],
          jurisdictions: { id: 'jurisdiction-id' },
          status: ListingsStatusEnum.active,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
          sendListingOpportunityEmail: false,
        } as ListingUpdate,
        user,
      );

      expect(
        listingPublishNotificationViaGovDeliveryMock,
      ).not.toHaveBeenCalled();
    });
  });

  describe('Test listingApprovalNotify endpoint', () => {
    it('listingApprovalNotify request approval email', async () => {
      jest
        .spyOn(service, 'getUserEmailInfo')
        .mockResolvedValueOnce({ emails: ['admin@email.com'] });
      await service.listingApprovalNotify({
        user,
        listingInfo: { id: 'id', name: 'name' },
        status: ListingsStatusEnum.pendingReview,
        approvingRoles: [UserRoleEnum.admin],
        jurisId: 'jurisId',
      });

      expect(service.getUserEmailInfo).toBeCalledWith(
        ['admin'],
        'id',
        'jurisId',
      );
      expect(requestApprovalMock).toBeCalledWith(
        { id: 'jurisId' },
        { id: 'id', name: 'name' },
        undefined,
        ['admin@email.com'],
        config.get('PARTNERS_PORTAL_URL'),
      );
    });

    it('listingApprovalNotify changes requested email', async () => {
      jest.spyOn(service, 'getUserEmailInfo').mockResolvedValueOnce({
        emails: ['jurisAdmin@email.com', 'partner@email.com'],
      });
      await service.listingApprovalNotify({
        user,
        listingInfo: { id: 'id', name: 'name' },
        status: ListingsStatusEnum.changesRequested,
        approvingRoles: [UserRoleEnum.admin],
        jurisId: 'jurisId',
      });

      expect(service.getUserEmailInfo).toBeCalledWith(
        ['partner', 'jurisdictionAdmin', 'limitedJurisdictionAdmin'],
        'id',
        'jurisId',
      );
      expect(changesRequestedMock).toBeCalledWith(
        user,
        { id: 'id', name: 'name', juris: 'jurisId' },
        ['jurisAdmin@email.com', 'partner@email.com'],
        config.get('PARTNERS_PORTAL_URL'),
      );
    });

    it('listingApprovalNotify listing approved email', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: randomUUID(),
        publicUrl: 'public.housing.gov',
      });
      jest.spyOn(service, 'getUserEmailInfo').mockResolvedValueOnce({
        emails: [
          'jurisAdmin@email.com',
          'jurisLimitedAdmin@email.com',
          'partner@email.com',
          'supportAdmin@email.com',
          'admin@example.com',
        ],
      });
      await service.listingApprovalNotify({
        user,
        listingInfo: { id: 'id', name: 'name' },
        status: ListingsStatusEnum.active,
        previousStatus: ListingsStatusEnum.pendingReview,
        approvingRoles: [UserRoleEnum.admin],
        jurisId: 'jurisId',
      });

      expect(service.getUserEmailInfo).toBeCalledWith(
        [
          UserRoleEnum.partner,
          UserRoleEnum.admin,
          UserRoleEnum.jurisdictionAdmin,
          UserRoleEnum.limitedJurisdictionAdmin,
          UserRoleEnum.supportAdmin,
        ],
        'id',
        'jurisId',
      );
      expect(listingApprovedMock).toBeCalledWith(
        expect.objectContaining({ id: 'jurisId' }),
        { id: 'id', name: 'name' },
        [
          'jurisAdmin@email.com',
          'jurisLimitedAdmin@email.com',
          'partner@email.com',
          'supportAdmin@email.com',
          'admin@example.com',
        ],
        'public.housing.gov',
      );
    });

    it('listingApprovalNotify listing scheduled email', async () => {
      const scheduledPublishAt = new Date('2026-07-15T00:00:00.000Z');
      jest.spyOn(service, 'getUserEmailInfo').mockResolvedValueOnce({
        emails: ['partner@email.com', 'admin@example.com'],
      });
      await service.listingApprovalNotify({
        user,
        listingInfo: { id: 'id', name: 'name' },
        status: ListingsStatusEnum.scheduled,
        previousStatus: ListingsStatusEnum.pendingReview,
        approvingRoles: [UserRoleEnum.admin],
        jurisId: 'jurisId',
        scheduledPublishAt,
      });

      expect(service.getUserEmailInfo).toBeCalledWith(
        [
          UserRoleEnum.partner,
          UserRoleEnum.admin,
          UserRoleEnum.jurisdictionAdmin,
          UserRoleEnum.limitedJurisdictionAdmin,
          UserRoleEnum.supportAdmin,
        ],
        'id',
        'jurisId',
      );
      expect(listingScheduledMock).toBeCalledWith(
        { id: 'jurisId' },
        { id: 'id', name: 'name' },
        ['partner@email.com', 'admin@example.com'],
        scheduledPublishAt,
      );
    });

    it('listingApprovalNotify scheduled listing from non-pendingReview not requiring email', async () => {
      await service.listingApprovalNotify({
        user,
        listingInfo: { id: 'id', name: 'name' },
        status: ListingsStatusEnum.scheduled,
        previousStatus: ListingsStatusEnum.changesRequested,
        approvingRoles: [UserRoleEnum.admin],
        jurisId: 'jurisId',
        scheduledPublishAt: new Date('2026-07-15T00:00:00.000Z'),
      });

      expect(listingScheduledMock).toBeCalledTimes(0);
    });

    it('listingApprovalNotify active listing not requiring email', async () => {
      await service.listingApprovalNotify({
        user,
        listingInfo: { id: 'id', name: 'name' },
        status: ListingsStatusEnum.active,
        previousStatus: ListingsStatusEnum.active,
        approvingRoles: [UserRoleEnum.admin],
        jurisId: 'jurisId',
      });

      expect(listingApprovedMock).toBeCalledTimes(0);
    });

    it('should send listingPublished when publishing from draft with no approval permissions', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        publicUrl: 'public.housing.gov',
        featureFlags: [],
        listingApprovalPermissions: [],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.pending,
        jurisdictionId: 'jurisdiction-id',
        listingMultiselectQuestions: [],
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.active,
        listingMultiselectQuestions: [],
        units: [],
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'snapshot-id' });
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: 'listing-id',
          name: 'listing name',
          status: ListingsStatusEnum.active,
          listingMultiselectQuestions: [],
          units: [],
        },
      ]);
      jest
        .spyOn(service, 'getUserEmailInfo')
        .mockResolvedValueOnce({ emails: ['partner@email.com'] });
      jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValueOnce(undefined);

      await service.update(
        {
          id: 'listing-id',
          name: 'listing name',
          depositMin: '5',
          jurisdictions: { id: 'jurisdiction-id' },
          status: ListingsStatusEnum.active,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(listingPublishedMock).toHaveBeenCalledWith(
        { id: 'jurisdiction-id' },
        { id: 'listing-id', name: 'listing name' },
        ['partner@email.com'],
        'public.housing.gov',
      );
      expect(service.sendListingPublishNotification).toHaveBeenCalled();
    });

    it('should send no emails and stamp publishedAt when publishing straight to closed with no approval permissions', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        publicUrl: 'public.housing.gov',
        featureFlags: [
          {
            name: FeatureFlagEnum.enableListingOpportunity,
            active: true,
          },
        ],
        listingApprovalPermissions: [],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.pending,
        jurisdictionId: 'jurisdiction-id',
        listingMultiselectQuestions: [],
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.closed,
        listingMultiselectQuestions: [],
        units: [],
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'snapshot-id' });
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: 'listing-id',
          name: 'listing name',
          status: ListingsStatusEnum.closed,
          listingMultiselectQuestions: [],
          units: [],
        },
      ]);
      jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValueOnce(undefined);

      await service.update(
        {
          id: 'listing-id',
          name: 'listing name',
          depositMin: '5',
          jurisdictions: { id: 'jurisdiction-id' },
          status: ListingsStatusEnum.closed,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(listingPublishedMock).not.toHaveBeenCalled();
      expect(service.sendListingPublishNotification).not.toHaveBeenCalled();
      expect(
        listingPublishNotificationViaGovDeliveryMock,
      ).not.toHaveBeenCalled();
      expect(afsMock.processDuplicates).not.toHaveBeenCalled();

      const updateCall = (prisma.listings.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data.publishedAt).toBeInstanceOf(Date);
      expect(updateCall.data.closedAt).toBeInstanceOf(Date);
    });

    it('should send no emails and stamp publishedAt when saving a scheduled listing straight to closed', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        publicUrl: 'public.housing.gov',
        featureFlags: [
          {
            name: FeatureFlagEnum.enableListingOpportunity,
            active: true,
          },
        ],
        listingApprovalPermissions: [],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.scheduled,
        jurisdictionId: 'jurisdiction-id',
        listingMultiselectQuestions: [],
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.closed,
        listingMultiselectQuestions: [],
        units: [],
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'snapshot-id' });
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: 'listing-id',
          name: 'listing name',
          status: ListingsStatusEnum.closed,
          listingMultiselectQuestions: [],
          units: [],
        },
      ]);
      jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValueOnce(undefined);

      await service.update(
        {
          id: 'listing-id',
          name: 'listing name',
          depositMin: '5',
          jurisdictions: { id: 'jurisdiction-id' },
          status: ListingsStatusEnum.closed,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(listingPublishedMock).not.toHaveBeenCalled();
      expect(service.sendListingPublishNotification).not.toHaveBeenCalled();
      expect(
        listingPublishNotificationViaGovDeliveryMock,
      ).not.toHaveBeenCalled();
      expect(afsMock.processDuplicates).not.toHaveBeenCalled();

      const updateCall = (prisma.listings.update as jest.Mock).mock.calls[0][0];
      expect(updateCall.data.publishedAt).toBeInstanceOf(Date);
      expect(updateCall.data.closedAt).toBeInstanceOf(Date);
    });

    it('should send no approval emails when approving straight to closed', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        publicUrl: 'public.housing.gov',
        featureFlags: [],
        listingApprovalPermissions: [UserRoleEnum.admin],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.pendingReview,
        jurisdictionId: 'jurisdiction-id',
        listingMultiselectQuestions: [],
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'listing-id',
        name: 'listing name',
        status: ListingsStatusEnum.closed,
        listingMultiselectQuestions: [],
        units: [],
      });
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'snapshot-id' });
      prisma.$transaction = jest.fn().mockResolvedValue([
        {
          id: 'listing-id',
          name: 'listing name',
          status: ListingsStatusEnum.closed,
          listingMultiselectQuestions: [],
          units: [],
        },
      ]);
      jest.spyOn(service, 'getUserEmailInfo');
      jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValueOnce(undefined);

      await service.update(
        {
          id: 'listing-id',
          name: 'listing name',
          depositMin: '5',
          jurisdictions: { id: 'jurisdiction-id' },
          status: ListingsStatusEnum.closed,
          displayWaitlistSize: false,
          unitsSummary: null,
          listingEvents: [],
          lastUpdatedByUser: user,
        } as ListingUpdate,
        user,
      );

      expect(service.getUserEmailInfo).not.toHaveBeenCalled();
      expect(listingApprovedMock).not.toHaveBeenCalled();
      expect(listingScheduledMock).not.toHaveBeenCalled();
      expect(requestApprovalMock).not.toHaveBeenCalled();
      expect(changesRequestedMock).not.toHaveBeenCalled();
      expect(listingPublishedMock).not.toHaveBeenCalled();
      expect(service.sendListingPublishNotification).not.toHaveBeenCalled();
    });
  });

  describe('Test cachePurge endpoint', () => {
    it('should purge single listing', async () => {
      const id = randomUUID();
      process.env.PROXY_URL = 'https://www.google.com';
      await service.cachePurge(
        ListingsStatusEnum.pending,
        ListingsStatusEnum.pending,
        id,
      );
      expect(httpServiceMock.request).toHaveBeenCalledWith({
        baseURL: 'https://www.google.com',
        method: 'PURGE',
        url: `/listings/${id}*`,
      });

      process.env.PROXY_URL = undefined;
    });

    it('should purge all listings', async () => {
      const id = randomUUID();
      process.env.PROXY_URL = 'https://www.google.com';
      await service.cachePurge(
        ListingsStatusEnum.active,
        ListingsStatusEnum.pending,
        id,
      );
      expect(httpServiceMock.request).toHaveBeenCalledWith({
        baseURL: 'https://www.google.com',
        method: 'PURGE',
        url: `/listings?*`,
      });

      process.env.PROXY_URL = undefined;
    });
  });

  describe('Test closeListings endpoint', () => {
    it('should call the purge and retireMultiselectQuestions if listings needed to get processed', async () => {
      prisma.listings.findMany = jest.fn().mockResolvedValue([
        {
          id: 'example id1',
        },
        {
          id: 'example id2',
        },
      ]);
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id1',
      });
      prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 2 });
      prisma.activityLog.createMany = jest.fn().mockResolvedValue({ count: 2 });
      prisma.cronJob.findFirst = jest
        .fn()
        .mockResolvedValue({ id: randomUUID() });
      prisma.cronJob.update = jest.fn().mockResolvedValue(true);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'example snapshot id' });

      process.env.PROXY_URL = 'https://www.google.com';
      await service.closeListings();
      expect(httpServiceMock.request).toHaveBeenCalledWith({
        baseURL: 'https://www.google.com',
        method: 'PURGE',
        url: `/listings?*`,
      });
      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
        },
        where: {
          status: ListingsStatusEnum.active,
          AND: [
            {
              applicationDueDate: {
                not: null,
              },
            },
            {
              applicationDueDate: {
                lte: expect.anything(),
              },
            },
            { externalListingId: { equals: null } },
          ],
        },
      });
      expect(prisma.listings.updateMany).toHaveBeenCalledWith({
        data: {
          status: ListingsStatusEnum.closed,
          closedAt: expect.anything(),
        },
        where: {
          id: { in: ['example id1', 'example id2'] },
        },
      });
      expect(prisma.activityLog.createMany).toHaveBeenCalledWith({
        data: [
          {
            module: 'listing',
            recordId: 'example id1',
            action: 'update',
            metadata: { status: ListingsStatusEnum.closed },
          },
          {
            module: 'listing',
            recordId: 'example id2',
            action: 'update',
            metadata: { status: ListingsStatusEnum.closed },
          },
        ],
      });
      expect(prisma.cronJob.findFirst).toHaveBeenCalled();
      expect(prisma.cronJob.update).toHaveBeenCalled();
      process.env.PROXY_URL = undefined;
      expect(
        multiselectQuestionServiceMock.retireMultiselectQuestions,
      ).toHaveBeenCalled();
      expect(prisma.listingSnapshot.create).toHaveBeenCalledTimes(2);
    });

    it('should not call the purge if no listings needed to get processed', async () => {
      prisma.listings.findMany = jest.fn().mockResolvedValue([]);
      prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 0 });
      prisma.cronJob.findFirst = jest
        .fn()
        .mockResolvedValue({ id: randomUUID() });
      prisma.cronJob.update = jest.fn().mockResolvedValue(true);

      process.env.PROXY_URL = 'https://www.google.com';
      await service.closeListings();
      expect(httpServiceMock.request).not.toHaveBeenCalled();
      expect(prisma.listings.updateMany).toHaveBeenCalledWith({
        data: {
          status: ListingsStatusEnum.closed,
          closedAt: expect.anything(),
        },
        where: {
          id: { in: [] },
        },
      });
      expect(prisma.cronJob.findFirst).toHaveBeenCalled();
      expect(prisma.cronJob.update).toHaveBeenCalled();
      process.env.PROXY_URL = undefined;
    });

    it('should set expire_after on applications if APPLICATION_DAYS_TILL_EXPIRY', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2025-11-21T12:25:00.000Z'));
      prisma.listings.findMany = jest.fn().mockResolvedValue([
        {
          id: 'example id1',
        },
        {
          id: 'example id2',
        },
      ]);
      prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 2 });
      prisma.listings.findUnique = jest
        .fn()
        .mockResolvedValue({ id: 'example id1' });
      prisma.activityLog.createMany = jest.fn().mockResolvedValue({ count: 2 });
      prisma.cronJob.findFirst = jest
        .fn()
        .mockResolvedValue({ id: randomUUID() });
      prisma.cronJob.update = jest.fn().mockResolvedValue(true);
      prisma.applications.updateMany = jest
        .fn()
        .mockResolvedValue({ count: 2 });
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'example snapshot id' });

      process.env.APPLICATION_DAYS_TILL_EXPIRY = '90';
      await service.closeListings();

      expect(prisma.applications.updateMany).toBeCalledTimes(2);
      expect(prisma.applications.updateMany).toBeCalledWith({
        data: {
          expireAfter: new Date('2026-02-19T12:25:00.000Z'),
        },
        where: {
          listingId: 'example id1',
        },
      });
      expect(prisma.applications.updateMany).toBeCalledWith({
        data: {
          expireAfter: new Date('2026-02-19T12:25:00.000Z'),
        },
        where: {
          listingId: 'example id2',
        },
      });
      expect(prisma.listingSnapshot.create).toHaveBeenCalledTimes(2);
      process.env.APPLICATION_DAYS_TILL_EXPIRY = null;
    });
  });

  describe('Test publishScheduledListings', () => {
    it('should publish due scheduled listings, write snapshots, activity logs and purge cache', async () => {
      prisma.listings.findMany = jest.fn().mockResolvedValue([
        {
          id: 'scheduled-id-1',
          name: 'name 1',
          jurisdictionId: 'jurisId',
          scheduledApplicationOpenAt: null,
          jurisdictions: { publicUrl: 'public.housing.gov' },
        },
        {
          id: 'scheduled-id-2',
          name: 'name 2',
          jurisdictionId: 'jurisId',
          scheduledApplicationOpenAt: null,
          jurisdictions: { publicUrl: 'public.housing.gov' },
        },
      ]);
      jest
        .spyOn(service, 'findOne')
        .mockResolvedValue({ id: 'scheduled-id-1' } as any);
      prisma.listings.findUnique = jest
        .fn()
        .mockResolvedValue({ id: 'scheduled-id-1' });
      prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 2 });
      prisma.activityLog.createMany = jest.fn().mockResolvedValue({ count: 2 });
      prisma.cronJob.findFirst = jest
        .fn()
        .mockResolvedValue({ id: randomUUID() });
      prisma.cronJob.update = jest.fn().mockResolvedValue(true);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'snapshot-id' });
      jest
        .spyOn(service, 'getUserEmailInfo')
        .mockResolvedValue({ emails: ['partner@email.com'] });

      process.env.PROXY_URL = 'https://www.google.com';
      await service.publishScheduledListingsCronJob();

      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          name: true,
          jurisdictionId: true,
          scheduledApplicationOpenAt: true,
          jurisdictions: {
            select: {
              publicUrl: true,
            },
          },
        },
        where: {
          status: ListingsStatusEnum.scheduled,
          AND: [
            { scheduledPublishAt: { not: null } },
            { scheduledPublishAt: { lte: expect.any(Date) } },
            { externalListingId: { equals: null } },
          ],
        },
      });
      expect(prisma.listings.updateMany).toHaveBeenCalledWith({
        data: {
          status: ListingsStatusEnum.active,
          publishedAt: expect.any(Date),
        },
        where: { id: { in: ['scheduled-id-1', 'scheduled-id-2'] } },
      });
      expect(prisma.activityLog.createMany).toHaveBeenCalledWith({
        data: [
          {
            module: 'listing',
            recordId: 'scheduled-id-1',
            action: 'update',
            metadata: { status: ListingsStatusEnum.active },
          },
          {
            module: 'listing',
            recordId: 'scheduled-id-2',
            action: 'update',
            metadata: { status: ListingsStatusEnum.active },
          },
        ],
      });
      expect(prisma.listingSnapshot.create).toHaveBeenCalledTimes(2);
      expect(httpServiceMock.request).toHaveBeenCalledWith({
        baseURL: 'https://www.google.com',
        method: 'PURGE',
        url: `/listings?*`,
      });
      expect(prisma.cronJob.findFirst).toHaveBeenCalled();
      expect(prisma.cronJob.findFirst).toHaveBeenCalledWith({
        where: {
          name: 'LISTING_SCHEDULED_PUBLISH_CRON_JOB',
        },
      });
      expect(prisma.cronJob.update).toHaveBeenCalled();
      expect(listingPublishedMock).toHaveBeenCalledTimes(2);
      expect(listingPublishedMock).toHaveBeenCalledWith(
        { id: 'jurisId' },
        { id: 'scheduled-id-1', name: 'name 1' },
        ['partner@email.com'],
        'public.housing.gov',
      );
      process.env.PROXY_URL = undefined;
    });

    it('should send comingSoon subscriber notification when scheduledApplicationOpenAt is in the future', async () => {
      const futureOpenAt = dayjs().add(7, 'days').toDate();
      prisma.listings.findMany = jest.fn().mockResolvedValue([
        {
          id: 'scheduled-id-1',
          name: 'name 1',
          jurisdictionId: 'jurisId',
          scheduledApplicationOpenAt: futureOpenAt,
          jurisdictions: { publicUrl: 'public.housing.gov' },
        },
      ]);
      prisma.listings.findUnique = jest
        .fn()
        .mockResolvedValue({ id: 'scheduled-id-1' });
      prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 1 });
      prisma.activityLog.createMany = jest.fn().mockResolvedValue({ count: 1 });
      prisma.cronJob.findFirst = jest
        .fn()
        .mockResolvedValue({ id: randomUUID() });
      prisma.cronJob.update = jest.fn().mockResolvedValue(true);
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'snapshot-id' });
      jest
        .spyOn(service, 'getUserEmailInfo')
        .mockResolvedValue({ emails: ['partner@email.com'] });
      const fullListing = { id: 'scheduled-id-1', name: 'name 1' };
      jest.spyOn(service, 'findOne').mockResolvedValue(fullListing as any);
      const sendNotifSpy = jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValue(undefined);

      await service.publishScheduledListingsCronJob();

      expect(service.findOne).toHaveBeenCalledWith('scheduled-id-1');
      expect(sendNotifSpy).toHaveBeenCalledWith(fullListing, 'comingSoon');
    });

    it('should not purge cache or write activity logs when no listings are due', async () => {
      prisma.listings.findMany = jest.fn().mockResolvedValue([]);
      prisma.listings.updateMany = jest.fn().mockResolvedValue({ count: 0 });
      prisma.activityLog.createMany = jest.fn().mockResolvedValue({ count: 0 });
      prisma.cronJob.findFirst = jest
        .fn()
        .mockResolvedValue({ id: randomUUID() });
      prisma.cronJob.update = jest.fn().mockResolvedValue(true);

      process.env.PROXY_URL = 'https://www.google.com';
      const result = await service.publishScheduledListingsCronJob();

      expect(result).toEqual({ success: true });
      expect(prisma.listings.updateMany).not.toHaveBeenCalled();
      expect(httpServiceMock.request).not.toHaveBeenCalled();
      expect(prisma.activityLog.createMany).not.toHaveBeenCalled();
      process.env.PROXY_URL = undefined;
    });
  });

  describe('Test sendApplicationOpenNotificationsCronJob', () => {
    it('should send the standard notification for listings whose open date was reached', async () => {
      const lastRunDate = new Date(2026, 5, 10, 9);
      prisma.cronJob.findFirst = jest
        .fn()
        .mockResolvedValue({ id: randomUUID(), lastRunDate });
      prisma.cronJob.update = jest.fn().mockResolvedValue(true);
      prisma.listings.findMany = jest.fn().mockResolvedValue([
        {
          id: 'open-id-1',
        },
      ]);
      prisma.listings.update = jest.fn();
      prisma.listings.updateMany = jest.fn();
      const mockedListing = { id: 'open-id-1' } as unknown as Listing;
      const findOneSpy = jest
        .spyOn(service, 'findOne')
        .mockResolvedValue(mockedListing);
      const sendNotificationSpy = jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValue(undefined);

      const result = await service.sendApplicationOpenNotificationsCronJob();

      expect(result).toEqual({ success: true });
      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        select: { id: true },
        where: {
          status: ListingsStatusEnum.active,
          AND: [
            { scheduledApplicationOpenAt: { not: null } },
            { scheduledApplicationOpenAt: { gt: lastRunDate } },
            { scheduledApplicationOpenAt: { lte: expect.any(Date) } },
            {
              OR: [
                { publishedAt: null },
                {
                  publishedAt: {
                    lt: prisma.listings.fields.scheduledApplicationOpenAt,
                  },
                },
              ],
            },
          ],
        },
      });
      expect(findOneSpy).toHaveBeenCalledWith('open-id-1');
      expect(sendNotificationSpy).toHaveBeenCalledWith(
        mockedListing,
        'standard',
      );
      expect(prisma.listings.update).not.toHaveBeenCalled();
      expect(prisma.listings.updateMany).not.toHaveBeenCalled();
      expect(prisma.cronJob.findFirst).toHaveBeenCalledWith({
        where: {
          name: 'LISTING_OPEN_DATE_NOTIFICATION_CRON_JOB',
        },
      });
      expect(prisma.cronJob.update).toHaveBeenCalled();

      findOneSpy.mockRestore();
      sendNotificationSpy.mockRestore();
    });

    it('should skip listings published after their open date', async () => {
      prisma.cronJob.findFirst = jest
        .fn()
        .mockResolvedValue({ id: randomUUID(), lastRunDate: new Date() });
      prisma.cronJob.update = jest.fn().mockResolvedValue(true);
      prisma.listings.findMany = jest.fn().mockResolvedValue([]);
      const sendNotificationSpy = jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValue(undefined);

      const result = await service.sendApplicationOpenNotificationsCronJob();

      expect(result).toEqual({ success: true });
      expect(sendNotificationSpy).not.toHaveBeenCalled();

      sendNotificationSpy.mockRestore();
    });

    it('should query with a fallback window on the first run', async () => {
      prisma.cronJob.findFirst = jest.fn().mockResolvedValue(null);
      prisma.cronJob.create = jest.fn().mockResolvedValue(true);
      prisma.listings.findMany = jest.fn().mockResolvedValue([]);
      const sendNotificationSpy = jest
        .spyOn(service, 'sendListingPublishNotification')
        .mockResolvedValue(undefined);

      const result = await service.sendApplicationOpenNotificationsCronJob();

      expect(result).toEqual({ success: true });
      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        select: { id: true },
        where: {
          status: ListingsStatusEnum.active,
          AND: [
            { scheduledApplicationOpenAt: { not: null } },
            { scheduledApplicationOpenAt: { gt: expect.any(Date) } },
            { scheduledApplicationOpenAt: { lte: expect.any(Date) } },
            {
              OR: [
                { publishedAt: null },
                {
                  publishedAt: {
                    lt: prisma.listings.fields.scheduledApplicationOpenAt,
                  },
                },
              ],
            },
          ],
        },
      });
      expect(prisma.cronJob.create).toHaveBeenCalled();
      expect(sendNotificationSpy).not.toHaveBeenCalled();

      sendNotificationSpy.mockRestore();
    });
  });

  describe('Test sendListingPublishNotification', () => {
    const publishedListing = {
      id: 'listing-id',
      name: 'Test Listing',
      units: [],
      jurisdictions: { id: 'juris-id' },
    } as unknown as Listing;

    beforeEach(() => {
      prisma.userAccounts.findMany = jest
        .fn()
        .mockResolvedValue([
          { email: 'user@example.com', language: LanguagesEnum.en },
        ]);
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'juris-id',
        publicUrl: 'https://localhost',
        featureFlags: [
          {
            name: FeatureFlagEnum.enableCustomListingNotifications,
            active: true,
          },
        ],
      });
    });

    it('should forward the standard variant by default', async () => {
      await service.sendListingPublishNotification(publishedListing);

      expect(listingPublishNotificationMock).toHaveBeenCalledWith(
        { id: 'juris-id' },
        publishedListing,
        [],
        expect.objectContaining({ en: ['user@example.com'] }),
        'standard',
      );
    });

    it('should forward the comingSoon variant', async () => {
      await service.sendListingPublishNotification(
        publishedListing,
        'comingSoon',
      );

      expect(listingPublishNotificationMock).toHaveBeenCalledWith(
        { id: 'juris-id' },
        publishedListing,
        [],
        expect.objectContaining({ en: ['user@example.com'] }),
        'comingSoon',
      );
    });

    it('should skip sending when the feature flag is off for the jurisdiction', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'juris-id',
        publicUrl: 'https://localhost',
        featureFlags: [],
      });

      await service.sendListingPublishNotification(publishedListing);

      expect(listingPublishNotificationMock).not.toHaveBeenCalled();
    });
  });

  describe('Test updateListingEvents endpoint', () => {
    it('should clear asset from listing events if they are present', async () => {
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([
        {
          id: 'random asset id',
          fileId: 'random file id',
        },
      ]);
      prisma.listingEvents.update = jest
        .fn()
        .mockResolvedValue({ success: true });
      prisma.assets.deleteMany = jest.fn().mockResolvedValue({ success: true });

      await service.updateListingEvents('random id');

      expect(prisma.listingEvents.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          fileId: true,
        },
        where: {
          listingId: 'random id',
        },
      });
      expect(prisma.listingEvents.update).toHaveBeenCalledWith({
        data: {
          assets: {
            disconnect: true,
          },
        },
        where: {
          id: 'random asset id',
        },
      });
      expect(prisma.assets.deleteMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: ['random file id'],
          },
        },
      });
    });

    it('should clear multiple assets from listing events if they are present', async () => {
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([
        {
          id: 'random asset id 1',
          fileId: 'random file id 1',
        },
        {
          id: 'random asset id 2',
        },
      ]);
      prisma.listingEvents.update = jest
        .fn()
        .mockResolvedValue({ success: true });
      prisma.assets.deleteMany = jest.fn().mockResolvedValue({ success: true });

      await service.updateListingEvents('random id');

      expect(prisma.listingEvents.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          fileId: true,
        },
        where: {
          listingId: 'random id',
        },
      });
      expect(prisma.listingEvents.update).toHaveBeenCalledWith({
        data: {
          assets: {
            disconnect: true,
          },
        },
        where: {
          id: 'random asset id 1',
        },
      });
      expect(prisma.listingEvents.update).toHaveBeenCalledWith({
        data: {
          assets: {
            disconnect: true,
          },
        },
        where: {
          id: 'random asset id 2',
        },
      });
      expect(prisma.assets.deleteMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: ['random file id 1'],
          },
        },
      });
    });

    it('should do nothing if no listing events present', async () => {
      prisma.listingEvents.findMany = jest.fn().mockResolvedValue([]);
      prisma.listingEvents.update = jest
        .fn()
        .mockResolvedValue({ success: true });
      prisma.assets.deleteMany = jest.fn().mockResolvedValue({ success: true });

      await service.updateListingEvents('random id');

      expect(prisma.listingEvents.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          fileId: true,
        },
        where: {
          listingId: 'random id',
        },
      });
      expect(prisma.listingEvents.update).not.toHaveBeenCalled();
      expect(prisma.assets.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('Test mapMarkers endpoint', () => {
    it('should not add a status filter when none is requested', async () => {
      prisma.listings.findMany = jest.fn().mockResolvedValue([
        {
          id: 'random id',
          listingsBuildingAddress: exampleAddress,
        },
      ]);

      await service.mapMarkers({});

      expect(prisma.listings.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          listingsBuildingAddress: {
            select: {
              latitude: true,
              longitude: true,
            },
          },
        },
        where: {
          AND: [
            {
              externalListingId: {
                equals: null,
              },
            },
          ],
          buildingAddressId: {
            not: null,
          },
          listingsBuildingAddress: {
            latitude: {
              not: null,
            },
            longitude: {
              not: null,
            },
          },
        },
      });
    });

    describe('status filtering', () => {
      const getWhereAnd = () =>
        (prisma.listings.findMany as jest.Mock).mock.calls[0][0].where.AND;

      const getStatusClauses = () =>
        getWhereAnd().filter((clause) =>
          clause.OR?.some((condition) => condition.status !== undefined),
        );

      beforeEach(() => {
        prisma.listings.findMany = jest.fn().mockResolvedValue([
          {
            id: 'random id',
            listingsBuildingAddress: exampleAddress,
          },
        ]);
      });

      it('should find closed listings when the closed status is requested', async () => {
        await service.mapMarkers({
          filter: [
            {
              $comparison: Compare['='],
              status: ListingsStatusEnum.closed,
            },
          ],
        });

        expect(getStatusClauses()).toEqual([
          { OR: [{ status: { equals: ListingsStatusEnum.closed } }] },
        ]);
      });

      it('should find active listings when the active status is requested', async () => {
        await service.mapMarkers({
          filter: [
            {
              $comparison: Compare['='],
              status: ListingsStatusEnum.active,
            },
          ],
        });

        expect(getStatusClauses()).toEqual([
          { OR: [{ status: { equals: ListingsStatusEnum.active } }] },
        ]);
      });

      it('should keep non status filters alongside the closed status', async () => {
        await service.mapMarkers({
          filter: [
            {
              $comparison: Compare['='],
              status: ListingsStatusEnum.closed,
            },
            {
              $comparison: Compare.IN,
              jurisdiction: 'jurisdiction id',
            },
          ],
        });

        expect(getStatusClauses()).toEqual([
          { OR: [{ status: { equals: ListingsStatusEnum.closed } }] },
        ]);
        expect(getWhereAnd()).toContainEqual({
          OR: [{ jurisdictionId: { in: ['jurisdiction id'] } }],
        });
      });
    });
  });

  describe('Test validateMultiselectQuestions helper', () => {
    it('should pass with visible/active multiselectQuestions and no previous multiselectQuestions', async () => {
      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([
        {
          status: MultiselectQuestionsStatusEnum.active,
        },
        {
          status: MultiselectQuestionsStatusEnum.visible,
        },
      ]);

      const multiselectQuestionIds = [randomUUID(), randomUUID()];

      await service.validateMultiselectQuestions(multiselectQuestionIds);

      expect(prisma.multiselectQuestions.findMany).toHaveBeenCalledWith({
        select: { id: true, name: true, status: true },
        where: { id: { in: multiselectQuestionIds } },
      });
    });

    it('should pass with a toRetire multiselectQuestion that was previously attached', async () => {
      const id = randomUUID();
      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([
        {
          id: id,
          name: 'toRetire MSQ',
          status: MultiselectQuestionsStatusEnum.toRetire,
        },
      ]);

      const multiselectQuestionIds = [id];

      await service.validateMultiselectQuestions(
        multiselectQuestionIds,
        multiselectQuestionIds,
      );

      expect(prisma.multiselectQuestions.findMany).toHaveBeenCalledWith({
        select: { id: true, name: true, status: true },
        where: { id: { in: multiselectQuestionIds } },
      });
    });

    it('should error with a toRetire multiselectQuestion that was not previously attached', async () => {
      const id = randomUUID();
      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([
        {
          id: id,
          name: 'toRetire MSQ',
          status: MultiselectQuestionsStatusEnum.toRetire,
        },
      ]);

      const multiselectQuestionIds = [id];

      await expect(
        async () =>
          await service.validateMultiselectQuestions(multiselectQuestionIds, [
            randomUUID(),
          ]),
      ).rejects.toThrowError(
        `The following multiselectQuestions provided are not in a valid state to be associated to this listing: toRetire MSQ`,
      );

      expect(prisma.multiselectQuestions.findMany).toHaveBeenCalledWith({
        select: { id: true, name: true, status: true },
        where: { id: { in: multiselectQuestionIds } },
      });
    });

    it('should pass with a retired multiselectQuestion that was previously attached', async () => {
      const id = randomUUID();
      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([
        {
          id: id,
          name: 'retired MSQ',
          status: MultiselectQuestionsStatusEnum.retired,
        },
      ]);

      const multiselectQuestionIds = [id];

      await service.validateMultiselectQuestions(
        multiselectQuestionIds,
        multiselectQuestionIds,
      );

      expect(prisma.multiselectQuestions.findMany).toHaveBeenCalledWith({
        select: { id: true, name: true, status: true },
        where: { id: { in: multiselectQuestionIds } },
      });
    });

    it('should error with a retired multiselectQuestion that was not previously attached', async () => {
      const id = randomUUID();
      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([
        {
          id: id,
          name: 'retired MSQ',
          status: MultiselectQuestionsStatusEnum.retired,
        },
      ]);

      const multiselectQuestionIds = [id];

      await expect(
        async () =>
          await service.validateMultiselectQuestions(multiselectQuestionIds, [
            randomUUID(),
          ]),
      ).rejects.toThrowError(
        `The following multiselectQuestions provided are not in a valid state to be associated to this listing: retired MSQ`,
      );

      expect(prisma.multiselectQuestions.findMany).toHaveBeenCalledWith({
        select: { id: true, name: true, status: true },
        where: { id: { in: multiselectQuestionIds } },
      });
    });

    it('should error with draft/toRetire/retired multiselectQuestions and no previous multiselectQuestions', async () => {
      prisma.multiselectQuestions.findMany = jest.fn().mockResolvedValue([
        {
          name: 'active MSQ',
          status: MultiselectQuestionsStatusEnum.active,
        },
        {
          name: 'draft MSQ',
          status: MultiselectQuestionsStatusEnum.draft,
        },
        {
          name: 'retired MSQ',
          status: MultiselectQuestionsStatusEnum.retired,
        },
        {
          name: 'toRetire MSQ',
          status: MultiselectQuestionsStatusEnum.toRetire,
        },
        {
          name: 'visible MSQ',
          status: MultiselectQuestionsStatusEnum.visible,
        },
      ]);

      const multiselectQuestionIds = [
        randomUUID(),
        randomUUID(),
        randomUUID(),
        randomUUID(),
        randomUUID(),
      ];

      await expect(
        async () =>
          await service.validateMultiselectQuestions(multiselectQuestionIds),
      ).rejects.toThrowError(
        `The following multiselectQuestions provided are not in a valid state to be associated to this listing: draft MSQ, retired MSQ, toRetire MSQ`,
      );

      expect(prisma.multiselectQuestions.findMany).toHaveBeenCalledWith({
        select: { id: true, name: true, status: true },
        where: { id: { in: multiselectQuestionIds } },
      });
    });
  });

  describe('Test normalizeScheduledPublishAt helper', () => {
    const originalTimezone = process.env.TIME_ZONE;

    afterEach(() => {
      process.env.TIME_ZONE = originalTimezone;
    });

    it('should convert UTC midnight to midnight in the app timezone (UTC-7, LA summer)', () => {
      process.env.TIME_ZONE = 'America/Los_Angeles';
      const utcMidnight = new Date('2026-05-15T00:00:00.000Z');
      const normalized = service.normalizeScheduledPublishAt(utcMidnight);
      expect(normalized.toISOString()).toBe('2026-05-15T07:00:00.000Z');
    });

    it('should convert UTC midnight to midnight in the app timezone (UTC-8, LA winter)', () => {
      process.env.TIME_ZONE = 'America/Los_Angeles';
      const utcMidnight = new Date('2026-01-15T00:00:00.000Z');
      const normalized = service.normalizeScheduledPublishAt(utcMidnight);
      expect(normalized.toISOString()).toBe('2026-01-15T08:00:00.000Z');
    });

    it('should preserve the user-selected wall-clock date regardless of input time', () => {
      process.env.TIME_ZONE = 'America/Los_Angeles';
      const nonMidnight = new Date('2026-05-15T14:30:00.000Z');
      const normalized = service.normalizeScheduledPublishAt(nonMidnight);
      expect(normalized.toISOString()).toBe('2026-05-15T07:00:00.000Z');
    });
  });

  describe('Test normalizeScheduledApplicationOpenAt helper', () => {
    const originalTimezone = process.env.TIME_ZONE;

    afterEach(() => {
      process.env.TIME_ZONE = originalTimezone;
    });

    it('should convert UTC midnight to 9:00 AM in the app timezone (UTC-7, LA summer)', () => {
      process.env.TIME_ZONE = 'America/Los_Angeles';
      const utcMidnight = new Date('2026-05-15T00:00:00.000Z');
      const normalized =
        service.normalizeScheduledApplicationOpenAt(utcMidnight);
      expect(normalized.toISOString()).toBe('2026-05-15T16:00:00.000Z');
    });

    it('should convert UTC midnight to 9:00 AM in the app timezone (UTC-8, LA winter)', () => {
      process.env.TIME_ZONE = 'America/Los_Angeles';
      const utcMidnight = new Date('2026-01-15T00:00:00.000Z');
      const normalized =
        service.normalizeScheduledApplicationOpenAt(utcMidnight);
      expect(normalized.toISOString()).toBe('2026-01-15T17:00:00.000Z');
    });

    it('should preserve the user-selected wall-clock date regardless of input time', () => {
      process.env.TIME_ZONE = 'America/Los_Angeles';
      const nonMidnight = new Date('2026-05-15T14:30:00.000Z');
      const normalized =
        service.normalizeScheduledApplicationOpenAt(nonMidnight);
      expect(normalized.toISOString()).toBe('2026-05-15T16:00:00.000Z');
    });

    it('should normalize to 9:00 AM in the configured app timezone', () => {
      const previousTimeZone = process.env.TIME_ZONE;
      try {
        process.env.TIME_ZONE = 'America/New_York';
        const utcMidnight = new Date('2026-01-15T00:00:00.000Z');
        const normalized =
          service.normalizeScheduledApplicationOpenAt(utcMidnight);
        expect(normalized.toISOString()).toBe('2026-01-15T14:00:00.000Z');
      } finally {
        process.env.TIME_ZONE = previousTimeZone;
      }
    });
  });

  describe('resolvePublishedAt', () => {
    const storedDate = new Date('2025-01-01T00:00:00.000Z');

    it('pending → active: returns a new Date (first publish)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.active,
        ListingsStatusEnum.pending,
        null,
      );
      expect(result).toBeInstanceOf(Date);
    });

    it('active → active: returns stored value (no re-stamp)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.active,
        ListingsStatusEnum.active,
        storedDate,
      );
      expect(result).toBe(storedDate);
    });

    it('active → pending: returns null (clears publishedAt)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.pending,
        ListingsStatusEnum.active,
        storedDate,
      );
      expect(result).toBeNull();
    });

    it('pending → pending: returns null (was never published)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.pending,
        ListingsStatusEnum.pending,
        null,
      );
      expect(result).toBeNull();
    });

    it('active → closed: returns stored value', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.closed,
        ListingsStatusEnum.active,
        storedDate,
      );
      expect(result).toBe(storedDate);
    });

    it('scheduled → active: returns a new Date (scheduled auto-publish path)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.active,
        ListingsStatusEnum.scheduled,
        null,
      );
      expect(result).toBeInstanceOf(Date);
    });

    it('pending → closed: returns a new Date (published straight to closed)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.closed,
        ListingsStatusEnum.pending,
        null,
      );
      expect(result).toBeInstanceOf(Date);
    });

    it('pendingReview → closed: returns a new Date (approved straight to closed)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.closed,
        ListingsStatusEnum.pendingReview,
        null,
      );
      expect(result).toBeInstanceOf(Date);
    });

    it('changesRequested → closed: returns a new Date', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.closed,
        ListingsStatusEnum.changesRequested,
        null,
      );
      expect(result).toBeInstanceOf(Date);
    });

    it('scheduled → closed: returns a new Date (approved listing whose scheduled date was cleared)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.closed,
        ListingsStatusEnum.scheduled,
        null,
      );
      expect(result).toBeInstanceOf(Date);
    });

    it('pending → closed with a stored publishedAt: returns the stored value', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.closed,
        ListingsStatusEnum.pending,
        storedDate,
      );
      expect(result).toBe(storedDate);
    });

    it('closed → closed: returns stored value (no re-stamp)', () => {
      const result = ListingService['resolvePublishedAt'](
        ListingsStatusEnum.closed,
        ListingsStatusEnum.closed,
        storedDate,
      );
      expect(result).toBe(storedDate);
    });
  });

  describe('Test updateStatus endpoint', () => {
    it('should update status on a simple listing', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
        jurisdictions: {
          id: 'jurisdiction-id',
        },
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
        jurisdictions: {
          id: 'jurisdiction-id',
        },
      });
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'example snapshot id' });

      await service.updateStatus(
        {
          id: randomUUID(),
          jurisdictions: {
            id: randomUUID(),
          },
          status: ListingsStatusEnum.active,
        } as ListingUpdate,
        user,
      );

      expect(prisma.listings.update).toHaveBeenCalledWith({
        data: {
          closedAt: undefined,
          contentUpdatedAt: expect.anything(),
          lastUpdatedByUser: {
            connect: {
              id: undefined,
            },
          },
          publishedAt: expect.anything(),
          status: 'active',
        },
        include: includeViews.full,
        where: {
          id: expect.anything(),
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        user,
        'listing',
        permissionActions.update,
        {
          id: 'example id',
        },
      );
      expect(prisma.listingSnapshot.create).toHaveBeenCalled();
    });

    it('should fail to update status on a simple listing', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        listingApprovalPermissions: [UserRoleEnum.supportAdmin],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
        jurisdictions: {
          id: 'jurisdiction-id',
        },
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
        jurisdictions: {
          id: 'jurisdiction-id',
        },
      });
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'example snapshot id' });

      await expect(
        async () =>
          await service.updateStatus(
            {
              id: 'example id',
              jurisdictions: {
                id: randomUUID(),
              },
              status: ListingsStatusEnum.active,
            } as ListingUpdate,
            { ...user, userRoles: { isAdmin: true } },
          ),
      ).rejects.toThrowError(
        `User does not have permissions to approve listing example id`,
      );

      expect(prisma.listings.update).not.toHaveBeenCalled();

      expect(canOrThrowMock).toHaveBeenCalledWith(
        { ...user, userRoles: { isAdmin: true } },
        'listing',
        permissionActions.update,
        {
          id: 'example id',
        },
      );
      expect(prisma.listingSnapshot.create).not.toHaveBeenCalled();
    });

    it('should update status on a simple listing when approval perms are used', async () => {
      prisma.jurisdictions.findUnique = jest.fn().mockResolvedValue({
        id: 'jurisdiction-id',
        listingApprovalPermissions: [UserRoleEnum.admin],
      });
      prisma.listings.findUnique = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
        jurisdictions: {
          id: 'jurisdiction-id',
        },
      });
      prisma.listings.update = jest.fn().mockResolvedValue({
        id: 'example id',
        name: 'example name',
        jurisdictions: {
          id: 'jurisdiction-id',
        },
      });
      prisma.listingSnapshot.create = jest
        .fn()
        .mockResolvedValue({ id: 'example snapshot id' });

      await service.updateStatus(
        {
          id: randomUUID(),
          jurisdictions: {
            id: randomUUID(),
          },
          status: ListingsStatusEnum.active,
        } as ListingUpdate,
        { ...user, userRoles: { isAdmin: true } },
      );

      expect(prisma.listings.update).toHaveBeenCalledWith({
        data: {
          closedAt: undefined,
          contentUpdatedAt: expect.anything(),
          lastUpdatedByUser: {
            connect: {
              id: undefined,
            },
          },
          publishedAt: expect.anything(),
          status: 'active',
        },
        include: includeViews.full,
        where: {
          id: expect.anything(),
        },
      });

      expect(canOrThrowMock).toHaveBeenCalledWith(
        { ...user, userRoles: { isAdmin: true } },
        'listing',
        permissionActions.update,
        {
          id: 'example id',
        },
      );
      expect(prisma.listingSnapshot.create).toHaveBeenCalled();
    });
  });
});
