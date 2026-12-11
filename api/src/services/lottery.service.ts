import dayjs from 'dayjs';
import { Request as ExpressRequest, Response } from 'express';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import {
  ApplicationSubmissionTypeEnum,
  LanguagesEnum,
  ListingEventsTypeEnum,
  ListingsStatusEnum,
  LotteryStatusEnum,
  MultiselectQuestionsApplicationSectionEnum,
  Prisma,
  ReviewOrderTypeEnum,
  UserRoleEnum,
} from '@prisma/client';
import { CronJobService } from './cron-job.service';
import { EmailService } from './email.service';
import { ListingService } from './listing.service';
import { MultiselectQuestionService } from './multiselect-question.service';
import { PermissionService } from './permission.service';
import { PrismaService } from './prisma.service';
import { SnapshotCreateService } from './snapshot-create.service';
import { Application } from '../dtos/applications/application.dto';
import { ApplicationCsvQueryParams } from '../dtos/applications/application-csv-query-params.dto';
import { Jurisdiction } from '../dtos/jurisdictions/jurisdiction.dto';
import Listing from '../dtos/listings/listing.dto';
import { ListingLotteryStatus } from '../dtos/listings/listing-lottery-status.dto';
import { LotteryActivityLogItem } from '../dtos/lottery/lottery-activity-log-item.dto';
import { PublicLotteryResult } from '../dtos/lottery/lottery-public-result.dto';
import { PublicLotteryTotal } from '../dtos/lottery/lottery-public-total.dto';
import MultiselectQuestion from '../dtos/multiselect-questions/multiselect-question.dto';
import { SuccessDTO } from '../dtos/shared/success.dto';
import { User } from '../dtos/users/user.dto';
import { FeatureFlagEnum } from '../enums/feature-flags/feature-flags-enum';
import { ListingViews } from '../enums/listings/view-enum';
import { permissionActions } from '../enums/permissions/permission-actions-enum';
import { OrderByEnum } from '../enums/shared/order-by-enum';
import { mapTo } from '../utilities/mapTo';

import { doJurisdictionHaveFeatureFlagSet } from '../utilities/feature-flag-utilities';

const LOTTERY_CRON_JOB_NAME = 'LOTTERY_CRON_JOB';
const LOTTERY_PUBLISH_CRON_JOB_NAME = 'LOTTERY_PUBLISH_CRON_JOB';
const MS_IN_DAY = 86400000;

export type LotteryActivityLogStatus =
  | LotteryStatusEnum
  | 'rerun'
  | 'retracted'
  | 'closed';

@Injectable()
export class LotteryService {
  readonly dateFormat: string = 'MM-DD-YYYY hh:mm:ssA z';
  constructor(
    private prisma: PrismaService,
    private multiselectQuestionService: MultiselectQuestionService,
    private listingService: ListingService,
    private emailService: EmailService,
    private configService: ConfigService,
    @Inject(Logger)
    private logger = new Logger(LotteryService.name),
    private permissionService: PermissionService,
    private cronJobService: CronJobService,
    private snapshotCreateService: SnapshotCreateService,
    private httpService: HttpService,
  ) {}

  onModuleInit() {
    this.cronJobService.startCronJob(
      LOTTERY_CRON_JOB_NAME,
      process.env.LOTTERY_PROCESSING_CRON_STRING,
      this.expireLotteries.bind(this),
    );
    this.cronJobService.startCronJob(
      LOTTERY_PUBLISH_CRON_JOB_NAME,
      process.env.LOTTERY_PUBLISH_PROCESSING_CRON_STRING,
      this.autoPublishResults.bind(this),
    );
  }

