import {
  Application,
  HouseholdMemberRelationship,
  Listing,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import dayjs from "dayjs"
import { ReservedCommunityTypes } from "../../../components/browse/FilterDrawerHelpers"

export type StopLightColor = "red" | "yellow"

export interface StopLightRule {
  key: string // stable id, e.g. "seniorBuildingMinimumAge"
  step: string // matches ApplicationConductor step/route name, e.g. "primaryApplicantName"
  light: StopLightColor
  evaluate: (application: Application, listing: Listing) => boolean
  modalTitle: string // translation key
  alertTitle: string // translation key
  body: string // translation key
  editFieldAnchor?: string // element id to scroll/focus on "Update my answer", red light only
}

function validateAge(
  birthDay: string,
  birthMonth: string,
  birthYear: string,
  asOf: dayjs.Dayjs
): boolean {
  if (!birthDay || !birthMonth || !birthYear) {
    return false
  }

  const dateOfBirth = dayjs(`${birthMonth}/${birthDay}/${birthYear}`, "M/D/YYYY")
  if (!dateOfBirth.isValid()) {
    return false
  }

  return dateOfBirth.isAfter(asOf)
}

// For each new rule make sure to add `StopLightBanner` for a field that triggers the rule.
export const stopLightRules: StopLightRule[] = [
  {
    key: "accessibleUnitWaitlistOnly",
    step: "adaHouseholdMembers",
    light: "red",
    evaluate: (application, listing) => {
      if (!listing.accessibleUnitWaitlistOnly) {
        return false
      }
      return !Object.entries(application.accessibility ?? {}).some(
        ([key, value]) => key !== "id" && !!value
      )
    },
    modalTitle: "application.stopLight.accessibleUnitWaitlistOnly.modalTitle",
    alertTitle: "application.stopLight.accessibleUnitWaitlistOnly.alertTitle",
    body: "application.stopLight.accessibleUnitWaitlistOnly.body",
    editFieldAnchor: "app-accessibility",
  },
  {
    key: "senior62PrimaryApplicant",
    step: "primaryApplicantName",
    light: "red",
    evaluate: (application, listing) => {
      if (listing.reservedCommunityTypes?.name !== ReservedCommunityTypes.senior62) {
        return false
      }

      const { birthDay, birthMonth, birthYear } = application.applicant
      return validateAge(birthDay, birthMonth, birthYear, dayjs().subtract(62, "years"))
    },
    modalTitle: "application.stopLight.senior62PrimaryApplicant.modalTitle",
    alertTitle: "application.stopLight.senior62PrimaryApplicant.alertTitle",
    body: "application.stopLight.senior62PrimaryApplicant.body",
    editFieldAnchor: "applicant-date-of-birth",
  },
  {
    key: "senior62HouseholdMembers",
    step: "addMembers",
    light: "red",
    evaluate: (application, listing) => {
      if (listing.reservedCommunityTypes?.name !== ReservedCommunityTypes.senior62) {
        return false
      }

      for (const member of application.householdMember) {
        const { birthDay, birthMonth, birthYear, relationship } = member
        if (
          relationship === HouseholdMemberRelationship.aideOrAttendant ||
          relationship === HouseholdMemberRelationship.liveInAide
        ) {
          continue
        }

        if (validateAge(birthDay, birthMonth, birthYear, dayjs().subtract(62, "years"))) {
          return true
        }
      }

      return false
    },
    modalTitle: "application.stopLight.senior62HouseholdMembers.modalTitle",
    alertTitle: "application.stopLight.senior62HouseholdMembers.alertTitle",
    body: "application.stopLight.senior62HouseholdMembers.body",
    editFieldAnchor: "household-members-list",
  },
]
