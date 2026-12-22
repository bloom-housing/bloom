import { TimeFieldPeriod } from "@bloom-housing/ui-components"
import { LatitudeLongitude } from "@bloom-housing/shared-helpers"
import {
  ApplicationAddressTypeEnum,
  EnumListingDepositType,
  Listing,
  ListingEvent,
  ListingFeaturesCreate,
  ListingsStatusEnum,
  ListingUtilitiesCreate,
  MultiselectQuestion,
  PaperApplication,
  PaperApplicationCreate,
  ListingParkingTypeCreate,
  Unit,
  UnitGroup,
  UnitGroupAmiLevel,
  User,
  YesNoEnum,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"

export enum AnotherAddressEnum {
  anotherAddress = "anotherAddress",
}

export type FormListing = Omit<
  Listing,
  "countyCode" | "listingFeatures" | "listingUtilities" | "parkType"
> & {
  sendListingOpportunityEmail?: boolean
  applicationDueDateField?: {
    month: string
    day: string
    year: string
  }
  applicationDueTimeField?: {
    hours: string
    minutes: string
    period: TimeFieldPeriod
  }
  postmarkByDateDateField?: {
    month: string
    day: string
    year: string
  }
  postmarkByDateTimeField?: {
    hours: string
    minutes: string
    period: TimeFieldPeriod
  }
  arePostmarksConsidered?: YesNoEnum
  canApplicationsBeDroppedOff?: YesNoEnum
  canPaperApplicationsBePickedUp?: YesNoEnum
  canApplicationsBeMailedIn?: YesNoEnum
  digitalApplicationChoice?: YesNoEnum
  commonDigitalApplicationChoice?: YesNoEnum
  paperApplicationChoice?: YesNoEnum
  referralOpportunityChoice?: YesNoEnum
  leasingAgentApplicationChoice?: YesNoEnum
  openToAllHousingSeekersChoice?: YesNoEnum
  criteriaAttachType?: string
  marketingFlyerAttachType?: "upload" | "url"
  accessibleMarketingFlyerAttachType?: "upload" | "url"
  includeCommunityDisclaimerQuestion?: YesNoEnum
  listingSection8Acceptance?: YesNoEnum
  communityDisclaimerTitle?: string
  communityDisclaimerDescription?: string
  lotteryDate?: {
    month: string
    day: string
    year: string
  }
  lotteryStartTime?: {
    hours: string
    minutes: string
    period: TimeFieldPeriod
  }
  lotteryEndTime?: {
    hours: string
    minutes: string
    period: TimeFieldPeriod
  }
  lotteryDateNotes?: string
  postMarkDate?: {
    month: string
    day: string
    year: string
  }
  scheduledListingPublishDateField?: {
    month: string
    day: string
    year: string
  }
  scheduledApplicationOpenDateField?: {
    month: string
    day: string
    year: string
  }
  reviewOrderQuestion?: string
  lotteryOptInQuestion?: YesNoEnum
  listingAvailabilityQuestion?: string
  waitlistOpenQuestion?: YesNoEnum
  waitlistSizeQuestion?: YesNoEnum
  listingHasHudEbllClearance?: YesNoEnum
  whereApplicationsDroppedOff?: ApplicationAddressTypeEnum | AnotherAddressEnum
  whereApplicationsPickedUp?: ApplicationAddressTypeEnum | AnotherAddressEnum
  whereApplicationsMailedIn?: ApplicationAddressTypeEnum | AnotherAddressEnum
  accessibilityFeatures?: string[]
  utilities?: string[]
  selectedRequiredDocuments?: string[]
  listingFeatures?: ListingFeaturesCreate
  listingUtilities?: ListingUtilitiesCreate
  allowsDogs?: boolean
  allowsCats?: boolean
  parkType?: ListingParkingTypeCreate
  parking?: string[]
  petPolicyPreferences?: string[]
  configurableAccessibilityFeatures?: unknown
}

export const addressTypes = {
  ...ApplicationAddressTypeEnum,
  anotherAddress: AnotherAddressEnum.anotherAddress,
}

export type AlertErrorType = "api" | "form"

export const formDefaults: FormListing = {
  id: undefined,
  createdAt: undefined,
  updatedAt: undefined,
  applicationDueDate: null,
  applicationFee: null,
  applicationMethods: [],
  applicationOpenDate: new Date(),
  applicationOrganization: "",
  listingsApplicationPickUpAddress: null,
  applicationPickUpAddressOfficeHours: "",
  listingsApplicationMailingAddress: null,
  listingsApplicationDropOffAddress: null,
  applicationDropOffAddressOfficeHours: null,
  buildingSelectionCriteria: "",
  listingsBuildingSelectionCriteriaFile: null,
  criteriaAttachType: "",
  marketingFlyer: "",
  listingsMarketingFlyerFile: null,
  accessibleMarketingFlyer: "",
  listingsAccessibleMarketingFlyerFile: null,
  jurisdictions: undefined,
  costsNotIncluded: "",
  creditHistory: "",
  criminalBackground: "",
  depositType: EnumListingDepositType.fixedDeposit,
  depositMax: "0",
  depositMin: "0",
  depositHelperText: "Deposit will not exceed one month's rent",
  disableUnitsAccordion: false,
  displayWaitlistSize: false,
  listingEvents: [],
  listingImages: [],
  listingFeatures: null,
  listingFileNumber: "",
  listingNeighborhoodAmenities: null,
  listingUtilities: null,
  listingsLeasingAgentAddress: null,
  leasingAgentEmail: null,
  leasingAgentName: null,
  leasingAgentOfficeHours: "",
  leasingAgentPhone: null,
  leasingAgentTitle: "",
  managementWebsite: "",
  name: null,
  postMarkDate: null,
  postmarkedApplicationsReceivedByDate: null,
  scheduledPublishAt: null,
  scheduledApplicationOpenAt: null,
  listingMultiselectQuestions: [],
  programRules: "",
  rentalAssistance: null,
  rentalHistory: "",
  requiredDocuments: "",
  creditScreeningFee: null,
  status: ListingsStatusEnum.pending,
  waitlistCurrentSize: null,
  waitlistMaxSize: null,
  isWaitlistOpen: null,
  waitlistOpenSpots: null,
  accessibleUnitWaitlistOnly: false,
  whatToExpect:
    "Applicants will be contacted by the property agent in rank order until vacancies are filled. All of the information that you have provided will be verified and your eligibility confirmed. Your application will be removed from the waitlist if you have made any fraudulent statements. If we cannot verify a housing preference that you have claimed, you will not receive the preference but will not be otherwise penalized. Should your application be chosen, be prepared to fill out a more detailed application and provide required supporting documents.",
  units: [],
  accessibility: "",
  amenities: "",
  listingsBuildingAddress: null,
  buildingTotalUnits: 0,
  developer: null,
  householdSizeMax: 0,
  householdSizeMin: 0,
  neighborhood: undefined,
  region: undefined,
  petPolicy: "",
  allowsDogs: null,
  allowsCats: null,
  petPolicyPreferences: [],
  smokingPolicy: "",
  unitsAvailable: 0,
  unitAmenities: "",
  servicesOffered: "",
  yearBuilt: null,
  configurableRegion: "",
  // urlSlug: undefined,
  // showWaitlist: false,
  reviewOrderType: null,
  unitsSummary: [],
  applicationLotteryTotals: [],
  configurableAccessibilityFeatures: null,
}

export type TempUnit = Unit & {
  tempId?: number
  maxIncomeHouseholdSize1?: string
  maxIncomeHouseholdSize2?: string
  maxIncomeHouseholdSize3?: string
  maxIncomeHouseholdSize4?: string
  maxIncomeHouseholdSize5?: string
  maxIncomeHouseholdSize6?: string
  maxIncomeHouseholdSize7?: string
  maxIncomeHouseholdSize8?: string
}

export type TempAmiLevel = UnitGroupAmiLevel & {
  tempId?: number
}

export type TempUnitGroup = Omit<UnitGroup, "unitGroupAmiLevels"> & {
  tempId?: number
  unitGroupAmiLevels: TempAmiLevel[]
}

export type TempEvent = ListingEvent & {
  tempId?: string
}

export type PaperApplicationHybrid = PaperApplication | PaperApplicationCreate

export type FormMetadata = {
  preferences: MultiselectQuestion[]
  programs: MultiselectQuestion[]
  units: TempUnit[]
  unitGroups: TempUnitGroup[]
  openHouseEvents: TempEvent[]
  profile: User
  latLong: LatitudeLongitude
  customMapPositionChosen: boolean
  enableUnitGroups: boolean
  enableAutopublish?: boolean
  enableAutoOpenDate?: boolean
}