  /**
   *
   * @param queryParams
   * @param req
   * @returns generates the lottery results for a listing
   */
  async lotteryGenerate<QueryParams extends ApplicationCsvQueryParams>(
    req: ExpressRequest,
    res: Response,
    queryParams: QueryParams,
  ): Promise<SuccessDTO> {
    const user = mapTo(User, req['user']);

    const listingId = queryParams.id;
    const listing = await this.prisma.listings.findUnique({
      select: {
        id: true,
        jurisdictions: { select: { featureFlags: true } },
        lotteryStatus: true,
        status: true,
      },
      where: {
        id: listingId,
      },
    });

    const enablePartnerLotteryRun = doJurisdictionHaveFeatureFlagSet(
      mapTo(Jurisdiction, listing?.jurisdictions),
      FeatureFlagEnum.enablePartnerLotteryRun,
    );

    const isUserAssignedToListing = user?.listings?.some(
      (entry) => entry.id === listingId,
    );

    if (
      !(
        user?.userRoles?.isAdmin ||
        (enablePartnerLotteryRun &&
          user?.userRoles?.isPartner &&
          isUserAssignedToListing)
      )
    ) {
      throw new ForbiddenException();
    }

    if (
      !user?.userRoles?.isAdmin &&
      listing?.status !== ListingsStatusEnum.closed
    ) {
      throw new BadRequestException(
        'Lottery status cannot be changed until listing is closed.',
      );
    }

    if (listing?.lotteryStatus) {
      // If a lottery has already been run we should delete all of the existing lottery values so that we start from fresh.
      // This is needed for two scenarios:
      //     1. The lottery generation fails halfway through and the data is corrupted (some values from first run and some from re-rerun) - this is very unlikely
      //     2. During the regeneration there are now less applications but they are still in the applicationLotteryPositions table
      await this.prisma.applicationLotteryPositions.deleteMany({
        where: { listingId: listingId },
      });
      await this.prisma.applicationLotteryTotal.deleteMany({
        where: { listingId: listingId },
      });
    }

    try {
      const enableV2MSQ = doJurisdictionHaveFeatureFlagSet(
        listing.jurisdictions as unknown as Jurisdiction,
        FeatureFlagEnum.enableV2MSQ,
      );

      const applications = await this.prisma.applications.findMany({
        select: {
          id: true,
          applicationLotteryPositions: {
            select: {
              ordinal: true,
              multiselectQuestionId: true,
            },
            where: {
              multiselectQuestionId: null,
            },
            orderBy: {
              ordinal: OrderByEnum.DESC,
            },
          },
          applicationSelections: {
            include: { multiselectQuestion: true },
          },
          householdMember: {
            select: {
              id: true,
            },
          },
          // TODO: remove after MSQ refactor
          preferences: true,
        },
        where: {
          listingId,
          deletedAt: null,
          markedAsDuplicate: false,
        },
      });

      // get all multiselect questions for a listing to build csv headers
      const multiSelectQuestions =
        await this.multiselectQuestionService.findByListingId(listingId);

      await this.lotteryRandomizer(
        listingId,
        mapTo(Application, applications),
        multiSelectQuestions.filter(
          (multiselectQuestion) =>
            multiselectQuestion.applicationSection ===
            MultiselectQuestionsApplicationSectionEnum.preferences,
        ),
        enableV2MSQ,
      );

      await this.lotteryStatus(
        {
          id: listingId,
          lotteryStatus: LotteryStatusEnum.ran,
        },
        user,
      );

      // Trigger automated audit if the lottery audit endpoint is configured
      const auditEndpoint = this.configService.get<string>(
        'LOTTERY_AUDIT_ENDPOINT',
      );
      if (auditEndpoint) {
        this.triggerLotteryAudit(listingId, auditEndpoint).catch(
          (auditError) => {
            this.logger.error(
              `Automated lottery audit failed to trigger for listing ${listingId}: ${auditError.message}`,
            );
          },
        );
      }
    } catch (e) {
      console.error(e);
      await this.lotteryStatus(
        {
          id: listingId,
          lotteryStatus: LotteryStatusEnum.errored,
        },
        user,
      );
      return { success: false };
    }
    return { success: true };
  }

