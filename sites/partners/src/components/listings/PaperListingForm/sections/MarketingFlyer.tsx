import React, { useState } from "react"
import { useForm } from "react-hook-form"
import { CLOUDINARY_PDF_LABEL, getUrlForPdf, S3_PDF_LABEL } from "@bloom-housing/shared-helpers"
import { Asset } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import {
  t,
  Dropzone,
  Field,
  MinimalTable,
  TableThumbnail,
  FieldGroup,
  StandardTableData,
  Form,
} from "@bloom-housing/ui-components"
import { Button, Card, Drawer, Grid, Heading } from "@bloom-housing/ui-seeds"
import styles from "../ListingForm.module.scss"
import { fileUploader } from "../../../../lib/helpers"

type FileUploadData = {
  id: string
  url: string
}

type FlyerAttachType = "upload" | "url" | null

const EMPTY_FILE_UPLOAD_DATA: FileUploadData = { id: "", url: "" }
const EMPTY_FILE = { fileId: "", label: "" }

const getFlyerAttachType = (
  file?: { fileId: string; label: string },
  url?: string
): FlyerAttachType => {
  if (file?.fileId) return "upload"
  if (url) return "url"
  return null
}

const getFileNameFromId = (fileId?: string) => {
  return fileId ? fileId.split("/").slice(-1).join() : ""
}

const initializeFileData = (
  attachType: FlyerAttachType,
  file?: { fileId: string; label: string }
): FileUploadData => {
  if (attachType === "upload" && file?.fileId) {
    return {
      id: file.fileId,
      url: getUrlForPdf(file as unknown as Asset),
    }
  }
  return EMPTY_FILE_UPLOAD_DATA
}

type MarketingFlyerFormValues = {
  marketingFlyerAttachType: FlyerAttachType
  marketingFlyerURL: string
  accessibleMarketingFlyerAttachType: FlyerAttachType
  accessibleMarketingFlyerURL: string
}

export type MarketingFlyerData = {
  marketingFlyer?: string
  listingsMarketingFlyerFile?: {
    fileId: string
    label: string
  }
  accessibleMarketingFlyer?: string
  listingsAccessibleMarketingFlyerFile?: {
    fileId: string
    label: string
  }
}

type MarketingFlyerProps = {
  currentData?: MarketingFlyerData
  onSubmit: (data: MarketingFlyerData) => void
}

