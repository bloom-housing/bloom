import { useContext, useEffect, useState } from "react"
import axios from "axios"
import { useRouter } from "next/router"
import qs from "qs"
import {
  EnumListingFilterParamsComparison,
  EnumMultiselectQuestionFilterParamsComparison,
  FeatureFlagEnum,
  FilterAvailabilityEnum,
  Jurisdiction,
  JurisdictionContentFields,
  Listing,
  ListingFilterParams,
  ListingOrderByKeys,
  ListingsStatusEnum,
  MultiselectQuestionsApplicationSectionEnum,
  MultiselectQuestionFilterParams,
  OrderByEnum,
  PaginatedListing,
  EnumAgencyFilterParamsComparison,
  ListingMapMarker,
  ListingsService,
  ListingViews,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { ParsedUrlQuery } from "querystring"
import { AppSubmissionContext } from "./applications/AppSubmissionContext"
import {
  useRequireLoggedInUser,
  isInternalLink,
  AuthContext,
  useToastyRef,
} from "@bloom-housing/shared-helpers"
import { t } from "@bloom-housing/ui-components"
import { fetchFavoriteListingIds, isFeatureFlagOn } from "./helpers"

import { ListingQueryBuilder } from "./listings/listing-query-builder"

/**
 * This ensures a listing is present in memory and no application has yet been submitted
 * @param listing
 * @param application
 */
export const useAuthenticApplicationCheckpoint = (
  listing: Listing,
  application: Record<string, unknown>
) => {
  const router = useRouter()
  const toastyRef = useToastyRef()
  const { profile } = useContext(AuthContext)

  useEffect(() => {
    const { addToast } = toastyRef.current

    // redirect to the listings page if a listing hasn't been loaded
    if (!listing) {
      addToast(t("application.timeout.afterMessage"), { variant: "alert" })
      void router.push("/listings")
      return
    }

    // redirect to the applications (logged-in state) or the listing page (non-logged-in state)
    // if the application has been submitted already
    if (application.confirmationCode) {
      addToast(t("listings.applicationAlreadySubmitted"), { variant: "alert" })
      void router.push(
        profile ? `/account/applications` : `/listing/${listing.id}/${listing.urlSlug}`
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toastyRef]) // ensure this only runs once on the page
}

export const useRedirectToPrevPage = (defaultPath = "/") => {
  const router = useRouter()

  return (queryParams: ParsedUrlQuery = {}) => {
    const redirectUrl =
      typeof router.query.redirectUrl === "string" && isInternalLink(router.query.redirectUrl)
        ? router.query.redirectUrl
        : defaultPath
    const redirectParams = { ...queryParams }
    if (router.query.listingId) redirectParams.listingId = router.query.listingId

    return router.push({ pathname: redirectUrl, query: redirectParams })
  }
}

/**
 * Hook for use in the Common Application form steps
 * @param stepName
 * @param bypassCheckpoint true if it should bypass checking that listing & application is in progress
 * @returns
 */
export const useFormConductor = (stepName: string) => {
  const context = useContext(AppSubmissionContext)
  const conductor = context.conductor
  useRequireLoggedInUser("/", !process.env.showMandatedAccounts || conductor.config.isPreview)
  useAuthenticApplicationCheckpoint(conductor.listing, conductor.application)

  conductor.stepTo(stepName)

  useEffect(() => {
    conductor.skipCurrentStepIfNeeded()
    conductor.prefetchNextUrl()
  }, [conductor])
  return context
}

export const useProfileFavoriteListings = () => {
  const { profile, listingsService, userService } = useContext(AuthContext)
  const [loading, setLoading] = useState(true)
  const [listings, setListings] = useState<PaginatedListing>({ items: [] } as PaginatedListing)

  useEffect(() => {
    if (profile && loading) {
      void fetchFavoriteListingIds(profile.id, userService).then((listingIds) => {
        if (listingIds.length > 0) {
          listingsService
            .list({
              filter: [
                {
                  $comparison: EnumListingFilterParamsComparison.IN,
                  ids: listingIds,
                },
              ],
              limit: "all",
            })
            .then((res) => {
              setListings(res)
            })
            .catch((err) => {
              console.error(`Error fetching listings: ${err}`)
            })
            .finally(() => setLoading(false))
        } else {
          setListings({ items: [] } as PaginatedListing)
          setLoading(false)
        }
      })
    }
  }, [profile, loading, userService, listingsService])

  return [listings.items, loading] as [Listing[], boolean]
}

export async function fetchBaseListingData(
  {
    page,
    additionalFilters,
    orderBy,
    orderDir,
    limit,
  }: {
    page?: number
    additionalFilters?: ListingFilterParams[]
    orderBy?: ListingOrderByKeys[]
    orderDir?: OrderByEnum[]
    limit?: string
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  req: any
) {
  let listings
  let pagination
  try {
    const {
      id: jurisdictionId,
      featureFlags,
      subJurisdictions,
    } = await fetchJurisdictionByName(req)

    if (!jurisdictionId) {
      return listings
    }
    // if there are subjurisdictions, we want to pull listings for all of those jurisdictions, otherwise just pull for the single jurisdiction
    let filter: ListingFilterParams[] = subJurisdictions
      ? [
          {
            $comparison: EnumListingFilterParamsComparison["IN"],
            jurisdictions: [
              jurisdictionId,
              ...subJurisdictions.map((jurisdiction) => jurisdiction.id),
            ],
          },
        ]
      : [
          {
            $comparison: EnumListingFilterParamsComparison["="],
            jurisdiction: jurisdictionId,
          },
        ]

    if (additionalFilters) {
      filter = filter.concat(additionalFilters)
    }
    const params: {
      page?: number
      view: string
      limit: string
      filter: ListingFilterParams[]
      orderBy?: ListingOrderByKeys[]
      orderDir?: OrderByEnum[]
    } = {
      view: "base",
      limit: limit || "all",
      filter,
    }

    const enablePagination =
      featureFlags.find((flag) => flag.name === FeatureFlagEnum.enableListingPagination)?.active ||
      false

    if (page && enablePagination) {
      params.page = page
    }
    if (orderBy) {
      params.orderBy = orderBy
    }
    if (orderDir) {
      params.orderDir = orderDir
    }
    const response = await axios.post(`${process.env.listingServiceUrl}/list`, params, {
      headers: {
        passkey: process.env.API_PASS_KEY,
        "x-forwarded-for": req?.headers["x-forwarded-for"] ?? req?.socket?.remoteAddress,
      },
    })

    listings = response.data.items
    pagination = enablePagination ? response.data.meta : null
  } catch (e) {
    console.log("fetchBaseListingData error: ", e.message)
  }

  return {
    items: listings,
    meta: pagination,
  }
}

export async function fetchOpenListings(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  req: any,
  page: number,
  additionalFilters: ListingFilterParams[] = []
) {
  return await fetchBaseListingData(
    {
      page: page,
      additionalFilters: [
        {
          $comparison: EnumListingFilterParamsComparison["="],
          status: ListingsStatusEnum.active,
        },
        {
          $comparison: EnumListingFilterParamsComparison["="],
          includeExternal: true,
        },
        ...additionalFilters,
      ],
      orderBy: [
        ListingOrderByKeys.marketingType,
        ListingOrderByKeys.marketingYear,
        ListingOrderByKeys.marketingSeason,
        ListingOrderByKeys.mostRecentlyPublished,
      ],
      orderDir: [OrderByEnum.desc, OrderByEnum.asc, OrderByEnum.asc, OrderByEnum.desc],
      limit: process.env.maxBrowseListings,
    },
    req
  )
}

export async function fetchClosedListings(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  req: any,
  page: number,
  additionalFilters: ListingFilterParams[] = []
) {
  return await fetchBaseListingData(
    {
      page: page,
      additionalFilters: [
        {
          $comparison: EnumListingFilterParamsComparison["="],
          status: ListingsStatusEnum.closed,
        },
        ...additionalFilters,
      ],
      orderBy: [ListingOrderByKeys.mostRecentlyClosed],
      orderDir: [OrderByEnum.desc],
      limit: process.env.maxBrowseListings,
    },
    req
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchLimitedUnderConstructionListings(req?: any, limit?: number) {
  const count = limit ? limit.toString() : "3"

  return await cachedRead(
    caches.underConstructionListingsByLimit,
    count,
    () =>
      fetchBaseListingData(
        {
          additionalFilters: [
            {
              $comparison: EnumListingFilterParamsComparison["="],
              status: ListingsStatusEnum.active,
              availability: FilterAvailabilityEnum.comingSoon,
            },
          ],
          orderBy: [ListingOrderByKeys.mostRecentlyPublished],
          orderDir: [OrderByEnum.desc],
          limit: count,
        },
        req
      ),
    // items is left undefined when the read failed, and is an array when it succeeded.
    (value) => value?.items !== undefined
  )
}

export const API_TIMEOUT_MS = 5000

/*
  Next gives each server entry its own instance of this module, so a cache in module scope cannot be
  cleared from the revalidation route: the pages would keep reading their own copy and a rebuild
  would regenerate the same content. globalThis is shared across every entry in the process.
*/
type ApiReadCaches = {
  generation: number
  jurisdiction: Jurisdiction | null
  jurisdictionUntil: number
  jurisdictionPhase?: string
  publicOverridesByLanguage: Map<string, Cached<Record<string, Record<string, string>>>>
  jurisdictionContentByLanguage: Map<string, Cached<JurisdictionContentFields>>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  underConstructionListingsByLimit: Map<string, Cached<any>>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  multiselectProgramsByJurisdiction: Map<string, Cached<any>>
}

const CACHE_KEY = "__bloomPublicApiReadCaches"

const caches: ApiReadCaches = ((globalThis as Record<string, unknown>)[CACHE_KEY] ??= {
  generation: 0,
  jurisdiction: null,
  jurisdictionUntil: 0,
  jurisdictionPhase: undefined,
  publicOverridesByLanguage: new Map(),
  jurisdictionContentByLanguage: new Map(),
  underConstructionListingsByLimit: new Map(),
  multiselectProgramsByJurisdiction: new Map(),
}) as ApiReadCaches

// A failed read is held for this long so an unreachable API is not re-hit on every render.
export const JURISDICTION_RETRY_MS = 5000

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sharedReadHeaders = (req?: any): Record<string, string> => {
  const headers: Record<string, string> = { passkey: process.env.API_PASS_KEY }
  if (req) {
    headers["x-forwarded-for"] = req.headers["x-forwarded-for"] ?? req.socket.remoteAddress
  } else if (process.env.PUBLIC_SITE_REVALIDATE_SECRET) {
    headers["revalidate-secret"] = process.env.PUBLIC_SITE_REVALIDATE_SECRET
  }
  return headers
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchJurisdictionByName(req?: any) {
  const phase = process.env.NEXT_PHASE
  // Captured before the request so a clearCachedApiReads() during it discards this result,
  // whether the request succeeds or fails.
  const generation = caches.generation

  try {
    if (caches.jurisdictionPhase === phase && caches.jurisdictionUntil > Date.now()) {
      return caches.jurisdiction
    }

    const jurisdictionName = process.env.jurisdictionName

    const headers = sharedReadHeaders(req)
    const jurisdictionRes = await axios.get(
      `${process.env.backendApiBase}/jurisdictions/byName/${jurisdictionName}`,
      {
        headers,
        timeout: API_TIMEOUT_MS,
      }
    )
    if (generation !== caches.generation) return jurisdictionRes?.data
    caches.jurisdiction = jurisdictionRes?.data
    caches.jurisdictionUntil = Date.now() + cacheWindowMs(phase)
    caches.jurisdictionPhase = phase
  } catch (error) {
    console.log("error fetching jurisdiction = ", error.message)
    if (generation === caches.generation) {
      caches.jurisdictionUntil = Date.now() + JURISDICTION_RETRY_MS
      caches.jurisdictionPhase = phase
    }
  }

  return caches.jurisdiction
}

type Cached<T> = { value: T; until: number; phase?: string }

const RENDERED_DOCUMENTS = ["footer", "faq", "resources", "disclaimers", "contact"] as const

// Neither of these reads depends on the language, so one entry serves every locale a rebuild
// regenerates. Without them a save costs two API reads per locale rather than two in total.

/*
  Drops cached API reads, so the next one goes to the API. Every cache is cleared together.
*/
export const clearCachedApiReads = (): void => {
  caches.generation = (caches.generation ?? 0) + 1
  caches.jurisdiction = null
  caches.jurisdictionUntil = 0
  caches.jurisdictionPhase = undefined
  caches.publicOverridesByLanguage.clear()
  caches.jurisdictionContentByLanguage.clear()
  caches.underConstructionListingsByLimit.clear()
  caches.multiselectProgramsByJurisdiction.clear()
}

const cacheWindowMs = (phase?: string) => {
  if (phase === "phase-production-build") return Number.POSITIVE_INFINITY
  const revalidate = Number(process.env.cacheRevalidate)
  return Number.isFinite(revalidate) && revalidate > 0 ? revalidate * 1000 : 30000
}

const cachedRead = async <T>(
  cache: Map<string, Cached<T>>,
  key: string,
  read: () => Promise<T>,
  isUsable: (value: T) => boolean
): Promise<T> => {
  const phase = process.env.NEXT_PHASE
  const cached = cache.get(key)
  if (cached && cached.phase === phase && cached.until > Date.now()) {
    return cached.value
  }

  const generation = caches.generation
  const value = await read()
  if (isUsable(value) && generation === caches.generation) {
    cache.set(key, { value, until: Date.now() + cacheWindowMs(phase), phase })
  }
  return value
}

const fetchJurisdictionScoped = async <T>(
  path: string,
  params: Record<string, string>,
  cache: Map<string, Cached<T>>,
  label: string,
  language?: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  req?: any
): Promise<T | null> => {
  const key = language ?? "en"
  const phase = process.env.NEXT_PHASE
  const cached = cache.get(key)
  if (cached && cached.phase === phase && cached.until > Date.now()) {
    return cached.value
  }

  const headers = sharedReadHeaders(req)
  const generation = caches.generation

  try {
    const response = await axios.get(`${process.env.backendApiBase}${path}`, {
      params: { ...params, language: key },
      headers,
      timeout: API_TIMEOUT_MS,
    })
    const value = (response?.data ?? null) as T | null
    if (value && generation === caches.generation) {
      cache.set(key, { value, until: Date.now() + cacheWindowMs(phase), phase })
    }
    return value
  } catch (error) {
    console.log(`error fetching ${label} = `, error.message)
    // A failed rebuild keeps the page Next already has, rather than replacing it with bundled copy.
    if (!req && phase !== "phase-production-build") throw error
    return null
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchPublicOverrides(language?: string, req?: any) {
  return fetchJurisdictionScoped<Record<string, Record<string, string>>>(
    `/translations/byName/${process.env.jurisdictionName}`,
    { site: "public" },
    caches.publicOverridesByLanguage,
    "public translation overrides",
    language,
    req
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchJurisdictionContent(language?: string, req?: any) {
  const content = await fetchJurisdictionScoped<JurisdictionContentFields>(
    `/jurisdictionContent/byName/${process.env.jurisdictionName}`,
    {},
    caches.jurisdictionContentByLanguage,
    "jurisdiction content",
    language,
    req
  )
  if (!content) return null

  return Object.fromEntries(
    RENDERED_DOCUMENTS.filter((document) => content[document] != null).map((document) => [
      document,
      content[document],
    ])
  ) as JurisdictionContentFields
}

/**
 * The props every public page passes down: the jurisdiction, its translation overrides, and its
 * stored content. Reading the flag here means a jurisdiction can be taken off stored content
 * without deleting its rows.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchSharedPageProps(language?: string, req?: any) {
  const jurisdiction = await fetchJurisdictionByName(req)

  if (!jurisdiction && !req && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("could not read the jurisdiction, keeping the page already generated")
  }

  const storedContentOn =
    !!jurisdiction && isFeatureFlagOn(jurisdiction, FeatureFlagEnum.enableDbDrivenContent)

  const [publicOverrides, jurisdictionContent] = await Promise.all([
    fetchPublicOverrides(language, req),
    storedContentOn ? fetchJurisdictionContent(language, req) : null,
  ])

  return { jurisdiction, publicOverrides, jurisdictionContent }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchMultiselectProgramData(req: any, jurisdictionId: string) {
  try {
    const headers = {
      passkey: process.env.API_PASS_KEY,
    }
    if (req) {
      headers["x-forwarded-for"] = req.headers["x-forwarded-for"] ?? req.socket.remoteAddress
    }

    const params: {
      filter: MultiselectQuestionFilterParams[]
    } = {
      filter: [
        {
          $comparison: EnumMultiselectQuestionFilterParamsComparison["="],
          applicationSection: MultiselectQuestionsApplicationSectionEnum.programs,
        },
        {
          $comparison: EnumMultiselectQuestionFilterParamsComparison["IN"],
          jurisdiction: jurisdictionId && jurisdictionId !== "" ? jurisdictionId : undefined,
        },
      ],
    }

    const paramsString = qs.stringify(params)

    const multiselectDataResponse = await cachedRead(
      caches.multiselectProgramsByJurisdiction,
      jurisdictionId ?? "",
      () =>
        axios.get(`${process.env.backendApiBase}/multiselectQuestions?${paramsString}`, {
          headers,
        }),
      (value) => !!value?.data
    )
    return multiselectDataResponse?.data
  } catch (error) {
    console.log("error = ", error.message)
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchAgencies(req: any, jurisdictionId: string) {
  try {
    const headers = {
      passkey: process.env.API_PASS_KEY,
    }
    if (req) {
      headers["x-forwarded-for"] = req.headers["x-forwarded-for"] ?? req.socket.remoteAddress
    }

    const params = {
      filter: [
        {
          $comparison: EnumAgencyFilterParamsComparison["="],
          jurisdiction: jurisdictionId && jurisdictionId !== "" ? jurisdictionId : undefined,
        },
      ],
      limit: "all",
    }

    const paramsString = qs.stringify(params)

    const agencyDataResponse = await axios.get(
      `${process.env.backendApiBase}/agency?${paramsString}`,
      {
        headers,
      }
    )
    return agencyDataResponse?.data
  } catch (error) {
    console.log("error = ", error.message)
  }
}

export const searchListings = async (
  qb: ListingQueryBuilder,
  limit: number | "all" = "all",
  page = 1,
  listingsService: ListingsService,
  view: ListingViews = ListingViews.base,
  jurisdictionIds: string[] = [],
  additionalFilters: ListingFilterParams[] = []
): Promise<PaginatedListing> => {
  let results: PaginatedListing = {
    items: [],
    meta: {
      currentPage: 0,
      itemCount: 0,
      itemsPerPage: 0,
      totalItems: 0,
      totalPages: 0,
    },
  }

  const filter = qb.getFilterParams().concat(additionalFilters)

  if (jurisdictionIds.length > 0) {
    filter.push({
      $comparison: EnumListingFilterParamsComparison.IN,
      jurisdiction: jurisdictionIds.join(","),
    })
  }

  const params: Parameters<ListingsService["list"]>[0] = {
    view,
    limit: limit || "all",
    page: page,
    filter,
    orderBy: [ListingOrderByKeys.mostRecentlyPublished],
    orderDir: [OrderByEnum.desc],
  }

  try {
    const response = await listingsService.filterableList({
      body: { ...params },
    })
    results = response
  } catch (e) {
    console.log("ListingService.searchListings error: ", e)
  }

  return results
}

export const searchMapMarkers = async (
  qb: ListingQueryBuilder,
  listingsService: ListingsService,
  jurisdictionIds: string[] = [],
  additionalFilters: ListingFilterParams[] = []
): Promise<ListingMapMarker[]> => {
  const filter = qb.getFilterParams().concat(additionalFilters)

  if (jurisdictionIds.length > 0) {
    filter.push({
      $comparison: EnumListingFilterParamsComparison.IN,
      jurisdiction: jurisdictionIds.join(","),
    })
  }

  const params = {
    limit: "all" as number | "all",
    filter,
  }

  try {
    const response = await listingsService.mapMarkers({ body: { ...params } })
    return response
  } catch (e) {
    console.log("ListingService.searchMapMarkers error: ", e)
    return []
  }
}