  /**
   * @param listingId listing id we are going to randomize
   * @param applications set of applications to generate lottery ranks for
   * @param preferencesOnListing the set of preferences on the listing
   * @param enableV2MSQ when true, the new multiselectQuestion logic will be used
   * @description creates a random rank for the applications on this lottery as well as the preference specific ranks
   */
  async lotteryRandomizer(
    listingId: string,
    applications: Application[],
    preferencesOnListing: MultiselectQuestion[],
    enableV2MSQ?: boolean,
  ): Promise<void> {
    let filteredApplications = applications;
    // prep our supporting array
    const ordinalArray = this.lotteryRandomizerHelper(filteredApplications);

    // attach ordinal info to filteredApplications
    ordinalArray.forEach((value, i) => {
      filteredApplications[i].applicationLotteryPositions = [
        {
          listingId,
          applicationId: filteredApplications[i].id,
          ordinal: value,
          multiselectQuestionId: null,
        },
      ];
    });

    // store raw positional score in db
    await this.prisma.applicationLotteryPositions.createMany({
      data: filteredApplications.map((app, index) => ({
        listingId,
        applicationId: app.id,
        ordinal: ordinalArray[index],
        multiselectQuestionId: null,
      })),
    });

    await this.prisma.applicationLotteryTotal.create({
      data: {
        listingId,
        total: filteredApplications.length,
        multiselectQuestionId: null,
      },
    });

    // order by ordinal
    filteredApplications = filteredApplications.sort(
      (a, b) =>
        a.applicationLotteryPositions[0].ordinal -
        b.applicationLotteryPositions[0].ordinal,
    );

    // loop over each preference on the listing and store the relative position of the applications
    for (const preferenceOnListing of preferencesOnListing) {
      const { id } = preferenceOnListing;

      const applicationsWithThisPreference: Application[] = [];
      const ordinalArrayWithThisPreference: number[] = [];

      // filter down to only the applications that have this particular preference
      let preferenceOrdinal = 1;
      for (const filteredApplication of filteredApplications) {
        if (enableV2MSQ) {
          const claimedPreference =
            filteredApplication.applicationSelections?.find(
              (selection) =>
                selection.multiselectQuestion.id === id &&
                !selection.hasOptedOut,
            );
          if (claimedPreference) {
            applicationsWithThisPreference.push(filteredApplication);
            ordinalArrayWithThisPreference.push(preferenceOrdinal);
            preferenceOrdinal++;
          }
        }
        // TODO: remove after MSQ refactor
        else {
          const foundPreference = filteredApplication.preferences.find(
            (preference) =>
              preference.key === preferenceOnListing.text && preference.claimed,
          );
          if (
            foundPreference?.claimed &&
            // if at least one option is checked it should not be the same as the opt out text
            (!foundPreference.options?.length ||
              foundPreference.options.some(
                (preference) =>
                  preference.checked === true &&
                  preference.key !== preferenceOnListing.optOutText,
              ))
          ) {
            applicationsWithThisPreference.push(filteredApplication);
            ordinalArrayWithThisPreference.push(preferenceOrdinal);
            preferenceOrdinal++;
          }
        }
      }

      if (applicationsWithThisPreference.length) {
        // store these values in the db
        await this.prisma.applicationLotteryPositions.createMany({
          data: applicationsWithThisPreference.map((app, index) => ({
            listingId,
            applicationId: app.id,
            ordinal: ordinalArrayWithThisPreference[index],
            multiselectQuestionId: id,
          })),
        });
        await this.prisma.applicationLotteryTotal.create({
          data: {
            listingId,
            total: applicationsWithThisPreference.length,
            multiselectQuestionId: id,
          },
        });
      }
    }
  }

  /**
   * @param filterApplicationsArray the filtered applications we generate the random ordering for
   * @returns ranked array
   */
  lotteryRandomizerHelper(filterApplicationsArray: Application[]): number[] {
    // prep our supporting array
    const ordinalArray: number[] = [];

    const indexArray: number[] = [];
    filterApplicationsArray.forEach((_, index) => {
      indexArray.push(index + 1);
    });

    // fill array with random values
    filterApplicationsArray.forEach(() => {
      // get random value
      const randomPosition = Math.floor(Math.random() * indexArray.length);

      // remove selected value from indexArray
      const randomValue = indexArray.splice(randomPosition, 1);

      // push unique random value into array
      ordinalArray.push(randomValue[0]);
    });

    return ordinalArray;
  }

  async updateLotteryStatus(
    listingId: string,
    status: LotteryStatusEnum,
  ): Promise<SuccessDTO> {
    let updateData: any;
    if (status === LotteryStatusEnum.ran) {
      updateData = {
        lotteryStatus: status,
        lotteryLastRunAt: new Date(),
        lotteryLastPublishedAt: null,
      };
    } else if (status === LotteryStatusEnum.publishedToPublic) {
      updateData = {
        lotteryStatus: status,
        lotteryLastPublishedAt: new Date(),
      };
    } else {
      updateData = { lotteryStatus: status };
    }
    await this.snapshotCreateService.createListingSnapshot(listingId);
    const res = await this.prisma.listings.update({
      data: updateData,
      where: {
        id: listingId,
      },
    });

    if (!res) {
      throw new HttpException('Listing lottery status failed to save.', 500);
    }

    return {
      success: true,
    };
  }

