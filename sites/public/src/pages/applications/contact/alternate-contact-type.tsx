import React, { Fragment, useContext, useEffect } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/router"
import {
  AuthContext,
  Form,
  OnClientSide,
  PageView,
  altContactRelationshipKeys,
  pushGtmEvent,
} from "@bloom-housing/shared-helpers"
import { Field, t } from "@bloom-housing/ui-components"
import { FormErrorMessage } from "@bloom-housing/ui-seeds"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import { FeatureFlagEnum } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { ApplicationPreviewBanner } from "../../../components/applications/ApplicationPreviewBanner"
import ApplicationFormLayout, {
  ApplicationAlertBox,
  onFormError,
} from "../../../layouts/application-form"
import FormsLayout from "../../../layouts/forms"
import { useStopLightBanners } from "../../../lib/applications/stopLights/useStopLightBanners"
import { useStopLightGate } from "../../../lib/applications/stopLights/useStopLightGate"
import { UserStatus } from "../../../lib/constants"
import { isFeatureFlagOn } from "../../../lib/helpers"
import { useFormConductor } from "../../../lib/hooks"
import { sharedGetStaticProps } from "../../../lib/sharedPageProps"
import { AlternateContactTypeSave } from "../../../lib/applications/stepSaveTypes"

type AlternateContactTypeFormValues = AlternateContactTypeSave["alternateContact"]

const ApplicationAlternateContactType = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("alternateContactType")
  const currentPageSection = 1
  const enableHousingAdvocate = isFeatureFlagOn(
    conductor.config,
    FeatureFlagEnum.enableHousingAdvocate
  )

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, handleSubmit, errors, watch, trigger, getValues } =
    useForm<AlternateContactTypeFormValues>({
      shouldFocusError: false,
    })
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "alternateContactType",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur } = useStopLightBanners(
    "alternateContactType",
    application,
    listing,
    enabledRuleKeys,
    () => buildPendingSave(getValues())
  )
  function buildPendingSave(data: AlternateContactTypeFormValues): AlternateContactTypeSave {
    return {
      alternateContact:
        data.type === "noContact"
          ? { type: "noContact" }
          : { ...application.alternateContact, type: data.type, otherType: data.otherType },
    }
  }
  const onSubmit = async (data: AlternateContactTypeFormValues) => {
    const validation = await trigger()
    if (!validation) return

    const pendingSave = buildPendingSave(data)
    guardSubmit(pendingSave, () => {
      application.alternateContact = application.alternateContact || {}
      application.alternateContact.type = data.type
      application.alternateContact.otherType = data.otherType

      if (data.type === "noContact") {
        application.alternateContact = { type: "noContact" }
        conductor.completeSection(1)
      }

      conductor.sync()
      conductor.routeToNextOrReturnUrl()
    })
  }
  const onError = () => {
    onFormError()
  }
  const type = watch("type", application.alternateContact?.type)
  const getOptionLabel = (option: string) => {
    if (option === "caseManager" && enableHousingAdvocate) {
      return t("application.alternateContact.type.options.caseManagerAdvocate")
    }
    return t("application.alternateContact.type.options." + option)
  }

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - Alternate Contact Type",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.alternateContactType")} - ${t("listings.apply.applyOnline")} - ${
        listing?.name
      }`}
    >
      <Form
        id="applications-contact-alternate-type"
        onSubmit={handleSubmit(onSubmit, onError)}
        onBlur={onFieldBlur}
      >
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.alternateContact.type.title")}
          subheading={t("application.alternateContact.type.description")}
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
              <legend className={`text__caps-spaced ${errors?.type ? "text-alert" : ""}`}>
                {t("application.alternateContact.type.label")}
              </legend>
              <p className="field-note mb-4">{t("t.pleaseSelectOne")}</p>
              {altContactRelationshipKeys.map((option, i) => {
                return (
                  <Fragment key={option}>
                    <Field
                      className="mb-1"
                      key={option}
                      type="radio"
                      id={"type-" + option}
                      name="type"
                      label={getOptionLabel(option)}
                      register={register}
                      validation={{ required: true }}
                      error={!!errors.type}
                      inputProps={{
                        value: option,
                        defaultChecked: application.alternateContact?.type === option,
                      }}
                      dataTestId={"app-alternate-type"}
                    />

                    {option === "other" && type === "other" && (
                      <Field
                        controlClassName="mt-4"
                        id="otherType"
                        name="otherType"
                        label={t("application.alternateContact.type.otherTypeFormPlaceholder")}
                        defaultValue={application.alternateContact?.otherType}
                        validation={{ required: true, maxLength: 64 }}
                        error={!!errors.otherType}
                        errorMessage={
                          errors.otherType?.type === "maxLength"
                            ? t("errors.maxLength", { length: 64 })
                            : t("application.alternateContact.type.otherTypeValidationErrorMessage")
                        }
                        register={register}
                        dataTestId={"app-alternate-other-type"}
                      />
                    )}
                    {i === altContactRelationshipKeys.length - 1 && (
                      <>
                        {errors.type && (
                          <FormErrorMessage id="type-error">
                            {t("application.alternateContact.type.validationErrorMessage")}
                          </FormErrorMessage>
                        )}
                      </>
                    )}
                  </Fragment>
                )
              })}
            </fieldset>
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationAlternateContactType

export const getStaticProps = sharedGetStaticProps
