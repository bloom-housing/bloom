import React, { useEffect, useState } from "react"
import { t } from "@bloom-housing/ui-components"
import { Button, Dialog } from "@bloom-housing/ui-seeds"
import { getValidFutureScheduledDate } from "../../helpers"
import SendListingOpportunityEmailField from "./SendListingOpportunityEmailField"

type AdminListingApprovalDialogProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: (sendListingOpportunityEmail?: boolean) => void | Promise<void>
  scheduledPublishAt?: Date | string | null
  publishesToClosed?: boolean
  enableAutopublish?: boolean
  enableListingOpportunity?: boolean
}

const AdminListingApprovalDialog = ({
  isOpen,
  onClose,
  onConfirm,
  scheduledPublishAt,
  publishesToClosed,
  enableAutopublish = true,
  enableListingOpportunity,
}: AdminListingApprovalDialogProps) => {
  const [sendEmail, setSendEmail] = useState(true)

  // Reset to the default (checked) every time the dialog is opened
  useEffect(() => {
    if (isOpen) setSendEmail(true)
  }, [isOpen])

  const getAdminListingApprovalModalBody = (): string => {
    if (!enableAutopublish) {
      return t("listings.publishThisListing")
    }

    const scheduledAtDate = getValidFutureScheduledDate(scheduledPublishAt)

    if (scheduledAtDate) {
      return t("listings.approval.adminApproveScheduledFuture", { date: scheduledAtDate })
    }

    if (scheduledPublishAt != null) {
      return t("listings.approval.adminApproveScheduledPast")
    }

    if (publishesToClosed) {
      return t("listings.approval.landUseNoScheduledDate")
    }

    return t("listings.approval.adminApproveNoScheduledDate")
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="admin-listing-approval-dialog-header"
      ariaDescribedBy="admin-listing-approval-dialog-content"
    >
      <Dialog.Header id="admin-listing-approval-dialog-header">
        {t("listings.approval.adminApproveDialogTitle")}
      </Dialog.Header>
      <Dialog.Content id="admin-listing-approval-dialog-content">
        {getAdminListingApprovalModalBody()}
        {enableListingOpportunity && (
          <SendListingOpportunityEmailField checked={sendEmail} onChange={setSendEmail} />
        )}
      </Dialog.Content>
      <Dialog.Footer>
        <Button
          id="adminListingApprovalButtonConfirm"
          type="button"
          variant="success"
          size="sm"
          onClick={() => onConfirm(enableListingOpportunity ? sendEmail : undefined)}
        >
          {t("listings.approval.approve")}
        </Button>
        <Button type="button" onClick={onClose} size="sm">
          {t("t.cancel")}
        </Button>
      </Dialog.Footer>
    </Dialog>
  )
}

export default AdminListingApprovalDialog
