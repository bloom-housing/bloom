import { useCallback } from "react"
import { useForm } from "react-hook-form"
import {
  ApplicationAccessibilityFeatureEnum,
  HouseholdMemberRelationship,
  Jurisdiction,
  JurisdictionUpdate,
  LanguagesEnum,
  NeighborhoodAmenitiesEnum,
  SpokenLanguageEnum,
  UnitAccessibilityPriorityTypeEnum,
  UserRoleEnum,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { Button, Card, Drawer, Grid } from "@bloom-housing/ui-seeds"
import { Field, FieldGroup, Textarea, t } from "@bloom-housing/ui-components"
import SectionWithGrid from "../shared/SectionWithGrid"

/**
 * The jurisdiction fields that a super admin can edit from the admin panel,
 * plus the id and name the jurisdiction update requires
 */
export type JurisdictionConfigurationUpdate = Pick<
  JurisdictionUpdate,
  | "id"
  | "name"
  | "allowSingleUseCodeLogin"
  | "duplicateListingPermissions"
  | "emailFromAddress"
  | "languages"
  | "listingApprovalPermissions"
  | "minimumListingPublishImagesRequired"
  | "notificationsSignUpUrl"
  | "partnerTerms"
  | "publicUrl"
  | "regions"
  | "referralSummaryDefault"
  | "rentalAssistanceDefault"
  | "requiredListingFields"
  | "visibleAccessibilityPriorityTypes"
  | "visibleNeighborhoodAmenities"
  | "visibleSpokenLanguages"
  | "visibleApplicationAccessibilityFeatures"
  | "visibleHouseholdMemberRelationships"
  | "whatToExpect"
  | "whatToExpectAdditionalText"
  | "whatToExpectUnderConstruction"
> & {
  // null clears the stored configuration
  listingFeaturesConfiguration: JurisdictionUpdate["listingFeaturesConfiguration"] | null
  raceEthnicityConfiguration: JurisdictionUpdate["raceEthnicityConfiguration"] | null
}

type CheckboxGroupKey =
  | "languages"
  | "listingApprovalPermissions"
  | "duplicateListingPermissions"
  | "visibleAccessibilityPriorityTypes"
  | "visibleNeighborhoodAmenities"
  | "visibleSpokenLanguages"
  | "visibleApplicationAccessibilityFeatures"
  | "visibleHouseholdMemberRelationships"

type JsonKey = "raceEthnicityConfiguration" | "listingFeaturesConfiguration"

type ListKey = "regions" | "requiredListingFields"

type JurisdictionConfigurationFormValues = Record<CheckboxGroupKey, string[] | string | boolean> &
  Record<JsonKey | ListKey, string> & {
    allowSingleUseCodeLogin: boolean
    emailFromAddress: string
    minimumListingPublishImagesRequired: string
    notificationsSignUpUrl: string
    partnerTerms: string
    publicUrl: string
    referralSummaryDefault: string
    rentalAssistanceDefault: string
    whatToExpect: string
    whatToExpectAdditionalText: string
    whatToExpectUnderConstruction: string
  }

const checkboxGroups: { key: CheckboxGroupKey; options: string[] }[] = [
  { key: "languages", options: Object.values(LanguagesEnum) },
  { key: "listingApprovalPermissions", options: Object.values(UserRoleEnum) },
  { key: "duplicateListingPermissions", options: Object.values(UserRoleEnum) },
  {
    key: "visibleAccessibilityPriorityTypes",
    options: Object.values(UnitAccessibilityPriorityTypeEnum),
  },
  { key: "visibleNeighborhoodAmenities", options: Object.values(NeighborhoodAmenitiesEnum) },
  { key: "visibleSpokenLanguages", options: Object.values(SpokenLanguageEnum) },
  {
    key: "visibleApplicationAccessibilityFeatures",
    options: Object.values(ApplicationAccessibilityFeatureEnum),
  },
  {
    key: "visibleHouseholdMemberRelationships",
    options: Object.values(HouseholdMemberRelationship),
  },
]

// Rich text, stored as HTML
const htmlFields: (
  | "whatToExpect"
  | "whatToExpectAdditionalText"
  | "whatToExpectUnderConstruction"
)[] = ["whatToExpect", "whatToExpectAdditionalText", "whatToExpectUnderConstruction"]

const textareaFields: ("partnerTerms" | "referralSummaryDefault" | "rentalAssistanceDefault")[] = [
  "partnerTerms",
  "referralSummaryDefault",
  "rentalAssistanceDefault",
]

const jsonFields: JsonKey[] = ["raceEthnicityConfiguration", "listingFeaturesConfiguration"]

const listFields: ListKey[] = ["regions", "requiredListingFields"]

// Large enough for rich text and JSON configuration
const LONG_TEXT_MAX_LENGTH = 100000

const label = (key: string) => t(`admin.configuration.${key}`)

// react-hook-form v6 returns a checkbox group as an array, a single checkbox as a boolean/string
export const checkboxValuesToArray = (value: string[] | string | boolean | undefined): string[] => {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === "string" && value) return [value]
  return []
}

export const listToText = (list?: string[]) => (list || []).join("\n")

