import React from "react"
import { setupServer } from "msw/lib/node"
import { rest } from "msw"
import { AuthContext } from "@bloom-housing/shared-helpers"
import { JurisdictionsService } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { user } from "@bloom-housing/shared-helpers/__tests__/testHelpers"
import { fireEvent, mockNextRouter, render, screen, waitFor, within } from "../../testUtils"
import Configuration from "../../../src/pages/admin/configuration"

const server = setupServer()

beforeAll(() => {
  server.listen()
  mockNextRouter()
})

afterEach(() => {
  server.resetHandlers()
  window.sessionStorage.clear()
})

afterAll(() => server.close())

const jurisdictions = [
  { id: "juris1", name: "jurisdiction 1" },
  { id: "juris2", name: "jurisdiction 2" },
]

describe("admin configuration access", () => {
  const renderWithRoles = (userRoles: Record<string, boolean>) => {
    const { pushMock } = mockNextRouter()
    const list = jest.fn().mockResolvedValue([])
    render(
      <AuthContext.Provider
        value={{
          profile: { ...user, userRoles },
          doJurisdictionsHaveFeatureFlagOn: () => false,
          jurisdictionsService: { list } as unknown as JurisdictionsService,
        }}
      >
        <Configuration />
      </AuthContext.Provider>
    )
    return { pushMock, list }
  }

  it("sends an admin who is not a superadmin to unauthorized without loading jurisdictions", () => {
    const { pushMock, list } = renderWithRoles({ isAdmin: true })

    expect(pushMock).toHaveBeenCalledWith("/unauthorized")
    expect(list).not.toHaveBeenCalled()
  })

  it("loads the jurisdictions for a superadmin", async () => {
    const { pushMock, list } = renderWithRoles({ isAdmin: true, isSuperAdmin: true })

    await waitFor(() => expect(list).toHaveBeenCalled())
    expect(pushMock).not.toHaveBeenCalled()
  })
})

