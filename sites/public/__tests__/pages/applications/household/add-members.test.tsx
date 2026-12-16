import React from "react"
import dayjs from "dayjs"
import { setupServer } from "msw/lib/node"
import { fireEvent, within } from "@testing-library/react"
import { blankApplication } from "@bloom-housing/shared-helpers"
import { listing } from "@bloom-housing/shared-helpers/__tests__/testHelpers"
import {
  HouseholdMember,
  HouseholdMemberRelationship,
  Listing,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { mockNextRouter, render } from "../../../testUtils"
import ApplicationAddMembers from "../../../../src/pages/applications/household/add-members"
import ApplicationConductor from "../../../../src/lib/applications/ApplicationConductor"
import {
  AppSubmissionContext,
  retrieveApplicationConfig,
} from "../../../../src/lib/applications/AppSubmissionContext"
import { ReservedCommunityTypes } from "../../../../src/components/browse/FilterDrawerHelpers"

window.scrollTo = jest.fn()

const server = setupServer()

const senior62Listing = {
  ...listing,
  householdSizeMin: null,
  householdSizeMax: null,
  reservedCommunityTypes: { id: "senior62-id", name: ReservedCommunityTypes.senior62 },
} as Listing

const dobParts = (date: dayjs.Dayjs) => ({
  birthMonth: date.format("M"),
  birthDay: date.format("D"),
  birthYear: date.format("YYYY"),
})

const under62 = dayjs().subtract(30, "years")
const over62 = dayjs().subtract(70, "years")

const buildMember = (
  dateOfBirth: dayjs.Dayjs,
  overrides: Partial<HouseholdMember> = {}
): HouseholdMember =>
  ({
    firstName: "Jane",
    lastName: "Doe",
    orderId: 0,
    relationship: HouseholdMemberRelationship.spouse,
    ...dobParts(dateOfBirth),
    ...overrides,
  } as HouseholdMember)

const renderAddMembers = (members: HouseholdMember[], listingOverride = senior62Listing) => {
  const application = {
    ...JSON.parse(JSON.stringify(blankApplication)),
    householdMember: members,
  }
  const conductor = new ApplicationConductor(application, listingOverride)
  const applicationConfig = retrieveApplicationConfig(conductor.listing, [])
  conductor.config = {
    ...applicationConfig,
    languages: [],
    featureFlags: [],
    enabledStopLightRuleKeys: ["senior62HouseholdMembers"],
    isAdvocate: false,
  }

  return render(
    <AppSubmissionContext.Provider
      value={{
        conductor,
        application,
        listing: listingOverride,
        syncApplication: jest.fn(),
        syncListing: jest.fn(),
      }}
    >
      <ApplicationAddMembers />
    </AppSubmissionContext.Provider>
  )
}

beforeAll(() => {
  server.listen()
  mockNextRouter()
})

afterEach(() => server.resetHandlers())

afterAll(() => server.close())

describe("applications pages", () => {
  afterAll(() => {
    jest.clearAllMocks()
  })

  describe("add members step", () => {
    it("should render form fields", () => {
      const { getByText } = render(<ApplicationAddMembers />)

      expect(getByText("Tell us about your household")).toBeInTheDocument()
      expect(getByText("Edit")).toBeInTheDocument()
      expect(getByText("Add Household Member", { exact: false })).toBeInTheDocument()
    })

    describe("senior 62 household members stop light", () => {
      const modalTitle = "Everyone in your household must be 62 or older to apply"
      const alertTitle = "At least one person you added is younger than 62."
      const body =
        "This is a senior property, so everyone who will live in the unit must be 62 or older. The only exception is a live-in aide, someone who lives with you to provide care you need. If you entered the wrong date of birth, or if that person is your live-in aide, you can update your answer."

      const expectTriggered = async (utils: ReturnType<typeof renderAddMembers>) => {
        const banner = await utils.findByText(alertTitle)
        expect(utils.getByTestId("household-members-list")).toContainElement(banner)

        fireEvent.click(utils.getByText("Next"))
        expect(await utils.findByRole("dialog")).toBeInTheDocument()
      }

      const expectNotTriggered = async (utils: ReturnType<typeof renderAddMembers>) => {
        expect(utils.queryByText(alertTitle)).not.toBeInTheDocument()

        fireEvent.click(utils.getByText("Next"))
        await new Promise((resolve) => setTimeout(resolve, 0))
        expect(utils.queryByRole("dialog")).not.toBeInTheDocument()
        expect(utils.queryByText(modalTitle)).not.toBeInTheDocument()
      }

      it("triggers when a household member is under 62", async () => {
        await expectTriggered(renderAddMembers([buildMember(under62)]))
      })

      it("triggers when an under 62 member follows a 62+ member", async () => {
        await expectTriggered(
          renderAddMembers([
            buildMember(over62, { firstName: "Older", orderId: 0 }),
            buildMember(under62, { firstName: "Younger", orderId: 1 }),
          ])
        )
      })

      it.each([
        HouseholdMemberRelationship.aideOrAttendant,
        HouseholdMemberRelationship.liveInAide,
      ])("does not trigger for an under 62 aide with relationship %s", async (relationship) => {
        await expectNotTriggered(renderAddMembers([buildMember(under62, { relationship })]))
      })

      it("does not trigger when only aides are under 62", async () => {
        await expectNotTriggered(
          renderAddMembers([
            buildMember(under62, {
              firstName: "Aide",
              orderId: 0,
              relationship: HouseholdMemberRelationship.aideOrAttendant,
            }),
            buildMember(under62, {
              firstName: "LiveIn",
              orderId: 1,
              relationship: HouseholdMemberRelationship.liveInAide,
            }),
            buildMember(over62, { firstName: "Older", orderId: 2 }),
          ])
        )
      })

      it("does not trigger when there are no household members", async () => {
        await expectNotTriggered(renderAddMembers([]))
      })

      it("does not trigger for a member who is exactly 62", async () => {
        await expectNotTriggered(renderAddMembers([buildMember(dayjs().subtract(62, "years"))]))
      })

      it.each([
        ["a senior 55 listing", { id: "senior55-id", name: ReservedCommunityTypes.senior55 }],
        ["a listing without a reserved community type", null],
      ])("never triggers for %s", async (_, reservedCommunityTypes) => {
        await expectNotTriggered(
          renderAddMembers([buildMember(under62)], {
            ...senior62Listing,
            reservedCommunityTypes,
          } as Listing)
        )
      })

      it("shows the proper copy in the inline alert and the modal", async () => {
        const { getByTestId, getByText, findByRole } = renderAddMembers([buildMember(under62)])

        const membersList = within(getByTestId("household-members-list"))
        expect(await membersList.findByText(alertTitle)).toBeInTheDocument()
        expect(membersList.getByText(body)).toBeInTheDocument()
        expect(membersList.queryByText(modalTitle)).not.toBeInTheDocument()

        fireEvent.click(getByText("Next"))

        const modal = within(await findByRole("dialog"))
        expect(modal.getByText(modalTitle)).toBeInTheDocument()
        expect(modal.getByText(alertTitle)).toBeInTheDocument()
        expect(modal.getByText(body)).toBeInTheDocument()
        expect(modal.getByRole("button", { name: "Return to listings" })).toBeInTheDocument()
        expect(modal.getByRole("button", { name: "Update my answer" })).toBeInTheDocument()
      })
    })
  })
})