export const textToList = (text?: string) =>
  (text || "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean)

export const jsonToText = (value?: unknown) => (value ? JSON.stringify(value, null, 2) : "")

export const textToJson = (text?: string) => (text?.trim() ? JSON.parse(text) : null)

export const isValidJsonObject = (text?: string) => {
  if (!text?.trim()) return true
  try {
    const parsed = JSON.parse(text)
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
  } catch {
    return false
  }
}

export const formatJurisdictionConfiguration = (
  jurisdiction: Pick<Jurisdiction, "id" | "name">,
  values: JurisdictionConfigurationFormValues
): JurisdictionConfigurationUpdate => {
  const minimumImages = values.minimumListingPublishImagesRequired
  return {
    id: jurisdiction.id,
    // Not editable here, but required by the jurisdiction update
    name: jurisdiction.name,
    allowSingleUseCodeLogin: !!values.allowSingleUseCodeLogin,
    emailFromAddress: values.emailFromAddress,
    languages: checkboxValuesToArray(values.languages) as LanguagesEnum[],
    listingApprovalPermissions: checkboxValuesToArray(
      values.listingApprovalPermissions
    ) as UserRoleEnum[],
    duplicateListingPermissions: checkboxValuesToArray(
      values.duplicateListingPermissions
    ) as UserRoleEnum[],
    visibleAccessibilityPriorityTypes: checkboxValuesToArray(
      values.visibleAccessibilityPriorityTypes
    ) as UnitAccessibilityPriorityTypeEnum[],
    visibleNeighborhoodAmenities: checkboxValuesToArray(
      values.visibleNeighborhoodAmenities
    ) as NeighborhoodAmenitiesEnum[],
    visibleSpokenLanguages: checkboxValuesToArray(
      values.visibleSpokenLanguages
    ) as SpokenLanguageEnum[],
    visibleApplicationAccessibilityFeatures: checkboxValuesToArray(
      values.visibleApplicationAccessibilityFeatures
    ) as ApplicationAccessibilityFeatureEnum[],
    visibleHouseholdMemberRelationships: checkboxValuesToArray(
      values.visibleHouseholdMemberRelationships
    ) as HouseholdMemberRelationship[],
    minimumListingPublishImagesRequired:
      minimumImages === "" || minimumImages === undefined ? undefined : Number(minimumImages),
    notificationsSignUpUrl: values.notificationsSignUpUrl,
    partnerTerms: values.partnerTerms,
    publicUrl: values.publicUrl,
    referralSummaryDefault: values.referralSummaryDefault,
    rentalAssistanceDefault: values.rentalAssistanceDefault,
    whatToExpect: values.whatToExpect,
    whatToExpectAdditionalText: values.whatToExpectAdditionalText,
    whatToExpectUnderConstruction: values.whatToExpectUnderConstruction,
    regions: textToList(values.regions),
    requiredListingFields: textToList(values.requiredListingFields),
    raceEthnicityConfiguration: textToJson(values.raceEthnicityConfiguration),
    listingFeaturesConfiguration: textToJson(values.listingFeaturesConfiguration),
  }
}

type JurisdictionConfigurationDrawerProps = {
  jurisdiction: Jurisdiction | null
  isLoading?: boolean
  onClose: () => void
  onSave: (data: JurisdictionConfigurationUpdate) => void
}

export const JurisdictionConfigurationDrawer = ({
  jurisdiction,
  isLoading,
  onClose,
  onSave,
}: JurisdictionConfigurationDrawerProps) => {
  return (
    <Drawer
      isOpen={!!jurisdiction}
      onClose={onClose}
      ariaLabelledBy="jurisdiction-configuration-drawer-header"
    >
      <Drawer.Header id="jurisdiction-configuration-drawer-header">
        {jurisdiction?.name}
      </Drawer.Header>
      {/* Keyed so the uncontrolled form resets when switching jurisdictions */}
      {jurisdiction && (
        <JurisdictionConfigurationForm
          key={jurisdiction.id}
          jurisdiction={jurisdiction}
          isLoading={isLoading}
          onSave={onSave}
        />
      )}
    </Drawer>
  )
}

const JurisdictionConfigurationForm = ({
  jurisdiction,
  isLoading,
  onSave,
}: {
  jurisdiction: Jurisdiction
  isLoading?: boolean
  onSave: (data: JurisdictionConfigurationUpdate) => void
}) => {
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, errors, trigger, getValues } = useForm<JurisdictionConfigurationFormValues>()

  const handleSave = useCallback(async () => {
    const validated = await trigger()
    if (!validated) return
    onSave(formatJurisdictionConfiguration(jurisdiction, getValues()))
  }, [trigger, getValues, jurisdiction, onSave])

  return (
    <>
      <Drawer.Content>
        <Card>
          <Card.Section>
            <SectionWithGrid heading={label("general")}>
              <Grid.Row columns={2}>
                <Grid.Cell>
                  <Field
                    id="publicUrl"
                    name="publicUrl"
                    label={label("publicUrl")}
                    register={register}
                    defaultValue={jurisdiction.publicUrl}
                  />
                </Grid.Cell>
                <Grid.Cell>
                  <Field
                    id="notificationsSignUpUrl"
                    name="notificationsSignUpUrl"
                    label={label("notificationsSignUpUrl")}
                    register={register}
                    defaultValue={jurisdiction.notificationsSignUpUrl}
                  />
                </Grid.Cell>
              </Grid.Row>
              <Grid.Row columns={2}>
                <Grid.Cell>
                  <Field
                    id="emailFromAddress"
                    name="emailFromAddress"
                    label={label("emailFromAddress")}
                    register={register}
                    defaultValue={jurisdiction.emailFromAddress}
                  />
                </Grid.Cell>
                <Grid.Cell>
                  <Field
                    id="minimumListingPublishImagesRequired"
                    name="minimumListingPublishImagesRequired"
                    label={label("minimumListingPublishImagesRequired")}
                    type="number"
                    register={register}
                    validation={{ min: 0 }}
                    defaultValue={jurisdiction.minimumListingPublishImagesRequired?.toString()}
                    error={!!errors.minimumListingPublishImagesRequired}
                    errorMessage={label("minimumListingPublishImagesRequiredError")}
                    inputProps={{ min: 0 }}
                  />
                </Grid.Cell>
              </Grid.Row>
              <Grid.Row>
                <Grid.Cell>
                  <Field
                    type="checkbox"
                    id="allowSingleUseCodeLogin"
                    name="allowSingleUseCodeLogin"
                    label={label("allowSingleUseCodeLogin")}
                    register={register}
                    inputProps={{ defaultChecked: jurisdiction.allowSingleUseCodeLogin }}
                    bordered
                  />
                </Grid.Cell>
              </Grid.Row>
            </SectionWithGrid>

            <SectionWithGrid heading={label("content")}>
              {htmlFields.map((key) => (
                <Grid.Row key={key}>
                  <Grid.Cell>
                    <Textarea
                      id={key}
                      name={key}
                      label={label(key)}
                      note={label("htmlNote")}
                      register={register}
                      defaultValue={jurisdiction[key]}
                      maxLength={LONG_TEXT_MAX_LENGTH}
                      placeholder=""
                      fullWidth
                      rows={6}
                    />
                  </Grid.Cell>
                </Grid.Row>
              ))}
              {textareaFields.map((key) => (
                <Grid.Row key={key}>
                  <Grid.Cell>
                    <Textarea
                      id={key}
                      name={key}
                      label={label(key)}
                      register={register}
                      defaultValue={jurisdiction[key]}
                      maxLength={LONG_TEXT_MAX_LENGTH}
                      placeholder=""
                      fullWidth
                    />
                  </Grid.Cell>
                </Grid.Row>
              ))}
            </SectionWithGrid>

            <SectionWithGrid heading={label("lists")}>
              {listFields.map((key) => (
                <Grid.Row key={key}>
                  <Grid.Cell>
                    <Textarea
                      id={key}
                      name={key}
                      label={label(key)}
                      note={label("onePerLine")}
                      register={register}
                      defaultValue={listToText(jurisdiction[key])}
                      maxLength={LONG_TEXT_MAX_LENGTH}
                      placeholder=""
                      fullWidth
                    />
                  </Grid.Cell>
                </Grid.Row>
              ))}
            </SectionWithGrid>

            <SectionWithGrid heading={label("options")}>
              {checkboxGroups.map(({ key, options }) => (
                <Grid.Row key={key}>
                  <Grid.Cell>
                    <FieldGroup
                      type="checkbox"
                      name={key}
                      groupLabel={label(key)}
                      register={register}
                      fields={options.map((option) => ({
                        id: `${key}-${option}`,
                        label: option,
                        value: option,
                        defaultChecked: (jurisdiction[key] as string[] | undefined)?.includes(
                          option
                        ),
                      }))}
                    />
                  </Grid.Cell>
                </Grid.Row>
              ))}
            </SectionWithGrid>

            <SectionWithGrid heading={label("advanced")}>
              {jsonFields.map((key) => (
                <Grid.Row key={key}>
                  <Grid.Cell>
                    <Textarea
                      id={key}
                      name={key}
                      label={label(key)}
                      note={label("jsonNote")}
                      register={register}
                      validation={{ validate: isValidJsonObject }}
                      errorMessage={errors[key] ? label("jsonError") : undefined}
                      inputProps={{ "aria-invalid": !!errors[key] }}
                      defaultValue={jsonToText(jurisdiction[key])}
                      maxLength={LONG_TEXT_MAX_LENGTH}
                      placeholder=""
                      fullWidth
                      rows={10}
                    />
                  </Grid.Cell>
                </Grid.Row>
              ))}
            </SectionWithGrid>
          </Card.Section>
        </Card>
      </Drawer.Content>
      <Drawer.Footer>
        <Button
          type="button"
          variant="primary"
          loadingMessage={isLoading && t("t.formSubmitted")}
          disabled={isLoading}
          onClick={handleSave}
          id="jurisdiction-configuration-save-button"
        >
          {t("t.save")}
        </Button>
      </Drawer.Footer>
    </>
  )
}