  public async getPublicUserEmailInfo(
    listingId?: string,
  ): Promise<{ [key: string]: string[] }> {
    const userResults = await this.prisma.applications.findMany({
      select: {
        userAccounts: {
          select: {
            email: true,
          },
        },
        language: true,
      },
      where: {
        listingId,
        markedAsDuplicate: {
          not: true,
        },
        submissionType: {
          not: ApplicationSubmissionTypeEnum.paper,
        },
      },
    });

    const emailUsers = userResults.filter((user) => !!user.userAccounts?.email);

    const result = {};
    Object.keys(LanguagesEnum).forEach((languageKey) => {
      const applications = emailUsers
        .filter((user) => user.language === languageKey)
        .map((userObj) => userObj.userAccounts.email);
      if (applications.length) {
        result[languageKey] = applications;
      }
    });

    const noLanguageIndicated = emailUsers
      .filter((user) => !user.language)
      .map((userObj) => userObj.userAccounts.email);

    if (!result[LanguagesEnum.en])
      result[LanguagesEnum.en] = noLanguageIndicated;
    else
      result[LanguagesEnum.en] = [
        ...result[LanguagesEnum.en],
        ...noLanguageIndicated,
      ];

    return result;
  }

  async publishLottery(listing: Listing): Promise<SuccessDTO> {
    const partnerUserEmailInfo = await this.listingService.getUserEmailInfo(
      [
        UserRoleEnum.admin,
        UserRoleEnum.jurisdictionAdmin,
        UserRoleEnum.partner,
        UserRoleEnum.supportAdmin,
      ],
      listing.id,
      listing.jurisdictions?.id,
    );

    const publicUserEmailInfo = await this.getPublicUserEmailInfo(listing.id);

    await this.updateLotteryStatus(
      listing.id,
      LotteryStatusEnum.publishedToPublic,
    );

    await this.emailService.lotteryPublishedAdmin(
      {
        id: listing.id,
        name: listing.name,
        juris: listing.jurisdictions?.id,
      },
      partnerUserEmailInfo.emails,
      this.configService.get('PARTNERS_PORTAL_URL'),
    );

    await this.emailService.lotteryPublishedApplicant(
      {
        id: listing.id,
        name: listing.name,
        juris: listing.jurisdictions?.id,
      },
      publicUserEmailInfo,
    );

    return {
      success: true,
    };
  }

