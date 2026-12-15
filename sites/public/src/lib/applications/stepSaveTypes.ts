import {
  AddressCreate,
  AlternateContactCreate,
  ApplicantCreate,
  Application,
  ApplicationCreate,
  HouseholdMemberCreate,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"

export interface ApplicationDraftMeta {
  loaded?: boolean
  autofilled?: boolean
  completedSections: number
  reachedReviewStep?: boolean
}

export type ApplicationDraft = ApplicationCreate &
  ApplicationDraftMeta &
  Partial<Pick<Application, "confirmationCode">>

type AddressFields = Pick<AddressCreate, "street" | "street2" | "city" | "state" | "zipCode">

export type ChooseLanguageSave = Required<Pick<ApplicationCreate, "language">>
export type AutofillSave = ApplicationDraft
export type PrimaryApplicantNameSave = {
  applicant: ApplicantCreate
}
export type PrimaryApplicantNameForm = Pick<
  ApplicantCreate,
  | "firstName"
  | "middleName"
  | "lastName"
  | "birthMonth"
  | "birthDay"
  | "birthYear"
  | "emailAddress"
  | "noEmail"
>
export type PrimaryApplicantAddressSave = Pick<
  ApplicationCreate,
  | "additionalPhone"
  | "additionalPhoneNumber"
  | "additionalPhoneNumberType"
  | "sendMailToMailingAddress"
  | "applicationsMailingAddress"
  | "contactPreferences"
> & {
  applicant: Pick<
    ApplicantCreate,
    | "phoneNumber"
    | "phoneNumberType"
    | "noPhone"
    | "workInRegion"
    | "fullTimeStudent"
    | "applicantAddress"
    | "applicantWorkAddress"
  >
}
export type AlternateContactTypeSave = {
  alternateContact: Pick<AlternateContactCreate, "type" | "otherType">
}
export type AlternateContactNameSave = {
  alternateContact: Pick<AlternateContactCreate, "firstName" | "lastName" | "agency">
}
export type AlternateContactInfoSave = {
  alternateContact: Pick<AlternateContactCreate, "phoneNumber" | "emailAddress"> & {
    address: AddressFields
  }
}
export type LiveAloneSave = Pick<ApplicationCreate, "householdSize" | "householdMember">
export type HouseholdMemberSave = HouseholdMemberCreate
export type AddMembersSave = Pick<ApplicationCreate, "householdSize">
export type PreferredUnitSizeSave = Pick<ApplicationCreate, "preferredUnitTypes">
export type AdaHouseholdMembersSave = Pick<ApplicationCreate, "accessibility">
export type HouseholdChangesSave = Required<Pick<ApplicationCreate, "householdExpectingChanges">>
export type HouseholdStudentSave = Required<Pick<ApplicationCreate, "householdStudent">>
export type ReasonableAccommodationsSave = Pick<ApplicationCreate, "reasonableAccommodations">
export type MultiselectV1Payload = NonNullable<ApplicationCreate["programs"]>
export type MultiselectV2Payload = NonNullable<ApplicationCreate["applicationSelections"]>
export type MultiselectStepPayload = MultiselectV1Payload | MultiselectV2Payload
export type ProgramsSave =
  | Pick<ApplicationCreate, "programs">
  | Pick<ApplicationCreate, "applicationSelections">
export type PreferencesSave =
  | Pick<ApplicationCreate, "preferences">
  | Pick<ApplicationCreate, "applicationSelections">
export type VouchersSubsidiesSave = Required<Pick<ApplicationCreate, "incomeVouchers">>
export type IncomeSave = Required<Pick<ApplicationCreate, "income" | "incomePeriod">>
export type DemographicsSave = Pick<ApplicationCreate, "demographics">
export type SummarySave = Pick<ApplicationDraftMeta, "reachedReviewStep">
export type TermsSave =
  | Required<Pick<ApplicationCreate, "acceptedTerms">>
  | Pick<Application, "confirmationCode">

export interface ApplicationStepSaveMap {
  chooseLanguage: ChooseLanguageSave
  communityDisclaimer: never
  whatToExpect: never
  autofill: AutofillSave
  primaryApplicantName: PrimaryApplicantNameSave
  primaryApplicantAddress: PrimaryApplicantAddressSave
  alternateContactType: AlternateContactTypeSave
  alternateContactName: AlternateContactNameSave
  alternateContactInfo: AlternateContactInfoSave
  liveAlone: LiveAloneSave
  householdMemberInfo: never
  addMembers: AddMembersSave
  preferredUnitSize: PreferredUnitSizeSave
  adaHouseholdMembers: AdaHouseholdMembersSave
  householdChanges: HouseholdChangesSave
  householdStudent: HouseholdStudentSave
  reasonableAccommodations: ReasonableAccommodationsSave
  programs: MultiselectStepPayload
  communityTypes: MultiselectV1Payload
  vouchersSubsidies: VouchersSubsidiesSave
  income: IncomeSave
  preferencesAll: MultiselectStepPayload
  generalPool: never
  demographics: DemographicsSave
  summary: SummarySave
  terms: TermsSave
}

export type ApplicationStepName = keyof ApplicationStepSaveMap

export type MultiselectStepName = "programs" | "communityTypes" | "preferencesAll"

export interface ApplicationStepPendingSaveMap
  extends Omit<ApplicationStepSaveMap, MultiselectStepName> {
  programs: ProgramsSave
  communityTypes: ProgramsSave
  preferencesAll: PreferencesSave
}

export type ApplicationStepPendingSave<S extends ApplicationStepName> =
  ApplicationStepPendingSaveMap[S]
