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
import { FeatureFlagEnum } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { FieldGroup, t } from "@bloom-housing/ui-components"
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
import { isFeatureFlagOn } from "../../../lib/helpers"
import { useFormConductor } from "../../../lib/hooks"
import { sharedGetStaticProps } from "../../../lib/sharedPageProps"
import { HouseholdStudentSave } from "../../../lib/applications/stepSaveTypes"

type HouseholdStudentFormValues = { householdStudent?: "true" | "false" }

const ApplicationHouseholdStudent = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("householdStudent")
  const currentPageSection = 2
  const enableFullTimeStudentQuestion = isFeatureFlagOn(
    conductor.config,
    FeatureFlagEnum.enableFullTimeStudentQuestion
  )

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, handleSubmit, errors, getValues, trigger } =
    useForm<HouseholdStudentFormValues>({
      defaultValues: { householdStudent: application.householdStudent?.toString() },
      shouldFocusError: false,
    })
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "householdStudent",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur } = useStopLightBanners(
    "householdStudent",
    application,
    listing,
    enabledRuleKeys,
    () => buildPendingSave(getValues())
  )

  function buildPendingSave(data: HouseholdStudentFormValues): HouseholdStudentSave {
    return { householdStudent: data.householdStudent === "true" }
  }

  const onSubmit = async (data: HouseholdStudentFormValues) => {
    const validation = await trigger()
    if (!validation) return
    const pendingSave = buildPendingSave(data)
    guardSubmit(pendingSave, () => {
      conductor.currentStep.save(pendingSave)
      conductor.completeSection(2)
      conductor.routeToNextOrReturnUrl()
    })
  }

  const onError = () => {
    onFormError()
  }

  const householdStudentValues = [
    {
      id: "householdStudentYes",
      value: "true",
      label: t("t.yes"),
    },
    {
      id: "householdStudentNo",
      value: "false",
      label: t("t.no"),
    },
  ]

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - Household Student",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  const questionText = enableFullTimeStudentQuestion
    ? t("application.household.householdStudentAll.question")
    : t("application.household.householdStudent.question")

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.householdStudent")} - ${t("listings.apply.applyOnline")} - ${
        listing?.name
      }`}
    >
      <Form onSubmit={handleSubmit(onSubmit, onError)} onBlur={onFieldBlur}>
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={questionText}
          subheading={t("application.household.genericSubtitle")}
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
              <legend className="sr-only">{questionText}</legend>
              <FieldGroup
                fieldGroupClassName="grid grid-cols-1"
                fieldClassName="ml-0"
                type="radio"
                name="householdStudent"
                groupNote={t("t.pleaseSelectOne")}
                error={!!errors.householdStudent}
                errorMessage={t("errors.selectAnOption")}
                register={register}
                fields={householdStudentValues}
                dataTestId={"app-student"}
                validation={{
                  validate: () => {
                    return !!Object.values(getValues()).filter((value) => value).length
                  },
                }}
              />
            </fieldset>
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationHouseholdStudent

export const getStaticProps = sharedGetStaticProps
