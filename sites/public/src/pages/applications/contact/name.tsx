import React, { useContext, useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/router"
import {
  AuthContext,
  Form,
  OnClientSide,
  PageView,
  emailRegex,
  pushGtmEvent,
} from "@bloom-housing/shared-helpers"
import { DOBField, Field, t } from "@bloom-housing/ui-components"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import { ApplicationPreviewBanner } from "../../../components/applications/ApplicationPreviewBanner"
import ApplicationFormLayout, {
  ApplicationAlertBox,
  onFormError,
} from "../../../layouts/application-form"
import FormsLayout from "../../../layouts/forms"
import { useStopLightBanners } from "../../../lib/applications/stopLights/useStopLightBanners"
import { useStopLightGate } from "../../../lib/applications/stopLights/useStopLightGate"
import { UserStatus } from "../../../lib/constants"
import { useFormConductor } from "../../../lib/hooks"
import { sharedGetStaticProps } from "../../../lib/sharedPageProps"
import {
  PrimaryApplicantNameForm,
  PrimaryApplicantNameSave,
} from "../../../lib/applications/stepSaveTypes"

type PrimaryApplicantNameFormValues = { applicant: PrimaryApplicantNameForm }

const ApplicationName = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("primaryApplicantName")
  const [autofilled, setAutofilled] = useState(false)
  const isAdvocate = conductor?.config?.isAdvocate

  const currentPageSection = 1

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, handleSubmit, watch, errors, trigger, clearErrors, getValues } =
    useForm<PrimaryApplicantNameFormValues>({
      shouldFocusError: false,
      defaultValues: {
        applicant: {
          emailAddress: application.applicant.emailAddress,
          noEmail: application.applicant.noEmail,
        },
      },
    })
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "primaryApplicantName",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur } = useStopLightBanners(
    "primaryApplicantName",
    application,
    listing,
    enabledRuleKeys,
    () => buildPendingSave(getValues())
  )

  function buildPendingSave(data: PrimaryApplicantNameFormValues): PrimaryApplicantNameSave {
    return { applicant: { ...application.applicant, ...data.applicant } }
  }

  const onSubmit = async (data: PrimaryApplicantNameFormValues) => {
    const validation = await trigger()
    if (!validation) return

    const pendingSave = buildPendingSave(data)
    guardSubmit(pendingSave, () => {
      conductor.currentStep.save(pendingSave)
      conductor.routeToNextOrReturnUrl()
    })
  }

  const onError = () => {
    onFormError()
  }

  const emailPresent: string = watch("applicant.emailAddress")
  const noEmail: boolean = watch("applicant.noEmail")
  const clientLoaded = OnClientSide()
  if (!autofilled && clientLoaded && application.autofilled) setAutofilled(true)
  const emailErrorMessage =
    errors.applicant?.emailAddress?.type === "advocateEmail"
      ? t("errors.advocateEmailAddressError")
      : t("errors.emailAddressError")

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - Contact Name",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.primaryApplicantName")} - ${t("listings.apply.applyOnline")} - ${
        listing?.name
      }`}
    >
      <Form onSubmit={handleSubmit(onSubmit, onError)} onBlur={onFieldBlur}>
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.name.title")}
          progressNavProps={{
            currentPageSection: currentPageSection,
            completedSections: application.completedSections,
            labels: conductor.config.sections.map((label) => t(`t.${label}`)),
            mounted: OnClientSide(),
          }}
          backLink={{
            url: autofilled ? `/applications/start/autofill` : `/applications/start/what-to-expect`,
          }}
          conductor={conductor}
          stopLights={stopLights}
        >
          <ApplicationAlertBox errors={errors} />
          <CardSection divider={"inset"}>
            <div id={"application-initial-page"}>
              <fieldset>
                <legend
                  className={`text__caps-spaced ${errors.applicant?.firstName ? "text-alert" : ""}`}
                >
                  {t("application.name.yourName")}
                </legend>

                <Field
                  name="applicant.firstName"
                  label={t("application.name.firstOrGivenName")}
                  defaultValue={application.applicant.firstName}
                  validation={{ required: true, maxLength: 64 }}
                  error={!!errors.applicant?.firstName}
                  errorMessage={
                    errors.applicant?.firstName?.type === "maxLength"
                      ? t("errors.maxLength", { length: 64 })
                      : t("errors.givenNameError")
                  }
                  register={register}
                  dataTestId={"app-primary-first-name"}
                />

                <Field
                  name="applicant.middleName"
                  label={t("application.name.middleNameOptional")}
                  defaultValue={application.applicant.middleName}
                  register={register}
                  dataTestId={"app-primary-middle-name"}
                  validation={{ maxLength: 64 }}
                  error={!!errors.applicant?.middleName}
                  errorMessage={t("errors.maxLength", { length: 64 })}
                />

                <Field
                  name="applicant.lastName"
                  label={t("application.name.lastOrFamilyName")}
                  defaultValue={application.applicant.lastName}
                  validation={{ required: true, maxLength: 64 }}
                  error={!!errors.applicant?.lastName}
                  errorMessage={
                    errors.applicant?.lastName?.type === "maxLength"
                      ? t("errors.maxLength", { length: 64 })
                      : t("errors.familyNameError")
                  }
                  register={register}
                  dataTestId={"app-primary-last-name"}
                />
              </fieldset>
            </div>
          </CardSection>
          <CardSection divider={"inset"}>
            <DOBField
              defaultDOB={{
                birthDay: application.applicant.birthDay,
                birthMonth: application.applicant.birthMonth,
                birthYear: application.applicant.birthYear,
              }}
              register={register}
              required={true}
              error={errors.applicant}
              name="applicant"
              id="applicant.dateOfBirth"
              watch={watch}
              validateAge18={true}
              errorMessage={t("errors.dateOfBirthErrorAge")}
              label={t("application.name.yourDateOfBirth")}
            />
            <p className={"field-sub-note"}>{t("application.name.dobHelper")}</p>
          </CardSection>
          <CardSection divider={"flush"} className={"border-none"}>
            <fieldset>
              <legend
                className={`text__caps-spaced ${
                  errors.applicant?.emailAddress ? "text-alert" : ""
                }`}
              >
                {t("application.name.yourEmailAddress")}
              </legend>

              <p className="field-note mb-4">{t("application.name.emailPrivacy")}</p>

              <Field
                type="email"
                name="applicant.emailAddress"
                label={t("application.name.yourEmailAddress")}
                readerOnly={true}
                defaultValue={application.applicant.emailAddress}
                validation={{
                  required: !noEmail,
                  pattern: emailRegex,
                  validate: {
                    advocateEmail: (value: string) => {
                      if (!isAdvocate || !value || !profile?.email) return true
                      return value.trim().toLowerCase() !== profile.email.trim().toLowerCase()
                    },
                  },
                }}
                error={!!errors.applicant?.emailAddress}
                errorMessage={emailErrorMessage}
                register={register}
                onChange={() => clearErrors("applicant.emailAddress")}
                disabled={clientLoaded && noEmail}
                dataTestId={"app-primary-email"}
                subNote={"example@mail.com"}
              />

              <Field
                type="checkbox"
                id="noEmail"
                name="applicant.noEmail"
                label={t("application.name.noEmailAddress")}
                primary={true}
                register={register}
                disabled={clientLoaded && emailPresent?.length > 0}
                onChange={(e) => {
                  if (e.target.checked) clearErrors("applicant.emailAddress")
                }}
                inputProps={{
                  defaultChecked: clientLoaded && noEmail,
                }}
                dataTestId={"app-primary-no-email"}
              />
            </fieldset>
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationName

export const getStaticProps = sharedGetStaticProps
