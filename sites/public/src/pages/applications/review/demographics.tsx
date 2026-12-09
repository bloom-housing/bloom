import React, { useContext, useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/router"
import { Field, FieldGroup, Select, t } from "@bloom-housing/ui-components"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import {
  DemographicCreate,
  FeatureFlagEnum,
  MultiselectQuestionsApplicationSectionEnum,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import {
  AuthContext,
  Form,
  OnClientSide,
  PageView,
  ethnicityKeys,
  fieldGroupObjectToArray,
  genderKeys,
  getCustomValue,
  getRaceEthnicityOptions,
  howDidYouHear,
  isKeyIncluded,
  limitedHowDidYouHear,
  listingSectionQuestions,
  pushGtmEvent,
  sexualOrientationKeys,
} from "@bloom-housing/shared-helpers"
import FormsLayout from "../../../layouts/forms"
import { isFeatureFlagOn } from "../../../lib/helpers"
import { useFormConductor } from "../../../lib/hooks"
import { sharedGetStaticProps } from "../../../lib/sharedPageProps"
import { DemographicsSave } from "../../../lib/applications/stepSaveTypes"
import { UserStatus } from "../../../lib/constants"
import ApplicationFormLayout from "../../../layouts/application-form"
import { useStopLightGate } from "../../../lib/applications/stopLights/useStopLightGate"
import { useStopLightBanners } from "../../../lib/applications/stopLights/useStopLightBanners"
import { ApplicationPreviewBanner } from "../../../components/applications/ApplicationPreviewBanner"

type DemographicsFormValues = Pick<
  DemographicCreate,
  "ethnicity" | "gender" | "sexualOrientation" | "spokenLanguage"
> &
  Partial<Pick<DemographicCreate, "race" | "howDidYouHear">> &
  Partial<Record<`race-${string}`, string | boolean>> & { spokenLanguageNotListed?: string }

const ApplicationDemographics = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("demographics")
  let currentPageSection = 4
  if (listingSectionQuestions(listing, MultiselectQuestionsApplicationSectionEnum.programs)?.length)
    currentPageSection += 1
  if (
    listingSectionQuestions(listing, MultiselectQuestionsApplicationSectionEnum.preferences)?.length
  )
    currentPageSection += 1

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, handleSubmit, watch, getValues } = useForm<DemographicsFormValues>({
    defaultValues: {
      ethnicity: application.demographics?.ethnicity,
      race: application.demographics?.race,
    },
  })
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "demographics",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur } = useStopLightBanners(
    "demographics",
    application,
    listing,
    enabledRuleKeys,
    () => buildPendingSave(getValues())
  )

  const spokenLanguageValue: string = watch(
    "spokenLanguage",
    application.demographics?.spokenLanguage
  )

  function buildPendingSave(data: DemographicsFormValues): DemographicsSave {
    return {
      demographics: {
        ethnicity: data.ethnicity || "",
        gender: enableGenderQuestion ? data.gender : "",
        sexualOrientation: enableSexualOrientationQuestion ? data.sexualOrientation : "",
        howDidYouHear: data.howDidYouHear,
        race: fieldGroupObjectToArray(data, "race"),
        spokenLanguage: enableSpokenLanguage
          ? data.spokenLanguage === "notListed"
            ? `${data.spokenLanguage}:${data.spokenLanguageNotListed}`
            : data.spokenLanguage
          : "",
      },
    }
  }

  const onSubmit = (data: DemographicsFormValues) => {
    const pendingSave = buildPendingSave(data)
    guardSubmit(pendingSave, () => {
      conductor.currentStep.save(pendingSave)
      conductor.routeToNextOrReturnUrl()
    })
  }

  const enableLimitedHowDidYouHear = isFeatureFlagOn(
    conductor.config,
    FeatureFlagEnum.enableLimitedHowDidYouHear
  )

  const disableEthnicityQuestion = isFeatureFlagOn(
    conductor.config,
    FeatureFlagEnum.disableEthnicityQuestion
  )

  const enableSpokenLanguage = isFeatureFlagOn(
    conductor.config,
    FeatureFlagEnum.enableSpokenLanguage
  )

  const enableGenderQuestion = isFeatureFlagOn(
    conductor.config,
    FeatureFlagEnum.enableGenderQuestion
  )

  const enableSexualOrientationQuestion = isFeatureFlagOn(
    conductor.config,
    FeatureFlagEnum.enableSexualOrientationQuestion
  )

  const getSpokenLanguageOptions = () => {
    const availableLanguages =
      conductor.config.visibleSpokenLanguages && conductor.config.visibleSpokenLanguages.length > 0
        ? conductor.config.visibleSpokenLanguages
        : []
    return availableLanguages
  }

  const howDidYouHearOptions = () => {
    return (enableLimitedHowDidYouHear ? limitedHowDidYouHear : howDidYouHear)?.map((item) => ({
      id: item.id,
      label: t(`application.review.demographics.howDidYouHearOptions.${item.id}`),
      defaultChecked: application.demographics?.howDidYouHear?.includes(item.id),
      register,
    }))
  }

  const raceOptions = useMemo(() => {
    const raceKeys = getRaceEthnicityOptions(conductor.config.raceEthnicityConfiguration)
    if (!raceKeys) return []
    return Object.keys(raceKeys).map((rootKey) => ({
      id: rootKey,
      label: t(`application.review.demographics.raceOptions.${rootKey}`),
      value: rootKey,
      additionalText: rootKey.indexOf("other") >= 0,
      defaultChecked: isKeyIncluded(rootKey, application.demographics?.race),
      defaultText: getCustomValue(rootKey, application.demographics?.race),
      subFields: raceKeys[rootKey].map((subKey) => ({
        id: subKey,
        label: t(`application.review.demographics.raceOptions.${subKey}`),
        value: subKey,
        defaultChecked: isKeyIncluded(subKey, application.demographics?.race),
        additionalText: subKey.indexOf("other") >= 0,
        defaultText: getCustomValue(subKey, application.demographics?.race),
        dataTestId: subKey,
      })),
      dataTestId: rootKey,
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [register])

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - Demographics",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  const showRaceQuestion = raceOptions.length > 0
  const showEthnicitySection = !disableEthnicityQuestion
  const showSpokenLanguageSection =
    enableSpokenLanguage && (conductor.config?.visibleSpokenLanguages?.length ?? 0) > 0

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.demographics")} - ${t("listings.apply.applyOnline")} - ${
        listing?.name
      }`}
    >
      <Form onSubmit={handleSubmit(onSubmit)} onBlur={onFieldBlur}>
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.review.demographics.title")}
          subheading={t("application.review.demographics.subTitle")}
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
          <CardSection divider={"inset"}>
            {showRaceQuestion && (
              <fieldset>
                <legend className="text__caps-spaced">
                  {!disableEthnicityQuestion
                    ? t("application.review.demographics.raceLabelNoEthnicity")
                    : t("application.review.demographics.raceLabel")}
                </legend>

                <FieldGroup
                  name="race"
                  fields={raceOptions}
                  type="checkbox"
                  register={register}
                  strings={{
                    description: "",
                  }}
                  dataTestId={"app-demographics-race"}
                />
              </fieldset>
            )}
            {showEthnicitySection && (
              <div className={showRaceQuestion ? "seeds-p-bs-8" : ""}>
                <Select
                  id="ethnicity"
                  name="ethnicity"
                  label={t("application.review.demographics.ethnicityLabel")}
                  placeholder={t("t.selectOne")}
                  register={register}
                  labelClassName="text__caps-spaced mb-0"
                  controlClassName="control"
                  options={ethnicityKeys}
                  keyPrefix="application.review.demographics.ethnicityOptions"
                  dataTestId={"app-demographics-ethnicity"}
                />
              </div>
            )}
            {showSpokenLanguageSection && (
              <div className={showRaceQuestion || showEthnicitySection ? "seeds-p-bs-8" : ""}>
                <Select
                  id="spokenLanguage"
                  name="spokenLanguage"
                  defaultValue={
                    application.demographics?.spokenLanguage?.includes("notListed")
                      ? "notListed"
                      : application.demographics?.spokenLanguage
                  }
                  label={t("application.review.demographics.spokenLanguageLabel")}
                  placeholder={t("t.selectOne")}
                  register={register}
                  labelClassName="text__caps-spaced mb-0"
                  controlClassName="control"
                  options={getSpokenLanguageOptions()}
                  keyPrefix="application.review.demographics.spokenLanguageOptions"
                  dataTestId={"app-demographics-spoken-language"}
                />
                {spokenLanguageValue?.includes("notListed") && (
                  <Field
                    id="spokenLanguageNotListed"
                    name="spokenLanguageNotListed"
                    defaultValue={
                      application.demographics?.spokenLanguage?.includes("notListed")
                        ? application.demographics?.spokenLanguage.split(":")[1]
                        : undefined
                    }
                    label={t("application.review.demographics.spokenLanguageSpecify")}
                    validation={{ required: true }}
                    register={register}
                  />
                )}
              </div>
            )}
            {enableGenderQuestion && (
              <div
                className={
                  showRaceQuestion || showEthnicitySection || showSpokenLanguageSection
                    ? "seeds-p-bs-8"
                    : ""
                }
              >
                <Select
                  id="gender"
                  name="gender"
                  label={t("application.review.demographics.genderLabel")}
                  defaultValue={application.demographics?.gender}
                  placeholder={t("t.selectOne")}
                  register={register}
                  labelClassName="text__caps-spaced mb-0"
                  controlClassName="control"
                  options={genderKeys}
                  keyPrefix="application.review.demographics.genderOptions"
                  dataTestId={"app-demographics-gender"}
                />
              </div>
            )}
            {enableSexualOrientationQuestion && (
              <div
                className={
                  showRaceQuestion ||
                  showEthnicitySection ||
                  showSpokenLanguageSection ||
                  enableGenderQuestion
                    ? "seeds-p-bs-8"
                    : ""
                }
              >
                <Select
                  id="sexualOrientation"
                  name="sexualOrientation"
                  label={t("application.review.demographics.sexualOrientationLabel")}
                  defaultValue={application.demographics.sexualOrientation}
                  placeholder={t("t.selectOne")}
                  register={register}
                  labelClassName="text__caps-spaced mb-0"
                  controlClassName="control"
                  options={sexualOrientationKeys}
                  keyPrefix="application.review.demographics.sexualOrientationOptions"
                  dataTestId={"app-demographics-sexual-orientation"}
                />
              </div>
            )}
          </CardSection>

          <CardSection divider={"flush"} className={"border-none"}>
            <fieldset>
              <legend className="text__caps-spaced">
                {t("application.review.demographics.howDidYouHearLabel")}
              </legend>
              <FieldGroup
                type="checkbox"
                name="howDidYouHear"
                fields={howDidYouHearOptions()}
                register={register}
                dataTestId={"app-demographics-how-did-you-hear"}
              />
            </fieldset>
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationDemographics

export const getStaticProps = sharedGetStaticProps