describe("admin configuration", () => {
  const configuredJurisdiction = {
    ...jurisdictions[0],
    publicUrl: "https://public.example.com",
    notificationsSignUpUrl: "https://signup.example.com",
    minimumListingPublishImagesRequired: 2,
    whatToExpect: "<p>What to expect</p>",
    whatToExpectAdditionalText: "<p>Additional text</p>",
    whatToExpectUnderConstruction: "<p>Under construction</p>",
    emailFromAddress: "Bloomington <no-reply@example.com>",
    allowSingleUseCodeLogin: true,
    duplicateListingPermissions: ["admin", "jurisdictionAdmin"],
    partnerTerms: "Partner terms text",
    referralSummaryDefault: "Referral summary text",
    rentalAssistanceDefault: "Rental assistance text",
    regions: ["North", "South"],
    requiredListingFields: ["name", "units"],
    languages: ["en", "es"],
    listingApprovalPermissions: ["admin"],
    visibleAccessibilityPriorityTypes: ["mobility"],
    visibleNeighborhoodAmenities: ["schools"],
    visibleSpokenLanguages: ["english"],
    visibleApplicationAccessibilityFeatures: ["hearing"],
    visibleHouseholdMemberRelationships: ["spouse"],
    raceEthnicityConfiguration: { options: [{ id: "asian" }] },
    listingFeaturesConfiguration: null,
  }

  const setupConfigurationServer = (requestSpy: jest.Mock) => {
    window.URL.createObjectURL = jest.fn()
    document.cookie = "access-token-available=True"
    server.events.removeAllListeners()
    server.events.on("request:start", (request) => {
      if (request.method === "PUT" && request.url.pathname.includes("/jurisdictions/")) {
        requestSpy(request.body)
      }
    })
    server.use(
      rest.get("http://localhost/api/adapter/user", (_req, res, ctx) => {
        return res(
          ctx.json({
            id: "user1",
            userRoles: { id: "user1", isAdmin: true, isPartner: false, isSuperAdmin: true },
          })
        )
      }),
      rest.post("http://localhost:3100/auth/token", (_req, res, ctx) => {
        return res(ctx.json(""))
      }),
      rest.get("http://localhost/api/adapter/jurisdictions", (_req, res, ctx) => {
        return res(ctx.json([configuredJurisdiction, ...jurisdictions.slice(1)]))
      }),
      rest.put("http://localhost/api/adapter/jurisdictions/:id", (_req, res, ctx) => {
        return res(ctx.json(configuredJurisdiction))
      })
    )
  }

  const openConfigurationDrawer = async () => {
    render(<Configuration />)
    await screen.findByRole("cell", { name: "jurisdiction 1" })
    expect(screen.getByRole("heading", { level: 1, name: "Admin" })).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Jurisdiction configuration" })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Edit jurisdiction 1" }))
    expect(
      await screen.findByRole("heading", { level: 1, name: "jurisdiction 1" })
    ).toBeInTheDocument()
  }

  it("should display the current configuration for a jurisdiction", async () => {
    setupConfigurationServer(jest.fn())
    await openConfigurationDrawer()

    expect(screen.getByLabelText("Public site URL")).toHaveValue("https://public.example.com")
    expect(screen.getByLabelText("Notifications sign up URL")).toHaveValue(
      "https://signup.example.com"
    )
    expect(screen.getByLabelText("Minimum images required to publish a listing")).toHaveValue(2)
    expect(screen.getByLabelText("What to expect default")).toHaveValue("<p>What to expect</p>")
    expect(screen.getByLabelText("What to expect additional text default")).toHaveValue(
      "<p>Additional text</p>"
    )
    expect(screen.getByLabelText("What to expect under construction default")).toHaveValue(
      "<p>Under construction</p>"
    )
    expect(screen.getByLabelText("Email from address")).toHaveValue(
      "Bloomington <no-reply@example.com>"
    )
    expect(screen.getByRole("checkbox", { name: "Allow single use code login" })).toBeChecked()
    const duplicatePermissions = screen.getByRole("group", {
      name: "Duplicate listing permissions",
    })
    expect(within(duplicatePermissions).getByRole("checkbox", { name: "admin" })).toBeChecked()
    expect(
      within(duplicatePermissions).getByRole("checkbox", { name: "jurisdictionAdmin" })
    ).toBeChecked()
    expect(
      within(duplicatePermissions).getByRole("checkbox", { name: "partner" })
    ).not.toBeChecked()
    expect(screen.getByLabelText("Partner terms")).toHaveValue("Partner terms text")
    expect(screen.getByLabelText("Regions")).toHaveValue("North\nSouth")
    expect(screen.getByLabelText("Required listing fields")).toHaveValue("name\nunits")

    const languages = screen.getByRole("group", { name: "Languages" })
    expect(within(languages).getByRole("checkbox", { name: "en" })).toBeChecked()
    expect(within(languages).getByRole("checkbox", { name: "es" })).toBeChecked()
    expect(within(languages).getByRole("checkbox", { name: "vi" })).not.toBeChecked()

    expect(JSON.parse(screen.getByLabelText("Race and ethnicity configuration").value)).toEqual({
      options: [{ id: "asian" }],
    })
    expect(screen.getByLabelText("Listing features configuration")).toHaveValue("")
  })

  it("should save the configuration with the jurisdiction's name", async () => {
    const requestSpy = jest.fn()
    setupConfigurationServer(requestSpy)
    await openConfigurationDrawer()

    fireEvent.change(screen.getByLabelText("Regions"), {
      target: { value: "North\n  East \n\nWest" },
    })
    fireEvent.change(screen.getByLabelText("Minimum images required to publish a listing"), {
      target: { value: "5" },
    })
    const languages = screen.getByRole("group", { name: "Languages" })
    fireEvent.click(within(languages).getByRole("checkbox", { name: "es" }))
    fireEvent.change(screen.getByLabelText("Race and ethnicity configuration"), {
      target: { value: "" },
    })
    fireEvent.change(screen.getByLabelText("Email from address"), {
      target: { value: "Bloomington <hello@example.com>" },
    })
    fireEvent.change(screen.getByLabelText("What to expect under construction default"), {
      target: { value: "<p>Coming soon</p>" },
    })
    fireEvent.click(screen.getByRole("checkbox", { name: "Allow single use code login" }))
    fireEvent.click(
      within(screen.getByRole("group", { name: "Duplicate listing permissions" })).getByRole(
        "checkbox",
        { name: "jurisdictionAdmin" }
      )
    )

    fireEvent.click(screen.getByRole("button", { name: "Save" }))

    await waitFor(() => expect(requestSpy).toHaveBeenCalledTimes(1))
    const body = requestSpy.mock.calls[0][0]
    expect(body).toEqual({
      id: "juris1",
      name: "jurisdiction 1",
      allowSingleUseCodeLogin: false,
      emailFromAddress: "Bloomington <hello@example.com>",
      languages: ["en"],
      listingApprovalPermissions: ["admin"],
      duplicateListingPermissions: ["admin"],
      visibleAccessibilityPriorityTypes: ["mobility"],
      visibleNeighborhoodAmenities: ["schools"],
      visibleSpokenLanguages: ["english"],
      visibleApplicationAccessibilityFeatures: ["hearing"],
      visibleHouseholdMemberRelationships: ["spouse"],
      minimumListingPublishImagesRequired: 5,
      notificationsSignUpUrl: "https://signup.example.com",
      partnerTerms: "Partner terms text",
      publicUrl: "https://public.example.com",
      referralSummaryDefault: "Referral summary text",
      rentalAssistanceDefault: "Rental assistance text",
      whatToExpect: "<p>What to expect</p>",
      whatToExpectAdditionalText: "<p>Additional text</p>",
      whatToExpectUnderConstruction: "<p>Coming soon</p>",
      regions: ["North", "East", "West"],
      requiredListingFields: ["name", "units"],
      raceEthnicityConfiguration: null,
      listingFeaturesConfiguration: null,
    })
    // Fields the drawer doesn't manage are never sent
    expect(body.featureFlags).toBeUndefined()
    expect(body.brand).toBeUndefined()
    // Drawer closes after a successful save
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { level: 1, name: "jurisdiction 1" })
      ).not.toBeInTheDocument()
    )
  })

  it("should not save invalid json", async () => {
    const requestSpy = jest.fn()
    setupConfigurationServer(requestSpy)
    await openConfigurationDrawer()

    fireEvent.change(screen.getByLabelText("Listing features configuration"), {
      target: { value: "{ not json" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Save" }))

    expect(await screen.findByText("Enter a valid JSON object")).toBeInTheDocument()
    expect(requestSpy).not.toHaveBeenCalled()
  })
})
