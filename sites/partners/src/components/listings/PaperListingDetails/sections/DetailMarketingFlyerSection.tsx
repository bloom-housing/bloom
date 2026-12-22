import React from "react"
import { getUrlForPdf } from "@bloom-housing/shared-helpers"
import { Asset, Listing } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { t, MinimalTable, TableThumbnail } from "@bloom-housing/ui-components"
import { FieldValue, Grid } from "@bloom-housing/ui-seeds"

type DetailMarketingFlyerSectionProps = {
  listing: Listing | null
  enableMarketingFlyer: boolean
}

const PreviewMarketingFlyer = ({
  label,
  file,
  url,
}: {
  label: string
  file?: Asset
  url?: string
}) => {
  let content = null

  if (file && file.fileId) {
    content = (
      <MinimalTable
        headers={{ preview: "t.preview", fileName: "t.fileName" }}
        data={[
          {
            preview: {
              content: (
                <TableThumbnail>
                  <img alt="PDF preview" src={getUrlForPdf(file)} />
                </TableThumbnail>
              ),
            },
            fileName: {
              content: `${file.fileId.split("/").slice(-1).join()}.pdf`,
            },
          },
        ]}
      />
    )
  } else if (url) {
    content = (
      <MinimalTable
        headers={{ url: "t.url" }}
        data={[
          {
            url: {
              content: <div id={`${label} url`}>{url}</div>,
            },
          },
        ]}
      />
    )
  } else {
    content = t("t.none")
  }

  return (
    <Grid.Row columns={1}>
      <Grid.Cell>
        <FieldValue label={label}>{content}</FieldValue>
      </Grid.Cell>
    </Grid.Row>
  )
}

const DetailMarketingFlyerSection = ({
  listing,
  enableMarketingFlyer,
}: DetailMarketingFlyerSectionProps) => {
  if (
    !enableMarketingFlyer ||
    !listing ||
    (!listing.marketingFlyer &&
      !listing.listingsMarketingFlyerFile?.fileId &&
      !listing.accessibleMarketingFlyer &&
      !listing.listingsAccessibleMarketingFlyerFile?.fileId)
  ) {
    return null
  }

  return (
    <>
      <PreviewMarketingFlyer
        label={t("listings.marketingFlyer.title")}
        file={listing.listingsMarketingFlyerFile}
        url={listing.marketingFlyer}
      />
      <PreviewMarketingFlyer
        label={t("listings.marketingFlyer.accessibleTitle")}
        file={listing.listingsAccessibleMarketingFlyerFile}
        url={listing.accessibleMarketingFlyer}
      />
    </>
  )
}

export default DetailMarketingFlyerSection
