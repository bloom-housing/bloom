import React, { useContext, useEffect } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/router"
import {
  AuthContext,
  Form,
  OnClientSide,
  PageView,
  emailRegex,
  pushGtmEvent,
  stateKeys,
} from "@bloom-housing/shared-helpers"
import { Field, PhoneField, Select, t } from "@bloom-housing/ui-components"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import {
  AddressCreate,
  AlternateContactCreate,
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
import { useFormConductor } from "../../../lib/hooks"
import { sharedGetStaticProps } from "../../../lib/sharedPageProps"
import { AlternateContactInfoSave } from "../../../lib/applications/stepSaveTypes"

type AlternateContactInfoFormValues = Pick<
  AlternateContactCreate,
  "phoneNumber" | "emailAddress"
> & {
  mailingAddress: Pick<AddressCreate, "street" | "street2" | "city" | "state" | "zipCode">
}

const ApplicationAlternateContactContact = () => {
  const { profile } = useContext(AuthContext)
  const { conductor, application, listing } = useFormConductor("alternateContactInfo")
  const currentPageSection = 1
  const isAdvocate = !!conductor.config?.isAdvocate

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { control, register, handleSubmit, errors, trigger, getValues } =
    useForm<AlternateContactInfoFormValues>({
      shouldFocusError: false,
    })
  const router = useRouter()
  const enabledRuleKeys = conductor.config.enabledStopLightRuleKeys ?? []
  const { guardSubmit, stopLights } = useStopLightGate(
    "alternateContactInfo",
    application,
    listing,
    enabledRuleKeys,
    router.query.blockedRule as string | undefined
  )
  const { onFieldBlur } = useStopLightBanners(
    "alternateContactInfo",
    application,
    listing,
    enabledRuleKeys,
    () => buildPendingSave(getValues())
  )
  // PhoneField registers with the form in an effect, so a quick Next click on a pre-filled
  // page can submit before it has, leaving data.phoneNumber undefined. Keep the saved value
  // in that case (a field the user cleared submits "" and is caught by validation).
  const getPhoneNumber = (data: AlternateContactInfoFormValues) =>
    data.phoneNumber ?? application.alternateContact.phoneNumber

  // advocates don't edit the alternate contact here, so their pending save leaves it unchanged
  function buildPendingSave(data: AlternateContactInfoFormValues): AlternateContactInfoSave {
    const phoneNumber = getPhoneNumber(data)
    return isAdvocate
      ? { alternateContact: application.alternateContact }
      : {
          alternateContact: {
            ...application.alternateContact,
            phoneNumber,
            emailAddress: data.emailAddress || null,
            address: {
              ...application.alternateContact.address,
              street: data.mailingAddress.street,
              street2: data.mailingAddress.street2,
              state: data.mailingAddress.state,
              zipCode: data.mailingAddress.zipCode,
              city: data.mailingAddress.city,
            },
          },
        }
  }
  const onSubmit = async (data: AlternateContactInfoFormValues) => {
    const validation = await trigger()
    if (!validation) return

    const phoneNumber = getPhoneNumber(data)
    const pendingSave = buildPendingSave(data)
    guardSubmit(pendingSave, () => {
      if (!isAdvocate) {
        application.alternateContact.phoneNumber = phoneNumber
        application.alternateContact.emailAddress = data.emailAddress || null
        if (!application.alternateContact.address) {
          application.alternateContact.address = {} as typeof application.alternateContact.address
        }
        application.alternateContact.address.street = data.mailingAddress.street
        application.alternateContact.address.street2 = data.mailingAddress.street2
        application.alternateContact.address.state = data.mailingAddress.state
        application.alternateContact.address.zipCode = data.mailingAddress.zipCode
        application.alternateContact.address.city = data.mailingAddress.city
      }
      conductor.completeSection(1)
      conductor.sync()
      conductor.routeToNextOrReturnUrl()
    })
  }
  const onError = () => {
    onFormError()
  }

  useEffect(() => {
    if (!isAdvocate || !profile) return
    application.alternateContact.phoneNumber = profile.phoneNumber || ""
    application.alternateContact.emailAddress = profile.email || null

    if (profile.address) {
      application.alternateContact.address = {
        ...application.alternateContact.address,
        street: profile.address.street || "",
        street2: profile.address.street2 || "",
        city: profile.address.city || "",
        state: profile.address.state || "",
        zipCode: profile.address.zipCode || "",
      }
    }

    conductor.sync()
  }, [isAdvocate, profile, application, conductor])

  useEffect(() => {
    pushGtmEvent<PageView>({
      event: "pageView",
      pageTitle: "Application - Alternate Contact",
      status: profile ? UserStatus.LoggedIn : UserStatus.NotLoggedIn,
    })
  }, [profile])

  return (
    <FormsLayout
      pageTitle={`${t("pageTitle.alternateContactDetails")} - ${t(
        "listings.apply.applyOnline"
      )} - ${listing?.name}`}
    >
      <Form
        id="applications-contact-alternate-contact"
        onSubmit={handleSubmit(onSubmit, onError)}
        onBlur={onFieldBlur}
      >
        {conductor.config.isPreview && <ApplicationPreviewBanner />}
        <ApplicationFormLayout
          listingName={listing?.name}
          heading={t("application.alternateContact.contact.title")}
          subheading={t("application.alternateContact.contact.description")}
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
          <CardSection divider={"inset"}>
            <label className="text__caps-spaced" htmlFor="phoneNumber">
              <LockIcon locked={isAdvocate} />
              {t("application.alternateContact.contact.phoneNumberFormLabel")}
            </label>
            <PhoneField
              id="phoneNumber"
              name="phoneNumber"
              label={t("application.alternateContact.contact.phoneNumberFormLabel")}
              readerOnly={true}
              required={!isAdvocate}
              error={!!errors.phoneNumber}
              errorMessage={t("errors.phoneNumberError")}
              controlClassName="control"
              control={control}
              defaultValue={application.alternateContact.phoneNumber}
              disabled={isAdvocate}
              dataTestId={"app-alternate-phone-number"}
              subNote={t("application.contact.number.subNote")}
            />
          </CardSection>
          <CardSection divider={"inset"}>
            <label className="text__caps-spaced" htmlFor="emailAddress">
              <LockIcon locked={isAdvocate} />
              {t("application.alternateContact.contact.emailAddressFormLabel")}
            </label>
            <Field
              id="emailAddress"
              name="emailAddress"
              label={t("application.alternateContact.contact.emailAddressFormLabel")}
              readerOnly={true}
              defaultValue={application.alternateContact.emailAddress || null}
              disabled={isAdvocate}
              register={register}
              type="email"
              validation={isAdvocate ? undefined : { pattern: emailRegex }}
              error={!!errors.emailAddress}
              errorMessage={t("errors.emailAddressError")}
              dataTestId={"app-alternate-email"}
              subNote={"example@mail.com"}
            />
          </CardSection>
          <CardSection divider={"flush"} className={"border-none"}>
            <fieldset>
              <legend className="text__caps-spaced">
                <LockIcon locked={isAdvocate} />
                {t("application.alternateContact.contact.contactMailingAddressLabel")}
              </legend>
              <p className="field-note mb-4">
                {t("application.alternateContact.contact.contactMailingAddressHelperText")}
              </p>
              <Field
                id="mailingAddress.street"
                name="mailingAddress.street"
                label={t("application.contact.streetAddress")}
                defaultValue={application.alternateContact?.address?.street}
                disabled={isAdvocate}
                register={register}
                dataTestId={"app-alternate-mailing-address-street"}
                error={!!errors.mailingAddress?.street}
                validation={isAdvocate ? undefined : { maxLength: 64 }}
                errorMessage={t("errors.maxLength", { length: 64 })}
              />
              <Field
                id="mailingAddress.street2"
                name="mailingAddress.street2"
                label={t("application.contact.apt")}
                register={register}
                dataTestId={"app-alternate-mailing-address-street2"}
                defaultValue={application.alternateContact?.address?.street2}
                disabled={isAdvocate}
                error={!!errors.mailingAddress?.street2}
                validation={isAdvocate ? undefined : { maxLength: 64 }}
                errorMessage={t("errors.maxLength", { length: 64 })}
              />
              <div className="flex max-w-2xl">
                <Field
                  id="mailingAddress.city"
                  name="mailingAddress.city"
                  defaultValue={application.alternateContact?.address?.city}
                  label={t("application.contact.city")}
                  register={register}
                  dataTestId={"app-alternate-mailing-address-city"}
                  disabled={isAdvocate}
                  error={!!errors.mailingAddress?.city}
                  validation={isAdvocate ? undefined : { maxLength: 64 }}
                  errorMessage={t("errors.maxLength", { length: 64 })}
                />

                <Select
                  id="mailingAddress.state"
                  name="mailingAddress.state"
                  label={t("application.contact.state")}
                  defaultValue={application.alternateContact?.address?.state}
                  register={register}
                  controlClassName="control"
                  options={stateKeys}
                  keyPrefix="states"
                  dataTestId={"app-alternate-mailing-address-state"}
                  disabled={isAdvocate}
                  error={!!errors.mailingAddress?.state}
                  validation={isAdvocate ? undefined : { maxLength: 64 }}
                  errorMessage={t("errors.maxLength", { length: 64 })}
                />
              </div>
              <Field
                id="mailingAddress.zipCode"
                name="mailingAddress.zipCode"
                label={t("application.contact.zip")}
                defaultValue={application.alternateContact?.address?.zipCode}
                disabled={isAdvocate}
                register={register}
                dataTestId={"app-alternate-mailing-address-zip"}
                error={!!errors.mailingAddress?.zipCode}
                validation={isAdvocate ? undefined : { maxLength: 10 }}
                errorMessage={t("errors.maxLength", { length: 10 })}
              />
            </fieldset>
          </CardSection>
        </ApplicationFormLayout>
      </Form>
    </FormsLayout>
  )
}

export default ApplicationAlternateContactContact

export const getStaticProps = sharedGetStaticProps
