import React from "react"
import userEvent from "@testing-library/user-event"
import { useRouter } from "next/router"
import { user } from "@bloom-housing/shared-helpers/__tests__/testHelpers"
import { AuthContext, tIfExists } from "@bloom-housing/shared-helpers"
import {
  FeatureFlag,
  FeatureFlagEnum,
  Jurisdiction,
  User,
  UserService,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import Edit from "../../../src/pages/account/edit"
import { render, screen, waitFor } from "../../testUtils"

jest.mock("next/router", () => ({
  useRouter: jest.fn(),
}))

jest.mock("@bloom-housing/shared-helpers", () => {
  const actual = jest.requireActual("@bloom-housing/shared-helpers")
  return {
    ...actual,
    tIfExists: jest.fn(actual.tIfExists),
  }
})

const mockUserService = {
  retrieve: jest.fn(),
  updatePublic: jest.fn(),
}

const renderEditPage = (userOverrides = {}, enableSms = false) => {
  const testUser = {
    ...user,
    firstName: "First",
    middleName: "Middle",
    lastName: "Last",
    email: "first.last@bloom.com",
    isAdvocate: false,
    isApproved: true,
    listings: [],
    jurisdictions: [],
    ...userOverrides,
  }

  mockUserService.retrieve.mockResolvedValue(testUser)

  return render(
    <AuthContext.Provider
      value={{
        profile: testUser as unknown as User,
        userService: mockUserService as unknown as UserService,
      }}
    >
      <Edit
        agencies={[]}
        jurisdiction={
          {
            featureFlags: [
              { name: FeatureFlagEnum.enableSmsAccounts, active: enableSms } as FeatureFlag,
            ],
          } as Jurisdiction
        }
      />
    </AuthContext.Provider>
  )
}

describe("EditPublicAccount", () => {
  let consoleWarnSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleWarnSpy = jest.spyOn(console, "warn").mockImplementation(() => undefined)
    ;(useRouter as jest.Mock).mockReturnValue({
      pathname: "/",
      query: {},
      push: jest.fn(),
      back: jest.fn(),
      replace: jest.fn(),
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it("loads the user and renders all public account sections", async () => {
    renderEditPage()

    await waitFor(() => {
      expect(mockUserService.retrieve).toHaveBeenCalledWith({ id: "user_1" })
    })

    // These are the IDs of the form sections we expect to appear
    await waitFor(() => {
      expect(document.getElementById("update-name")).toBeInTheDocument()
      expect(document.getElementById("update-birthdate")).toBeInTheDocument()
      expect(document.getElementById("update-email")).toBeInTheDocument()
      expect(document.getElementById("update-password")).toBeInTheDocument()
    })
  })

  describe("Name form", () => {
    it("should update name successfully", async () => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { phoneNumber, ...userWithoutPhone } = user
      const updatedUser = {
        ...userWithoutPhone,
        firstName: "Jane",
        lastName: "Smith",
        listings: [],
        jurisdictions: [],
      }
      mockUserService.updatePublic.mockResolvedValue(updatedUser)

      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("First")).toBeInTheDocument()
      })

      const firstNameField = screen.getByLabelText("First or given name", { selector: "input" })
      const lastNameField = screen.getByLabelText("Last or family name", { selector: "input" })
      const updateButton = document.getElementById("account-submit-name")

      await userEvent.clear(firstNameField)
      await userEvent.type(firstNameField, "Jane")
      await userEvent.clear(lastNameField)
      await userEvent.type(lastNameField, "Smith")
      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(mockUserService.updatePublic).toHaveBeenCalledWith({
          body: expect.objectContaining(updatedUser),
        })
      })
    })

    it("should handle name update errors", async () => {
      mockUserService.updatePublic.mockRejectedValue(new Error("Server error"))

      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("First")).toBeInTheDocument()
      })

      const updateButton = document.getElementById("account-submit-name")

      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(
          screen.getByText(
            /There was an error. Please try again, or contact support at [a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,} for help/
          )
        ).toBeInTheDocument()
      })

      expect(consoleWarnSpy).toHaveBeenCalled()
    })
  })

  describe("Date of birth form", () => {
    it("should update date of birth successfully", async () => {
      const updatedUser = {
        ...user,
        dob: new Date("1990-05-15"),
        listings: [],
        jurisdictions: [],
      }
      mockUserService.updatePublic.mockResolvedValue(updatedUser)

      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("First")).toBeInTheDocument()
      })

      const dayField = screen.getByLabelText("Day", { selector: "input" })
      const monthField = screen.getByLabelText("Month", { selector: "input" })
      const yearField = screen.getByLabelText("Year", { selector: "input" })
      const updateButton = document.getElementById("account-submit-dob")

      await userEvent.clear(monthField)
      await userEvent.type(monthField, "05")
      await userEvent.clear(dayField)
      await userEvent.type(dayField, "15")
      await userEvent.clear(yearField)
      await userEvent.type(yearField, "1990")

      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(mockUserService.updatePublic).toHaveBeenCalledWith({
          body: expect.objectContaining({
            dob: new Date("1990-05-15"),
          }),
        })
      })
    })

    it("should handle date of birth update errors", async () => {
      mockUserService.updatePublic.mockRejectedValue(new Error("Server error"))

      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("First")).toBeInTheDocument()
      })

      const dayField = screen.getByLabelText("Day", { selector: "input" })
      const monthField = screen.getByLabelText("Month", { selector: "input" })
      const yearField = screen.getByLabelText("Year", { selector: "input" })
      const updateButton = document.getElementById("account-submit-dob")

      await userEvent.clear(monthField)
      await userEvent.type(monthField, "01")
      await userEvent.clear(dayField)
      await userEvent.type(dayField, "01")
      await userEvent.clear(yearField)
      await userEvent.type(yearField, "1990")
      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(
          screen.getByText(
            /There was an error. Please try again, or contact support at [a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,} for help/
          )
        ).toBeInTheDocument()
      })

      expect(consoleWarnSpy).toHaveBeenCalled()
    })

    it("should show validation error for invalid date of birth (under 18)", async () => {
      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("First")).toBeInTheDocument()
      })

      // Try to set a date that would make user under 18
      const currentYear = new Date().getFullYear()
      const underageYear = currentYear - 16 // 16 years old

      const dayField = screen.getByLabelText("Day", { selector: "input" })
      const monthField = screen.getByLabelText("Month", { selector: "input" })
      const yearField = screen.getByLabelText("Year", { selector: "input" })
      const updateButton = document.getElementById("account-submit-dob")

      await userEvent.clear(monthField)
      await userEvent.type(monthField, "01")
      await userEvent.clear(dayField)
      await userEvent.type(dayField, "01")
      await userEvent.clear(yearField)
      await userEvent.type(yearField, underageYear.toString())

      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(
          screen.getByText("Please enter a valid date of birth, must be 18 or older")
        ).toBeInTheDocument()
      })
    })
  })

  describe("Email form", () => {
    it("should update email successfully", async () => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { phoneNumber, ...userWithoutPhone } = user
      const updatedUser = {
        ...userWithoutPhone,
        email: "first.last@bloom.com",
        newEmail: "new.email@example.com",
        appUrl: "http://localhost",
        listings: [],
        jurisdictions: [],
      }
      mockUserService.updatePublic.mockResolvedValue(updatedUser)

      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("first.last@bloom.com")).toBeInTheDocument()
      })

      const emailField = screen.getByLabelText(/email/i, { selector: "input" })
      const updateButton = document.getElementById("account-submit-email")

      await userEvent.clear(emailField)
      await userEvent.type(emailField, "new.email@example.com")

      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(mockUserService.updatePublic).toHaveBeenCalledWith({
          body: expect.objectContaining(updatedUser),
        })
      })
    })

    it("should show validation errors for invalid email", async () => {
      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("first.last@bloom.com")).toBeInTheDocument()
      })

      const emailField = screen.getByLabelText(/email/i, { selector: "input" })
      const updateButton = document.getElementById("account-submit-email")

      await userEvent.clear(emailField)
      await userEvent.type(emailField, "invalid-email")

      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(screen.getByText(/Please enter a valid email address/i)).toBeInTheDocument()
      })
    })

    it("should require an email when SMS accounts are disabled", async () => {
      renderEditPage({ phoneNumber: "(555) 555-5555" })

      await waitFor(() => {
        expect(screen.getByDisplayValue("first.last@bloom.com")).toBeInTheDocument()
      })

      await userEvent.clear(screen.getByLabelText(/email/i, { selector: "input" }))
      await userEvent.click(document.getElementById("account-submit-email"))

      await waitFor(() => {
        expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument()
      })
      expect(mockUserService.updatePublic).not.toHaveBeenCalled()
    })
  })

  describe("Phone form", () => {
    const getEmailField = () => screen.getByLabelText(/email/i, { selector: "input" })
    const getPhoneField = () => screen.getByRole("textbox", { name: /number/i })

    it("should not render the phone section when SMS accounts are disabled", async () => {
      renderEditPage()

      await waitFor(() => {
        expect(document.getElementById("update-email")).toBeInTheDocument()
      })
      expect(document.getElementById("update-phone")).not.toBeInTheDocument()
    })

    it("should render the phone section when SMS accounts are enabled", async () => {
      renderEditPage({ phoneNumber: "(555) 555-5555" }, true)

      await waitFor(() => {
        expect(document.getElementById("update-phone")).toBeInTheDocument()
      })
      expect(screen.getByDisplayValue("(555) 555-5555")).toBeInTheDocument()
    })

    it("should show a validation error for an invalid phone number", async () => {
      renderEditPage({}, true)

      await waitFor(() => {
        expect(document.getElementById("update-phone")).toBeInTheDocument()
      })

      await userEvent.type(getPhoneField(), "55555")
      await userEvent.click(document.getElementById("account-submit-phone"))

      await waitFor(() => {
        expect(screen.getByText("Please enter a phone number")).toBeInTheDocument()
      })
      expect(mockUserService.updatePublic).not.toHaveBeenCalled()
    })

    it("should update phone number successfully", async () => {
      mockUserService.updatePublic.mockResolvedValue({ ...user, phoneNumber: "(555) 555-5555" })
      renderEditPage({}, true)

      await waitFor(() => {
        expect(document.getElementById("update-phone")).toBeInTheDocument()
      })

      await userEvent.type(getPhoneField(), "5555555555")
      await userEvent.click(document.getElementById("account-submit-phone"))

      await waitFor(() => {
        expect(mockUserService.updatePublic).toHaveBeenCalledWith({
          body: expect.objectContaining({ phoneNumber: "(555) 555-5555" }),
        })
      })
      expect(await screen.findByText("User updated")).toBeInTheDocument()
    })

    it("should allow removing the phone number when the user has an email", async () => {
      mockUserService.updatePublic.mockResolvedValue({ ...user, phoneNumber: null })
      renderEditPage({ phoneNumber: "(555) 555-5555" }, true)

      await waitFor(() => {
        expect(screen.getByDisplayValue("(555) 555-5555")).toBeInTheDocument()
      })

      await userEvent.clear(getPhoneField())
      await userEvent.click(document.getElementById("account-submit-phone"))

      await waitFor(() => {
        expect(mockUserService.updatePublic).toHaveBeenCalledWith({
          body: expect.objectContaining({ phoneNumber: null }),
        })
      })
      expect(await screen.findByText("User updated")).toBeInTheDocument()
    })

    it("should show an error on the phone field when removing the phone number without an email", async () => {
      renderEditPage({ email: null, phoneNumber: "(555) 555-5555" }, true)

      await waitFor(() => {
        expect(screen.getByDisplayValue("(555) 555-5555")).toBeInTheDocument()
      })

      await userEvent.clear(getPhoneField())
      await userEvent.click(document.getElementById("account-submit-phone"))

      await waitFor(() => {
        expect(
          screen.getByText("Please provide an email before clearing your mobile number.")
        ).toBeInTheDocument()
      })
      expect(getPhoneField()).toHaveAttribute("aria-invalid", "true")
      expect(mockUserService.updatePublic).not.toHaveBeenCalled()
    })

    it("should clear the phone field error after the email is successfully updated", async () => {
      mockUserService.updatePublic.mockResolvedValue({
        ...user,
        email: null,
        phoneNumber: "(555) 555-5555",
      })
      renderEditPage({ email: null, phoneNumber: "(555) 555-5555" }, true)

      await waitFor(() => {
        expect(screen.getByDisplayValue("(555) 555-5555")).toBeInTheDocument()
      })

      await userEvent.clear(getPhoneField())
      await userEvent.click(document.getElementById("account-submit-phone"))

      expect(
        await screen.findByText("Please provide an email before clearing your mobile number.")
      ).toBeInTheDocument()

      await userEvent.type(getEmailField(), "new.email@example.com")
      await userEvent.click(document.getElementById("account-submit-email"))

      await waitFor(() => {
        expect(mockUserService.updatePublic).toHaveBeenCalledWith({
          body: expect.objectContaining({ newEmail: "new.email@example.com" }),
        })
      })
      await waitFor(() => {
        expect(
          screen.queryByText("Please provide an email before clearing your mobile number.")
        ).not.toBeInTheDocument()
      })
    })

    it("should show a phone validation alert when the API rejects the phone number", async () => {
      mockUserService.updatePublic.mockRejectedValue({
        response: { data: { message: ["phoneNumber must be a valid phone number"] } },
      })
      renderEditPage({}, true)

      await waitFor(() => {
        expect(document.getElementById("update-phone")).toBeInTheDocument()
      })

      await userEvent.type(getPhoneField(), "5555555555")
      await userEvent.click(document.getElementById("account-submit-phone"))

      expect(await screen.findByText("Please enter a valid phone number")).toBeInTheDocument()
      expect(consoleWarnSpy).toHaveBeenCalled()
    })

    it("should show a generic error alert when the phone update fails", async () => {
      mockUserService.updatePublic.mockRejectedValue(new Error("Server error"))
      renderEditPage({}, true)

      await waitFor(() => {
        expect(document.getElementById("update-phone")).toBeInTheDocument()
      })

      await userEvent.type(getPhoneField(), "5555555555")
      await userEvent.click(document.getElementById("account-submit-phone"))

      await waitFor(() => {
        expect(
          screen.getByText(
            /There was an error. Please try again, or contact support at [a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,} for help/
          )
        ).toBeInTheDocument()
      })
      expect(consoleWarnSpy).toHaveBeenCalled()
    })

    it("should allow removing the email when the user has a phone number", async () => {
      mockUserService.updatePublic.mockResolvedValue({ ...user, phoneNumber: "(555) 555-5555" })
      renderEditPage({ phoneNumber: "(555) 555-5555" }, true)

      await waitFor(() => {
        expect(screen.getByDisplayValue("first.last@bloom.com")).toBeInTheDocument()
      })

      await userEvent.clear(getEmailField())
      await userEvent.click(document.getElementById("account-submit-email"))

      await waitFor(() => {
        expect(mockUserService.updatePublic).toHaveBeenCalledWith({
          body: expect.objectContaining({ newEmail: "" }),
        })
      })
      expect(
        screen.queryByText("Please provide a mobile number before clearing your email.")
      ).not.toBeInTheDocument()
    })

    it("should show an error on the email field when removing the email without a phone number", async () => {
      renderEditPage({ phoneNumber: null }, true)

      await waitFor(() => {
        expect(screen.getByDisplayValue("first.last@bloom.com")).toBeInTheDocument()
      })

      await userEvent.clear(getEmailField())
      await userEvent.click(document.getElementById("account-submit-email"))

      await waitFor(() => {
        expect(
          screen.getByText("Please provide a mobile number before clearing your email.")
        ).toBeInTheDocument()
      })
      expect(getEmailField()).toHaveAttribute("aria-invalid", "true")
      expect(mockUserService.updatePublic).not.toHaveBeenCalled()
    })
  })

  describe("Password form", () => {
    it("should update password successfully", async () => {
      const updatedUser = { ...user, listings: [], jurisdictions: [] }
      mockUserService.updatePublic.mockResolvedValue(updatedUser)

      renderEditPage()

      await waitFor(() => {
        expect(
          screen.getByLabelText(/current password/i, { selector: "input" })
        ).toBeInTheDocument()
      })

      const currentPasswordField = screen.getByLabelText(/current password/i, { selector: "input" })
      const newPasswordField = screen.getByLabelText(/^new password$/i, { selector: "input" })
      const updateButton = document.getElementById("account-submit-password")

      await userEvent.type(currentPasswordField, "currentPassword123!")
      await userEvent.type(newPasswordField, "newPassword123!")
      await userEvent.click(updateButton)

      expect(mockUserService.updatePublic).toHaveBeenCalled()

      const passwordInput = screen.getByLabelText(/^new password$/i, { selector: "input" })
      expect(passwordInput).toHaveAttribute("type", "password")
      await userEvent.click(document.getElementById("password-show-password"))
      expect(passwordInput).toHaveAttribute("type", "text")
    })

    it("should show error when password fields are empty", async () => {
      renderEditPage()

      await waitFor(() => {
        expect(
          screen.getByLabelText(/current password/i, { selector: "input" })
        ).toBeInTheDocument()
      })

      const updateButton = document.getElementById("account-submit-password")

      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(screen.getByText(/Password fields may not be empty/i)).toBeInTheDocument()
      })
    })

    it("should show error when current password is incorrect", async () => {
      mockUserService.updatePublic.mockRejectedValue({
        response: { status: 401 },
      })

      renderEditPage()

      await waitFor(() => {
        expect(
          screen.getByLabelText(/current password/i, { selector: "input" })
        ).toBeInTheDocument()
      })

      const currentPasswordField = screen.getByLabelText(/current password/i, { selector: "input" })
      const newPasswordField = screen.getByLabelText(/^new password$/i, { selector: "input" })
      const updateButton = document.getElementById("account-submit-password")

      await userEvent.type(currentPasswordField, "wrongPassword")
      await userEvent.type(newPasswordField, "newPassword123!")

      await userEvent.click(updateButton)

      await waitFor(() => {
        expect(screen.getByText(/Invalid current password. Please try again./i)).toBeInTheDocument()
      })

      expect(consoleWarnSpy).toHaveBeenCalled()
    })
  })

  describe("Disclaimer section", () => {
    beforeEach(() => {
      ;(tIfExists as jest.Mock).mockReset()
    })

    it("renders disclaimer when account.settings.disclaimer string exists", async () => {
      ;(tIfExists as jest.Mock).mockReturnValue("Disclaimer text")

      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("First")).toBeInTheDocument()
      })

      expect(screen.getByText(/You can contact Bloomington/i)).toBeInTheDocument()
    })

    it("does not render disclaimer when account.settings.disclaimer string does not exist", async () => {
      ;(tIfExists as jest.Mock).mockReturnValue(null)

      renderEditPage()

      await waitFor(() => {
        expect(screen.getByDisplayValue("First")).toBeInTheDocument()
      })

      expect(screen.queryByText(/You can contact Bloomington/i)).not.toBeInTheDocument()
    })
  })
})
