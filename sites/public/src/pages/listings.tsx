import React from "react"
import {
  FeatureFlagEnum,
  Jurisdiction,
  Listing,
  MultiselectQuestion,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import {
  decodeQueryToFilterData,
  encodeFilterDataToBackendFilters,
  isFiltered,
} from "../components/browse/FilterDrawerHelpers"
import { ListingBrowse, TabsIndexEnum } from "../components/browse/ListingBrowse"
import { isFeatureFlagOn } from "../lib/helpers"
import { fetchMultiselectProgramData, fetchOpenListings, fetchSharedPageProps } from "../lib/hooks"
import { ListingMap } from "../components/browse/map/ListingMap"

export interface ListingsProps {
  openListings: Listing[]
  paginationData: {
    currentPage: number
    itemCount: number
    itemsPerPage: number
    totalItems: number
    totalPages: number
  }
  jurisdiction: Jurisdiction
  multiselectData: MultiselectQuestion[]
  areFiltersActive: boolean
}

export default function ListingsPage(props: ListingsProps) {
  const enableMap = isFeatureFlagOn(props.jurisdiction, FeatureFlagEnum.enableListingMap)
  return (
    <>
      {enableMap ? (
        <ListingMap
          listings={props.openListings}
          jurisdiction={props.jurisdiction}
          multiselectData={props.multiselectData}
          paginationData={props.paginationData}
          areFiltersActive={props.areFiltersActive}
        />
      ) : (
        <ListingBrowse
          listings={props.openListings}
          tab={TabsIndexEnum.open}
          jurisdiction={props.jurisdiction}
          multiselectData={props.multiselectData}
          paginationData={props.paginationData}
          areFiltersActive={props.areFiltersActive}
        />
      )}
    </>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getServerSideProps(context: { req: any; query: any; locale?: string }) {
  let openListings
  let areFiltersActive = false

  const shared = await fetchSharedPageProps(context.locale, context.req)
  const enableMap = isFeatureFlagOn(shared.jurisdiction, FeatureFlagEnum.enableListingMap)

  // Map mode fetches listings client-side, so we keep SSR props minimal to avoid large page-data payloads
  if (enableMap) {
    const multiselectData = isFeatureFlagOn(
      shared.jurisdiction,
      FeatureFlagEnum.swapCommunityTypeWithPrograms
    )
      ? await fetchMultiselectProgramData(context.req, shared.jurisdiction?.id)
      : null

    return {
      props: {
        openListings: [],
        paginationData: null,
        ...shared,
        multiselectData: multiselectData,
        areFiltersActive,
      },
    }
  }

  if (isFiltered(context.query)) {
    const filterData = decodeQueryToFilterData(context.query)
    const filters = encodeFilterDataToBackendFilters(filterData)
    openListings = await fetchOpenListings(context.req, Number(context.query.page) || 1, filters)
    areFiltersActive = true
  } else {
    openListings = await fetchOpenListings(context.req, Number(context.query.page) || 1)
  }
  const multiselectData = isFeatureFlagOn(
    shared.jurisdiction,
    FeatureFlagEnum.swapCommunityTypeWithPrograms
  )
    ? await fetchMultiselectProgramData(context.req, shared.jurisdiction?.id)
    : null

  return {
    props: {
      openListings: openListings?.items || [],
      paginationData: openListings?.items?.length ? openListings.meta : null,
      ...shared,
      multiselectData: multiselectData,
      areFiltersActive,
    },
  }
}
