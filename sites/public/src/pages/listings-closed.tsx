import React from "react"
import { useRouter } from "next/router"
import { FeatureFlagEnum, Listing } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import {
  decodeQueryToFilterData,
  encodeFilterDataToBackendFilters,
  isFiltered,
} from "../components/browse/FilterDrawerHelpers"
import { ListingBrowse, TabsIndexEnum } from "../components/browse/ListingBrowse"
import { isFeatureFlagOn } from "../lib/helpers"
import {
  fetchClosedListings,
  fetchMultiselectProgramData,
  fetchSharedPageProps,
} from "../lib/hooks"
import { ListingsProps } from "./listings"

type ListingsClosedProps = Omit<ListingsProps, "openListings"> & { closedListings: Listing[] }

export default function ListingsPageClosed(props: ListingsClosedProps) {
  const router = useRouter()

  return (
    <ListingBrowse
      listings={props.closedListings}
      tab={TabsIndexEnum.closed}
      jurisdiction={props.jurisdiction}
      multiselectData={props.multiselectData}
      paginationData={props.paginationData}
      key={router.asPath}
      areFiltersActive={props.areFiltersActive}
    />
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getServerSideProps(context: { req: any; query: any; locale?: string }) {
  let closedListings
  let areFiltersActive = false

  if (isFiltered(context.query)) {
    const filterData = decodeQueryToFilterData(context.query)
    const filters = encodeFilterDataToBackendFilters(filterData)
    closedListings = await fetchClosedListings(
      context.req,
      Number(context.query.page) || 1,
      filters
    )
    areFiltersActive = true
  } else {
    closedListings = await fetchClosedListings(context.req, Number(context.query.page) || 1)
  }
  const shared = await fetchSharedPageProps(context.locale, context.req)
  const multiselectData = isFeatureFlagOn(
    shared.jurisdiction,
    FeatureFlagEnum.swapCommunityTypeWithPrograms
  )
    ? await fetchMultiselectProgramData(context.req, shared.jurisdiction?.id)
    : null

  return {
    props: {
      closedListings: closedListings?.items || [],
      paginationData: closedListings?.items?.length ? closedListings.meta : null,
      ...shared,
      multiselectData: multiselectData,
      areFiltersActive,
    },
  }
}
