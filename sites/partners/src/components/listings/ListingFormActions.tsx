import React, { useCallback, useContext, useMemo, useState } from "react"
import { useRouter } from "next/router"
import { useFormContext } from "react-hook-form"
import dayjs from "dayjs"
import LinkIcon from "@heroicons/react/20/solid/LinkIcon"
import PencilSquareIcon from "@heroicons/react/24/solid/PencilSquareIcon"
import { t } from "@bloom-housing/ui-components"
import { Button, Link, Grid, Icon } from "@bloom-housing/ui-seeds"
import utc from "dayjs/plugin/utc"
dayjs.extend(utc)
import AdminListingApprovalDialog from "./PaperListingForm/dialogs/AdminListingApprovalDialog"
import UnapproveListingDialog from "./PaperListingForm/dialogs/UnapproveListingDialog"
import PublishScheduledListingDialog from "./PaperListingForm/dialogs/PublishScheduledListingDialog"
import SaveScheduledListingDialog from "./PaperListingForm/dialogs/SaveScheduledListingDialog"
import { pdfUrlFromListingEvents, AuthContext, MessageContext } from "@bloom-housing/shared-helpers"
import {
  FeatureFlagEnum,
  ListingEventsTypeEnum,
  ListingUpdate,
  ListingsStatusEnum,
  UserRoleEnum,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { isAdminRole } from "@bloom-housing/shared-helpers/src/utilities/userRoles"
import { StatusAside } from "../shared/StatusAside"
import { SubmitFunction } from "./PaperListingForm"
import { ListingContext } from "./ListingContext"
import { createDate } from "../../lib/helpers"
import { getValidFutureScheduledDate, publishesLandUseToClosed } from "./helpers"

export enum ListingFormActionsType {
  add = "add",
  edit = "edit",
  details = "details",
}

type ListingFormActionsProps = {
  type: ListingFormActionsType
  showSaveBeforeExitDialog?: () => void
  showCloseListingModal?: () => void
  showCopyListingDialog?: () => void
  showLotteryResultsDrawer?: () => void
  showRequestChangesModal?: () => void
  showSubmitForApprovalModal?: () => void
  submitFormWithStatus?: SubmitFunction
  setErrorAlert?: (alertMessage: string) => void
}

const ListingFormActions = ({
  type,
  showSaveBeforeExitDialog,
  showCloseListingModal,
  showCopyListingDialog,
  showLotteryResultsDrawer,
  showRequestChangesModal,
  showSubmitForApprovalModal,
  submitFormWithStatus,
  setErrorAlert,
}: ListingFormActionsProps) => {
  const formContext = useFormContext()
  const scheduledPublishAt = createDate(
    formContext?.watch("scheduledListingPublishDateField"),
    true
  )
  const listing = useContext(ListingContext)
  const { profile, listingsService, doJurisdictionsHaveFeatureFlagOn } = useContext(AuthContext)
  const { addToast } = useContext(MessageContext)
  const router = useRouter()
  const [adminApproveDialogOpen, setAdminApproveDialogOpen] = useState(false)
  const [unapproveDialogOpen, setUnapproveDialogOpen] = useState(false)
  const [publishScheduledDialogOpen, setPublishScheduledDialogOpen] = useState(false)
  const [saveScheduledDialogOpen, setSaveScheduledDialogOpen] = useState(false)
  const isSameEditingUser = profile?.id === listing?.lastUpdatedByUser?.id
  const showLastUpdatedByUser =
    !!listing?.lastUpdatedByUser?.name && type !== ListingFormActionsType.add
  const showLastEdited = !showLastUpdatedByUser && type !== ListingFormActionsType.add

  // single jurisdiction check covers jurisAdmin adding a listing (listing is undefined then)
  const jurisdiction =
    profile?.jurisdictions?.length === 1
      ? profile?.jurisdictions[0]
      : profile?.jurisdictions?.find((juris) => juris.id === listing?.jurisdictions?.id)

  const listingApprovalPermissions = jurisdiction?.listingApprovalPermissions
  const isListingApprovalEnabled = listingApprovalPermissions?.length > 0
  const isListingApprover =
    profile?.userRoles.isAdmin ||
    (profile?.userRoles.isJurisdictionalAdmin &&
      listingApprovalPermissions?.includes(UserRoleEnum.jurisdictionAdmin)) ||
    (profile?.userRoles.isPartner && listingApprovalPermissions?.includes(UserRoleEnum.partner))

  const duplicateListingPermissions = jurisdiction?.duplicateListingPermissions
  const isListingCopier =
    isAdminRole(profile?.userRoles) ||
    (profile?.userRoles?.isJurisdictionalAdmin &&
      duplicateListingPermissions?.includes(UserRoleEnum.jurisdictionAdmin)) ||
    (profile?.userRoles?.isLimitedJurisdictionalAdmin &&
      duplicateListingPermissions?.includes(UserRoleEnum.limitedJurisdictionAdmin)) ||
    (profile?.userRoles?.isPartner && duplicateListingPermissions?.includes(UserRoleEnum.partner))

  const listingId = listing?.id

  const listingJurisdiction = profile?.jurisdictions?.find(
    (jurisdiction) => jurisdiction.id === listing?.jurisdictions?.id
  )

  const hideCloseButton = doJurisdictionsHaveFeatureFlagOn(
    FeatureFlagEnum.hideCloseListingButton,
    listingJurisdiction?.id
  )
  const isPartnerPublicListingRestrictionEnabled = doJurisdictionsHaveFeatureFlagOn(
    FeatureFlagEnum.disablePartnerPublicListingEdits,
    listingJurisdiction?.id
  )
  const enableAutopublish = doJurisdictionsHaveFeatureFlagOn(
    FeatureFlagEnum.enableAutopublish,
    listingJurisdiction?.id
  )
  const enableLandUse = doJurisdictionsHaveFeatureFlagOn(
    FeatureFlagEnum.enableLandUse,
    listingJurisdiction?.id
  )
  const enableListingOpportunity = doJurisdictionsHaveFeatureFlagOn(
    FeatureFlagEnum.enableListingOpportunity,
    listingJurisdiction?.id
  )
  const enableApproveAndPublishOnEdit = doJurisdictionsHaveFeatureFlagOn(
    FeatureFlagEnum.enableApproveAndPublishOnEdit,
    listingJurisdiction?.id
  )

  const approvalPublishesToClosed = publishesLandUseToClosed({
    listingType: listing?.listingType,
    enableLandUse,
    enableAutopublish,
    scheduledPublishAt: listing?.scheduledPublishAt,
  })

  const savePublishesToClosed = publishesLandUseToClosed({
    listingType: listing?.listingType,
    enableLandUse,
    enableAutopublish,
    scheduledPublishAt,
  })

  const isEditPublicListingRestricted =
    !!profile?.userRoles?.isPartner &&
    isPartnerPublicListingRestrictionEnabled &&
    (listing?.status === ListingsStatusEnum.active || listing?.status === ListingsStatusEnum.closed)

  const recordUpdated = useMemo(() => {
    if (!listing) return null

    const dayjsDate = dayjs(listing.contentUpdatedAt)

    return dayjsDate.format("MMMM DD, YYYY, hh:mm A")
  }, [listing])

  const getApprovedStatus = useCallback((): ListingsStatusEnum => {
    if (getValidFutureScheduledDate(listing?.scheduledPublishAt)) {
      return ListingsStatusEnum.scheduled
    }
    if (approvalPublishesToClosed) {
      return ListingsStatusEnum.closed
    }
    return ListingsStatusEnum.active
  }, [approvalPublishesToClosed, listing?.scheduledPublishAt])

  const approveAndSetStatus = useCallback(
    async (
      status: ListingsStatusEnum = ListingsStatusEnum.active,
      sendListingOpportunityEmail?: boolean
    ) => {
      try {
        if (type === ListingFormActionsType.edit) {
          submitFormWithStatus(
            "redirect",
            ListingsStatusEnum.active,
            ...(sendListingOpportunityEmail !== undefined ? [{ sendListingOpportunityEmail }] : [])
          )
        } else {
          // If not in edit mode, we only update the listing status so use the alternative update method
          const result = await listingsService.updateListingStatus({
            body: {
              id: listing.id,
              jurisdictions: listing.jurisdictions,
              status,
              ...(sendListingOpportunityEmail !== undefined && { sendListingOpportunityEmail }),
            },
          })
          if (result) {
            addToast(
              status === ListingsStatusEnum.scheduled
                ? t("listings.approval.listingScheduled")
                : status === ListingsStatusEnum.closed
                ? t("listings.approval.listingClosed")
                : t("listings.approval.listingPublished"),
              { variant: "success" }
            )
            await router.push(`/`)
          }
        }
      } catch (err) {
        if (err.response?.status === 400) {
          setErrorAlert?.(t("errors.alert.listingPublishError"))
        }
        addToast(
          err.response?.data?.message === "email failed"
            ? t("errors.alert.listingsApprovalEmailError")
            : t("errors.somethingWentWrong"),
          { variant: "warn" }
        )
      }
    },
    [addToast, listing, listingsService, router, setErrorAlert, type]
  )

  const unapproveAndSetStatus = useCallback(async () => {
    try {
      const result = await listingsService.update({
        id: listing.id,
        body: {
          ...(listing as unknown as ListingUpdate),
          // account for type mismatch between ListingMultiSelectQuestionType and IdDto
          listingMultiselectQuestions: listing.listingMultiselectQuestions?.map(
            (multiselectQuestions) => ({
              ordinal: multiselectQuestions.ordinal,
              id: multiselectQuestions.multiselectQuestions?.id,
            })
          ),
          status: ListingsStatusEnum.pendingReview,
        },
      })
      if (result) {
        addToast(t("listings.approval.submittedForReview"), { variant: "success" })
        await router.push(`/`)
      }
    } catch (err) {
      addToast(t("errors.somethingWentWrong"), { variant: "warn" })
    }
  }, [addToast, listing, listingsService, router])

  const actions = useMemo(() => {
    const cancelButton = (
      <Grid.Cell className="flex" key="btn-cancel">
        <Button
          id="listingsExitButton"
          variant="text"
          className={"w-full justify-center p-3 darker-link"}
          onClick={() => {
            showSaveBeforeExitDialog()
          }}
        >
          {t("t.exit")}
        </Button>
      </Grid.Cell>
    )

    const copyButton = (
      <Grid.Cell key="btn-copy">
        <Button
          variant="primary-outlined"
          className="w-full"
          onClick={() => {
            showCopyListingDialog()
          }}
        >
          {t("actions.copy")}
        </Button>
      </Grid.Cell>
    )

    const editFromDetailButton = (
      <Grid.Cell key="btn-edit">
        <Button
          className="w-full"
          href={`/listings/${listingId}/edit`}
          type="button"
          id="listingEditButton"
        >
          {t("t.edit")}
        </Button>
      </Grid.Cell>
    )

    const publishButton = (
      <Grid.Cell key="btn-publish">
        <Button
          id="publishButton"
          type="button"
          variant="success"
          className="w-full"
          onClick={() => {
            submitFormWithStatus("confirm", ListingsStatusEnum.active)
          }}
        >
          {t("listings.actions.publish")}
        </Button>
      </Grid.Cell>
    )

    const saveDraftButton = (
      <Grid.Cell key="btn-draft">
        <Button
          id="saveDraftButton"
          type="button"
          variant="primary-outlined"
          className="w-full"
          onClick={() => submitFormWithStatus("redirect", ListingsStatusEnum.pending)}
        >
          {t("listings.actions.draft")}
        </Button>
      </Grid.Cell>
    )

    const saveContinueButton = (
      <Grid.Cell key="btn-save">
        <Button
          type="button"
          variant="primary-outlined"
          className="w-full"
          onClick={() => submitFormWithStatus("continue", listing.status)}
          id={"saveAndContinueButton"}
        >
          {t("t.save")}
        </Button>
      </Grid.Cell>
    )

    const closeButton = (
      <Grid.Cell key="btn-close">
        <Button
          type="button"
          variant="primary-outlined"
          className="w-full"
          onClick={() => showCloseListingModal && showCloseListingModal()}
          id={"closeButton"}
        >
          {t("listings.actions.close")}
        </Button>
      </Grid.Cell>
    )

    const unpublishButton = (
      <Grid.Cell key="btn-unpublish">
        <Button
          variant="alert-outlined"
          className="w-full"
          type="button"
          onClick={() => submitFormWithStatus("redirect", ListingsStatusEnum.pending)}
        >
          {t("listings.actions.unpublish")}
        </Button>
      </Grid.Cell>
    )

    const editPostedResultsButton = (lotteryResults) => (
      <Grid.Cell className="flex" key="btn-edit-lottery">
        <Button
          type="button"
          variant="text"
          tailIcon={
            <Icon>
              <PencilSquareIcon />
            </Icon>
          }
          className="w-full p-3"
          onClick={() => showLotteryResultsDrawer && showLotteryResultsDrawer()}
        >
          {t("listings.actions.resultsPosted")}{" "}
          {dayjs(lotteryResults?.startTime).format("MMMM DD, YYYY")}
        </Button>
      </Grid.Cell>
    )

    const postResultsButton = (
      <Grid.Cell key="btn-post-results">
        <Button
          type="button"
          variant="primary-outlined"
          className="w-full"
          onClick={() => showLotteryResultsDrawer && showLotteryResultsDrawer()}
        >
          {t("listings.actions.postResults")}
        </Button>
      </Grid.Cell>
    )

    const previewButton = (
      <Grid.Cell key="btn-preview">
        <Button
          variant="primary-outlined"
          className="w-full"
          href={`${listingJurisdiction?.publicUrl}/preview/listings/${listingId}`}
        >
          {t("listings.actions.preview")}
        </Button>
      </Grid.Cell>
    )

    const viewPostedResultsButton = (eventUrl: string) => (
      <Grid.Cell key="btn-preview-results">
        <Link
          href={eventUrl}
          tailIcon={
            <Icon>
              <LinkIcon />
            </Icon>
          }
          className="w-full justify-center p-3"
        >
          {t("listings.actions.previewLotteryResults")}{" "}
        </Link>
      </Grid.Cell>
    )

    const submitButton = (
      <Grid.Cell key="btn-submit">
        <Button
          id="submitButton"
          type="button"
          className="w-full"
          onClick={() => showSubmitForApprovalModal && showSubmitForApprovalModal()}
        >
          {t("t.submit")}
        </Button>
      </Grid.Cell>
    )
    const approveAndPublishButton = (
      <Grid.Cell key="btn-approve-and-publish">
        <Button
          id="approveAndPublishButton"
          type="button"
          variant="success"
          className="w-full"
          onClick={async () => {
            if (enableAutopublish || enableListingOpportunity) {
              setAdminApproveDialogOpen(true)
              return
            }
            await approveAndSetStatus()
          }}
        >
          {enableAutopublish
            ? t("listings.approval.approve")
            : t("listings.approval.approveAndPublish")}
        </Button>
      </Grid.Cell>
    )

    const requestChangesButton = (
      <Grid.Cell key="btn-request-changes">
        <Button
          id="requestChangesButton"
          variant="alert-outlined"
          type="button"
          className="w-full"
          onClick={() => showRequestChangesModal && showRequestChangesModal()}
        >
          {t("listings.approval.requestChanges")}
        </Button>
      </Grid.Cell>
    )

    const reopenButton = (
      <Grid.Cell key="btn-reopen">
        <Button
          id="publishButton"
          type="button"
          className="w-full"
          onClick={() => {
            submitFormWithStatus("confirm", ListingsStatusEnum.active)
          }}
        >
          {t("listings.approval.reopen")}
        </Button>
      </Grid.Cell>
    )

    const unapproveButton = (
      <Grid.Cell key="btn-unapprove">
        <Button
          id="unapproveButton"
          type="button"
          variant="alert-outlined"
          className="w-full"
          onClick={() => setUnapproveDialogOpen(true)}
        >
          {t("listings.approval.unapprove")}
        </Button>
      </Grid.Cell>
    )

    const publishScheduledButton = (
      <Grid.Cell key="btn-publish-scheduled">
        <Button
          id="publishScheduledButton"
          type="button"
          variant="success"
          className="w-full"
          onClick={() => setPublishScheduledDialogOpen(true)}
        >
          {t("listings.actions.publish")}
        </Button>
      </Grid.Cell>
    )

    const saveScheduledButton = (
      <Grid.Cell key="btn-save-scheduled">
        <Button
          id="saveScheduledButton"
          type="button"
          variant="primary-outlined"
          className="w-full"
          onClick={() => setSaveScheduledDialogOpen(true)}
        >
          {t("t.save")}
        </Button>
      </Grid.Cell>
    )

    const elements = []

    //lottery buttons for listing edit view
    const updateLotteryResultsButton = () => {
      const lotteryResults = listing?.listingEvents?.find(
        (event) => event.type === ListingEventsTypeEnum.lotteryResults
      )
      if (lotteryResults) {
        elements.push(editPostedResultsButton(lotteryResults))
      } else if (
        listing.status === ListingsStatusEnum.closed &&
        (!listing?.lotteryOptIn || !process.env.showLottery)
      ) {
        elements.push(postResultsButton)
      }
    }
    //lottery button for listing detail view
    const viewlotteryResultsButton = () => {
      if (
        listing.listingEvents?.find((event) => event.type === ListingEventsTypeEnum.lotteryResults)
      ) {
        const eventUrl = pdfUrlFromListingEvents(
          listing?.listingEvents,
          ListingEventsTypeEnum.lotteryResults,
          process.env.cloudinaryCloudName
        )
        elements.push(viewPostedResultsButton(eventUrl))
      }
    }

    // new unsaved listing
    if (type === ListingFormActionsType.add) {
      elements.push(
        isListingApprover || (!profile?.userRoles?.isSupportAdmin && !isListingApprovalEnabled)
          ? publishButton
          : submitButton
      )
      elements.push(saveDraftButton)
      elements.push(cancelButton)
    }
    //draft listing, detail view
    else if (
      listing?.status === ListingsStatusEnum.pending &&
      type === ListingFormActionsType.details
    ) {
      elements.push(editFromDetailButton)
      if (isListingCopier) elements.push(copyButton)
      elements.push(previewButton)
    }
    //draft listing, edit view
    else if (
      listing?.status === ListingsStatusEnum.pending &&
      type === ListingFormActionsType.edit
    ) {
      elements.push(isListingApprover || !isListingApprovalEnabled ? publishButton : submitButton)
      elements.push(saveContinueButton)
      elements.push(cancelButton)
    }
    //pending review listing, detail view
    else if (
      listing.status === ListingsStatusEnum.pendingReview &&
      type === ListingFormActionsType.details
    ) {
      if (isListingApprover && !profile?.userRoles.isPartner) {
        elements.push(approveAndPublishButton)
        elements.push(editFromDetailButton)
      } else if (profile?.userRoles.isSupportAdmin) {
        elements.push(editFromDetailButton)
      }
      if (isListingCopier) elements.push(copyButton)
      elements.push(previewButton)
    }
    //pending review listing, edit view
    else if (
      listing.status === ListingsStatusEnum.pendingReview &&
      type === ListingFormActionsType.edit
    ) {
      if (
        (isListingApprover && !profile?.userRoles.isPartner) ||
        profile?.userRoles.isSupportAdmin
      ) {
        if (enableApproveAndPublishOnEdit) {
          elements.push(approveAndPublishButton)
        }
        elements.push(requestChangesButton)
      }
      if (profile?.userRoles.isPartner) {
        elements.push(isListingApprover || !isListingApprovalEnabled ? publishButton : submitButton)
      }
      elements.push(saveContinueButton)
      elements.push(cancelButton)
    }
    //changes requested listing, detail view
    else if (
      listing.status === ListingsStatusEnum.changesRequested &&
      type === ListingFormActionsType.details
    ) {
      if (isListingApprover) elements.push(approveAndPublishButton)
      elements.push(editFromDetailButton)
      if (isListingCopier) elements.push(copyButton)
      elements.push(previewButton)
    }
    //changes requested listing, edit view
    else if (
      listing.status === ListingsStatusEnum.changesRequested &&
      type === ListingFormActionsType.edit
    ) {
      if (!isListingApprover) {
        elements.push(submitButton)
      }
      elements.push(saveContinueButton)
      elements.push(cancelButton)
    }
    //open listing, detail view
    else if (
      listing.status === ListingsStatusEnum.active &&
      type === ListingFormActionsType.details
    ) {
      if (!isEditPublicListingRestricted) {
        elements.push(editFromDetailButton)
      }
      if (isListingCopier) elements.push(copyButton)
      elements.push(previewButton)
    }
    //open listing, edit view
    else if (listing.status === ListingsStatusEnum.active && type === ListingFormActionsType.edit) {
      if (!hideCloseButton && !profile.userRoles.isSupportAdmin) {
        elements.push(closeButton)
      }
      if (!profile.userRoles.isSupportAdmin) {
        elements.push(unpublishButton)
      }

      elements.push(saveContinueButton)
      elements.push(cancelButton)
    }
    //scheduled listing, detail view
    else if (
      enableAutopublish &&
      listing.status === ListingsStatusEnum.scheduled &&
      type === ListingFormActionsType.details
    ) {
      if (isListingApprover && !profile?.userRoles.isPartner) {
        elements.push(publishScheduledButton)
        elements.push(editFromDetailButton)
      }
      if (isListingCopier) elements.push(copyButton)
      elements.push(previewButton)
    }
    //scheduled listing, edit view
    else if (
      enableAutopublish &&
      listing.status === ListingsStatusEnum.scheduled &&
      type === ListingFormActionsType.edit
    ) {
      elements.push(saveScheduledButton)
      elements.push(unapproveButton)
      elements.push(cancelButton)
    }
    //closed listing, detail view
    else if (
      listing.status === ListingsStatusEnum.closed &&
      type === ListingFormActionsType.details
    ) {
      if (
        (profile?.userRoles.isAdmin || !process.env.limitClosedListingActions) &&
        !isEditPublicListingRestricted
      ) {
        elements.push(editFromDetailButton)
      }
      if (isListingCopier) elements.push(copyButton)
      elements.push(previewButton)
      viewlotteryResultsButton()
    }
    //closed listing, edit view
    else if (listing.status === ListingsStatusEnum.closed && type === ListingFormActionsType.edit) {
      if (
        (isListingApprover || !isListingApprovalEnabled) &&
        !process.env.limitClosedListingActions &&
        !profile?.userRoles.isPartner
      ) {
        elements.push(reopenButton)
      }
      elements.push(unpublishButton)
      updateLotteryResultsButton()
      elements.push(saveContinueButton)
      elements.push(cancelButton)
    }

    return elements
  }, [
    enableAutopublish,
    hideCloseButton,
    isListingApprovalEnabled,
    enableListingOpportunity,
    isListingApprover,
    isListingCopier,
    isEditPublicListingRestricted,
    listing,
    listingId,
    listingJurisdiction?.publicUrl,
    approveAndSetStatus,
    profile,
    setAdminApproveDialogOpen,
    setUnapproveDialogOpen,
    setPublishScheduledDialogOpen,
    setSaveScheduledDialogOpen,
    showCloseListingModal,
    showCopyListingDialog,
    showLotteryResultsDrawer,
    showRequestChangesModal,
    showSaveBeforeExitDialog,
    showSubmitForApprovalModal,
    submitFormWithStatus,
    type,
  ])

  return (
    <>
      <StatusAside columns={1} actions={actions}>
        <div className="flex flex-col items-center mt-16 gap-2">
          {showLastUpdatedByUser && (
            <div className="flex flex-col items-center mt-16 gap-2">
              <p>
                {t("listings.details.editedBy")}{" "}
                {isSameEditingUser ? t("listings.details.you") : listing.lastUpdatedByUser.name}
              </p>
            </div>
          )}
          {showLastEdited && <p>{t("listings.details.editedAt")}</p>}
          <p>{recordUpdated}</p>
        </div>
      </StatusAside>
      {(enableAutopublish || enableListingOpportunity) && (
        <AdminListingApprovalDialog
          isOpen={adminApproveDialogOpen}
          onClose={() => setAdminApproveDialogOpen(false)}
          onConfirm={async (sendListingOpportunityEmail) => {
            setAdminApproveDialogOpen(false)
            await approveAndSetStatus(getApprovedStatus(), sendListingOpportunityEmail)
          }}
          scheduledPublishAt={listing?.scheduledPublishAt}
          publishesToClosed={approvalPublishesToClosed}
          enableAutopublish={enableAutopublish}
          enableListingOpportunity={enableListingOpportunity}
        />
      )}
      {enableAutopublish && (
        <>
          <UnapproveListingDialog
            isOpen={unapproveDialogOpen}
            onClose={() => setUnapproveDialogOpen(false)}
            onConfirm={async () => {
              setUnapproveDialogOpen(false)
              await unapproveAndSetStatus()
            }}
          />
          <PublishScheduledListingDialog
            isOpen={publishScheduledDialogOpen}
            onClose={() => setPublishScheduledDialogOpen(false)}
            onConfirm={async () => {
              setPublishScheduledDialogOpen(false)
              await approveAndSetStatus(ListingsStatusEnum.active)
            }}
          />
          <SaveScheduledListingDialog
            isOpen={saveScheduledDialogOpen}
            onClose={() => setSaveScheduledDialogOpen(false)}
            onConfirm={() => {
              setSaveScheduledDialogOpen(false)
              if (getValidFutureScheduledDate(scheduledPublishAt)) {
                submitFormWithStatus("continue", ListingsStatusEnum.scheduled)
              } else if (savePublishesToClosed) {
                submitFormWithStatus("redirect", ListingsStatusEnum.closed)
              } else {
                submitFormWithStatus("redirect", ListingsStatusEnum.active)
              }
            }}
            currentScheduledPublishAt={scheduledPublishAt}
            publishesToClosed={savePublishesToClosed}
          />
        </>
      )}
    </>
  )
}

export default ListingFormActions
