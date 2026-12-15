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
import { Textarea, t } from "@bloom-housing/ui-components"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import { ApplicationPreviewBanner } from "../../../components/applications/ApplicationPreviewBanner"
import ApplicationFormLayout from "../../../layouts/application-form"
import FormsLayout from "../../../layouts/forms"
import { useStopLightBanners } from "../../../lib/applications/stopLights/useStopLightBanners"
import { useStopLightGate } from "../../../lib/applications/stopLights/useStopLightGate"
import { UserStatus } from "../../../lib/constants"
import { useFormConductor } from "../../../lib/hooks"
import { sharedGetStaticProps } from "../../../lib/sharedPageProps"
import { ReasonableAccommodationsSave } from "../../../lib/applications/stepSaveTypes"

type ReasonableAccommodationsFormValues = ReasonableAccommodationsSave

const ApplicationReasonableAccommodations = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("reasonableAccommodations")
  const currentPageSection = 2

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, handleSubmit, getValues } = useForm<ReasonableAccommodationsFormValues>({
    defaultValues: {
      reasonableAccommodations: application.reasonableAccommodations || "",
    },
  })
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "reasonableAccommodations",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur } = useStopLightBanners(
    "reasonableAccommodations",
    application,
    listing,
    enabledRuleKeys,
    () => buildPendingSave(getValues())
  )

  function buildPendingSave(
    data: ReasonableAccommodationsFormValues
  ): ReasonableAccommodationsSave {
    return { reasonableAccommodations: data.reasonableAccommodations }
  }

  const onSubmit = (data: ReasonableAccommodationsFormValues) => {
    const pendingSave = buildPendingSave(data)
    guardSubmit(pendingSave, () => {
      conductor.currentStep.save(pendingSave)
      conductor.sync()
      conductor.routeToNextOrReturnUrl()
    })
  }

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - Reasonable Accommodations",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.reasonableAccommodations")} - ${t(
        "listings.apply.applyOnline"
      )} - ${listing?.name}`}
    >
      <Form onSubmit={handleSubmit(onSubmit)} onBlur={onFieldBlur}>
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.household.reasonableAccommodations.question")}
          subheading={t("application.household.reasonableAccommodations.subtitle")}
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
          <CardSection divider={"flush"} className={"border-none"}>
            <Textarea
              id="reasonableAccommodations"
              name="reasonableAccommodations"
              label={t("application.household.reasonableAccommodations.label")}
              register={register}
              fullWidth={true}
              maxLength={1000}
              placeholder={""}
              dataTestId="app-reasonable-accommodations"
            />
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationReasonableAccommodations

export const getStaticProps = sharedGetStaticProps
