import React from "react"
import { Field, t } from "@bloom-housing/ui-components"

type SendListingOpportunityEmailFieldProps = {
  checked: boolean
  onChange: (checked: boolean) => void
}

const SendListingOpportunityEmailField = ({
  checked,
  onChange,
}: SendListingOpportunityEmailFieldProps) => (
  <Field
    id="sendListingOpportunityEmail"
    name="sendListingOpportunityEmail"
    type="checkbox"
    label={t("listings.approval.sendListingOpportunityEmail")}
    className="mt-4"
    inputProps={{
      checked,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.checked),
    }}
  />
)

export default SendListingOpportunityEmailField