  async lotteryStatus(
    dto: ListingLotteryStatus,
    requestingUser: User,
  ): Promise<SuccessDTO> {
    const storedListing = await this.listingService.findOrThrow(
      dto.id,
      ListingViews.full,
    );

    await this.permissionService.canOrThrow(
      requestingUser,
      'listing',
      permissionActions.update,
      {
        id: storedListing.id,
        jurisdictionId: storedListing.jurisdictionId,
      },
      { isLotteryStatusUpdate: true },
    );

    if (storedListing.status !== ListingsStatusEnum.closed) {
      throw new BadRequestException(
        'Lottery status cannot be changed until listing is closed.',
      );
    }

    const jurisdiction = await this.prisma.jurisdictions.findUnique({
      select: {
        featureFlags: {
          select: {
            name: true,
            active: true,
          },
        },
      },
      where: {
        id: storedListing.jurisdictionId,
      },
    });

    const isAdmin = requestingUser.userRoles?.isAdmin;
    const isJurisdictionalAdmin =
      requestingUser.userRoles?.isJurisdictionalAdmin;
    const isPartner = requestingUser.userRoles?.isPartner;
    const currentStatus = storedListing.lotteryStatus;

    const enablePartnerLotteryRun = doJurisdictionHaveFeatureFlagSet(
      mapTo(Jurisdiction, jurisdiction),
      FeatureFlagEnum.enablePartnerLotteryRun,
    );

    const isUserAssignedToListing = requestingUser?.listings?.some(
      (entry) => entry.id === storedListing.id,
    );

    switch (dto?.lotteryStatus) {
      case LotteryStatusEnum.ran: {
        if (
          !(
            isAdmin ||
            (enablePartnerLotteryRun && isUserAssignedToListing && isPartner)
          )
        ) {
          throw new ForbiddenException();
        }
        await this.updateLotteryStatus(dto.id, dto?.lotteryStatus);
        break;
      }
      case LotteryStatusEnum.errored: {
        // TODO
        break;
      }
      case LotteryStatusEnum.releasedToPartners: {
        if (
          !(
            isAdmin ||
            (enablePartnerLotteryRun && isUserAssignedToListing && isPartner)
          )
        ) {
          throw new ForbiddenException();
        }
        if (currentStatus !== LotteryStatusEnum.ran) {
          throw new BadRequestException(
            'Lottery cannot be released to partners without being in run state.',
          );
        }
        if (
          storedListing.lotteryLastRunAt < storedListing.lastApplicationUpdateAt
        ) {
          throw new BadRequestException(
            'Lottery cannot be released due to paper applications that are not included in the last run.',
          );
        }
        await this.updateLotteryStatus(dto.id, dto?.lotteryStatus);

        const partnerUserEmailInfo = await this.listingService.getUserEmailInfo(
          [
            UserRoleEnum.admin,
            UserRoleEnum.jurisdictionAdmin,
            UserRoleEnum.partner,
            UserRoleEnum.supportAdmin,
          ],
          storedListing.id,
          storedListing.jurisdictionId,
        );

        await this.emailService.lotteryReleased(
          {
            id: storedListing.id,
            name: storedListing.name,
            juris: storedListing.jurisdictionId,
          },
          partnerUserEmailInfo.emails,
          this.configService.get('PARTNERS_PORTAL_URL'),
        );
        break;
      }
      case LotteryStatusEnum.publishedToPublic: {
        if (!isPartner && !isAdmin && !isJurisdictionalAdmin) {
          throw new ForbiddenException();
        }
        if (currentStatus !== LotteryStatusEnum.releasedToPartners) {
          throw new BadRequestException(
            'Lottery cannot be published to public without being in released to partners state.',
          );
        }
        const storedListingMapped = mapTo(Listing, storedListing);
        await this.publishLottery(storedListingMapped);
        break;
      }
      default: {
        throw new BadRequestException(
          `${dto?.lotteryStatus} is not an allowed lottery status.`,
        );
      }
    }

    return {
      success: true,
    };
  }

  getActivityLogKey = (logData: Prisma.JsonValue | null) => {
    if (!logData) return null;
    return logData[Object.keys(logData)[0]];
  };

  getLotteryStatusFromActivityLogMetadata = (
    status: LotteryActivityLogStatus,
    index: number,
    previousStatus: LotteryActivityLogStatus | null,
  ): LotteryActivityLogStatus => {
    if (!status) return;
    if (index === 0) return status;

    if (
      status === LotteryStatusEnum.ran &&
      (previousStatus === LotteryStatusEnum.releasedToPartners ||
        previousStatus === LotteryStatusEnum.publishedToPublic)
    ) {
      return 'retracted';
    }
    if (
      status === LotteryStatusEnum.ran &&
      previousStatus === LotteryStatusEnum.ran
    ) {
      return 'rerun';
    }
    return status;
  };

