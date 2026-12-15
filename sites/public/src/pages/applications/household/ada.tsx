import React, { useContext, useEffect } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/router"
import {
  AuthContext,
  Form,
  OnClientSide,
  PageView,
  adaFeatureKeys,
  pushGtmEvent,
} from "@bloom-housing/shared-helpers"
import { Accessibility } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { t, FieldGroup, FieldSingle } from "@bloom-housing/ui-components"
import { FormErrorMessage } from "@bloom-housing/ui-seeds"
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
import { AdaHouseholdMembersSave } from "../../../lib/applications/stepSaveTypes"

type AdaFeature = keyof Omit<Accessibility, "id">

type AdaHouseholdMembersFormValues = Partial<
  Record<`app-accessibility-${AdaFeature | "no-features"}`, string | boolean>
> & { none?: boolean }
import { StopLightBanner } from "../../../components/applications/stopLights/StopLightBanner"

function buildPendingSave(data: AdaHouseholdMembersFormValues): AdaHouseholdMembersSave {
  const accessibility = adaFeatureKeys.reduce<Omit<Accessibility, "id">>((acc, feature) => {
    acc[feature] = !!data[`app-accessibility-${feature}`]
    return acc
  }, {})
  return { accessibility }
}

const ApplicationAda = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("adaHouseholdMembers")
  const currentPageSection = 2
  const visibleAdaFeatureKeys = conductor.config?.visibleApplicationAccessibilityFeatures || []
  const orderedVisibleAdaFeatureKeys = visibleAdaFeatureKeys.sort((a, b) => {
    if (a === "other") return 1
    if (b === "other") return -1
    return 0
  })
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, handleSubmit, setValue, errors, getValues, clearErrors, trigger } =
    useForm<AdaHouseholdMembersFormValues>({
      defaultValues: {
        none:
          visibleAdaFeatureKeys.length > 0 &&
          visibleAdaFeatureKeys.every((feature) => application.accessibility?.[feature] === false),
      },
      shouldFocusError: false,
    })
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "adaHouseholdMembers",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur, banner } = useStopLightBanners(
    "adaHouseholdMembers",
    application,
    listing,
    enabledRuleKeys,
    () => buildPendingSave(getValues())
  )

  const onSubmit = async (data: AdaHouseholdMembersFormValues) => {
    const validation = await trigger()
    if (!validation) return

    const pendingSave = buildPendingSave(data)
    guardSubmit(pendingSave, () => {
      conductor.currentStep.save(pendingSave)
      conductor.sync()
      conductor.routeToNextOrReturnUrl()
    })
  }
  const onError = () => {
    onFormError()
  }

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - ADA Household Members",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  const adaFeaturesOptions: FieldSingle[] = orderedVisibleAdaFeatureKeys.map((item) => {
    const isChecked = application.accessibility[item]

    return {
      id: item,
      label: t(`application.ada.${item}`),
      value: item,
      defaultChecked: isChecked,
      dataTestId: `app-ada-${item}`,
      uniqueName: true,
      inputProps: {
        onChange: () => {
          setTimeout(() => {
            setValue("app-accessibility-no-features", false)
            clearErrors()
          }, 1)
        },
      },
    }
  })

  adaFeaturesOptions.push({
    id: "no-features",
    label: t(`t.no`),
    value: "no-features",
    defaultChecked:
      visibleAdaFeatureKeys.length > 0 &&
      visibleAdaFeatureKeys.every((feature) => application.accessibility?.[feature] === false),
    dataTestId: `app-ada-none`,
    uniqueName: true,
    inputProps: {
      onChange: (e) => {
        if (e.target.checked) {
          setValue("app-accessibility-no-features", true)
          visibleAdaFeatureKeys.forEach((feature) => {
            setValue(`app-accessibility-${feature}`, false)
          })
          clearErrors()
        }
      },
    },
  })

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.adaFeatures")} - ${t("listings.apply.applyOnline")} - ${
        listing?.name
      }`}
    >
      <Form onSubmit={handleSubmit(onSubmit, onError)} onBlur={onFieldBlur}>
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.ada.title")}
          subheading={t("application.ada.subTitle")}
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
            <fieldset id="app-accessibility" tabIndex={-1}>
              <legend className="sr-only">{t("application.details.adaPriorities")}</legend>
              <FieldGroup
                type="checkbox"
                name="app-accessibility"
                fields={adaFeaturesOptions}
                register={register}
                fieldGroupClassName="grid grid-cols-1 mt-4"
                groupNote={t("application.household.preferredUnit.optionsLabel")}
                fieldClassName="ml-0"
                validation={{
                  validate: () => {
                    return !!Object.values(getValues()).filter((value) => value).length
                  },
                }}
                error={
                  Object.keys(errors).length === Object.keys(getValues()).length &&
                  Object.keys(getValues()).length > 0
                }
              />
            </fieldset>
            {!!Object.keys(errors).length && (
              <FormErrorMessage id="accessibilityCheckboxGroupError">
                {t("errors.selectOption")}
              </FormErrorMessage>
            )}
            <StopLightBanner rule={banner} />
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationAda

export const getStaticProps = sharedGetStaticProps