const MarketingFlyer = ({ currentData, onSubmit }: MarketingFlyerProps) => {
  const marketingFlyerValue = currentData?.marketingFlyer
  const marketingFlyerFile = currentData?.listingsMarketingFlyerFile

  const accessibleMarketingFlyerValue = currentData?.accessibleMarketingFlyer
  const accessibleMarketingFlyerFile = currentData?.listingsAccessibleMarketingFlyerFile

  const [drawerState, setDrawerState] = useState(false)
  const [progressValue, setProgressValue] = useState(0)
  const [fileUploadData, setFileUploadData] = useState<FileUploadData>(EMPTY_FILE_UPLOAD_DATA)

  const [accessibleProgressValue, setAccessibleProgressValue] = useState(0)
  const [accessibleFileUploadData, setAccessibleFileUploadData] =
    useState<FileUploadData>(EMPTY_FILE_UPLOAD_DATA)

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const {
    register,
    watch,
    reset,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<MarketingFlyerFormValues>({
    defaultValues: {
      marketingFlyerAttachType: null,
      marketingFlyerURL: "",
      accessibleMarketingFlyerAttachType: null,
      accessibleMarketingFlyerURL: "",
    },
  })

  const marketingFlyerAttachType = watch("marketingFlyerAttachType")
  const accessibleMarketingFlyerAttachType = watch("accessibleMarketingFlyerAttachType")

  const resetDrawerState = () => {
    setProgressValue(0)
    setFileUploadData(EMPTY_FILE_UPLOAD_DATA)
    setAccessibleProgressValue(0)
    setAccessibleFileUploadData(EMPTY_FILE_UPLOAD_DATA)
    reset({
      marketingFlyerAttachType: null,
      marketingFlyerURL: "",
      accessibleMarketingFlyerAttachType: null,
      accessibleMarketingFlyerURL: "",
    })
    setDrawerState(false)
  }

  const handleDrawerOpen = () => {
    const marketingAttachType = getFlyerAttachType(marketingFlyerFile, marketingFlyerValue)
    const accessibleAttachType = getFlyerAttachType(
      accessibleMarketingFlyerFile,
      accessibleMarketingFlyerValue
    )

    reset({
      marketingFlyerAttachType: marketingAttachType,
      marketingFlyerURL: marketingAttachType === "url" ? marketingFlyerValue || "" : "",
      accessibleMarketingFlyerAttachType: accessibleAttachType,
      accessibleMarketingFlyerURL:
        accessibleAttachType === "url" ? accessibleMarketingFlyerValue || "" : "",
    })

    setFileUploadData(initializeFileData(marketingAttachType, marketingFlyerFile))
    setAccessibleFileUploadData(
      initializeFileData(accessibleAttachType, accessibleMarketingFlyerFile)
    )

    setProgressValue(0)
    setAccessibleProgressValue(0)
    setDrawerState(true)
  }

  const clearMarketingFlyer = () => {
    onSubmit({
      marketingFlyer: "",
      listingsMarketingFlyerFile: EMPTY_FILE,
      accessibleMarketingFlyer: accessibleMarketingFlyerValue,
      listingsAccessibleMarketingFlyerFile: accessibleMarketingFlyerFile,
    })
  }

  const clearAccessibleFlyer = () => {
    onSubmit({
      marketingFlyer: marketingFlyerValue,
      listingsMarketingFlyerFile: marketingFlyerFile,
      accessibleMarketingFlyer: "",
      listingsAccessibleMarketingFlyerFile: EMPTY_FILE,
    })
  }

  const marketingFlyerFileName = getFileNameFromId(marketingFlyerFile?.fileId)
  const accessibleFlyerFileName = getFileNameFromId(accessibleMarketingFlyerFile?.fileId)

  const hasFlyerFile = !!marketingFlyerFile?.fileId
  const hasAccessibleFlyerFile = !!accessibleMarketingFlyerFile?.fileId
  const hasMarketingUrl = !!(marketingFlyerValue && !hasFlyerFile)
  const hasAccessibleUrl = !!(accessibleMarketingFlyerValue && !hasAccessibleFlyerFile)

  const hasAnyUpload = hasFlyerFile || hasAccessibleFlyerFile
  const hasAnyUrl = hasMarketingUrl || hasAccessibleUrl
  const hasAnyFlyer = hasAnyUpload || hasAnyUrl

  const getFileNameHeader = () => {
    if (hasAnyUpload && hasAnyUrl) return `${t("t.fileName")} / ${t("t.url")}`
    if (hasAnyUrl) return "t.url"
    return "t.fileName"
  }

  const tableHeaders = {
    ...(hasAnyUpload && { preview: "t.preview" }),
    fileName: getFileNameHeader(),
    actions: "",
  }

  const buildFlyerTableRow = (
    hasFile: boolean,
    hasUrl: boolean,
    fileId: string | undefined,
    fileName: string,
    urlValue: string | undefined,
    label: string,
    onDelete: () => void
  ): StandardTableData[number] | null => {
    if (!hasFile && !hasUrl) return null

    return {
      preview: hasFile
        ? {
            content: (
              <TableThumbnail>
                <img
                  src={getUrlForPdf({ fileId: fileId, label: label } as unknown as Asset)}
                  alt={label}
                />
              </TableThumbnail>
            ),
          }
        : { content: "" },
      fileName: {
        content: (
          <div className="flex flex-col gap-1">
            <div className="font-semibold">{label}</div>
            <div className="text-xs break-all">{fileName || urlValue || ""}</div>
          </div>
        ),
      },
      actions: {
        content: (
          <Button
            type="button"
            className="font-semibold darker-alert"
            onClick={onDelete}
            variant="text"
            size="sm"
          >
            {t("t.delete")}
          </Button>
        ),
      },
    }
  }

  const flyerTableRows = [
    buildFlyerTableRow(
      hasFlyerFile,
      hasMarketingUrl,
      marketingFlyerFile?.fileId,
      marketingFlyerFileName,
      marketingFlyerValue,
      t("listings.marketingFlyer.title"),
      clearMarketingFlyer
    ),
    buildFlyerTableRow(
      hasAccessibleFlyerFile,
      hasAccessibleUrl,
      accessibleMarketingFlyerFile?.fileId,
      accessibleFlyerFileName,
      accessibleMarketingFlyerValue,
      t("listings.marketingFlyer.accessibleTitle"),
      clearAccessibleFlyer
    ),
  ].filter(Boolean)

  const pdfUploader = async (file: File) => {
    await fileUploader({
      file,
      setFileUploadData,
      setProgressValue,
      contentType: "application/pdf",
      contentDisposition: "inline",
    })
  }

  const accessiblePdfUploader = async (file: File) => {
    await fileUploader({
      file,
      setFileUploadData: setAccessibleFileUploadData,
      setProgressValue: setAccessibleProgressValue,
      contentType: "application/pdf",
      contentDisposition: "inline",
    })
  }

  const buildPreviewTableRow = (data: FileUploadData, onDelete: () => void): StandardTableData => {
    if (!data.url) return []

    return [
      {
        preview: {
          content: (
            <TableThumbnail>
              <img alt="PDF preview" src={data.url} />
            </TableThumbnail>
          ),
        },
        fileName: { content: getFileNameFromId(data.id) },
        actions: {
          content: (
            <Button
              type="button"
              className="font-semibold text-alert"
              onClick={onDelete}
              variant="text"
              size="sm"
            >
              {t("t.delete")}
            </Button>
          ),
        },
      },
    ]
  }

  const marketingPreviewTableRows = buildPreviewTableRow(fileUploadData, () => {
    setFileUploadData(EMPTY_FILE_UPLOAD_DATA)
    setProgressValue(0)
    setValue("marketingFlyerAttachType", null)
  })

  const accessiblePreviewTableRows = buildPreviewTableRow(accessibleFileUploadData, () => {
    setAccessibleFileUploadData(EMPTY_FILE_UPLOAD_DATA)
    setAccessibleProgressValue(0)
    setValue("accessibleMarketingFlyerAttachType", null)
  })

  const previewHeaders = {
    preview: "t.preview",
    fileName: "t.fileName",
    actions: "",
  }

  const buildFlyerData = (
    attachType: FlyerAttachType,
    urlValue: string,
    newFileUploadData: FileUploadData,
    existingFile?: { fileId: string; label: string }
  ) => {
    if (attachType === "url") {
      return { url: urlValue || "", file: EMPTY_FILE }
    }

    if (attachType === "upload") {
      return {
        url: "",
        file: newFileUploadData.id
          ? {
              fileId: newFileUploadData.id,
              label: process.env.useS3FileStorage === "TRUE" ? S3_PDF_LABEL : CLOUDINARY_PDF_LABEL,
            }
          : existingFile || EMPTY_FILE,
      }
    }

    return { url: "", file: EMPTY_FILE }
  }

  const onFlyerSubmit = (formValues: MarketingFlyerFormValues) => {
    const marketing = buildFlyerData(
      formValues.marketingFlyerAttachType,
      formValues.marketingFlyerURL,
      fileUploadData,
      marketingFlyerFile
    )

    const accessible = buildFlyerData(
      formValues.accessibleMarketingFlyerAttachType,
      formValues.accessibleMarketingFlyerURL,
      accessibleFileUploadData,
      accessibleMarketingFlyerFile
    )

    onSubmit({
      marketingFlyer: marketing.url,
      listingsMarketingFlyerFile: marketing.file,
      accessibleMarketingFlyer: accessible.url,
      listingsAccessibleMarketingFlyerFile: accessible.file,
    })

    resetDrawerState()
  }

  return (
    <>
      <Heading size="lg" priority={3} className="spacer-header">
        {t("listings.marketingFlyer.title")}
      </Heading>
      <Grid spacing="lg" className="grid-inset-section">
        <Grid.Row>
          <Grid.Cell>
            {flyerTableRows.length > 0 && (
              <div className="mb-5">
                <MinimalTable
                  headers={tableHeaders}
                  data={flyerTableRows}
                  id="marketing-flyer-table"
                />
              </div>
            )}
            <Button
              id="addMarketingFlyerButton"
              type="button"
              variant="primary-outlined"
              size="sm"
              onClick={handleDrawerOpen}
            >
              {t(hasAnyFlyer ? "listings.marketingFlyer.edit" : "listings.marketingFlyer.add")}
            </Button>
          </Grid.Cell>
        </Grid.Row>
      </Grid>

      <Drawer
        isOpen={drawerState}
        onClose={resetDrawerState}
        ariaLabelledBy="marketing-flyer-drawer-header"
      >
        <Drawer.Header id="marketing-flyer-drawer-header">
          {t("listings.marketingFlyer.add")}
        </Drawer.Header>
        <Drawer.Content>
          <Form id="marketing-flyer-drawer-form" onSubmit={handleSubmit(onFlyerSubmit)}>
            <Card className="mb-8">
              <Card.Section>
                <FieldGroup
                  name="marketingFlyerAttachType"
                  type="radio"
                  register={register}
                  fields={[
                    {
                      label: t("listings.marketingFlyer.uploadPdf"),
                      value: "upload",
                      id: "marketingFlyerAttachTypeUpload",
                    },
                    {
                      label: t("listings.marketingFlyer.webpageUrl"),
                      value: "url",
                      id: "marketingFlyerAttachTypeURL",
                    },
                  ]}
                  groupLabel={t("listings.marketingFlyer.shareQuestion")}
                  fieldLabelClassName={styles["label-option"]}
                />
                {marketingFlyerAttachType === "upload" && (
                  <>
                    {marketingPreviewTableRows.length === 0 && (
                      <Dropzone
                        id="marketing-flyer-upload"
                        label={t("t.uploadFile")}
                        helptext={t("listings.pdfHelperText")}
                        uploader={pdfUploader}
                        accept="application/pdf"
                        progress={progressValue}
                      />
                    )}
                    {marketingPreviewTableRows.length > 0 && (
                      <MinimalTable headers={previewHeaders} data={marketingPreviewTableRows} />
                    )}
                  </>
                )}
                {marketingFlyerAttachType === "url" && (
                  <Field
                    type="url"
                    placeholder="https://"
                    label={t("listings.marketingFlyer.informationalWebpageUrl")}
                    name="marketingFlyerURL"
                    id="marketingFlyerURL"
                    register={register}
                    error={Boolean(errors?.marketingFlyerURL)}
                    errorMessage={
                      errors?.marketingFlyerURL?.type === "https"
                        ? t("errors.urlHttpsError")
                        : t("errors.urlError")
                    }
                  />
                )}
              </Card.Section>
            </Card>

            <Card>
              <Card.Section>
                <FieldGroup
                  name="accessibleMarketingFlyerAttachType"
                  type="radio"
                  register={register}
                  fields={[
                    {
                      label: t("listings.marketingFlyer.uploadAccessiblePdf"),
                      value: "upload",
                      id: "accessibleMarketingFlyerAttachTypeUpload",
                    },
                    {
                      label: t("listings.marketingFlyer.accessibleWebpageUrl"),
                      value: "url",
                      id: "accessibleMarketingFlyerAttachTypeURL",
                    },
                  ]}
                  groupLabel={t("listings.marketingFlyer.shareAccessibleQuestion")}
                  fieldLabelClassName={styles["label-option"]}
                />
                {accessibleMarketingFlyerAttachType === "upload" && (
                  <>
                    {accessiblePreviewTableRows.length === 0 && (
                      <Dropzone
                        id="accessible-marketing-flyer-upload"
                        label={t("t.uploadFile")}
                        helptext={t("listings.pdfHelperText")}
                        uploader={accessiblePdfUploader}
                        accept="application/pdf"
                        progress={accessibleProgressValue}
                      />
                    )}
                    {accessiblePreviewTableRows.length > 0 && (
                      <MinimalTable headers={previewHeaders} data={accessiblePreviewTableRows} />
                    )}
                  </>
                )}
                {accessibleMarketingFlyerAttachType === "url" && (
                  <Field
                    type="url"
                    placeholder="https://"
                    label={t("listings.marketingFlyer.informationalWebpageUrl")}
                    name="accessibleMarketingFlyerURL"
                    id="accessibleMarketingFlyerURL"
                    register={register}
                    error={Boolean(errors?.accessibleMarketingFlyerURL)}
                    errorMessage={
                      errors?.accessibleMarketingFlyerURL?.type === "https"
                        ? t("errors.urlHttpsError")
                        : t("errors.urlError")
                    }
                  />
                )}
              </Card.Section>
            </Card>
          </Form>
        </Drawer.Content>
        <Drawer.Footer>
          <Button
            id="saveMarketingFlyerButton"
            key={0}
            variant="primary"
            size="sm"
            onClick={handleSubmit(onFlyerSubmit)}
          >
            Save
          </Button>
          <Button
            key={1}
            type="button"
            onClick={resetDrawerState}
            size="sm"
            variant="primary-outlined"
          >
            {t("t.cancel")}
          </Button>
        </Drawer.Footer>
      </Drawer>
    </>
  )
}

export default MarketingFlyer