  /*
   * @param listingId
   * @returns a list of activity log entries and the name of the user who did the action for lotteries
   */
  public async lotteryActivityLog(
    listingId: string,
    requestingUser: User,
  ): Promise<LotteryActivityLogItem[]> {
    const activityLogs = await this.prisma.activityLog.findMany({
      select: {
        metadata: true,
        updatedAt: true,
        userAccounts: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      where: {
        AND: {
          OR: [{ module: 'listing', action: 'update' }, { module: 'lottery' }],
          AND: [{ recordId: listingId }, { recordId: { not: null } }],
        },
      },
      orderBy: {
        updatedAt: OrderByEnum.ASC,
      },
    });

    let previouslyActive = true;
    const filteredActivityLogs = activityLogs.filter((log) => {
      const logString = JSON.stringify(log.metadata);
      // only return closed listing status updates
      if (logString.includes('status')) {
        if (logString.includes(ListingsStatusEnum.closed) && previouslyActive) {
          previouslyActive = false;
          return true;
        } else if (logString.includes(ListingsStatusEnum.active)) {
          previouslyActive = true;
        }
        return false;
      }
      return true;
    });

    const formattedActivityLogs: LotteryActivityLogItem[] = [];
    filteredActivityLogs.forEach((logItem, index) => {
      const lotteryStatus = this.getLotteryStatusFromActivityLogMetadata(
        this.getActivityLogKey(logItem.metadata),
        index,
        index > 0
          ? this.getActivityLogKey(filteredActivityLogs[index - 1].metadata)
          : null,
      );

      const adminOnlyStatuses: LotteryActivityLogStatus[] = ['rerun', 'ran'];

      if (
        requestingUser?.userRoles.isAdmin ||
        adminOnlyStatuses.indexOf(lotteryStatus) < 0
      ) {
        formattedActivityLogs.push({
          logDate: logItem.updatedAt,
          name:
            logItem.userAccounts?.firstName && logItem.userAccounts?.lastName
              ? `${logItem.userAccounts.firstName} ${logItem.userAccounts.lastName}`
              : undefined,
          status: lotteryStatus,
        });
      }
    });

    return formattedActivityLogs;
  }

  /**
    runs the job to automatically publish the lottery when:
    - the jurisdiction does NOT have enableNonAdminLotteries: the lottery has been released to partners and its public lottery event date has arrived
    - the jurisdiction DOES have enableNonAdminLotteries: the lottery has been run and lotteryAutoPublishDays have elapsed since lotteryLastRunAt
  */
  async autoPublishResults(): Promise<SuccessDTO> {
    this.logger.warn('autoPublishLotteryResults job running');
    await this.cronJobService.markCronJobAsStarted(
      LOTTERY_PUBLISH_CRON_JOB_NAME,
    );

    const today = dayjs(
      `${new Date().toISOString().split('T')[0]}T00:00:00.000Z`,
    );
    const tomorrow = today.add(1, 'days').toDate();

    // Fetch all entries in the listings database table with the event to be autopublished the next day
    const releasedListings = await this.prisma.listings.findMany({
      select: {
        id: true,
        name: true,
        jurisdictions: true,
      },
      where: {
        status: ListingsStatusEnum.closed,
        reviewOrderType: ReviewOrderTypeEnum.lottery,
        lotteryOptIn: true,
        lotteryStatus: LotteryStatusEnum.releasedToPartners,
        listingEvents: {
          some: {
            type: ListingEventsTypeEnum.publicLottery,
            startDate: { lt: tomorrow },
          },
        },
        jurisdictions: {
          featureFlags: {
            none: {
              name: FeatureFlagEnum.enableNonAdminLotteries,
              active: true,
            },
          },
        },
      },
    });

    const autoJurisdictions = await this.prisma.jurisdictions.findMany({
      select: {
        id: true,
        lotteryAutoPublishDays: true,
      },
      where: {
        featureFlags: {
          some: {
            name: FeatureFlagEnum.enableNonAdminLotteries,
            active: true,
          },
        },
        lotteryAutoPublishDays: {
          not: null,
        },
      },
    });

    const publishCutoffMap = new Map<number, string[]>();
    autoJurisdictions.forEach((entry) => {
      const cutoffTime =
        today.valueOf() - (entry.lotteryAutoPublishDays - 1) * MS_IN_DAY;
      const ids = publishCutoffMap.get(cutoffTime);
      if (ids) {
        ids.push(entry.id);
      } else {
        publishCutoffMap.set(cutoffTime, [entry.id]);
      }
    });

    const autoListings = publishCutoffMap.size
      ? await this.prisma.listings.findMany({
          select: {
            id: true,
            name: true,
            lotteryLastRunAt: true,
            jurisdictions: true,
          },
          where: {
            lotteryLastPublishedAt: null,
            status: 'closed',
            reviewOrderType: 'lottery',
            lotteryStatus: {
              in: [
                LotteryStatusEnum.ran,
                LotteryStatusEnum.approved,
                LotteryStatusEnum.releasedToPartners,
              ],
            },
            OR: [...publishCutoffMap].map(([cutoffTime, ids]) => ({
              jurisdictionId: { in: ids },
              lotteryLastRunAt: { lt: new Date(cutoffTime) },
            })),
          },
        })
      : [];

    const listingsToUpdate = [...releasedListings, ...autoListings];
    await Promise.all(
      listingsToUpdate.map(async (listingRaw) => {
        const listing = mapTo(Listing, listingRaw);
        try {
          await this.prisma.activityLog.create({
            data: {
              module: 'lottery',
              recordId: listing.id,
              action: 'update',
              metadata: { lotteryStatus: LotteryStatusEnum.publishedToPublic },
            },
          });

          await this.publishLottery(listing);
        } catch (error) {
          console.error(error);
        }
      }),
    );

    this.logger.warn(
      `Changed the status of ${listingsToUpdate.length} lotteries`,
    );
    return {
      success: true,
    };
  }

  /**
    runs the job to auto expire lotteries that are passed their due date
    will call the the cache purge to purge all listings as long as updates had to be made
  */
  async expireLotteries(): Promise<SuccessDTO> {
    if (process.env.LOTTERY_DAYS_TILL_EXPIRY) {
      this.logger.warn('changeExpiredLotteryStatusCron job running');
      await this.cronJobService.markCronJobAsStarted(LOTTERY_CRON_JOB_NAME);
      const expiration_date = dayjs(new Date())
        .subtract(Number(process.env.LOTTERY_DAYS_TILL_EXPIRY), 'days')
        .toDate();

      const listings = await this.prisma.listings.findMany({
        select: {
          id: true,
        },
        where: {
          status: ListingsStatusEnum.closed,
          reviewOrderType: ReviewOrderTypeEnum.lottery,
          closedAt: {
            lte: expiration_date,
          },
          OR: [
            {
              lotteryStatus: {
                not: LotteryStatusEnum.expired,
              },
            },
            {
              lotteryStatus: null,
            },
          ],
        },
      });
      const listingIds = listings.map((listing) => listing.id);
      for (let i = 0; i < listingIds.length; i++) {
        await this.snapshotCreateService.createListingSnapshot(listingIds[i]);
      }
      const res = await this.prisma.listings.updateMany({
        data: {
          lotteryStatus: LotteryStatusEnum.expired,
        },
        where: {
          id: { in: listingIds },
        },
      });

      const activityLogData = listingIds.map((id) => {
        return {
          module: 'lottery',
          recordId: id,
          action: 'update',
          metadata: { lotteryStatus: LotteryStatusEnum.expired },
        };
      });
      await this.prisma.activityLog.createMany({
        data: activityLogData,
      });

      this.logger.warn(`Changed the status of ${res?.count} lotteries`);
    }
    return {
      success: true,
    };
  }

  /*
   * @param id - application id
   * @returns a public lottery results object
   */
  public async publicLotteryResults(
    applicationId: string,
    user: User,
  ): Promise<PublicLotteryResult[]> {
    if (!user) {
      throw new ForbiddenException();
    }

    if (!user.userRoles?.isAdmin) {
      const applicationUserId = await this.prisma.applications.findFirst({
        select: {
          userId: true,
        },
        where: {
          id: applicationId,
        },
      });

      if (!applicationUserId) {
        throw new BadRequestException(
          `User requesting lottery results did not submit an application to this listing`,
        );
      }

      await this.permissionService.canOrThrow(
        user,
        'application',
        permissionActions.read,
        {
          userId: applicationUserId.userId,
        },
      );
    }

    const results = await this.prisma.applicationLotteryPositions.findMany({
      select: {
        ordinal: true,
        multiselectQuestionId: true,
      },
      where: {
        applicationId,
      },
    });

    return results;
  }

  /*
   * @param id - listing id
   * @returns an array of totals
   */
  public async lotteryTotals(
    listingId: string,
    user: User,
  ): Promise<PublicLotteryTotal[]> {
    if (!user) {
      throw new ForbiddenException();
    }

    if (!user.userRoles?.isAdmin) {
      const application = await this.prisma.applications.findFirst({
        where: {
          listingId,
          userId: user.id,
        },
      });
      if (!application) {
        throw new BadRequestException(
          `User requesting lottery totals did not submit an application to this listing`,
        );
      }
    }

    const results = await this.prisma.applicationLotteryTotal.findMany({
      select: {
        total: true,
        multiselectQuestionId: true,
      },
      where: {
        listingId,
      },
    });

    return results;
  }

  async triggerLotteryAudit(
    listingId: string,
    endpoint: string,
  ): Promise<void> {
    this.logger.warn(`Triggering lottery audit for listing ${listingId}`);
    try {
      await firstValueFrom(
        this.httpService.post(
          endpoint,
          { ListingId: listingId },
          {
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      );
    } catch (error) {
      this.logger.error(
        `Failed to trigger lottery audit for listing ${listingId}: ${error?.message}`,
      );
      if (error?.response) {
        throw new HttpException(
          error.response?.data || 'Failed to start lottery audit',
          error.response?.status || 500,
        );
      }
      throw new HttpException(
        error?.message || 'Failed to start lottery audit',
        500,
      );
    }
  }
}
