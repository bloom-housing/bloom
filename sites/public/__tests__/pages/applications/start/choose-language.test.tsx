import React, { useMemo, useState } from "react"
import { act, fireEvent, waitFor } from "@testing-library/react"
import { AuthContext, blankApplication } from "@bloom-housing/shared-helpers"
import { listing } from "@bloom-housing/shared-helpers/__tests__/testHelpers"
import { LanguagesEnum } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { mockNextRouter, render } from "../../../testUtils"
import ApplicationChooseLanguage from "../../../../src/pages/applications/start/choose-language"
import { AppSubmissionContext } from "../../../../src/lib/applications/AppSubmissionContext"
import ApplicationConductor, {
  loadApplicationFromAutosave,
  loadSavedListing,
} from "../../../../src/lib/applications/ApplicationConductor"

window.scrollTo = jest.fn()

const jurisdiction = {
  id: "jurisdiction-1",
  featureFlags: [],
  languages: [LanguagesEnum.en, LanguagesEnum.es],
  visibleSpokenLanguages: [],
  visibleApplicationAccessibilityFeatures: [],
  visibleHouseholdMemberRelationships: [],
}

// Builds the context the way _app does, so a state change creates a new conductor.
const AppSubmissionProvider = ({ children }: { children: React.ReactNode }) => {
  const [application, setApplication] = useState(
    () => loadApplicationFromAutosave() || JSON.parse(JSON.stringify(blankApplication))
  )
  const [savedListing, setSavedListing] = useState(() => loadSavedListing())
  const conductor = useMemo(
    () => new ApplicationConductor(application, savedListing),
    [application, savedListing]
  )

  return (
    <AppSubmissionContext.Provider
      value={{
        conductor,
        application,
        listing: savedListing,
        syncApplication: setApplication,
        syncListing: setSavedListing,
      }}
    >
      {children}
    </AppSubmissionContext.Provider>
  )
}

// rerender() remounts the page (testUtils' wrapper declares a component inline), so tests that
// need the same mounted page to see a new route re-render it from inside the tree instead.
let rerenderMountedPage: () => void
const MountedPage = () => {
  const [, setRenderCount] = useState(0)
  rerenderMountedPage = () => setRenderCount((count) => count + 1)
  return <ApplicationChooseLanguage />
}

const renderChooseLanguage = (
  retrieveListing = ({ id }, options) =>
    Promise.resolve({
      ...listing,
      id,
      name: `${listing.name} (${options.headers.language})`,
      jurisdictions: { id: jurisdiction.id },
    })
) => {
  const listingsRetrieve = jest.fn().mockImplementation(retrieveListing)
  const page = (
    <AuthContext.Provider
      value={{
        initialStateLoaded: true,
        listingsService: { retrieve: listingsRetrieve },
        jurisdictionsService: { retrieve: jest.fn().mockResolvedValue(jurisdiction) },
      }}
    >
      <AppSubmissionProvider>
        <MountedPage />
      </AppSubmissionProvider>
    </AuthContext.Provider>
  )
  const result = render(page)

  return { ...result, listingsRetrieve, rerenderPage: () => result.rerender(page) }
}

beforeEach(() => {
  window.sessionStorage.clear()
})

describe("choose language step", () => {
  it("loads the listing once before a language is chosen", async () => {
    mockNextRouter({ listingId: listing.id })
    const { findByText, listingsRetrieve } = renderChooseLanguage()

    await findByText("Español")

    expect(listingsRetrieve).toHaveBeenCalledTimes(1)
  })

  it("saves the application and the listing when a language is chosen", async () => {
    const { pushMock } = mockNextRouter({ listingId: listing.id })
    const { findByText } = renderChooseLanguage()

    fireEvent.click(await findByText("Español"))
    await waitFor(() => expect(pushMock).toHaveBeenCalled())

    const savedApplication = JSON.parse(window.sessionStorage.getItem("bloom-app-autosave"))
    const savedListing = JSON.parse(window.sessionStorage.getItem("bloom-app-listing"))
    expect(savedApplication.language).toBe(LanguagesEnum.es)
    expect(savedListing.id).toBe(listing.id)
    expect(savedListing.name).toBe(`${listing.name} (es)`)
  })

  it("starts from a blank application when one is already saved", async () => {
    window.sessionStorage.setItem(
      "bloom-app-autosave",
      JSON.stringify({
        ...blankApplication,
        applicant: { ...blankApplication.applicant, firstName: "Previous" },
      })
    )
    const { pushMock } = mockNextRouter({ listingId: listing.id })
    const { findByText } = renderChooseLanguage()

    fireEvent.click(await findByText("Español"))
    await waitFor(() => expect(pushMock).toHaveBeenCalled())

    const savedApplication = JSON.parse(window.sessionStorage.getItem("bloom-app-autosave"))
    expect(savedApplication.applicant.firstName).toBe("")
  })

  it("starts a new application when the listing changes", async () => {
    const { pushMock } = mockNextRouter({ listingId: listing.id })
    const { findByText, listingsRetrieve, rerenderPage } = renderChooseLanguage()

    fireEvent.click(await findByText("Español"))
    await waitFor(() => expect(pushMock).toHaveBeenCalled())

    mockNextRouter({ listingId: "other-listing" })
    rerenderPage()

    await waitFor(() =>
      expect(listingsRetrieve).toHaveBeenLastCalledWith({ id: "other-listing" }, expect.anything())
    )
    expect(window.sessionStorage.getItem("bloom-app-autosave")).toBeNull()
  })

  it("ignores a superseded listing load that finishes after the current one", async () => {
    const pendingLoads: Record<string, (value: unknown) => void> = {}
    const retrieveListing = ({ id }) =>
      new Promise((resolve) => {
        pendingLoads[id] = () =>
          resolve({
            ...listing,
            id,
            name: `Listing ${id}`,
            jurisdictions: { id: jurisdiction.id },
          })
      })

    const query = { listingId: "listing-a" }
    mockNextRouter(query)
    const { findAllByText, queryAllByText, listingsRetrieve } =
      renderChooseLanguage(retrieveListing)
    await waitFor(() => expect(pendingLoads["listing-a"]).toBeDefined())

    query.listingId = "listing-b"
    act(() => rerenderMountedPage())
    await waitFor(() => expect(pendingLoads["listing-b"]).toBeDefined())

    // Resolve in reverse order: B first, then the stale A.
    await act(async () => {
      pendingLoads["listing-b"](undefined)
      await Promise.resolve()
    })
    expect((await findAllByText("Listing listing-b")).length).toBeGreaterThan(0)

    await act(async () => {
      pendingLoads["listing-a"](undefined)
      // Let the stale load finish its jurisdiction request and any resulting renders.
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(queryAllByText("Listing listing-a")).toHaveLength(0)
    expect(queryAllByText("Listing listing-b").length).toBeGreaterThan(0)
    expect(listingsRetrieve).toHaveBeenCalledTimes(2)
  })
})
