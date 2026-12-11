import React, { useContext, useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { t } from "@bloom-housing/ui-components"
import { Card, LoadingState } from "@bloom-housing/ui-seeds"
import { User } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import {
  PageView,
  pushGtmEvent,
  AuthContext,
  BloomCard,
  tIfExists,
} from "@bloom-housing/shared-helpers"
import { UserStatus } from "../../lib/constants"
import {
  accountNameFields,
  dobFields,
  emailFields,
  publicPhoneFields,
  passwordFields,
  AccountSection,
  createNameSubmitHandler,
  createDobSubmitHandler,
  createEmailSubmitHandler,
  createPublicPhoneSubmitHandler,
  createPasswordSubmitHandler,
  AlertMessage,
} from "./AccountFieldHelpers"
import styles from "./EditAccountView.module.scss"

interface EditPublicAccountProps {
  enableSms?: boolean
}

export const EditPublicAccount = ({ enableSms }: EditPublicAccountProps) => {
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const {
    register: nameRegister,
    formState: { errors: nameErrors },
    handleSubmit: nameHandleSubmit,
    clearErrors: clearNameErrors,
  } = useForm()

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const {
    register: dobRegister,
    formState: { errors: dobErrors },
    handleSubmit: dobHandleSubmit,
    watch: dobWatch,
  } = useForm()

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const {
    register: emailRegister,
    formState: { errors: emailErrors },
    handleSubmit: emailHandleSubmit,
    clearErrors: clearEmailErrors,
    setError: setEmailError,
  } = useForm()

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const {
    control: phoneControl,
    formState: { errors: phoneErrors },
    handleSubmit: phoneHandleSubmit,
    clearErrors: clearPhoneErrors,
    setError: setPhoneErrors,
  } = useForm()

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const {
    register: pwdRegister,
    formState: { errors: pwdErrors },
    handleSubmit: pwdHandleSubmit,
  } = useForm()

  const { profile, userService } = useContext(AuthContext)
  const [passwordAlert, setPasswordAlert] = useState<AlertMessage>()
  const [nameAlert, setNameAlert] = useState<AlertMessage>()
  const [dobAlert, setDobAlert] = useState<AlertMessage>()
  const [emailAlert, setEmailAlert] = useState<AlertMessage>()
  const [phoneAlert, setPhoneAlert] = useState<AlertMessage>()
  const [nameLoading, setNameLoading] = useState(false)
  const [birthdateLoading, setBirthdateLoading] = useState(false)
  const [emailLoading, setEmailLoading] = useState(false)
  const [phoneLoading, setPhoneLoading] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [user, setUser] = useState<User>(null)
  const [loading, setLoading] = useState(true)

  const MIN_PASSWORD_LENGTH = 12

  useEffect(() => {
    if (profile) {
      pushGtmEvent<PageView>({
        event: "pageView",
        pageTitle: "Account Settings",
        status: UserStatus.LoggedIn,
      })
      const getUser = async () => {
        const user = await userService.retrieve({ id: profile.id }).catch((err) => {
          console.error(`Error fetching user`)
          throw err
        })
        setUser(user)
        setLoading(false)
      }
      void getUser()
    }
  }, [profile, userService])

  const onNameSubmit = createNameSubmitHandler(
    userService,
    "updatePublic",
    setNameAlert,
    setNameLoading,
    setUser,
    user
  )

  const onBirthdateSubmit = createDobSubmitHandler(
    userService,
    "updatePublic",
    setDobAlert,
    setBirthdateLoading,
    setUser,
    user
  )

  const onEmailSubmit = createEmailSubmitHandler(
    userService,
    "updatePublic",
    setEmailAlert,
    setEmailLoading,
    setUser,
    user,
    () => {
      setEmailError("email", {
        type: "emailOrPhone",
        message: t("errors.emailDeleteError"),
      })
    },
    () => {
      if (phoneErrors.phoneNumber?.type === "phoneNumberDeleteError")
        clearPhoneErrors("phoneNumber")
    }
  )

  const onPhoneSubmit = createPublicPhoneSubmitHandler(
    userService,
    setPhoneAlert,
    setPhoneLoading,
    setUser,
    user,
    () =>
      setPhoneErrors("phoneNumber", {
        type: "emailOrPhone",
        message: t("errors.phoneNumberDeleteError"),
      }),
    () => {
      if (emailErrors.email?.type === "emailDeleteError") clearEmailErrors("email")
    }
  )

  const onPasswordSubmit = createPasswordSubmitHandler(
    userService,
    "updatePublic",
    setPasswordAlert,
    setPasswordLoading,
    setUser,
    user
  )

  return (
    <BloomCard
      iconSymbol="userCircle"
      iconClass={"card-icon"}
      title={t("account.accountSettings")}
      subtitle={t("account.accountSettingsSubtitle")}
      headingPriority={1}
      headingClass={"seeds-large-heading"}
      variant="block"
    >
      <div data-testid="edit-public-account">
        <LoadingState loading={loading}>
          <AccountSection
            alert={nameAlert}
            setAlert={setNameAlert}
            formId="update-name"
            onSubmit={nameHandleSubmit(onNameSubmit)}
            loading={nameLoading}
            buttonId="account-submit-name"
            buttonAriaLabel={`${t("account.settings.update")} ${t("application.name.yourName")}`}
          >
            {accountNameFields(nameErrors, nameRegister, user, clearNameErrors)}
          </AccountSection>

          <AccountSection
            alert={dobAlert}
            setAlert={setDobAlert}
            formId="update-birthdate"
            onSubmit={dobHandleSubmit(onBirthdateSubmit)}
            loading={birthdateLoading}
            buttonId="account-submit-dob"
            buttonAriaLabel={`${t("account.settings.update")} ${t(
              "application.name.yourDateOfBirth"
            )}`}
          >
            {dobFields(dobErrors, dobRegister, dobWatch, user)}
          </AccountSection>

          <AccountSection
            alert={emailAlert}
            setAlert={setEmailAlert}
            formId="update-email"
            onSubmit={emailHandleSubmit(onEmailSubmit)}
            loading={emailLoading}
            buttonId="account-submit-email"
            buttonAriaLabel={`${t("account.settings.update")} ${t(
              "application.name.yourEmailAddress"
            )}`}
          >
            {emailFields(
              emailErrors,
              emailRegister,
              user,
              clearEmailErrors,
              undefined,
              enableSms ? user?.phoneNumber ?? null : undefined
            )}
          </AccountSection>

          {enableSms && (
            <AccountSection
              alert={phoneAlert}
              setAlert={setPhoneAlert}
              formId="update-phone"
              onSubmit={phoneHandleSubmit(onPhoneSubmit)}
              loading={phoneLoading}
              buttonId="account-submit-phone"
              buttonAriaLabel={`${t("account.settings.update")} ${t(
                "application.contact.yourPhoneNumber"
              )}`}
            >
              {publicPhoneFields(phoneErrors, phoneControl, user)}
            </AccountSection>
          )}

          <AccountSection
            alert={passwordAlert}
            setAlert={setPasswordAlert}
            formId="update-password"
            onSubmit={pwdHandleSubmit(onPasswordSubmit)}
            loading={passwordLoading}
            buttonId="account-submit-password"
            buttonAriaLabel={`${t("account.settings.update")} ${t(
              "authentication.createAccount.password"
            )}`}
          >
            {passwordFields(pwdErrors, pwdRegister, MIN_PASSWORD_LENGTH)}
          </AccountSection>
          {tIfExists("account.settings.disclaimer") && (
            <Card.Section divider="inset" className={styles["account-card-settings-section"]}>
              <p className={styles["account-settings-disclaimer"]}>
                {t("account.settings.disclaimer", { contactEmail: t("t.contactEmail") })}
              </p>
            </Card.Section>
          )}
        </LoadingState>
      </div>
    </BloomCard>
  )
}
