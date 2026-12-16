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
import { t } from "@bloom-housing/ui-components"
import { HouseholdMemberForm } from "../../../components/applications/HouseholdMemberForm"
import { HouseholdSizeField } from "../../../components/applications/HouseholdSizeField"
import { Button } from "@bloom-housing/ui-seeds"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import { ApplicationPreviewBanner } from "../../../components/applications/ApplicationPreviewBanner"
import ApplicationFormLayout from "../../../layouts/application-form"
import FormsLayout from "../../../layouts/forms"
import { useStopLightBanners } from "../../../lib/applications/stopLights/useStopLightBanners"
import { useStopLightGate } from "../../../lib/applications/stopLights/useStopLightGate"
import { UserStatus } from "../../../lib/constants"
import { useFormConductor } from "../../../lib/hooks"
import { sharedGetStaticProps } from "../../../lib/sharedPageProps"
import { StopLightBanner } from "../../../components/applications/stopLights/StopLightBanner"

const ApplicationAddMembers = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("addMembers")
  const router = useRouter()
  const currentPageSection = 2
  const householdSize = parseInt(application.householdMember.length) + 1

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { errors, handleSubmit, register, clearErrors, getValues } = useForm()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "addMembers",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur, banner } = useStopLightBanners(
    "addMembers",
    application,
    listing,
    enabledRuleKeys,
    getValues
  )

  useEffect(() => {
    if (application.householdMember.length > 0) {
      onFieldBlur()
    }
    //eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onSubmit = () => {
    const pendingSave = { householdSize: parseInt(application.householdMember.length) + 1 }
    guardSubmit(pendingSave, () => {
      conductor.currentStep.save(pendingSave)
      conductor.routeToNextOrReturnUrl()
    })
  }

  const onError = () => {
    window.scrollTo(0, 0)
  }

  const onAddMember = () => {
    void router.push("/applications/household/member")
  }

  const applicant = application.applicant

  const editMember = (orderId: number) => {
    if (orderId !== undefined && orderId >= 0) {
      void router.push({
        pathname: "/applications/household/member",
        query: { memberId: orderId },
      })
    } else {
      void router.push("/applications/contact/name")
    }
  }

  const membersSection = application.householdMember.map((member, index) => {
    return (
      <CardSection divider="inset" key={index}>
        <li>
          <HouseholdMemberForm
            editMember={editMember}
            key={index}
            memberFirstName={member.firstName}
            memberId={index}
            memberLastName={member.lastName}
            subtitle={t("application.household.householdMember")}
          />
        </li>
      </CardSection>
    )
  })

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - Add household members",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.addHouseholdMembers")} - ${t("listings.apply.applyOnline")} - ${
        listing?.name
      }`}
    >
      <Form onSubmit={handleSubmit(onSubmit, onError)}>
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.household.addMembers.title")}
          subheading={
            application.autofilled ? t("application.household.addMembers.doubleCheck") : null
          }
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
          <HouseholdSizeField
            assistanceUrl={t("application.household.assistanceUrl")}
            clearErrors={clearErrors}
            error={errors.householdSize}
            householdSize={householdSize}
            householdSizeMax={listing?.householdSizeMax}
            householdSizeMin={listing?.householdSizeMin}
            register={register}
            validate={true}
          />
          <div id="household-members-list" data-testid="household-members-list" tabIndex={-1}>
            <ul>
              <CardSection divider="inset">
                <li>
                  <HouseholdMemberForm
                    editMember={editMember}
                    memberFirstName={applicant.firstName}
                    memberLastName={applicant.lastName}
                    subtitle={t("application.household.primaryApplicant")}
                  />
                </li>
              </CardSection>
              {membersSection}
              <StopLightBanner rule={banner} />
            </ul>
          </div>
          <CardSection divider={"flush"} className={"border-none"}>
            <Button
              onClick={onAddMember}
              variant="primary-outlined"
              id={"app-add-household-member-button"}
              type={"button"}
            >
              {t("application.household.addMembers.addHouseholdMember")}
            </Button>
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationAddMembers

export const getStaticProps = sharedGetStaticProps
