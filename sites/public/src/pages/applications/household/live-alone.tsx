import React, { ChangeEvent, useContext, useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/router"
import {
  AuthContext,
  Form,
  OnClientSide,
  PageView,
  pushGtmEvent,
} from "@bloom-housing/shared-helpers"
import { FieldGroup, t } from "@bloom-housing/ui-components"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import { ApplicationPreviewBanner } from "../../../components/applications/ApplicationPreviewBanner"
import HouseholdSizeField from "../../../components/applications/HouseholdSizeField"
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
import { LiveAloneSave } from "../../../lib/applications/stepSaveTypes"

type LiveAloneFormValues = { householdSize?: "liveAlone" | "withOthers" }

const ApplicationLiveAlone = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("liveAlone")
  const [validateHousehold, setValidateHousehold] = useState(true)
  const currentPageSection = 2

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { handleSubmit, register, errors, clearErrors, trigger } = useForm<LiveAloneFormValues>()
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "liveAlone",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  // the form's householdSize is the radio string ("liveAlone"/"withOthers"), not the number;
  // the radio's onChange already wrote the real householdSize and householdMember onto application
  const buildPendingSave = (): LiveAloneSave => ({
    householdSize: application.householdSize,
    householdMember: application.householdMember,
  })
  const { onFieldBlur } = useStopLightBanners(
    "liveAlone",
    application,
    listing,
    enabledRuleKeys,
    buildPendingSave
  )

  const onSubmit = async () => {
    const validation = await trigger()
    if (!validation) return
    guardSubmit(buildPendingSave(), () => {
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
      pageTitle: "Application - Live Alone",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  const householdSizeValues = [
    {
      id: "householdSizeLiveAlone",
      value: "liveAlone",
      label: t("application.household.liveAlone.willLiveAlone"),
      dataTestId: "app-household-live-alone",
      defaultChecked: application.householdSize === 1,
    },
    {
      id: "householdSizeLiveWithOthers",
      value: "withOthers",
      label: t("application.household.liveAlone.liveWithOtherPeople"),
      dataTestId: "app-household-with-others",
      defaultChecked: application.householdSize > 1,
    },
  ]

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.liveAlone")} - ${t("listings.apply.applyOnline")} - ${
        listing?.name
      }`}
    >
      <Form className="mb-4" onSubmit={handleSubmit(onSubmit, onError)} onBlur={onFieldBlur}>
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.household.liveAlone.title")}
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
          <div>
            <HouseholdSizeField
              assistanceUrl={t("application.household.assistanceUrl")}
              clearErrors={clearErrors}
              error={errors.householdSize}
              householdSize={application.householdSize}
              householdSizeMax={listing?.householdSizeMax}
              householdSizeMin={listing?.householdSizeMin}
              register={register}
              validate={validateHousehold}
            />
          </div>

          <CardSection divider={"flush"} className={"border-none"}>
            <fieldset
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              onChange={(event: ChangeEvent<any>) => {
                if (event.target.value === "liveAlone") {
                  application.householdSize = 1
                  application.householdMember = []
                  setValidateHousehold(true)
                } else {
                  if (application.householdSize === 1) application.householdSize = 0
                  setValidateHousehold(false)
                }
              }}
            >
              <legend className={`text__caps-spaced ${errors?.householdSize ? "text-alert" : ""}`}>
                {t("application.household.householdMembers")}
              </legend>
              <p className="field-note mb-4">{t("t.pleaseSelectOne")}</p>
              <FieldGroup
                type="radio"
                name="householdSize"
                error={!!errors.householdSize}
                errorMessage={t("errors.selectOption")}
                register={register}
                validation={{ required: true }}
                fields={householdSizeValues}
                fieldGroupClassName="grid grid-cols-1"
                fieldClassName="ml-0"
              />
            </fieldset>
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationLiveAlone

export const getStaticProps = sharedGetStaticProps
