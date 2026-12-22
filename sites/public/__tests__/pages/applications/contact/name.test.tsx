import React from "react"
import { setupServer } from "msw/lib/node"
import { fireEvent, waitFor, within } from "@testing-library/react"
import { mockNextRouter, render } from "../../../testUtils"
import ApplicationName from "../../../../src/pages/applications/contact/name"
import {
  AppSubmissionContext,
  retrieveApplicationConfig,
} from "../../../../src/lib/applications/AppSubmissionContext"
import ApplicationConductor from "../../../../src/lib/applications/ApplicationConductor"
import { AuthContext, blankApplication } from "@bloom-housing/shared-helpers"
import { listing, user } from "@bloom-housing/shared-helpers/__tests__/testHelpers"
import { ReservedCommunityTypes } from "../../../../src/components/browse/FilterDrawerHelpers"

window.scrollTo = jest.fn()

const server = setupServer()
const renderWithAdvocate = () => {
  const conductor = new ApplicationConductor({}, {})
  const applicationConfig = retrieveApplicationConfig(conductor.listing, [])
  conductor.config = {
    ...applicationConfig,
    languages: [],
    featureFlags: [],
    isAdvocate: true,
  }

  return render(
    <AuthContext.Provider
      value={{
        profile: {
          ...user,
          email: "advocate@example.com",
          isAdvocate: true,
          listings: [],
          jurisdictions: [],
        },
      }}
    >
      <AppSubmissionContext.Provider
        value={{
          conductor,
          application: blankApplication,
          listing,
          syncApplication: jest.fn(),
          syncListing: jest.fn(),
        }}
      >
        <ApplicationName />
      </AppSubmissionContext.Provider>
    </AuthContext.Provider>
  )
}

const senior62Listing = {
  ...listing,
  reservedCommunityTypes: { id: "senior62-id", name: ReservedCommunityTypes.senior62 },
}

