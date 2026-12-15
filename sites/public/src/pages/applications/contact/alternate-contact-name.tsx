import React, { useContext, useEffect } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/router"
import {
  AuthContext,
  Form,
  OnClientSide,
  PageView,
  pushGtmEvent,
} from "@bloom-housing/shared-helpers"
import { Field, t } from "@bloom-housing/ui-components"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import {
  AlternateContactCreate,
  FeatureFlagEnum,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { ApplicationPreviewBanner } from "../../../components/applications/ApplicationPreviewBanner"
import ApplicationFormLayout, {
  ApplicationAlertBox,
  LockIcon,
  onFormError,
} from "../../../layouts/application-form"
import FormsLayout from "../../../layouts/forms"
import { useStopLightBanners } from "../../../lib/applications/stopLights/useStopLightBanners"
import { useStopLightGate } from "../../../lib/applications/stopLights/useStopLightGate"
import { UserStatus } from "../../../lib/constants"
import { isFeatureFlagOn } from "../../../lib/helpers"
import { useFormConductor } from "../../../lib/hooks"
import { sharedGetStaticProps } from "../../../lib/sharedPageProps"
import { AlternateContactNameSave } from "../../../lib/applications/stepSaveTypes"

type AlternateContactNameFormValues = Pick<
  AlternateContactCreate,
  "firstName" | "lastName" | "agency"
>

const ApplicationAlternateContactName = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("alternateContactName")
  const currentPageSection = 1
  const isAdvocate = !!conductor.config?.isAdvocate
  const enableHousingAdvocate = isFeatureFlagOn(
    conductor.config,
    FeatureFlagEnum.enableHousingAdvocate
  )
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, handleSubmit, errors, trigger, getValues } =
    useForm<AlternateContactNameFormValues>({
      shouldFocusError: false,
    })
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "alternateContactName",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur } = useStopLightBanners(
    "alternateContactName",
    application,
    listing,
    enabledRuleKeys,
    () => buildPendingSave(getValues())
  )
  // advocates don't edit the alternate contact here, so their pending save leaves it unchanged
  function buildPendingSave(data: AlternateContactNameFormValues): AlternateContactNameSave {
    return isAdvocate
      ? { alternateContact: application.alternateContact }
      : {
          alternateContact: {
            ...application.alternateContact,
            firstName: data.firstName,
            lastName: data.lastName,
            agency: data.agency,
          },
        }
  }
  const onSubmit = async (data: AlternateContactNameFormValues) => {
    const validation = await trigger()
    if (!validation) return

    const pendingSave = buildPendingSave(data)
    guardSubmit(pendingSave, () => {
      if (!isAdvocate) {
        application.alternateContact.firstName = data.firstName
        application.alternateContact.lastName = data.lastName
        application.alternateContact.agency = data.agency
      }
      conductor.sync()
      conductor.routeToNextOrReturnUrl()
    })
  }
  const onError = () => {
    onFormError()
  }

  useEffect(() => {
    if (!isAdvocate || !profile) return
    application.alternateContact.firstName = profile.firstName || ""
    application.alternateContact.lastName = profile.lastName || ""
    application.alternateContact.agency = profile?.agency?.name || ""
    conductor.sync()
  }, [isAdvocate, profile, application, conductor])

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - Alternate Contact Name",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.alternateContactName")} - ${t("listings.apply.applyOnline")} - ${
        listing?.name
      }`}
    >
      <Form
        id="applications-contact-alternate-name"
        onSubmit={handleSubmit(onSubmit, onError)}
        onBlur={onFieldBlur}
      >
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.alternateContact.name.title")}
          progressNavProps={{
            currentPageSection: currentPageSection,
            completedSections: application.completedSections,
            labels: conductor.config.sections.map((label) => t(`t.${label}`)),
            mounted: OnClientSide(),
          }}
          backLink={{
            url: conductor.determinePreviousUrl(),
          }}
          conductor={conductor}
          stopLights={stopLights}
        >
          <ApplicationAlertBox errors={errors} />
          <CardSection divider={"flush"} className={"border-none"}>
            <fieldset>
              <legend className="text__caps-spaced">
                <LockIcon locked={isAdvocate} />
                {t("application.alternateContact.name.alternateContactFormLabel")}
              </legend>
              <Field
                id="firstName"
                name="firstName"
                label={t("application.contact.givenName")}
                defaultValue={application.alternateContact?.firstName}
                disabled={isAdvocate}
                validation={isAdvocate ? undefined : { required: true, maxLength: 64 }}
                errorMessage={
                  errors.firstName?.type === "maxLength"
                    ? t("errors.maxLength", { length: 64 })
                    : t("errors.givenNameError")
                }
                error={!!errors.firstName}
                register={register}
                dataTestId={"app-alternate-first-name"}
              />
              <Field
                id="lastName"
                name="lastName"
                label={t("application.contact.familyName")}
                defaultValue={application.alternateContact?.lastName}
                disabled={isAdvocate}
                validation={isAdvocate ? undefined : { required: true, maxLength: 64 }}
                error={!!errors.lastName}
                errorMessage={
                  errors.lastName?.type === "maxLength"
                    ? t("errors.maxLength", { length: 64 })
                    : t("errors.familyNameError")
                }
                register={register}
                dataTestId={"app-alternate-last-name"}
              />
            </fieldset>
            {application.alternateContact?.type === "caseManager" && (
              <div className="mt-6">
                <fieldset>
                  <legend className="text__caps-spaced">
                    <LockIcon locked={isAdvocate} />
                    {enableHousingAdvocate
                      ? t("application.alternateContact.name.caseManagerAgencyFormLabelAdvocate")
                      : t("application.alternateContact.name.caseManagerAgencyFormLabel")}
                  </legend>
                  <Field
                    id="agency"
                    name="agency"
                    label={t("application.alternateContact.name.caseManagerAgencyFormPlaceHolder")}
                    defaultValue={application.alternateContact?.agency}
                    disabled={isAdvocate}
                    validation={isAdvocate ? undefined : { required: true }}
                    error={!!errors.agency}
                    errorMessage={t(
                      "application.alternateContact.name.caseManagerAgencyValidationErrorMessage"
                    )}
                    register={register}
                    dataTestId={"app-alternate-type"}
                  />
                </fieldset>
              </div>
            )}
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationAlternateContactName

export const getStaticProps = sharedGetStaticProps
