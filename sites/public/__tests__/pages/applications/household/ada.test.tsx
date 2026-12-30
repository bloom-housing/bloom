import React from "react"
import { setupServer } from "msw/lib/node"
import { fireEvent, waitFor } from "@testing-library/react"
import { blankApplication } from "@bloom-housing/shared-helpers"
import {
  ApplicationAccessibilityFeatureEnum,
  Listing,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { t } from "@bloom-housing/ui-components"
import { mockNextRouter, render } from "../../../testUtils"
import ApplicationConductor from "../../../../src/lib/applications/ApplicationConductor"
import {
  AppSubmissionContext,
  retrieveApplicationConfig,
} from "../../../../src/lib/applications/AppSubmissionContext"
import { stopLightRules } from "../../../../src/lib/applications/stopLights/stopLightRules"
import ApplicationAda from "../../../../src/pages/applications/household/ada"

window.scrollTo = jest.fn()

const server = setupServer()
const configuredAdaFeatures = [
  ApplicationAccessibilityFeatureEnum.mobility,
  ApplicationAccessibilityFeatureEnum.vision,
  ApplicationAccessibilityFeatureEnum.hearing,
]

const alternateAdaFeatures = [
  ApplicationAccessibilityFeatureEnum.mobility,
  ApplicationAccessibilityFeatureEnum.hearingAndVision,
  ApplicationAccessibilityFeatureEnum.other,
]

const accessibleWaitlistRule = stopLightRules.find(
  (rule) => rule.key === "accessibleUnitWaitlistOnly"
)

const renderWithConfiguredAdaFeatures = (
  adaFeatures: ApplicationAccessibilityFeatureEnum[],
  options: { listing?: Listing; enabledStopLightRuleKeys?: string[] } = {}
) => {
  const conductor = new ApplicationConductor({}, {})
  const applicationConfig = retrieveApplicationConfig(conductor.listing, [])
  conductor.config = {
    ...conductor.config,
    ...applicationConfig,
    visibleApplicationAccessibilityFeatures: adaFeatures,
    enabledStopLightRuleKeys: options.enabledStopLightRuleKeys ?? [],
  }

  return render(
    <AppSubmissionContext.Provider
      value={{
        conductor,
        application: JSON.parse(JSON.stringify(blankApplication)),
        listing: options.listing ?? ({} as Listing),
        syncApplication: () => {
          return
        },
        syncListing: () => {
          return
        },
      }}
    >
      <ApplicationAda />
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

  describe("ada step", () => {
    it("should render form fields", () => {
      const { getByText, getByTestId } = renderWithConfiguredAdaFeatures(configuredAdaFeatures)

      expect(
        getByText(
          "Do you or anyone in your household need any of the following ADA accessibility features?"
        )
      ).toBeInTheDocument()
      configuredAdaFeatures.forEach((feature) => {
        expect(getByTestId(`app-ada-${feature}`)).toBeInTheDocument()
      })
      expect(getByTestId("app-ada-none")).toBeInTheDocument()
    })

    it("should render alternate ada features", () => {
      const { getByTestId } = renderWithConfiguredAdaFeatures(alternateAdaFeatures)
      alternateAdaFeatures.forEach((feature) => {
        expect(getByTestId(`app-ada-${feature}`)).toBeInTheDocument()
      })
      expect(getByTestId("app-ada-none")).toBeInTheDocument()
    })

    it("should require form input", async () => {
      const { getByText, findByText } = renderWithConfiguredAdaFeatures(configuredAdaFeatures)

      fireEvent.click(getByText("Next"))
      expect(
        await findByText("There are errors you'll need to resolve before moving on.")
      ).toBeInTheDocument()
      expect(getByText("Please select one of the options above.")).toBeInTheDocument()
    })

    it("should uncheck all other boxes when 'No' is selected", async () => {
      const { getByText, getByTestId } = renderWithConfiguredAdaFeatures(configuredAdaFeatures)
      configuredAdaFeatures.forEach((feature) => {
        fireEvent.click(getByText(t(`application.ada.${feature}`)))
      })

      configuredAdaFeatures.forEach((feature) => {
        expect(getByTestId(`app-ada-${feature}`)).toBeChecked()
      })
      await waitFor(() => {
        expect(getByTestId("app-ada-none")).not.toBeChecked()
      })

      fireEvent.click(getByText("No"))

      configuredAdaFeatures.forEach((feature) => {
        expect(getByTestId(`app-ada-${feature}`)).not.toBeChecked()
      })
      expect(getByTestId("app-ada-none")).toBeChecked()
    })

    describe("accessible unit waitlist stop light banner", () => {
      const renderWithWaitlistListing = (accessibleUnitWaitlistOnly: boolean) =>
        renderWithConfiguredAdaFeatures(configuredAdaFeatures, {
          listing: { accessibleUnitWaitlistOnly } as Listing,
          enabledStopLightRuleKeys: ["accessibleUnitWaitlistOnly"],
        })

      it("should not show the banner when the listing is not accessible waitlist only", () => {
        const { getByTestId, queryByText } = renderWithWaitlistListing(false)

        fireEvent.focusOut(getByTestId(`app-ada-${configuredAdaFeatures[0]}`))

        expect(queryByText(t(accessibleWaitlistRule.alertTitle))).not.toBeInTheDocument()
      })

      it("should not show the banner when an accessibility option is selected", async () => {
        const { getByTestId, queryByText } = renderWithWaitlistListing(true)
        const mobility = getByTestId(`app-ada-${configuredAdaFeatures[0]}`)

        fireEvent.click(mobility)
        await waitFor(() => expect(mobility).toBeChecked())
        fireEvent.focusOut(mobility)

        expect(queryByText(t(accessibleWaitlistRule.alertTitle))).not.toBeInTheDocument()
      })

      it("should show the banner when no accessibility option is selected", async () => {
        const { getByTestId, findByText } = renderWithWaitlistListing(true)

        fireEvent.focusOut(getByTestId(`app-ada-${configuredAdaFeatures[0]}`))

        expect(await findByText(t(accessibleWaitlistRule.alertTitle))).toBeInTheDocument()
        expect(await findByText(t(accessibleWaitlistRule.body))).toBeInTheDocument()
      })
    })
  })
})