const renderWithSenior62StopLight = (application = blankApplication) => {
  const conductor = new ApplicationConductor(application, senior62Listing)
  const applicationConfig = retrieveApplicationConfig(conductor.listing, [])
  conductor.config = {
    ...applicationConfig,
    languages: [],
    featureFlags: [],
    enabledStopLightRuleKeys: ["senior62PrimaryApplicant"],
    isAdvocate: false,
  }

  return render(
    <AppSubmissionContext.Provider
      value={{
        conductor,
        application,
        listing: senior62Listing,
        syncApplication: jest.fn(),
        syncListing: jest.fn(),
      }}
    >
      <ApplicationName />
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

  describe("name step", () => {
    it("should render form fields", () => {
      const { getByText, getByTestId } = render(<ApplicationName />)

      expect(getByText("What's your name?")).toBeInTheDocument()
      expect(getByTestId("app-primary-first-name")).toBeInTheDocument()
      expect(getByTestId("app-primary-middle-name")).toBeInTheDocument()
      expect(getByTestId("app-primary-last-name")).toBeInTheDocument()
      expect(getByTestId("dob-field-month")).toBeInTheDocument()
      expect(getByTestId("dob-field-day")).toBeInTheDocument()
      expect(getByTestId("dob-field-year")).toBeInTheDocument()
      expect(getByTestId("app-primary-email")).toBeInTheDocument()
    })

    it("should require form input", async () => {
      const { getByText, findByText } = render(<ApplicationName />)

      fireEvent.click(getByText("Next"))
      expect(
        await findByText("There are errors you'll need to resolve before moving on.")
      ).toBeInTheDocument()
      expect(getByText("Please enter a given name")).toBeInTheDocument()
      expect(getByText("Please enter a family name")).toBeInTheDocument()
      expect(
        getByText("Please enter a valid date of birth, must be 18 or older")
      ).toBeInTheDocument()
      expect(getByText("Please enter an email address")).toBeInTheDocument()
    })

    it("should disable email field if user indicates they don't have an email", async () => {
      const { getByText, findByTestId, getByTestId } = render(<ApplicationName />)

      expect(getByTestId("app-primary-email")).toBeEnabled()
      fireEvent.click(getByText("I don't have an email address"))
      expect(await findByTestId("app-primary-email")).toBeDisabled()
    })

    it("should show advocate warning and show error if advocate's own email is entered", async () => {
      const { getByTestId, getByText, findByText } = renderWithAdvocate()

      expect(
        getByText(/You are applying on behalf of a client; please enter your client's information/i)
      ).toBeInTheDocument()
      expect(getByText(/not your own/i)).toBeInTheDocument()

      fireEvent.change(getByTestId("app-primary-email"), {
        target: { value: "advocate@example.com" },
      })
      fireEvent.click(getByText("Next"))

      expect(
        await findByText(
          "It looks like this email is associated with your account; please enter your client's email instead."
        )
      ).toBeInTheDocument()
    })

    describe("senior 62 stop light banner", () => {
      const alertTitle = "Your date of birth shows you're under 62."
      const modalTitle = "You must be 62 or older to apply"
      const modalBody =
        "This is a senior property. You must be 62 or older to apply. If you entered the wrong date of birth, you can update your answer."

      it("shows the banner next to the date of birth once an under 62 date is blurred", async () => {
        const { getByTestId, findByText, queryByText } = renderWithSenior62StopLight()

        expect(queryByText(alertTitle)).not.toBeInTheDocument()

        fireEvent.change(getByTestId("dob-field-month"), { target: { value: "01" } })
        fireEvent.blur(getByTestId("dob-field-month"))
        fireEvent.change(getByTestId("dob-field-day"), { target: { value: "15" } })
        fireEvent.blur(getByTestId("dob-field-day"))
        expect(queryByText(alertTitle)).not.toBeInTheDocument()

        fireEvent.change(getByTestId("dob-field-year"), { target: { value: "1990" } })
        fireEvent.blur(getByTestId("dob-field-year"))

        const banner = await findByText(alertTitle)
        expect(banner).toBeInTheDocument()
        expect(getByTestId("test-div-id").parentElement).toContainElement(banner)
      })

      it("clears the banner once the date of birth is corrected", async () => {
        const { getByTestId, findByText, queryByText } = renderWithSenior62StopLight()

        fireEvent.change(getByTestId("dob-field-month"), { target: { value: "01" } })
        fireEvent.change(getByTestId("dob-field-day"), { target: { value: "15" } })
        fireEvent.change(getByTestId("dob-field-year"), { target: { value: "1990" } })
        fireEvent.blur(getByTestId("dob-field-year"))
        expect(await findByText(alertTitle)).toBeInTheDocument()

        fireEvent.change(getByTestId("dob-field-year"), { target: { value: "1950" } })
        fireEvent.blur(getByTestId("dob-field-year"))

        expect(queryByText(alertTitle)).not.toBeInTheDocument()
      })

      it("shows the modal with the senior 62 title and body when submitting an under 62 date of birth", async () => {
        const { getByTestId, getByText, findByRole, queryByRole } = renderWithSenior62StopLight()

        fireEvent.change(getByTestId("app-primary-first-name"), { target: { value: "Jane" } })
        fireEvent.change(getByTestId("app-primary-last-name"), { target: { value: "Doe" } })
        fireEvent.change(getByTestId("dob-field-month"), { target: { value: "01" } })
        fireEvent.change(getByTestId("dob-field-day"), { target: { value: "15" } })
        fireEvent.change(getByTestId("dob-field-year"), { target: { value: "1990" } })
        fireEvent.change(getByTestId("app-primary-email"), {
          target: { value: "jane@example.com" },
        })
        fireEvent.click(getByText("Next"))
        expect(queryByRole("dialog")).not.toBeInTheDocument()

        fireEvent.click(getByText("Next"))

        const dialog = await findByRole("dialog")
        expect(within(dialog).getByText(modalTitle)).toBeInTheDocument()
        expect(within(dialog).getByText(alertTitle)).toBeInTheDocument()
        expect(within(dialog).getByText(modalBody)).toBeInTheDocument()
        expect(within(dialog).getByRole("button", { name: "Update my answer" })).toBeInTheDocument()
        expect(
          within(dialog).getByRole("button", { name: "Return to listings" })
        ).toBeInTheDocument()
      })

      it("closes the modal when the applicant chooses to update their answer", async () => {
        const { getByTestId, getByText, findByRole, queryByRole } = renderWithSenior62StopLight()

        fireEvent.change(getByTestId("app-primary-first-name"), { target: { value: "Jane" } })
        fireEvent.change(getByTestId("app-primary-last-name"), { target: { value: "Doe" } })
        fireEvent.change(getByTestId("dob-field-month"), { target: { value: "01" } })
        fireEvent.change(getByTestId("dob-field-day"), { target: { value: "15" } })
        fireEvent.change(getByTestId("dob-field-year"), { target: { value: "1990" } })
        fireEvent.change(getByTestId("app-primary-email"), {
          target: { value: "jane@example.com" },
        })
        fireEvent.click(getByText("Next"))

        const dialog = await findByRole("dialog")
        fireEvent.click(within(dialog).getByRole("button", { name: "Update my answer" }))

        await waitFor(() => expect(queryByRole("dialog")).not.toBeInTheDocument())
        expect(getByTestId("dob-field-year")).toBeInTheDocument()
      })
    })
  })
})
