/** Generate by swagger-axios-codegen */
// @ts-nocheck
/* eslint-disable */

/** Generate by swagger-axios-codegen */
/* eslint-disable */
// @ts-nocheck
import axiosStatic from "axios"
import type { AxiosInstance, AxiosRequestConfig } from "axios"

export interface IRequestOptions extends AxiosRequestConfig {
  /**
   * show loading status
   */
  loading?: boolean
  /**
   * display error message
   */
  showError?: boolean
  /**
   * indicates whether Authorization credentials are required for the request
   * @default true
   */
  withAuthorization?: boolean
}

export interface IRequestConfig {
  method?: any
  headers?: any
  url?: any
  data?: any
  params?: any
}

// Add options interface
export interface ServiceOptions {
  axios?: AxiosInstance
  /** only in axios interceptor config*/
  loading: boolean
  showError: boolean
}

// Add default options
export const serviceOptions: ServiceOptions = {}

// Instance selector
export function axios(
  configs: IRequestConfig,
  resolve: (p: any) => void,
  reject: (p: any) => void
): Promise<any> {
  if (serviceOptions.axios) {
    return serviceOptions.axios
      .request(configs)
      .then((res) => {
        resolve(res.data)
      })
      .catch((err) => {
        reject(err)
      })
  } else {
    throw new Error("please inject yourself instance like axios  ")
  }
}

export function getConfigs(
  method: string,
  contentType: string,
  url: string,
  options: any
): IRequestConfig {
  const configs: IRequestConfig = {
    loading: serviceOptions.loading,
    showError: serviceOptions.showError,
    ...options,
    method,
    url,
  }
  configs.headers = {
    ...options.headers,
    "Content-Type": contentType,
  }
  return configs
}

export const basePath = ""

export interface IList<T> extends Array<T> {}
export interface List<T> extends Array<T> {}
export interface IDictionary<TValue> {
  [key: string]: TValue
}
export interface Dictionary<TValue> extends IDictionary<TValue> {}

export interface IListResult<T> {
  items?: T[]
}

export class ListResult<T> implements IListResult<T> {
  items?: T[]
}

export interface IPagedResult<T> extends IListResult<T> {
  totalCount?: number
  items?: T[]
}

export class PagedResult<T = any> implements IPagedResult<T> {
  totalCount?: number
  items?: T[]
}

// customer definition
// empty

export class RootService {
  /**
   * Health check endpoint
   */
  healthCheck(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Tip me over and pour me out
   */
  teapot(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/teapot"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Prisma database metrics in Prometheus format
   */
  prismaMetrics(options: IRequestOptions = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/prisma_metrics"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Trigger the removal of CSVs job
   */
  clearTempFiles(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/clearTempFiles"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class ListingsService {
  /**
   * Get a paginated set of listings
   */
  list(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number | "all"
      /**  */
      filter?: ListingFilterParams[]
      /**  */
      view?: ListingViews
      /**  */
      orderBy?: ListingOrderByKeys[]
      /**  */
      orderDir?: OrderByEnum[]
      /**  */
      search?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedListing> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        filter: params["filter"],
        view: params["view"],
        orderBy: params["orderBy"],
        orderDir: params["orderDir"],
        search: params["search"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create listing
   */
  create(
    params: {
      /** requestBody */
      body?: ListingCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Listing> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete listing by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a paginated set of listings
   */
  filterableList(
    params: {
      /** requestBody */
      body?: ListingsQueryBody
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedListing> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/list"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get listings and units as zip
   */
  listAsCsv(
    params: {
      /**  */
      timeZone?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/csv"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { timeZone: params["timeZone"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get listings and units as secured zip
   */
  listAsCsvSecure(
    params: {
      /**  */
      timeZone?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/csvSecure"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { timeZone: params["timeZone"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get listing map markers
   */
  mapMarkers(
    params: {
      /** requestBody */
      body?: ListingsQueryBody
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ListingMapMarker[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/mapMarkers"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get listing for external consumption by id
   */
  externalRetrieve(
    params: {
      /**  */
      id: string
      /**  */
      view?: ListingViews
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/external/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { view: params["view"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Duplicate listing
   */
  duplicate(
    params: {
      /** requestBody */
      body?: ListingDuplicate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Listing> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/duplicate"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Trigger the listing process job
   */
  process(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/closeListings"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update listing status by id
   */
  updateListingStatus(
    params: {
      /** requestBody */
      body?: ListingUpdateStatus
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Listing> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/updateListingStatus"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update listing by id
   */
  update(
    params: {
      /**  */
      id: string
      /** requestBody */
      body?: ListingUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Listing> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get listing by id
   */
  retrieve(
    params: {
      /**  */
      id: string
      /**  */
      view?: ListingViews
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Listing> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { view: params["view"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get listings by multiselect question id
   */
  retrieveListings(
    params: {
      /**  */
      multiselectQuestionId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<IdDTO[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/byMultiselectQuestion/{multiselectQuestionId}"
      url = url.replace("{multiselectQuestionId}", params["multiselectQuestionId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get listings by assigned property ID
   */
  retrieveListingsByProperty(
    params: {
      /**  */
      propertyId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<IdDTO[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/listings/byProperty/{propertyId}"
      url = url.replace("{propertyId}", params["propertyId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class ApplicationFlaggedSetsService {
  /**
   * List application flagged sets
   */
  list(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number | "all"
      /**  */
      listingId: string
      /**  */
      view?: AfsView
      /**  */
      search?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedAfs> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applicationFlaggedSets"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        listingId: params["listingId"],
        view: params["view"],
        search: params["search"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Meta information for application flagged sets
   */
  meta(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number | "all"
      /**  */
      listingId: string
      /**  */
      view?: AfsView
      /**  */
      search?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<AfsMeta> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applicationFlaggedSets/meta"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        listingId: params["listingId"],
        view: params["view"],
        search: params["search"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Retrieve application flagged set by id
   */
  retrieve(
    params: {
      /**  */
      afsId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ApplicationFlaggedSet> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applicationFlaggedSets/{afsId}"
      url = url.replace("{afsId}", params["afsId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Resolve application flagged set
   */
  resolve(
    params: {
      /** requestBody */
      body?: AfsResolve
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ApplicationFlaggedSet> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applicationFlaggedSets/resolve"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Trigger the duplicate check process
   */
  processDuplicates(
    params: {
      /**  */
      listingId?: string
      /**  */
      force?: boolean
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applicationFlaggedSets/process_duplicates"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)
      configs.params = { listingId: params["listingId"], force: params["force"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Reset flagged set confirmation alert
   */
  resetConfirmationAlert(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applicationFlaggedSets/{id}"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class MultiselectQuestionsService {
  /**
   * List multiselect questions
   */
  list(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number | "all"
      /**  */
      filter?: MultiselectQuestionFilterParams[]
      /**  */
      orderBy?: MultiselectQuestionOrderByKeys[]
      /**  */
      orderDir?: OrderByEnum[]
      /**  */
      search?: string
      /**  */
      view?: MultiselectQuestionViews
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedMultiselectQuestion> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/multiselectQuestions"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        filter: params["filter"],
        orderBy: params["orderBy"],
        orderDir: params["orderDir"],
        search: params["search"],
        view: params["view"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create multiselect question
   */
  create(
    params: {
      /** requestBody */
      body?: MultiselectQuestionCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<MultiselectQuestion> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/multiselectQuestions"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update multiselect question
   */
  update(
    params: {
      /** requestBody */
      body?: MultiselectQuestionUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<MultiselectQuestion> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/multiselectQuestions"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete multiselect question by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/multiselectQuestions"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Re-activate a multiselect question
   */
  reActivate(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/multiselectQuestions/reActivate"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Retire a multiselect question
   */
  retire(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/multiselectQuestions/retire"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Trigger the retirement of multiselect questions cron job
   */
  retireMultiselectQuestions(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/multiselectQuestions/retireMultiselectQuestions"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get multiselect question by id
   */
  retrieve(
    params: {
      /**  */
      multiselectQuestionId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<MultiselectQuestion> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/multiselectQuestions/{multiselectQuestionId}"
      url = url.replace("{multiselectQuestionId}", params["multiselectQuestionId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class SnapshotService {
  /**
   * Create User Snapshot
   */
  createUserSnapshot(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/snapshot/createUserSnapshot"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create Listing Snapshot
   */
  createListingSnapshot(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/snapshot/createListingSnapshot"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create Application Snapshot
   */
  createApplicationSnapshot(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/snapshot/createApplicationSnapshot"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class AmiChartsService {
  /**
   * List amiCharts
   */
  list(
    params: {
      /**  */
      jurisdictionId?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<AmiChart[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/amiCharts"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { jurisdictionId: params["jurisdictionId"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create amiChart
   */
  create(
    params: {
      /** requestBody */
      body?: AmiChartCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<AmiChart> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/amiCharts"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete amiChart by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/amiCharts"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get amiChart by id
   */
  retrieve(
    params: {
      /**  */
      amiChartId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<AmiChart> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/amiCharts/{amiChartId}"
      url = url.replace("{amiChartId}", params["amiChartId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update amiChart
   */
  update(
    params: {
      /** requestBody */
      body?: AmiChartUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<AmiChart> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/amiCharts/{amiChartId}"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class ReservedCommunityTypesService {
  /**
   * List reservedCommunityTypes
   */
  list(
    params: {
      /**  */
      jurisdictionId?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ReservedCommunityType[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/reservedCommunityTypes"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { jurisdictionId: params["jurisdictionId"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create reservedCommunityType
   */
  create(
    params: {
      /** requestBody */
      body?: ReservedCommunityTypeCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ReservedCommunityType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/reservedCommunityTypes"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete reservedCommunityType by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/reservedCommunityTypes"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get reservedCommunityType by id
   */
  retrieve(
    params: {
      /**  */
      reservedCommunityTypeId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ReservedCommunityType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/reservedCommunityTypes/{reservedCommunityTypeId}"
      url = url.replace("{reservedCommunityTypeId}", params["reservedCommunityTypeId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update reservedCommunityType
   */
  update(
    params: {
      /** requestBody */
      body?: ReservedCommunityTypeUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ReservedCommunityType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/reservedCommunityTypes/{reservedCommunityTypeId}"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class UnitTypesService {
  /**
   * List unitTypes
   */
  list(options: IRequestOptions = {}): Promise<UnitType[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitTypes"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create unitType
   */
  create(
    params: {
      /** requestBody */
      body?: UnitTypeCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<UnitType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitTypes"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete unitType by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitTypes"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get unitType by id
   */
  retrieve(
    params: {
      /**  */
      unitTypeId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<UnitType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitTypes/{unitTypeId}"
      url = url.replace("{unitTypeId}", params["unitTypeId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update unitType
   */
  update(
    params: {
      /** requestBody */
      body?: UnitTypeUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<UnitType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitTypes/{unitTypeId}"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class UnitRentTypesService {
  /**
   * List unitRentTypes
   */
  list(options: IRequestOptions = {}): Promise<UnitRentType[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitRentTypes"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create unitRentType
   */
  create(
    params: {
      /** requestBody */
      body?: UnitRentTypeCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<UnitRentType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitRentTypes"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete unitRentType by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitRentTypes"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get unitRentType by id
   */
  retrieve(
    params: {
      /**  */
      unitRentTypeId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<UnitRentType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitRentTypes/{unitRentTypeId}"
      url = url.replace("{unitRentTypeId}", params["unitRentTypeId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update unitRentType
   */
  update(
    params: {
      /** requestBody */
      body?: UnitRentTypeUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<UnitRentType> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/unitRentTypes/{unitRentTypeId}"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class JurisdictionsService {
  /**
   * List jurisdictions
   */
  list(options: IRequestOptions = {}): Promise<Jurisdiction[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictions"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create jurisdiction
   */
  create(
    params: {
      /** requestBody */
      body?: JurisdictionCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Jurisdiction> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictions"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete jurisdiction by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictions"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get jurisdiction by id
   */
  retrieve(
    params: {
      /**  */
      jurisdictionId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Jurisdiction> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictions/{jurisdictionId}"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update jurisdiction
   */
  update(
    params: {
      /** requestBody */
      body?: JurisdictionUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Jurisdiction> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictions/{jurisdictionId}"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get jurisdiction by name
   */
  retrieveByName(
    params: {
      /**  */
      jurisdictionName: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Jurisdiction> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictions/byName/{jurisdictionName}"
      url = url.replace("{jurisdictionName}", params["jurisdictionName"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update a jurisdiction's branding
   */
  updateBrand(
    params: {
      /**  */
      jurisdictionId: string
      /** requestBody */
      body?: JurisdictionBrandUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Jurisdiction> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictions/{jurisdictionId}/brand"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class ApplicationsService {
  /**
   * Get a paginated set of applications
   */
  list(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number | "all"
      /**  */
      listingId?: string
      /**  */
      search?: string
      /**  */
      userId?: string
      /**  */
      orderBy?: ApplicationOrderByKeys
      /**  */
      order?: OrderByEnum
      /**  */
      markedAsDuplicate?: boolean
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedApplication> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        listingId: params["listingId"],
        search: params["search"],
        userId: params["userId"],
        orderBy: params["orderBy"],
        order: params["order"],
        markedAsDuplicate: params["markedAsDuplicate"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create application (used by partners to hand create an application)
   */
  create(
    params: {
      /** requestBody */
      body?: ApplicationCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Application> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete application by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get the most recent application submitted by the user
   */
  mostRecentlyCreated(
    params: {
      /**  */
      userId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Application> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/mostRecentlyCreated"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { userId: params["userId"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get public applications info
   */
  publicAppsView(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number
      /**  */
      userId: string
      /**  */
      filterType?: ApplicationsFilterEnum
      /**  */
      includeLotteryApps?: boolean
      /**  */
      applicantNameSearch?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PublicAppsViewResponse> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/publicAppsView"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        userId: params["userId"],
        filterType: params["filterType"],
        includeLotteryApps: params["includeLotteryApps"],
        applicantNameSearch: params["applicantNameSearch"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get applications as csv
   */
  listAsCsv(
    params: {
      /**  */
      id: string
      /**  */
      includeDemographics?: boolean
      /**  */
      timeZone?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/csv"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        id: params["id"],
        includeDemographics: params["includeDemographics"],
        timeZone: params["timeZone"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get applications as spreadsheet
   */
  listAsSpreadsheet(
    params: {
      /**  */
      id: string
      /**  */
      includeDemographics?: boolean
      /**  */
      timeZone?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/spreadsheet"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        id: params["id"],
        includeDemographics: params["includeDemographics"],
        timeZone: params["timeZone"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get applications as csv
   */
  listAsCsvSecure(
    params: {
      /**  */
      id: string
      /**  */
      includeDemographics?: boolean
      /**  */
      timeZone?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/csvSecure"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        id: params["id"],
        includeDemographics: params["includeDemographics"],
        timeZone: params["timeZone"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get applications as spreadsheet
   */
  listAsSpreadsheetSecure(
    params: {
      /**  */
      id: string
      /**  */
      includeDemographics?: boolean
      /**  */
      timeZone?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/spreadsheetSecure"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        id: params["id"],
        includeDemographics: params["includeDemographics"],
        timeZone: params["timeZone"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get application by id
   */
  retrieve(
    params: {
      /**  */
      applicationId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Application> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/{applicationId}"
      url = url.replace("{applicationId}", params["applicationId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Download a template CSV for bulk updating applications for a listing
   */
  downloadBulkUpdateTemplate(
    params: {
      /**  */
      listingId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/bulk-update/template"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { listingId: params["listingId"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Submit application (used by applicants applying to a listing)
   */
  submit(
    params: {
      /** requestBody */
      body?: ApplicationCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Application> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/submit"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Verify application can be saved
   */
  submissionValidation(
    params: {
      /** requestBody */
      body?: ApplicationCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/verify"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * allows user to update applications in bulk using a CSV file
   */
  bulkUpdateApplications(
    params: {
      /** requestBody */
      body?: ApplicationBulkUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/bulk-update"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * trigger the remove PII cron job
   */
  removePiiCronJob(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/removePIICronJob"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update application by id
   */
  update(
    params: {
      /**  */
      id: string
      /** requestBody */
      body?: ApplicationUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Application> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Send application update email by id
   */
  notifyUpdate(
    params: {
      /**  */
      id: string
      /** requestBody */
      body?: ApplicationUpdateEmail
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/{id}/notify-update"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Generates an presigned URL link to a private S3 bucket
   */
  uploadBulkUpdate(
    params: {
      /** requestBody */
      body?: ApplicationBulkUrl
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ApplicationBulkPresignedUrl> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/bulk-update/upload-url"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Subscribed for server side events notifications from the application processes
   */
  uploadBulkNotifications(
    params: {
      /**  */
      jobId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/applications/bulk-update/notifications"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { jobId: params["jobId"] }

      axios(configs, resolve, reject)
    })
  }
}

export class JobsService {
  /**
   * Creates a new background job record in the database
   */
  createBackgroundJob(
    params: {
      /** requestBody */
      body?: BackgroundJobCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<BackgroundJob> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jobs"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get an active background job for a listing
   */
  findActiveJobForListing(
    params: {
      /**  */
      listingId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<BackgroundJob[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jobs"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { listingId: params["listingId"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get info if any jobs are currently running
   */
  activeJobStatus(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jobs/active"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a background job data by its ID
   */
  getBackgroundJob(
    params: {
      /**  */
      jobId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<BackgroundJob> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jobs/{jobId}"
      url = url.replace("{jobId}", params["jobId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class AssetsService {
  /**
   * Create presigned upload metadata
   */
  createPresignedUploadMetadata(
    params: {
      /** requestBody */
      body?: CreatePresignedUploadMetadata
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<CreatePresignedUploadMetadataResponse> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/assets/presigned-upload-metadata"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create a S3 file upload URL
   */
  createS3UploadUrl(
    params: {
      /** requestBody */
      body?: CreateS3UploadMetadata
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<CreateS3UploadUrl> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/assets/s3-upload-url"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class UserService {
  /**
   * Get a user from cookies
   */
  profile(options: IRequestOptions = {}): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete user by id
   */
  delete(
    params: {
      /** requestBody */
      body?: UserDeleteDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a paginated set of users
   */
  list(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number | "all"
      /**  */
      filter?: UserFilterParams[]
      /**  */
      search?: string
      /**  */
      orderBy?: UserOrderByKeys[]
      /**  */
      orderDir?: OrderByEnum[]
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedUser> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/list"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        filter: params["filter"],
        search: params["search"],
        orderBy: params["orderBy"],
        orderDir: params["orderDir"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * List users in CSV
   */
  listAsCsv(options: IRequestOptions = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/csv"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * List advocate users in CSV
   */
  listAdvocatesAsCsv(options: IRequestOptions = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/advocate/csv"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get the ids of the user favorites
   */
  favoriteListings(
    params: {
      /**  */
      id: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<IdDTO[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/favoriteListings/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get the notification preferences of the requesting user
   */
  getNotificationPreferences(options: IRequestOptions = {}): Promise<UserNotificationPreferences> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/preferences"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update user notification preferences
   */
  updateNotificationPreferences(
    params: {
      /** requestBody */
      body?: UserNotificationPreferences
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/preferences"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Creates a public only user
   */
  createPublic(
    params: {
      /**  */
      noWelcomeEmail?: boolean
      /** requestBody */
      body?: PublicUserCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/public"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)
      configs.params = { noWelcomeEmail: params["noWelcomeEmail"] }

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update user
   */
  updatePublic(
    params: {
      /** requestBody */
      body?: PublicUserUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/public"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Creates a partner only user
   */
  createPartner(
    params: {
      /** requestBody */
      body?: PartnerUserCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/partner"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update user
   */
  updatePartner(
    params: {
      /** requestBody */
      body?: PartnerUserUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/partner"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Creates a advocate only user
   */
  createAdvocate(
    params: {
      /**  */
      noWelcomeEmail?: boolean
      /** requestBody */
      body?: AdvocateUserCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/advocate"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)
      configs.params = { noWelcomeEmail: params["noWelcomeEmail"] }

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update user
   */
  updateAdvocate(
    params: {
      /** requestBody */
      body?: AdvocateUserUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/advocate"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Accept or decline advocate user request
   */
  approveAdvocate(
    params: {
      /** requestBody */
      body?: AdvocateUserAccept
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/advocate/approve"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Request single use code
   */
  requestSingleUseCode(
    params: {
      /** requestBody */
      body?: RequestSingleUseCode
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/request-single-use-code"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Resend public confirmation
   */
  resendConfirmation(
    params: {
      /** requestBody */
      body?: EmailAndAppUrl
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/resend-confirmation"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Resend partner confirmation
   */
  resendPartnerConfirmation(
    params: {
      /** requestBody */
      body?: EmailAndAppUrl
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/resend-partner-confirmation"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Verifies token is valid
   */
  isUserConfirmationTokenValid(
    params: {
      /** requestBody */
      body?: ConfirmationRequest
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/is-confirmation-token-valid"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get advocate user from confirmation token
   */
  getAdvocateFromConfirmationToken(
    params: {
      /** requestBody */
      body?: ConfirmationRequest
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/advocate-from-token"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Resend advocate account creation email
   */
  resendAdvocateConfirmation(
    params: {
      /** requestBody */
      body?: EmailAndAppUrl
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/advocate-resend-confirmation"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Forgot Password
   */
  forgotPassword(
    params: {
      /** requestBody */
      body?: EmailAndAppUrl
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/forgot-password"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Add or remove a listing from user favorites
   */
  modifyFavoriteListings(
    params: {
      /** requestBody */
      body?: UserFavoriteListing
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<UserFavoriteListing> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/modifyFavoriteListings"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * trigger the user warn of deletion cron job
   */
  userWarnCronJob(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/userWarnCronJob"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * trigger the delete inactive users cron job
   */
  deleteInactiveUsersCronJob(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/deleteInactiveUsersCronJob"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get user by id
   */
  retrieve(
    params: {
      /**  */
      id: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<User> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/user/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class AuthService {
  /**
   * Login
   */
  login(
    params: {
      /** requestBody */
      body?: Login
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/auth/login"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * LoginViaSingleUseCode
   */
  loginViaASingleUseCode(
    params: {
      /** requestBody */
      body?: LoginViaSingleUseCode
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/auth/loginViaSingleUseCode"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Logout
   */
  logout(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/auth/logout"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Request mfa code
   */
  requestMfaCode(
    params: {
      /** requestBody */
      body?: RequestMfaCode
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<RequestMfaCodeResponse> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/auth/request-mfa-code"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Requests a new token given a refresh token
   */
  requestNewToken(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/auth/requestNewToken"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update Password
   */
  updatePassword(
    params: {
      /** requestBody */
      body?: UpdatePassword
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/auth/update-password"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Confirm email
   */
  confirm(
    params: {
      /** requestBody */
      body?: Confirm
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/auth/confirm"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class MapLayersService {
  /**
   * List map layers
   */
  list(
    params: {
      /**  */
      jurisdictionId?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<MapLayer[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/mapLayers"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { jurisdictionId: params["jurisdictionId"] }

      axios(configs, resolve, reject)
    })
  }
}

export class ScriptRunnerService {
  /**
   * An example of how the script runner can work
   */
  exampleScript(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/exampleScript"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that resends application confirmations to applicants of a listing
   */
  bulkApplicationResend(
    params: {
      /** requestBody */
      body?: BulkApplicationResendDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/bulkApplicationResend"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that takes in a standardized string and outputs the input for the ami chart create endpoint
   */
  amiChartImport(
    params: {
      /** requestBody */
      body?: AmiChartImportDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/amiChartImport"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that takes in a standardized string and outputs the input for the ami chart update endpoint
   */
  amiChartUpdateImport(
    params: {
      /** requestBody */
      body?: AmiChartUpdateImportDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/amiChartUpdateImport"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that opts out existing lottery listings
   */
  optOutExistingLotteries(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/optOutExistingLotteries"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that creates a new reserved community type
   */
  createNewReservedCommunityType(
    params: {
      /** requestBody */
      body?: CommunityTypeDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/createNewReservedCommunityType"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that hides program multiselect questions from the public detail page
   */
  hideProgramsFromListings(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/hideProgramsFromListings"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that loads the bundled site override files into translation_strings
   */
  migrateTranslationOverridesToKeyRows(
    params: {
      /** requestBody */
      body?: TranslationOverrideMigrationDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/migrateTranslationOverridesToKeyRows"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that moves a fork's static branding into its jurisdiction row
   */
  migrateJurisdictionBranding(
    params: {
      /** requestBody */
      body?: JurisdictionBrandingMigrationDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/migrateJurisdictionBranding"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that adds existing feature flags into the feature flag table
   */
  addFeatureFlags(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/addFeatureFlags"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that moves preferences and programs to multiselect questions in Detroit db
   */
  migrateDetroitToMultiselectQuestions(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/migrateDetroitToMultiselectQuestions"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script to migrate MSQ data and options to refactored schema
   */
  migrateMultiselectDataToRefactor(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/migrateMultiselectDataToRefactor"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script to migrate application MSQ selections to refactored schema
   */
  migrateMultiselectApplicationDataToRefactor(
    params: {
      /** requestBody */
      body?: PaginationDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/migrateMultiselectApplicationDataToRefactor"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that sets the initial values for expire_after on applications
   */
  setInitialExpireAfterValues(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/setInitialExpireAfterValues"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * A script that sets is_newest field on application if newest application for applicant
   */
  setIsNewestApplicationValues(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/scriptRunner/setIsNewestApplicationValues"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class FeatureFlagsService {
  /**
   * List of feature flags
   */
  list(options: IRequestOptions = {}): Promise<FeatureFlag[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/featureFlags"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Create a feature flag
   */
  create(
    params: {
      /** requestBody */
      body?: FeatureFlagCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<FeatureFlag> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/featureFlags"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update a feature flag
   */
  update(
    params: {
      /** requestBody */
      body?: FeatureFlagUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<FeatureFlag> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/featureFlags"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete a feature flag by id
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/featureFlags"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Associate and disassociate jurisdictions with a feature flag
   */
  associateJurisdictions(
    params: {
      /** requestBody */
      body?: FeatureFlagAssociate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<FeatureFlag> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/featureFlags/associateJurisdictions"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Add all new feature flags
   */
  addAllNewFeatureFlags(options: IRequestOptions = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/featureFlags/addAllNew"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a feature flag by id
   */
  retrieve(
    params: {
      /**  */
      featureFlagId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<FeatureFlag> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/featureFlags/{featureFlagId}"
      url = url.replace("{featureFlagId}", params["featureFlagId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class LotteryService {
  /**
   * Generate the lottery results for a listing
   */
  lotteryGenerate(
    params: {
      /** requestBody */
      body?: ApplicationCsvQueryParams
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/generateLotteryResults"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get applications lottery results
   */
  lotteryResults(
    params: {
      /**  */
      id: string
      /**  */
      includeDemographics?: boolean
      /**  */
      timeZone?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/getLotteryResults"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        id: params["id"],
        includeDemographics: params["includeDemographics"],
        timeZone: params["timeZone"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get applications lottery results
   */
  lotteryResultsSecure(
    params: {
      /**  */
      id: string
      /**  */
      includeDemographics?: boolean
      /**  */
      timeZone?: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/getLotteryResultsSecure"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        id: params["id"],
        includeDemographics: params["includeDemographics"],
        timeZone: params["timeZone"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Change the listing lottery status
   */
  lotteryStatus(
    params: {
      /** requestBody */
      body?: ListingLotteryStatus
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/lotteryStatus"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a lottery activity log
   */
  lotteryActivityLog(
    params: {
      /**  */
      id: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<LotteryActivityLogItem[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/lotteryActivityLog/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Trigger the lottery auto publish process job
   */
  autoPublishResults(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/autoPublishResults"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Trigger the lottery expiration process job
   */
  expireLotteries(options: IRequestOptions = {}): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/expireLotteries"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get lottery results by application id
   */
  publicLotteryResults(
    params: {
      /**  */
      id: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PublicLotteryResult[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/publicLotteryResults/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get lottery totals by listing id
   */
  lotteryTotals(
    params: {
      /**  */
      id: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PublicLotteryTotal[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/lottery/lotteryTotals/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class PropertiesService {
  /**
   * Get a paginated set of properties
   */
  list(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number | "all"
      /**  */
      search?: string
      /**  */
      filter?: PropertyFilterParams[]
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedProperty> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/properties"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        search: params["search"],
        filter: params["filter"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Add a new property entry
   */
  add(
    params: {
      /** requestBody */
      body?: PropertyCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Property> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/properties"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Update an exiting property entry by id
   */
  update(
    params: {
      /** requestBody */
      body?: PropertyUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Property> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/properties"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete an property entry by ID
   */
  deleteById(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/properties"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a property object by ID
   */
  getById(
    params: {
      /**  */
      id: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Property> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/properties/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a paginated filtered set of properties
   */
  filterableList(
    params: {
      /** requestBody */
      body?: PropertyQueryParams
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedProperty> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/properties/list"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class AgencyService {
  /**
   * Get a paginated set of agencies
   */
  list(
    params: {
      /**  */
      page?: number
      /**  */
      limit?: number | "all"
      /**  */
      search?: string
      /**  */
      filter?: AgencyFilterParams[]
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<PaginatedAgency> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/agency"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = {
        page: params["page"],
        limit: params["limit"],
        search: params["search"],
        filter: params["filter"],
      }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Creates a new agency entry in the database
   */
  create(
    params: {
      /** requestBody */
      body?: AgencyCreate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Agency> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/agency"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Updates an existing agency entry in the database
   */
  update(
    params: {
      /** requestBody */
      body?: AgencyUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Agency> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/agency"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Deletes an agency entry from the database by its ID
   */
  delete(
    params: {
      /** requestBody */
      body?: IdDTO
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/agency"

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      /** 适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body */

      console.warn("适配移动开发（iOS13 等版本），只有 POST、PUT 等请求允许带body")

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a single agency by its ID
   */
  getById(
    params: {
      /**  */
      id: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<Agency> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/agency/{id}"
      url = url.replace("{id}", params["id"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class ExternalListingsService {
  /**
   * Get an object of externalized system data details
   */
  externalize(options: IRequestOptions = {}): Promise<ExternalizedDetails> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/externalListings"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Ingest listing data from an external Bloom instance
   */
  ingest(
    params: {
      /** requestBody */
      body?: IngestParams
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/externalListings/ingest"

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class TranslationsService {
  /**
   * Get a jurisdiction's site translation overrides
   */
  jurisdictionOverrides(
    params: {
      /**  */
      jurisdictionId: string
      /**  */
      language?: LanguagesEnum
      /**  */
      site: SiteEnum
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/jurisdictions/{jurisdictionId}"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { language: params["language"], site: params["site"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a jurisdiction's site translation overrides by name
   */
  jurisdictionOverridesByName(
    params: {
      /**  */
      jurisdictionName: string
      /**  */
      language?: LanguagesEnum
      /**  */
      site: SiteEnum
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/byName/{jurisdictionName}"
      url = url.replace("{jurisdictionName}", params["jurisdictionName"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { language: params["language"], site: params["site"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get the global Partners translation overrides
   */
  partnersOverrides(
    params: {
      /**  */
      language?: LanguagesEnum
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { language: params["language"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get the email strings shipped with the api
   */
  emailBaseTranslations(
    params: {
      /**  */
      language: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/base/email/{language}"
      url = url.replace("{language}", params["language"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * List a jurisdiction's override keys
   */
  listRawTranslations(
    params: {
      /**  */
      jurisdictionId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<TranslationOverrideRow[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/jurisdictions/{jurisdictionId}/raw"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a scope's editable override keys. stale = true, if its English source changed since it was translated
   */
  getRawTranslations(
    params: {
      /**  */
      jurisdictionId: string
      /**  */
      site: string
      /**  */
      language: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<TranslationRawKey[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/jurisdictions/{jurisdictionId}/raw/{site}/{language}"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")
      url = url.replace("{site}", params["site"] + "")
      url = url.replace("{language}", params["language"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Upsert a scope's override keys with per-key optimistic locking
   */
  updateRawTranslations(
    params: {
      /**  */
      jurisdictionId: string
      /**  */
      site: string
      /**  */
      language: string
      /** requestBody */
      body?: TranslationUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/jurisdictions/{jurisdictionId}/raw/{site}/{language}"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")
      url = url.replace("{site}", params["site"] + "")
      url = url.replace("{language}", params["language"] + "")

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete one override key (revert to base)
   */
  deleteRawTranslation(
    params: {
      /**  */
      jurisdictionId: string
      /**  */
      site: string
      /**  */
      language: string
      /**  */
      key: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url =
        basePath + "/translations/jurisdictions/{jurisdictionId}/raw/{site}/{language}/{key}"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")
      url = url.replace("{site}", params["site"] + "")
      url = url.replace("{language}", params["language"] + "")
      url = url.replace("{key}", params["key"] + "")

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get the global override keys for a site. stale = true, if its English source changed since it was translated
   */
  getRawGlobalTranslations(
    params: {
      /**  */
      site: string
      /**  */
      language: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<TranslationRawKey[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/global/raw/{site}/{language}"
      url = url.replace("{site}", params["site"] + "")
      url = url.replace("{language}", params["language"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Upsert the global override keys for a site with per-key optimistic locking
   */
  updateRawGlobalTranslations(
    params: {
      /**  */
      site: string
      /**  */
      language: string
      /** requestBody */
      body?: TranslationUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/global/raw/{site}/{language}"
      url = url.replace("{site}", params["site"] + "")
      url = url.replace("{language}", params["language"] + "")

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Delete one global override key for a site (revert to base)
   */
  deleteRawGlobalTranslation(
    params: {
      /**  */
      site: string
      /**  */
      language: string
      /**  */
      key: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/translations/global/raw/{site}/{language}/{key}"
      url = url.replace("{site}", params["site"] + "")
      url = url.replace("{language}", params["language"] + "")
      url = url.replace("{key}", params["key"] + "")

      const configs: IRequestConfig = getConfigs("delete", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
}

export class JurisdictionContentService {
  /**
   * Get a jurisdiction's merged structured content
   */
  jurisdictionContent(
    params: {
      /**  */
      jurisdictionId: string
      /**  */
      language?: LanguagesEnum
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<JurisdictionContentFields> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictionContent/jurisdictions/{jurisdictionId}"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { language: params["language"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get a jurisdiction's merged structured content by name
   */
  jurisdictionContentByName(
    params: {
      /**  */
      jurisdictionName: string
      /**  */
      language?: LanguagesEnum
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<JurisdictionContentFields> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictionContent/byName/{jurisdictionName}"
      url = url.replace("{jurisdictionName}", params["jurisdictionName"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)
      configs.params = { language: params["language"] }

      axios(configs, resolve, reject)
    })
  }
  /**
   * List a jurisdiction's content rows across languages
   */
  listJurisdictionContent(
    params: {
      /**  */
      jurisdictionId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<JurisdictionContent[]> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictionContent/jurisdictions/{jurisdictionId}/admin"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Get one language's content row for editing
   */
  getJurisdictionContent(
    params: {
      /**  */
      jurisdictionId: string
      /**  */
      language: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<JurisdictionContent> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictionContent/jurisdictions/{jurisdictionId}/admin/{language}"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")
      url = url.replace("{language}", params["language"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Upsert one language's content row with an optimistic-lock check
   */
  updateJurisdictionContent(
    params: {
      /**  */
      jurisdictionId: string
      /**  */
      language: string
      /** requestBody */
      body?: JurisdictionContentUpdate
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<JurisdictionContent> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/jurisdictionContent/jurisdictions/{jurisdictionId}/admin/{language}"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")
      url = url.replace("{language}", params["language"] + "")

      const configs: IRequestConfig = getConfigs("put", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

export class ContentTransferService {
  /**
   * Export a jurisdiction's translations, content and branding
   */
  exportJurisdiction(
    params: {
      /**  */
      jurisdictionId: string
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ContentTransferFile> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/contentTransfer/jurisdictions/{jurisdictionId}/export"
      url = url.replace("{jurisdictionId}", params["jurisdictionId"] + "")

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Export the global translation strings
   */
  exportGlobal(options: IRequestOptions = {}): Promise<ContentTransferFile> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/contentTransfer/global/export"

      const configs: IRequestConfig = getConfigs("get", "application/json", url, options)

      axios(configs, resolve, reject)
    })
  }
  /**
   * Show what importing a file would change, without writing
   */
  previewImport(
    params: {
      /** requestBody */
      body?: ContentTransferImport
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<ContentTransferPreview> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/contentTransfer/import/preview"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
  /**
   * Replace everything a file covers with its contents
   */
  applyImport(
    params: {
      /** requestBody */
      body?: ContentTransferImport
    } = {} as any,
    options: IRequestOptions = {}
  ): Promise<SuccessDTO> {
    return new Promise((resolve, reject) => {
      let url = basePath + "/contentTransfer/import"

      const configs: IRequestConfig = getConfigs("post", "application/json", url, options)

      let data = params.body

      configs.data = data

      axios(configs, resolve, reject)
    })
  }
}

/** SuccessDTO */
export interface SuccessDTO {
  /**  */
  success: boolean
}

/** ListingFilterParams */
export interface ListingFilterParams {
  /**  */
  $comparison: EnumListingFilterParamsComparison

  /**  */
  availabilities?: FilterAvailabilityEnum[]

  /**  */
  availability?: FilterAvailabilityEnum

  /**  */
  bathrooms?: number

  /**  */
  bedrooms?: number

  /**  */
  bedroomTypes?: []

  /**  */
  city?: string

  /**  */
  homeTypes?: HomeTypeEnum[]

  /**  */
  ids?: string[]

  /**  */
  includeExternal?: boolean

  /**  */
  isVerified?: boolean

  /**  */
  jurisdiction?: string

  /**  */
  jurisdictions?: string[]

  /**  */
  leasingAgent?: string

  /**  */
  listingFeatures?: string[]

  /**  */
  monthlyRent?: number

  /**  */
  multiselectQuestions?: string[]

  /**  */
  name?: string

  /**  */
  neighborhood?: string

  /**  */
  regions?: RegionEnum[]

  /**  */
  configurableRegions?: []

  /**  */
  reservedCommunityTypes?: string[]

  /**  */
  section8Acceptance?: boolean

  /**  */
  status?: ListingsStatusEnum

  /**  */
  zipCode?: string

  /**  */
  listingType?: ListingTypeEnum

  /**  */
  parkingType?: ParkingTypeEnum

  /**  */
  accessibilityPriorityTypes?: UnitAccessibilityPriorityTypeEnum[]
}

/** ListingsQueryBody */
export interface ListingsQueryBody {
  /**  */
  page?: number

  /**  */
  limit?: number | "all"

  /**  */
  filter?: ListingFilterParams[]

  /**  */
  view?: ListingViews

  /**  */
  orderBy?: ListingOrderByKeys[]

  /**  */
  orderDir?: OrderByEnum[]

  /**  */
  search?: string
}

/** ListingsQueryParams */
export interface ListingsQueryParams {
  /**  */
  page?: number

  /**  */
  limit?: number | "all"

  /**  */
  filter?: string[]

  /**  */
  view?: ListingViews

  /**  */
  orderBy?: ListingOrderByKeys[]

  /**  */
  orderDir?: OrderByEnum[]

  /**  */
  search?: string
}

/** ListingFilterKeyDTO */
export interface ListingFilterKeyDTO {
  /**  */
  value?: ListingFilterKeys
}

/** ListingsRetrieveParams */
export interface ListingsRetrieveParams {
  /**  */
  view?: ListingViews
}

/** PaginationAllowsAllQueryParams */
export interface PaginationAllowsAllQueryParams {
  /**  */
  page?: number

  /**  */
  limit?: number | "all"
}

/** IdDTO */
export interface IdDTO {
  /**  */
  id: string

  /**  */
  name?: string

  /**  */
  ordinal?: number
}

/** ApplicationLotteryTotal */
export interface ApplicationLotteryTotal {
  /**  */
  listingId: string

  /**  */
  multiselectQuestionId?: string

  /**  */
  total: number
}

/** Asset */
export interface Asset {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  fileId: string

  /**  */
  label: string
}

/** PaperApplication */
export interface PaperApplication {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  language: LanguagesEnum

  /**  */
  assets: Asset
}

/** ApplicationMethod */
export interface ApplicationMethod {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  type: ApplicationMethodsTypeEnum

  /**  */
  label?: string

  /**  */
  externalReference?: string

  /**  */
  acceptsPostmarkedApplications?: boolean

  /**  */
  phoneNumber?: string

  /**  */
  paperApplications?: PaperApplication[]
}

/** ListingEvent */
export interface ListingEvent {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  type: ListingEventsTypeEnum

  /**  */
  startDate?: Date

  /**  */
  startTime?: Date

  /**  */
  endTime?: Date

  /**  */
  url?: string

  /**  */
  note?: string

  /**  */
  label?: string

  /**  */
  assets?: Asset
}

/** ListingFeatures */
export interface ListingFeatures {
  /**  */
  id: string

  /**  */
  accessibleHeightToilet?: boolean

  /**  */
  accessibleParking?: boolean

  /**  */
  acInUnit?: boolean

  /**  */
  barrierFreeBathroom?: boolean

  /**  */
  barrierFreeEntrance?: boolean

  /**  */
  barrierFreePropertyEntrance?: boolean

  /**  */
  barrierFreeUnitEntrance?: boolean

  /**  */
  bathGrabBarsOrReinforcements?: boolean

  /**  */
  bathroomCounterLowered?: boolean

  /**  */
  brailleSignageInBuilding?: boolean

  /**  */
  carbonMonoxideDetectorWithStrobe?: boolean

  /**  */
  carpetInUnit?: boolean

  /**  */
  elevator?: boolean

  /**  */
  extraAudibleCarbonMonoxideDetector?: boolean

  /**  */
  extraAudibleSmokeDetector?: boolean

  /**  */
  fireSuppressionSprinklerSystem?: boolean

  /**  */
  frontControlsDishwasher?: boolean

  /**  */
  frontControlsStoveCookTop?: boolean

  /**  */
  grabBars?: boolean

  /**  */
  hardFlooringInUnit?: boolean

  /**  */
  hearing?: boolean

  /**  */
  hearingAndVision?: boolean

  /**  */
  heatingInUnit?: boolean

  /**  */
  inUnitWasherDryer?: boolean

  /**  */
  kitchenCounterLowered?: boolean

  /**  */
  laundryInBuilding?: boolean

  /**  */
  leverHandlesOnDoors?: boolean

  /**  */
  leverHandlesOnFaucets?: boolean

  /**  */
  loweredCabinets?: boolean

  /**  */
  loweredLightSwitch?: boolean

  /**  */
  mobility?: boolean

  /**  */
  noEntryStairs?: boolean

  /**  */
  nonDigitalKitchenAppliances?: boolean

  /**  */
  noStairsToParkingSpots?: boolean

  /**  */
  noStairsWithinUnit?: boolean

  /**  */
  parkingOnSite?: boolean

  /**  */
  refrigeratorWithBottomDoorFreezer?: boolean

  /**  */
  rollInShower?: boolean

  /**  */
  serviceAnimalsAllowed?: boolean

  /**  */
  smokeDetectorWithStrobe?: boolean

  /**  */
  streetLevelEntrance?: boolean

  /**  */
  toiletGrabBarsOrReinforcements?: boolean

  /**  */
  ttyAmplifiedPhone?: boolean

  /**  */
  turningCircleInBathrooms?: boolean

  /**  */
  visual?: boolean

  /**  */
  walkInShower?: boolean

  /**  */
  wheelchairRamp?: boolean

  /**  */
  wideDoorways?: boolean
}

/** ListingImage */
export interface ListingImage {
  /**  */
  assets: Asset

  /**  */
  ordinal?: number

  /**  */
  description?: string
}

/** MultiselectLink */
export interface MultiselectLink {
  /**  */
  title: string

  /**  */
  url: string
}

/** MultiselectOption */
export interface MultiselectOption {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  collectAddress?: boolean

  /**  */
  collectName?: boolean

  /**  */
  collectRelationship?: boolean

  /**  */
  description?: string

  /**  */
  exclusive?: boolean

  /**  */
  isOptOut?: boolean

  /**  */
  links?: MultiselectLink[]

  /**  */
  mapLayerId?: string

  /**  */
  mapPinPosition?: string

  /**  */
  multiselectQuestion?: IdDTO

  /**  */
  name?: string

  /**  */
  ordinal: number

  /**  */
  radiusSize?: number

  /**  */
  shouldCollectAddress?: boolean

  /**  */
  shouldCollectName?: boolean

  /**  */
  shouldCollectRelationship?: boolean

  /**  */
  text: string

  /**  */
  untranslatedName?: string

  /**  */
  untranslatedText?: string

  /**  */
  validationMethod?: ValidationMethodEnum
}

/** MultiselectQuestion */
export interface MultiselectQuestion {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  applicationSection: MultiselectQuestionsApplicationSectionEnum

  /**  */
  description?: string

  /**  */
  isExclusive?: boolean

  /**  */
  hideFromListing?: boolean

  /**  */
  jurisdiction?: IdDTO

  /**  */
  jurisdictions: IdDTO[]

  /**  */
  links?: MultiselectLink[]

  /**  */
  multiselectOptions?: MultiselectOption[]

  /**  */
  name?: string

  /**  */
  options?: MultiselectOption[]

  /**  */
  optOutText?: string

  /**  */
  status: MultiselectQuestionsStatusEnum

  /**  */
  subText?: string

  /**  */
  text: string

  /**  */
  untranslatedName?: string

  /**  */
  untranslatedText?: string

  /**  */
  untranslatedOptOutText?: string
}

/** ListingMultiselectQuestion */
export interface ListingMultiselectQuestion {
  /**  */
  multiselectQuestions: MultiselectQuestion

  /**  */
  ordinal?: number
}

/** ListingNeighborhoodAmenities */
export interface ListingNeighborhoodAmenities {
  /**  */
  id: string

  /**  */
  groceryStores?: string

  /**  */
  publicTransportation?: string

  /**  */
  schools?: string

  /**  */
  parksAndCommunityCenters?: string

  /**  */
  pharmacies?: string

  /**  */
  healthCareResources?: string

  /**  */
  shoppingVenues?: string

  /**  */
  hospitals?: string

  /**  */
  seniorCenters?: string

  /**  */
  recreationalFacilities?: string

  /**  */
  playgrounds?: string

  /**  */
  busStops?: string
}

/** ListingUtilities */
export interface ListingUtilities {
  /**  */
  id: string

  /**  */
  water?: boolean

  /**  */
  gas?: boolean

  /**  */
  trash?: boolean

  /**  */
  sewer?: boolean

  /**  */
  electricity?: boolean

  /**  */
  cable?: boolean

  /**  */
  phone?: boolean

  /**  */
  internet?: boolean
}

/** Address */
export interface Address {
  /**  */
  id: string

  /**  */
  placeName?: string

  /**  */
  city: string

  /**  */
  county?: string

  /**  */
  state: string

  /**  */
  street: string

  /**  */
  street2?: string

  /**  */
  zipCode: string

  /**  */
  latitude?: number

  /**  */
  longitude?: number
}

/** ListingParkingType */
export interface ListingParkingType {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  onStreet?: boolean

  /**  */
  offStreet?: boolean

  /**  */
  garage?: boolean

  /**  */
  carport?: boolean
}

/** Property */
export interface Property {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  name: string

  /**  */
  description?: string

  /**  */
  url?: string

  /**  */
  urlTitle?: string

  /**  */
  jurisdictions?: IdDTO
}

/** ListingDocuments */
export interface ListingDocuments {
  /**  */
  socialSecurityCard?: boolean

  /**  */
  currentLandlordReference?: boolean

  /**  */
  birthCertificate?: boolean

  /**  */
  previousLandlordReference?: boolean

  /**  */
  governmentIssuedId?: boolean

  /**  */
  proofOfAssets?: boolean

  /**  */
  proofOfIncome?: boolean

  /**  */
  residencyDocuments?: boolean

  /**  */
  proofOfCustody?: boolean
}

/** AmiChartItem */
export interface AmiChartItem {
  /**  */
  percentOfAmi: number

  /**  */
  householdSize: number

  /**  */
  income: number
}

/** AmiChart */
export interface AmiChart {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  items: AmiChartItem[]

  /**  */
  name: string

  /**  */
  jurisdictions: IdDTO

  /**  */
  ordinal?: number
}

/** UnitGroupAmiLevel */
export interface UnitGroupAmiLevel {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  amiPercentage?: number

  /**  */
  monthlyRentDeterminationType?: EnumUnitGroupAmiLevelMonthlyRentDeterminationType

  /**  */
  percentageOfIncomeValue?: number

  /**  */
  flatRentValue?: number

  /**  */
  amiChart?: AmiChart
}

/** UnitType */
export interface UnitType {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  name: UnitTypeEnum

  /**  */
  numBedrooms: number
}

/** UnitGroup */
export interface UnitGroup {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  maxOccupancy?: number

  /**  */
  minOccupancy?: number

  /**  */
  flatRentValueFrom?: number

  /**  */
  flatRentValueTo?: number

  /**  */
  monthlyRent?: number

  /**  */
  floorMin?: number

  /**  */
  floorMax?: number

  /**  */
  totalCount?: number

  /**  */
  totalAvailable?: number

  /**  */
  bathroomMin?: number

  /**  */
  bathroomMax?: number

  /**  */
  openWaitlist?: boolean

  /**  */
  sqFeetMin?: number

  /**  */
  sqFeetMax?: number

  /**  */
  rentType?: RentTypeEnum

  /**  */
  accessibilityPriorityType?: UnitAccessibilityPriorityTypeEnum

  /**  */
  unitGroupAmiLevels?: UnitGroupAmiLevel[]

  /**  */
  unitTypes?: UnitType[]
}

/** MinMax */
export interface MinMax {
  /**  */
  min: number

  /**  */
  max: number
}

/** MinMaxCurrency */
export interface MinMaxCurrency {
  /**  */
  min: string

  /**  */
  max: string
}

/** UnitGroupSummary */
export interface UnitGroupSummary {
  /**  */
  unitTypes?: UnitType[]

  /**  */
  rentAsPercentIncomeRange?: MinMax

  /**  */
  rentRange?: MinMaxCurrency

  /**  */
  amiPercentageRange: MinMax

  /**  */
  openWaitlist: boolean

  /**  */
  unitVacancies: number

  /**  */
  floorRange?: MinMax

  /**  */
  sqFeetRange?: MinMax

  /**  */
  bathroomRange?: MinMax
}

/** HMIColumns */
export interface HMIColumns {
  /**  */
  "20"?: number

  /**  */
  "25"?: number

  /**  */
  "30"?: number

  /**  */
  "35"?: number

  /**  */
  "40"?: number

  /**  */
  "45"?: number

  /**  */
  "50"?: number

  /**  */
  "55"?: number

  /**  */
  "60"?: number

  /**  */
  "70"?: number

  /**  */
  "80"?: number

  /**  */
  "100"?: number

  /**  */
  "120"?: number

  /**  */
  "125"?: number

  /**  */
  "140"?: number

  /**  */
  "150"?: number

  /**  */
  householdSize: string
}

/** HouseholdMaxIncomeSummary */
export interface HouseholdMaxIncomeSummary {
  /**  */
  columns: HMIColumns

  /**  */
  rows: HMIColumns[]
}

/** UnitGroupsSummarized */
export interface UnitGroupsSummarized {
  /**  */
  unitGroupSummary: UnitGroupSummary[]

  /**  */
  householdMaxIncomeSummary: HouseholdMaxIncomeSummary
}

/** UnitRentType */
export interface UnitRentType {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  name: UnitRentTypeEnum
}

/** UnitAmiChartOverride */
export interface UnitAmiChartOverride {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  items: AmiChartItem[]
}

/** Unit */
export interface Unit {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  amiChart?: AmiChart

  /**  */
  amiPercentage?: string

  /**  */
  annualIncomeMin?: string

  /**  */
  monthlyIncomeMin?: string

  /**  */
  floor?: number

  /**  */
  annualIncomeMax?: string

  /**  */
  maxOccupancy?: number

  /**  */
  minOccupancy?: number

  /**  */
  monthlyRent?: string

  /**  */
  numBathrooms?: number

  /**  */
  numBedrooms?: number

  /**  */
  number?: string

  /**  */
  sqFeet?: string

  /**  */
  monthlyRentAsPercentOfIncome?: string

  /**  */
  bmrProgramChart?: boolean

  /**  */
  unitTypes?: UnitType

  /**  */
  unitRentTypes?: UnitRentType

  /**  */
  accessibilityPriorityType?: UnitAccessibilityPriorityTypeEnum

  /**  */
  unitAmiChartOverrides?: UnitAmiChartOverride
}

/** UnitSummary */
export interface UnitSummary {
  /**  */
  unitTypes: UnitType

  /**  */
  minIncomeRange: MinMaxCurrency

  /**  */
  occupancyRange: MinMax

  /**  */
  rentAsPercentIncomeRange: MinMax

  /**  */
  rentRange: MinMaxCurrency

  /**  */
  totalAvailable: number

  /**  */
  areaRange: MinMax

  /**  */
  floorRange?: MinMax
}

/** UnitSummaryByAMI */
export interface UnitSummaryByAMI {
  /**  */
  percent: string

  /**  */
  byUnitType: UnitSummary[]
}

/** HMI */
export interface HMI {
  /**  */
  columns: object

  /**  */
  rows: object[]
}

/** UnitsSummarized */
export interface UnitsSummarized {
  /**  */
  unitTypes: UnitType[]

  /**  */
  priorityTypes: UnitAccessibilityPriorityTypeEnum[]

  /**  */
  amiPercentages: string[]

  /**  */
  byUnitTypeAndRent: UnitSummary[]

  /**  */
  byUnitType: UnitSummary[]

  /**  */
  byAMI: UnitSummaryByAMI[]

  /**  */
  hmi: HMI
}

/** UnitsSummary */
export interface UnitsSummary {
  /**  */
  id: string

  /**  */
  unitTypes: IdDTO

  /**  */
  monthlyRentMin?: number

  /**  */
  monthlyRentMax?: number

  /**  */
  monthlyRentAsPercentOfIncome?: string

  /**  */
  amiPercentage?: number

  /**  */
  minimumIncomeMin?: string

  /**  */
  minimumIncomeMax?: string

  /**  */
  maxOccupancy?: number

  /**  */
  minOccupancy?: number

  /**  */
  floorMin?: number

  /**  */
  floorMax?: number

  /**  */
  sqFeetMin?: string

  /**  */
  sqFeetMax?: string

  /**  */
  accessibilityPriorityType?: UnitAccessibilityPriorityTypeEnum

  /**  */
  totalCount?: number

  /**  */
  totalAvailable?: number

  /**  */
  rentType?: RentTypeEnum

  /**  */
  flatRentValueFrom?: number

  /**  */
  flatRentValueTo?: number

  /**  */
  monthlyRent?: number
}

/** Listing */
export interface Listing {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  accessibility?: string

  /**  */
  accessibleMarketingFlyer?: string

  /**  */
  additionalApplicationSubmissionNotes?: string

  /**  */
  afsLastRunAt?: Date

  /**  */
  allowsCats?: boolean

  /**  */
  allowsDogs?: boolean

  /**  */
  amenities?: string

  /**  */
  applicationConfig?: object

  /**  */
  applicationDropOffAddressType?: ApplicationAddressTypeEnum

  /**  */
  applicationDropOffAddressOfficeHours?: string

  /**  */
  applicationDueDate?: Date

  /**  */
  applicationFee?: string

  /**  */
  applicationLotteryTotals: ApplicationLotteryTotal[]

  /**  */
  applicationMailingAddressType?: ApplicationAddressTypeEnum

  /**  */
  applicationMethods: ApplicationMethod[]

  /**  */
  applicationOpenDate?: Date

  /**  */
  applicationOrganization?: string

  /**  */
  applicationPickUpAddressOfficeHours?: string

  /**  */
  applicationPickUpAddressType?: ApplicationAddressTypeEnum

  /**  */
  buildingSelectionCriteria?: string

  /**  */
  buildingTotalUnits?: number

  /**  */
  cocInfo?: string

  /**  */
  closedAt?: Date

  /**  */
  commonDigitalApplication?: boolean

  /**  */
  communityDisclaimerDescription?: string

  /**  */
  communityDisclaimerTitle?: string

  /**  */
  configurableRegion?: string

  /**  */
  contentUpdatedAt?: Date

  /**  */
  costsNotIncluded?: string

  /**  */
  creditScreeningFee?: string

  /**  */
  creditHistory?: string

  /**  */
  criminalBackground?: string

  /**  */
  customMapPin?: boolean

  /**  */
  depositHelperText?: string

  /**  */
  depositMax?: string

  /**  */
  depositMin?: string

  /**  */
  depositType?: EnumListingDepositType

  /**  */
  depositValue?: number

  /**  */
  developer?: string

  /**  */
  digitalApplication?: boolean

  /**  */
  disableUnitsAccordion?: boolean

  /**  */
  displayWaitlistSize: boolean

  /**  */
  externalJurisdictionId?: string

  /**  */
  externalListingId?: string

  /**  */
  externalURL?: string

  /**  */
  hasHudEbllClearance?: boolean

  /**  */
  homeType?: HomeTypeEnum

  /**  */
  householdSizeMax?: number

  /**  */
  householdSizeMin?: number

  /**  */
  includeCommunityDisclaimer?: boolean

  /**  */
  isVerified?: boolean

  /**  */
  isWaitlistOpen?: boolean

  /**  */
  jurisdictions: IdDTO

  /**  */
  lastApplicationUpdateAt?: Date

  /**  */
  lastUpdatedByUser?: IdDTO

  /**  */
  leasingAgentEmail?: string

  /**  */
  leasingAgentName?: string

  /**  */
  leasingAgentOfficeHours?: string

  /**  */
  leasingAgentPhone?: string

  /**  */
  leasingAgentTitle?: string

  /**  */
  listingEvents: ListingEvent[]

  /**  */
  listingFeatures?: ListingFeatures

  /**  */
  listingFileNumber?: string

  /**  */
  listingImages?: ListingImage[]

  /**  */
  listingMultiselectQuestions?: ListingMultiselectQuestion[]

  /**  */
  listingNeighborhoodAmenities?: ListingNeighborhoodAmenities

  /**  */
  listingType?: EnumListingListingType

  /**  */
  listingUtilities?: ListingUtilities

  /**  */
  listingsAccessibleMarketingFlyerFile?: Asset

  /**  */
  listingsApplicationDropOffAddress?: Address

  /**  */
  listingsApplicationMailingAddress?: Address

  /**  */
  listingsApplicationPickUpAddress?: Address

  /**  */
  listingsBuildingAddress: Address

  /**  */
  listingsBuildingSelectionCriteriaFile?: Asset

  /**  */
  listingsLeasingAgentAddress?: Address

  /**  */
  listingsMarketingFlyerFile?: Asset

  /**  */
  listingsResult?: Asset

  /**  */
  lotteryLastPublishedAt?: Date

  /**  */
  lotteryLastRunAt?: Date

  /**  */
  lotteryOptIn?: boolean

  /**  */
  lotteryStatus?: LotteryStatusEnum

  /**  */
  managementWebsite?: string

  /**  */
  marketingFlyer?: string

  /**  */
  marketingMonth?: MonthEnum

  /**  */
  marketingSeason?: MarketingSeasonEnum

  /**  */
  marketingType?: MarketingTypeEnum

  /**  */
  marketingYear?: number

  /**  */
  name: string

  /**  */
  neighborhood?: string

  /**  */
  paperApplication?: boolean

  /**  */
  parkingFee?: string

  /**  */
  parkType?: ListingParkingType

  /**  */
  petPolicy?: string

  /**  */
  postmarkedApplicationsReceivedByDate?: Date

  /**  */
  programRules?: string

  /**  */
  property?: Property

  /**  */
  publishedAt?: Date

  /**  */
  referralApplication?: ApplicationMethod

  /**  */
  referralOpportunity?: boolean

  /**  */
  region?: RegionEnum

  /**  */
  rentalAssistance?: string

  /**  */
  rentalHistory?: string

  /**  */
  reservedCommunityTypes?: IdDTO

  /**  */
  requestedChanges?: string

  /**  */
  requestedChangesDate?: Date

  /**  */
  requestedChangesUser?: IdDTO

  /**  */
  requiredDocuments?: string

  /**  */
  requiredDocumentsList?: ListingDocuments

  /**  */
  reviewOrderType?: ReviewOrderTypeEnum

  /**  */
  reservedCommunityDescription?: string

  /**  */
  reservedCommunityMinAge?: number

  /**  */
  resultLink?: string

  /**  */
  scheduledPublishAt?: Date

  /**  */
  scheduledApplicationOpenAt?: Date

  /**  */
  section8Acceptance?: boolean

  /**  */
  servicesOffered?: string

  /**  */
  showWaitlist?: boolean

  /**  */
  smokingPolicy?: string

  /**  */
  specialNotes?: string

  /**  */
  status: ListingsStatusEnum

  /**  */
  unitAmenities?: string

  /**  */
  unitGroups?: UnitGroup[]

  /**  */
  unitGroupsSummarized?: UnitGroupsSummarized

  /**  */
  units: Unit[]

  /**  */
  unitsAvailable?: number

  /**  */
  unitsSummarized?: UnitsSummarized

  /**  */
  unitsSummary?: UnitsSummary[]

  /**  */
  urlSlug?: string

  /**  */
  waitlistCurrentSize?: number

  /**  */
  waitlistMaxSize?: number

  /**  */
  waitlistOpenSpots?: number

  /**  */
  accessibleUnitWaitlistOnly?: boolean

  /**  */
  whatToExpect?: string

  /**  */
  whatToExpectAdditionalText?: string

  /**  */
  yearBuilt?: number
}

/** PaginationMeta */
export interface PaginationMeta {
  /**  */
  currentPage: number

  /**  */
  itemCount: number

  /**  */
  itemsPerPage: number

  /**  */
  totalItems: number

  /**  */
  totalPages: number
}

/** PaginatedListing */
export interface PaginatedListing {
  /**  */
  items: Listing[]

  /**  */
  meta: PaginationMeta
}

/** ListingMapMarker */
export interface ListingMapMarker {
  /**  */
  id: string

  /**  */
  lat: number

  /**  */
  lng: number
}

/** UnitsSummaryCreate */
export interface UnitsSummaryCreate {
  /**  */
  unitTypes: IdDTO

  /**  */
  monthlyRentMin?: number

  /**  */
  monthlyRentMax?: number

  /**  */
  monthlyRentAsPercentOfIncome?: string

  /**  */
  amiPercentage?: number

  /**  */
  minimumIncomeMin?: string

  /**  */
  minimumIncomeMax?: string

  /**  */
  maxOccupancy?: number

  /**  */
  minOccupancy?: number

  /**  */
  floorMin?: number

  /**  */
  floorMax?: number

  /**  */
  sqFeetMin?: string

  /**  */
  sqFeetMax?: string

  /**  */
  accessibilityPriorityType?: UnitAccessibilityPriorityTypeEnum

  /**  */
  totalCount?: number

  /**  */
  totalAvailable?: number

  /**  */
  rentType?: RentTypeEnum

  /**  */
  flatRentValueFrom?: number

  /**  */
  flatRentValueTo?: number

  /**  */
  monthlyRent?: number
}

/** AssetCreate */
export interface AssetCreate {
  /**  */
  fileId: string

  /**  */
  label: string

  /**  */
  id?: string
}

/** ListingImageCreate */
export interface ListingImageCreate {
  /**  */
  ordinal?: number

  /**  */
  assets: AssetCreate

  /**  */
  description?: string
}

/** ListingFeaturesCreate */
export interface ListingFeaturesCreate {
  /**  */
  accessibleHeightToilet?: boolean

  /**  */
  accessibleParking?: boolean

  /**  */
  acInUnit?: boolean

  /**  */
  barrierFreeBathroom?: boolean

  /**  */
  barrierFreeEntrance?: boolean

  /**  */
  barrierFreePropertyEntrance?: boolean

  /**  */
  barrierFreeUnitEntrance?: boolean

  /**  */
  bathGrabBarsOrReinforcements?: boolean

  /**  */
  bathroomCounterLowered?: boolean

  /**  */
  brailleSignageInBuilding?: boolean

  /**  */
  carbonMonoxideDetectorWithStrobe?: boolean

  /**  */
  carpetInUnit?: boolean

  /**  */
  elevator?: boolean

  /**  */
  extraAudibleCarbonMonoxideDetector?: boolean

  /**  */
  extraAudibleSmokeDetector?: boolean

  /**  */
  fireSuppressionSprinklerSystem?: boolean

  /**  */
  frontControlsDishwasher?: boolean

  /**  */
  frontControlsStoveCookTop?: boolean

  /**  */
  grabBars?: boolean

  /**  */
  hardFlooringInUnit?: boolean

  /**  */
  hearing?: boolean

  /**  */
  hearingAndVision?: boolean

  /**  */
  heatingInUnit?: boolean

  /**  */
  inUnitWasherDryer?: boolean

  /**  */
  kitchenCounterLowered?: boolean

  /**  */
  laundryInBuilding?: boolean

  /**  */
  leverHandlesOnDoors?: boolean

  /**  */
  leverHandlesOnFaucets?: boolean

  /**  */
  loweredCabinets?: boolean

  /**  */
  loweredLightSwitch?: boolean

  /**  */
  mobility?: boolean

  /**  */
  noEntryStairs?: boolean

  /**  */
  nonDigitalKitchenAppliances?: boolean

  /**  */
  noStairsToParkingSpots?: boolean

  /**  */
  noStairsWithinUnit?: boolean

  /**  */
  parkingOnSite?: boolean

  /**  */
  refrigeratorWithBottomDoorFreezer?: boolean

  /**  */
  rollInShower?: boolean

  /**  */
  serviceAnimalsAllowed?: boolean

  /**  */
  smokeDetectorWithStrobe?: boolean

  /**  */
  streetLevelEntrance?: boolean

  /**  */
  toiletGrabBarsOrReinforcements?: boolean

  /**  */
  ttyAmplifiedPhone?: boolean

  /**  */
  turningCircleInBathrooms?: boolean

  /**  */
  visual?: boolean

  /**  */
  walkInShower?: boolean

  /**  */
  wheelchairRamp?: boolean

  /**  */
  wideDoorways?: boolean
}

/** ListingParkingTypeCreate */
export interface ListingParkingTypeCreate {
  /**  */
  onStreet?: boolean

  /**  */
  offStreet?: boolean

  /**  */
  garage?: boolean

  /**  */
  carport?: boolean
}

/** UnitAmiChartOverrideCreate */
export interface UnitAmiChartOverrideCreate {
  /**  */
  items: AmiChartItem[]
}

/** UnitCreate */
export interface UnitCreate {
  /**  */
  amiPercentage?: string

  /**  */
  annualIncomeMin?: string

  /**  */
  monthlyIncomeMin?: string

  /**  */
  floor?: number

  /**  */
  annualIncomeMax?: string

  /**  */
  maxOccupancy?: number

  /**  */
  minOccupancy?: number

  /**  */
  monthlyRent?: string

  /**  */
  numBathrooms?: number

  /**  */
  numBedrooms?: number

  /**  */
  number?: string

  /**  */
  sqFeet?: string

  /**  */
  monthlyRentAsPercentOfIncome?: string

  /**  */
  bmrProgramChart?: boolean

  /**  */
  unitTypes?: IdDTO

  /**  */
  amiChart?: IdDTO

  /**  */
  accessibilityPriorityType?: UnitAccessibilityPriorityTypeEnum

  /**  */
  unitRentTypes?: IdDTO

  /**  */
  unitAmiChartOverrides?: UnitAmiChartOverrideCreate
}

/** UnitGroupAmiLevelCreate */
export interface UnitGroupAmiLevelCreate {
  /**  */
  amiPercentage?: number

  /**  */
  monthlyRentDeterminationType?: EnumUnitGroupAmiLevelCreateMonthlyRentDeterminationType

  /**  */
  percentageOfIncomeValue?: number

  /**  */
  flatRentValue?: number

  /**  */
  amiChart?: IdDTO
}

/** UnitGroupCreate */
export interface UnitGroupCreate {
  /**  */
  maxOccupancy?: number

  /**  */
  minOccupancy?: number

  /**  */
  flatRentValueFrom?: number

  /**  */
  flatRentValueTo?: number

  /**  */
  monthlyRent?: number

  /**  */
  floorMin?: number

  /**  */
  floorMax?: number

  /**  */
  totalCount?: number

  /**  */
  totalAvailable?: number

  /**  */
  bathroomMin?: number

  /**  */
  bathroomMax?: number

  /**  */
  openWaitlist?: boolean

  /**  */
  sqFeetMin?: number

  /**  */
  sqFeetMax?: number

  /**  */
  rentType?: RentTypeEnum

  /**  */
  accessibilityPriorityType?: UnitAccessibilityPriorityTypeEnum

  /**  */
  unitTypes?: IdDTO[]

  /**  */
  unitGroupAmiLevels?: UnitGroupAmiLevelCreate[]
}

/** PaperApplicationCreate */
export interface PaperApplicationCreate {
  /**  */
  language: LanguagesEnum

  /**  */
  assets?: AssetCreate
}

/** ApplicationMethodCreate */
export interface ApplicationMethodCreate {
  /**  */
  type: ApplicationMethodsTypeEnum

  /**  */
  label?: string

  /**  */
  externalReference?: string

  /**  */
  acceptsPostmarkedApplications?: boolean

  /**  */
  phoneNumber?: string

  /**  */
  paperApplications?: PaperApplicationCreate[]
}

/** AddressCreate */
export interface AddressCreate {
  /**  */
  placeName?: string

  /**  */
  city: string

  /**  */
  county?: string

  /**  */
  state: string

  /**  */
  street: string

  /**  */
  street2?: string

  /**  */
  zipCode: string

  /**  */
  latitude?: number

  /**  */
  longitude?: number
}

/** ListingEventCreate */
export interface ListingEventCreate {
  /**  */
  type: ListingEventsTypeEnum

  /**  */
  startDate?: Date

  /**  */
  startTime?: Date

  /**  */
  endTime?: Date

  /**  */
  url?: string

  /**  */
  note?: string

  /**  */
  label?: string

  /**  */
  assets?: AssetCreate
}

/** ListingUtilitiesCreate */
export interface ListingUtilitiesCreate {
  /**  */
  water?: boolean

  /**  */
  gas?: boolean

  /**  */
  trash?: boolean

  /**  */
  sewer?: boolean

  /**  */
  electricity?: boolean

  /**  */
  cable?: boolean

  /**  */
  phone?: boolean

  /**  */
  internet?: boolean
}

/** ListingNeighborhoodAmenitiesCreate */
export interface ListingNeighborhoodAmenitiesCreate {
  /**  */
  groceryStores?: string

  /**  */
  publicTransportation?: string

  /**  */
  schools?: string

  /**  */
  parksAndCommunityCenters?: string

  /**  */
  pharmacies?: string

  /**  */
  healthCareResources?: string

  /**  */
  shoppingVenues?: string

  /**  */
  hospitals?: string

  /**  */
  seniorCenters?: string

  /**  */
  recreationalFacilities?: string

  /**  */
  playgrounds?: string

  /**  */
  busStops?: string
}

/** ListingCreate */
export interface ListingCreate {
  /**  */
  accessibility?: string

  /**  */
  accessibleMarketingFlyer?: string

  /**  */
  additionalApplicationSubmissionNotes?: string

  /**  */
  allowsCats?: boolean

  /**  */
  allowsDogs?: boolean

  /**  */
  amenities?: string

  /**  */
  applicationDropOffAddressType?: ApplicationAddressTypeEnum

  /**  */
  applicationDropOffAddressOfficeHours?: string

  /**  */
  applicationDueDate?: Date

  /**  */
  applicationFee?: string

  /**  */
  applicationMailingAddressType?: ApplicationAddressTypeEnum

  /**  */
  applicationOpenDate?: Date

  /**  */
  applicationOrganization?: string

  /**  */
  applicationPickUpAddressOfficeHours?: string

  /**  */
  applicationPickUpAddressType?: ApplicationAddressTypeEnum

  /**  */
  buildingSelectionCriteria?: string

  /**  */
  buildingTotalUnits?: number

  /**  */
  cocInfo?: string

  /**  */
  commonDigitalApplication?: boolean

  /**  */
  communityDisclaimerDescription?: string

  /**  */
  communityDisclaimerTitle?: string

  /**  */
  configurableRegion?: string

  /**  */
  contentUpdatedAt?: Date

  /**  */
  costsNotIncluded?: string

  /**  */
  creditScreeningFee?: string

  /**  */
  creditHistory?: string

  /**  */
  criminalBackground?: string

  /**  */
  customMapPin?: boolean

  /**  */
  depositHelperText?: string

  /**  */
  depositMax?: string

  /**  */
  depositMin?: string

  /**  */
  depositType?: EnumListingCreateDepositType

  /**  */
  depositValue?: number

  /**  */
  developer?: string

  /**  */
  digitalApplication?: boolean

  /**  */
  disableUnitsAccordion?: boolean

  /**  */
  displayWaitlistSize: boolean

  /**  */
  hasHudEbllClearance?: boolean

  /**  */
  homeType?: HomeTypeEnum

  /**  */
  householdSizeMax?: number

  /**  */
  householdSizeMin?: number

  /**  */
  includeCommunityDisclaimer?: boolean

  /**  */
  isVerified?: boolean

  /**  */
  isWaitlistOpen?: boolean

  /**  */
  jurisdictions: IdDTO

  /**  */
  lastApplicationUpdateAt?: Date

  /**  */
  lastUpdatedByUser?: IdDTO

  /**  */
  leasingAgentEmail?: string

  /**  */
  leasingAgentName?: string

  /**  */
  leasingAgentOfficeHours?: string

  /**  */
  leasingAgentPhone?: string

  /**  */
  leasingAgentTitle?: string

  /**  */
  listingFileNumber?: string

  /**  */
  listingType?: EnumListingCreateListingType

  /**  */
  lotteryLastPublishedAt?: Date

  /**  */
  lotteryLastRunAt?: Date

  /**  */
  lotteryOptIn?: boolean

  /**  */
  lotteryStatus?: LotteryStatusEnum

  /**  */
  managementWebsite?: string

  /**  */
  marketingFlyer?: string

  /**  */
  marketingMonth?: MonthEnum

  /**  */
  marketingSeason?: MarketingSeasonEnum

  /**  */
  marketingType?: MarketingTypeEnum

  /**  */
  marketingYear?: number

  /**  */
  name: string

  /**  */
  neighborhood?: string

  /**  */
  paperApplication?: boolean

  /**  */
  parkingFee?: string

  /**  */
  petPolicy?: string

  /**  */
  postmarkedApplicationsReceivedByDate?: Date

  /**  */
  programRules?: string

  /**  */
  referralOpportunity?: boolean

  /**  */
  region?: RegionEnum

  /**  */
  rentalAssistance?: string

  /**  */
  rentalHistory?: string

  /**  */
  reservedCommunityTypes?: IdDTO

  /**  */
  requestedChanges?: string

  /**  */
  requestedChangesDate?: Date

  /**  */
  requiredDocuments?: string

  /**  */
  requiredDocumentsList?: ListingDocuments

  /**  */
  reviewOrderType?: ReviewOrderTypeEnum

  /**  */
  reservedCommunityDescription?: string

  /**  */
  reservedCommunityMinAge?: number

  /**  */
  resultLink?: string

  /**  */
  scheduledPublishAt?: Date

  /**  */
  scheduledApplicationOpenAt?: Date

  /**  */
  section8Acceptance?: boolean

  /**  */
  servicesOffered?: string

  /**  */
  smokingPolicy?: string

  /**  */
  specialNotes?: string

  /**  */
  status: ListingsStatusEnum

  /**  */
  unitAmenities?: string

  /**  */
  unitsAvailable?: number

  /**  */
  waitlistCurrentSize?: number

  /**  */
  waitlistMaxSize?: number

  /**  */
  waitlistOpenSpots?: number

  /**  */
  accessibleUnitWaitlistOnly?: boolean

  /**  */
  whatToExpect?: string

  /**  */
  whatToExpectAdditionalText?: string

  /**  */
  yearBuilt?: number

  /**  */
  listingMultiselectQuestions?: IdDTO[]

  /**  */
  unitsSummary: UnitsSummaryCreate[]

  /**  */
  listingImages?: ListingImageCreate[]

  /**  */
  listingsBuildingSelectionCriteriaFile?: AssetCreate

  /**  */
  listingsMarketingFlyerFile?: AssetCreate

  /**  */
  listingsAccessibleMarketingFlyerFile?: AssetCreate

  /**  */
  listingsResult?: AssetCreate

  /**  */
  listingFeatures?: ListingFeaturesCreate

  /**  */
  parkType?: ListingParkingTypeCreate

  /**  */
  requestedChangesUser?: IdDTO

  /**  */
  property?: IdDTO

  /**  */
  units?: UnitCreate[]

  /**  */
  unitGroups?: UnitGroupCreate[]

  /**  */
  applicationMethods?: ApplicationMethodCreate[]

  /**  */
  listingsApplicationPickUpAddress?: AddressCreate

  /**  */
  listingsApplicationMailingAddress?: AddressCreate

  /**  */
  listingsApplicationDropOffAddress?: AddressCreate

  /**  */
  listingsLeasingAgentAddress?: AddressCreate

  /**  */
  listingsBuildingAddress?: AddressCreate

  /**  */
  listingEvents: ListingEventCreate[]

  /**  */
  listingUtilities?: ListingUtilitiesCreate

  /**  */
  listingNeighborhoodAmenities?: ListingNeighborhoodAmenitiesCreate
}

/** ListingDuplicate */
export interface ListingDuplicate {
  /**  */
  name: string

  /**  */
  includeUnits: boolean

  /**  */
  storedListing: IdDTO
}

/** ListingUpdateStatus */
export interface ListingUpdateStatus {
  /**  */
  id: string

  /**  */
  status: ListingsStatusEnum

  /**  */
  jurisdictions: IdDTO
}

/** UnitAmiChartOverrideUpdate */
export interface UnitAmiChartOverrideUpdate {
  /**  */
  items: AmiChartItem[]

  /**  */
  id?: string
}

/** UnitUpdate */
export interface UnitUpdate {
  /**  */
  amiPercentage?: string

  /**  */
  annualIncomeMin?: string

  /**  */
  monthlyIncomeMin?: string

  /**  */
  floor?: number

  /**  */
  annualIncomeMax?: string

  /**  */
  maxOccupancy?: number

  /**  */
  minOccupancy?: number

  /**  */
  monthlyRent?: string

  /**  */
  numBathrooms?: number

  /**  */
  numBedrooms?: number

  /**  */
  number?: string

  /**  */
  sqFeet?: string

  /**  */
  monthlyRentAsPercentOfIncome?: string

  /**  */
  bmrProgramChart?: boolean

  /**  */
  id?: string

  /**  */
  unitTypes?: IdDTO

  /**  */
  amiChart?: IdDTO

  /**  */
  accessibilityPriorityType?: UnitAccessibilityPriorityTypeEnum

  /**  */
  unitRentTypes?: IdDTO

  /**  */
  unitAmiChartOverrides?: UnitAmiChartOverrideUpdate
}

/** UnitGroupAmiLevelUpdate */
export interface UnitGroupAmiLevelUpdate {
  /**  */
  amiPercentage?: number

  /**  */
  monthlyRentDeterminationType?: EnumUnitGroupAmiLevelUpdateMonthlyRentDeterminationType

  /**  */
  percentageOfIncomeValue?: number

  /**  */
  flatRentValue?: number

  /**  */
  id?: string

  /**  */
  amiChart?: IdDTO
}

/** UnitGroupUpdate */
export interface UnitGroupUpdate {
  /**  */
  maxOccupancy?: number

  /**  */
  minOccupancy?: number

  /**  */
  flatRentValueFrom?: number

  /**  */
  flatRentValueTo?: number

  /**  */
  monthlyRent?: number

  /**  */
  floorMin?: number

  /**  */
  floorMax?: number

  /**  */
  totalCount?: number

  /**  */
  totalAvailable?: number

  /**  */
  bathroomMin?: number

  /**  */
  bathroomMax?: number

  /**  */
  openWaitlist?: boolean

  /**  */
  sqFeetMin?: number

  /**  */
  sqFeetMax?: number

  /**  */
  rentType?: RentTypeEnum

  /**  */
  id?: string

  /**  */
  accessibilityPriorityType?: UnitAccessibilityPriorityTypeEnum

  /**  */
  unitTypes?: IdDTO[]

  /**  */
  unitGroupAmiLevels?: UnitGroupAmiLevelUpdate[]
}

/** PaperApplicationUpdate */
export interface PaperApplicationUpdate {
  /**  */
  language: LanguagesEnum

  /**  */
  id?: string

  /**  */
  assets?: AssetCreate
}

/** ApplicationMethodUpdate */
export interface ApplicationMethodUpdate {
  /**  */
  type: ApplicationMethodsTypeEnum

  /**  */
  label?: string

  /**  */
  externalReference?: string

  /**  */
  acceptsPostmarkedApplications?: boolean

  /**  */
  phoneNumber?: string

  /**  */
  id?: string

  /**  */
  paperApplications?: PaperApplicationUpdate[]
}

/** AddressUpdate */
export interface AddressUpdate {
  /**  */
  placeName?: string

  /**  */
  city: string

  /**  */
  county?: string

  /**  */
  state: string

  /**  */
  street: string

  /**  */
  street2?: string

  /**  */
  zipCode: string

  /**  */
  latitude?: number

  /**  */
  longitude?: number

  /**  */
  id?: string
}

/** ListingEventUpdate */
export interface ListingEventUpdate {
  /**  */
  type: ListingEventsTypeEnum

  /**  */
  startDate?: Date

  /**  */
  startTime?: Date

  /**  */
  endTime?: Date

  /**  */
  url?: string

  /**  */
  note?: string

  /**  */
  label?: string

  /**  */
  assets?: AssetCreate

  /**  */
  id?: string
}

/** ListingFeaturesUpdate */
export interface ListingFeaturesUpdate {
  /**  */
  accessibleHeightToilet?: boolean

  /**  */
  accessibleParking?: boolean

  /**  */
  acInUnit?: boolean

  /**  */
  barrierFreeBathroom?: boolean

  /**  */
  barrierFreeEntrance?: boolean

  /**  */
  barrierFreePropertyEntrance?: boolean

  /**  */
  barrierFreeUnitEntrance?: boolean

  /**  */
  bathGrabBarsOrReinforcements?: boolean

  /**  */
  bathroomCounterLowered?: boolean

  /**  */
  brailleSignageInBuilding?: boolean

  /**  */
  carbonMonoxideDetectorWithStrobe?: boolean

  /**  */
  carpetInUnit?: boolean

  /**  */
  elevator?: boolean

  /**  */
  extraAudibleCarbonMonoxideDetector?: boolean

  /**  */
  extraAudibleSmokeDetector?: boolean

  /**  */
  fireSuppressionSprinklerSystem?: boolean

  /**  */
  frontControlsDishwasher?: boolean

  /**  */
  frontControlsStoveCookTop?: boolean

  /**  */
  grabBars?: boolean

  /**  */
  hardFlooringInUnit?: boolean

  /**  */
  hearing?: boolean

  /**  */
  hearingAndVision?: boolean

  /**  */
  heatingInUnit?: boolean

  /**  */
  inUnitWasherDryer?: boolean

  /**  */
  kitchenCounterLowered?: boolean

  /**  */
  laundryInBuilding?: boolean

  /**  */
  leverHandlesOnDoors?: boolean

  /**  */
  leverHandlesOnFaucets?: boolean

  /**  */
  loweredCabinets?: boolean

  /**  */
  loweredLightSwitch?: boolean

  /**  */
  mobility?: boolean

  /**  */
  noEntryStairs?: boolean

  /**  */
  nonDigitalKitchenAppliances?: boolean

  /**  */
  noStairsToParkingSpots?: boolean

  /**  */
  noStairsWithinUnit?: boolean

  /**  */
  parkingOnSite?: boolean

  /**  */
  refrigeratorWithBottomDoorFreezer?: boolean

  /**  */
  rollInShower?: boolean

  /**  */
  serviceAnimalsAllowed?: boolean

  /**  */
  smokeDetectorWithStrobe?: boolean

  /**  */
  streetLevelEntrance?: boolean

  /**  */
  toiletGrabBarsOrReinforcements?: boolean

  /**  */
  ttyAmplifiedPhone?: boolean

  /**  */
  turningCircleInBathrooms?: boolean

  /**  */
  visual?: boolean

  /**  */
  walkInShower?: boolean

  /**  */
  wheelchairRamp?: boolean

  /**  */
  wideDoorways?: boolean

  /**  */
  id?: string
}

/** ListingUtilitiesUpdate */
export interface ListingUtilitiesUpdate {
  /**  */
  water?: boolean

  /**  */
  gas?: boolean

  /**  */
  trash?: boolean

  /**  */
  sewer?: boolean

  /**  */
  electricity?: boolean

  /**  */
  cable?: boolean

  /**  */
  phone?: boolean

  /**  */
  internet?: boolean

  /**  */
  id?: string
}

/** ListingParkingTypeUpdate */
export interface ListingParkingTypeUpdate {
  /**  */
  onStreet?: boolean

  /**  */
  offStreet?: boolean

  /**  */
  garage?: boolean

  /**  */
  carport?: boolean

  /**  */
  id?: string
}

/** ListingNeighborhoodAmenitiesUpdate */
export interface ListingNeighborhoodAmenitiesUpdate {
  /**  */
  groceryStores?: string

  /**  */
  publicTransportation?: string

  /**  */
  schools?: string

  /**  */
  parksAndCommunityCenters?: string

  /**  */
  pharmacies?: string

  /**  */
  healthCareResources?: string

  /**  */
  shoppingVenues?: string

  /**  */
  hospitals?: string

  /**  */
  seniorCenters?: string

  /**  */
  recreationalFacilities?: string

  /**  */
  playgrounds?: string

  /**  */
  busStops?: string

  /**  */
  id?: string
}

/** ListingUpdate */
export interface ListingUpdate {
  /**  */
  id: string

  /**  */
  accessibility?: string

  /**  */
  accessibleMarketingFlyer?: string

  /**  */
  additionalApplicationSubmissionNotes?: string

  /**  */
  allowsCats?: boolean

  /**  */
  allowsDogs?: boolean

  /**  */
  amenities?: string

  /**  */
  applicationDropOffAddressType?: ApplicationAddressTypeEnum

  /**  */
  applicationDropOffAddressOfficeHours?: string

  /**  */
  applicationDueDate?: Date

  /**  */
  applicationFee?: string

  /**  */
  applicationMailingAddressType?: ApplicationAddressTypeEnum

  /**  */
  applicationOpenDate?: Date

  /**  */
  applicationOrganization?: string

  /**  */
  applicationPickUpAddressOfficeHours?: string

  /**  */
  applicationPickUpAddressType?: ApplicationAddressTypeEnum

  /**  */
  buildingSelectionCriteria?: string

  /**  */
  buildingTotalUnits?: number

  /**  */
  cocInfo?: string

  /**  */
  commonDigitalApplication?: boolean

  /**  */
  communityDisclaimerDescription?: string

  /**  */
  communityDisclaimerTitle?: string

  /**  */
  configurableRegion?: string

  /**  */
  contentUpdatedAt?: Date

  /**  */
  costsNotIncluded?: string

  /**  */
  creditScreeningFee?: string

  /**  */
  creditHistory?: string

  /**  */
  criminalBackground?: string

  /**  */
  customMapPin?: boolean

  /**  */
  depositHelperText?: string

  /**  */
  depositMax?: string

  /**  */
  depositMin?: string

  /**  */
  depositType?: EnumListingUpdateDepositType

  /**  */
  depositValue?: number

  /**  */
  developer?: string

  /**  */
  digitalApplication?: boolean

  /**  */
  disableUnitsAccordion?: boolean

  /**  */
  displayWaitlistSize: boolean

  /**  */
  hasHudEbllClearance?: boolean

  /**  */
  homeType?: HomeTypeEnum

  /**  */
  householdSizeMax?: number

  /**  */
  householdSizeMin?: number

  /**  */
  includeCommunityDisclaimer?: boolean

  /**  */
  isVerified?: boolean

  /**  */
  isWaitlistOpen?: boolean

  /**  */
  jurisdictions: IdDTO

  /**  */
  lastApplicationUpdateAt?: Date

  /**  */
  lastUpdatedByUser?: IdDTO

  /**  */
  leasingAgentEmail?: string

  /**  */
  leasingAgentName?: string

  /**  */
  leasingAgentOfficeHours?: string

  /**  */
  leasingAgentPhone?: string

  /**  */
  leasingAgentTitle?: string

  /**  */
  listingFileNumber?: string

  /**  */
  listingType?: EnumListingUpdateListingType

  /**  */
  lotteryLastPublishedAt?: Date

  /**  */
  lotteryLastRunAt?: Date

  /**  */
  lotteryOptIn?: boolean

  /**  */
  lotteryStatus?: LotteryStatusEnum

  /**  */
  managementWebsite?: string

  /**  */
  marketingFlyer?: string

  /**  */
  marketingMonth?: MonthEnum

  /**  */
  marketingSeason?: MarketingSeasonEnum

  /**  */
  marketingType?: MarketingTypeEnum

  /**  */
  marketingYear?: number

  /**  */
  name: string

  /**  */
  neighborhood?: string

  /**  */
  paperApplication?: boolean

  /**  */
  parkingFee?: string

  /**  */
  petPolicy?: string

  /**  */
  postmarkedApplicationsReceivedByDate?: Date

  /**  */
  programRules?: string

  /**  */
  referralOpportunity?: boolean

  /**  */
  region?: RegionEnum

  /**  */
  rentalAssistance?: string

  /**  */
  rentalHistory?: string

  /**  */
  reservedCommunityTypes?: IdDTO

  /**  */
  requestedChanges?: string

  /**  */
  requestedChangesDate?: Date

  /**  */
  requiredDocuments?: string

  /**  */
  requiredDocumentsList?: ListingDocuments

  /**  */
  reviewOrderType?: ReviewOrderTypeEnum

  /**  */
  reservedCommunityDescription?: string

  /**  */
  reservedCommunityMinAge?: number

  /**  */
  resultLink?: string

  /**  */
  scheduledPublishAt?: Date

  /**  */
  scheduledApplicationOpenAt?: Date

  /**  */
  section8Acceptance?: boolean

  /**  */
  servicesOffered?: string

  /**  */
  smokingPolicy?: string

  /**  */
  specialNotes?: string

  /**  */
  status: ListingsStatusEnum

  /**  */
  unitAmenities?: string

  /**  */
  unitsAvailable?: number

  /**  */
  waitlistCurrentSize?: number

  /**  */
  waitlistMaxSize?: number

  /**  */
  waitlistOpenSpots?: number

  /**  */
  accessibleUnitWaitlistOnly?: boolean

  /**  */
  whatToExpect?: string

  /**  */
  whatToExpectAdditionalText?: string

  /**  */
  yearBuilt?: number

  /**  */
  listingMultiselectQuestions?: IdDTO[]

  /**  */
  units?: UnitUpdate[]

  /**  */
  unitGroups?: UnitGroupUpdate[]

  /**  */
  applicationMethods?: ApplicationMethodUpdate[]

  /**  */
  unitsSummary: UnitsSummaryCreate[]

  /**  */
  listingImages?: ListingImageCreate[]

  /**  */
  listingsApplicationPickUpAddress?: AddressUpdate

  /**  */
  listingsApplicationMailingAddress?: AddressUpdate

  /**  */
  listingsApplicationDropOffAddress?: AddressUpdate

  /**  */
  listingsLeasingAgentAddress?: AddressUpdate

  /**  */
  listingsBuildingAddress?: AddressUpdate

  /**  */
  listingsBuildingSelectionCriteriaFile?: AssetCreate

  /**  */
  listingsMarketingFlyerFile?: AssetCreate

  /**  */
  listingsAccessibleMarketingFlyerFile?: AssetCreate

  /**  */
  listingsResult?: AssetCreate

  /**  */
  listingEvents: ListingEventUpdate[]

  /**  */
  listingFeatures?: ListingFeaturesUpdate

  /**  */
  listingUtilities?: ListingUtilitiesUpdate

  /**  */
  parkType?: ListingParkingTypeUpdate

  /**  */
  requestedChangesUser?: IdDTO

  /**  */
  listingNeighborhoodAmenities?: ListingNeighborhoodAmenitiesUpdate

  /**  */
  property?: IdDTO
}

/** Accessibility */
export interface Accessibility {
  /**  */
  id: string

  /**  */
  mobility?: boolean

  /**  */
  vision?: boolean

  /**  */
  hearing?: boolean

  /**  */
  hearingAndVision?: boolean

  /**  */
  other?: boolean
}

/** Demographic */
export interface Demographic {
  /**  */
  id: string

  /**  */
  ethnicity?: string

  /**  */
  gender?: string

  /**  */
  sexualOrientation?: string

  /**  */
  howDidYouHear: string[]

  /**  */
  race: string[]

  /**  */
  spokenLanguage?: string
}

/** Applicant */
export interface Applicant {
  /**  */
  id: string

  /**  */
  firstName?: string

  /**  */
  middleName?: string

  /**  */
  lastName?: string

  /**  */
  birthMonth?: string

  /**  */
  birthDay?: string

  /**  */
  birthYear?: string

  /**  */
  emailAddress?: string

  /**  */
  noEmail?: boolean

  /**  */
  phoneNumber?: string

  /**  */
  phoneNumberType?: string

  /**  */
  noPhone?: boolean

  /**  */
  workInRegion?: YesNoEnum

  /**  */
  fullTimeStudent?: YesNoEnum

  /**  */
  applicantWorkAddress: Address

  /**  */
  applicantAddress: Address
}

/** AlternateContact */
export interface AlternateContact {
  /**  */
  id: string

  /**  */
  type?: AlternateContactRelationship

  /**  */
  otherType?: string

  /**  */
  firstName?: string

  /**  */
  lastName?: string

  /**  */
  agency?: string

  /**  */
  phoneNumber?: string

  /**  */
  emailAddress?: string

  /**  */
  address: Address
}

/** HouseholdMember */
export interface HouseholdMember {
  /**  */
  id: string

  /**  */
  orderId?: number

  /**  */
  firstName?: string

  /**  */
  middleName?: string

  /**  */
  lastName?: string

  /**  */
  birthMonth?: string

  /**  */
  birthDay?: string

  /**  */
  birthYear?: string

  /**  */
  sameAddress?: YesNoEnum

  /**  */
  relationship?: HouseholdMemberRelationship

  /**  */
  workInRegion?: YesNoEnum

  /**  */
  fullTimeStudent?: YesNoEnum

  /**  */
  householdMemberWorkAddress?: Address

  /**  */
  householdMemberAddress: Address
}

/** ApplicationSelectionOption */
export interface ApplicationSelectionOption {
  /**  */
  id: string

  /**  */
  addressHolderAddress: Address

  /**  */
  addressHolderName?: string

  /**  */
  addressHolderRelationship?: string

  /**  */
  applicationSelection: IdDTO

  /**  */
  isGeocodingVerified?: boolean

  /**  */
  multiselectOption: IdDTO
}

/** ApplicationSelection */
export interface ApplicationSelection {
  /**  */
  id: string

  /**  */
  application: IdDTO

  /**  */
  hasOptedOut?: boolean

  /**  */
  multiselectQuestion: IdDTO

  /**  */
  selections: ApplicationSelectionOption[]
}

/** ApplicationMultiselectQuestionOption */
export interface ApplicationMultiselectQuestionOption {
  /**  */
  key: string

  /**  */
  checked: boolean

  /**  */
  mapPinPosition?: string

  /**  */
  extraData?: AllExtraDataTypes[]
}

/** ApplicationMultiselectQuestion */
export interface ApplicationMultiselectQuestion {
  /**  */
  multiselectQuestionId: string

  /**  */
  key: string

  /**  */
  claimed: boolean

  /**  */
  options: ApplicationMultiselectQuestionOption[]
}

/** ApplicationLotteryPosition */
export interface ApplicationLotteryPosition {
  /**  */
  listingId: string

  /**  */
  applicationId: string

  /**  */
  multiselectQuestionId: string

  /**  */
  ordinal: number
}

/** Application */
export interface Application {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  deletedAt?: Date

  /**  */
  appUrl?: string

  /**  */
  additionalPhone?: boolean

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  contactPreferences: string[]

  /**  */
  householdSize: number

  /**  */
  housingStatus?: string

  /**  */
  sendMailToMailingAddress?: boolean

  /**  */
  householdExpectingChanges?: boolean

  /**  */
  householdStudent?: boolean

  /**  */
  reasonableAccommodations?: string

  /**  */
  incomeVouchers?: string[]

  /**  */
  income?: string

  /**  */
  incomePeriod?: IncomePeriodEnum

  /**  */
  status: ApplicationStatusEnum

  /**  */
  applicationDeclineReason?: ApplicationDeclineReasonEnum

  /**  */
  applicationDeclineReasonAdditionalDetails?: string

  /**  */
  accessibleUnitWaitlistNumber?: number

  /**  */
  conventionalUnitWaitlistNumber?: number

  /**  */
  manualLotteryPositionNumber?: number

  /**  */
  language?: LanguagesEnum

  /**  */
  acceptedTerms?: boolean

  /**  */
  submissionType: ApplicationSubmissionTypeEnum

  /**  */
  submissionDate?: Date

  /**  */
  receivedBy?: string

  /**  */
  receivedAt?: Date

  /**  */
  markedAsDuplicate: boolean

  /**  */
  flagged?: boolean

  /**  */
  confirmationCode: string

  /**  */
  reviewStatus?: ApplicationReviewStatusEnum

  /**  */
  applicationsMailingAddress: Address

  /**  */
  applicationsAlternateAddress: Address

  /**  */
  accessibility: Accessibility

  /**  */
  demographics: Demographic

  /**  */
  preferredUnitTypes: UnitType[]

  /**  */
  applicant: Applicant

  /**  */
  alternateContact: AlternateContact

  /**  */
  householdMember: HouseholdMember[]

  /**  */
  applicationSelections?: ApplicationSelection[]

  /**  */
  preferences?: ApplicationMultiselectQuestion[]

  /**  */
  programs?: ApplicationMultiselectQuestion[]

  /**  */
  listings: IdDTO

  /**  */
  applicationLotteryPositions: ApplicationLotteryPosition[]

  /**  */
  isNewest?: boolean
}

/** ApplicationFlaggedSet */
export interface ApplicationFlaggedSet {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  resolvingUser: IdDTO

  /**  */
  listing: IdDTO

  /**  */
  rule: RuleEnum

  /**  */
  ruleKey: string

  /**  */
  resolvedTime?: Date

  /**  */
  listingId: string

  /**  */
  showConfirmationAlert: boolean

  /**  */
  status: FlaggedSetStatusEnum

  /**  */
  applications: Application[]
}

/** ApplicationFlaggedSetPaginationMeta */
export interface ApplicationFlaggedSetPaginationMeta {
  /**  */
  currentPage: number

  /**  */
  itemCount: number

  /**  */
  itemsPerPage: number

  /**  */
  totalItems: number

  /**  */
  totalPages: number

  /**  */
  totalFlagged: number
}

/** PaginatedAfs */
export interface PaginatedAfs {
  /**  */
  items: ApplicationFlaggedSet[]

  /**  */
  meta: ApplicationFlaggedSetPaginationMeta
}

/** AfsMeta */
export interface AfsMeta {
  /**  */
  totalCount?: number

  /**  */
  totalResolvedCount?: number

  /**  */
  totalPendingCount?: number

  /**  */
  totalNamePendingCount?: number

  /**  */
  totalEmailPendingCount?: number
}

/** AfsResolve */
export interface AfsResolve {
  /**  */
  afsId: string

  /**  */
  status: FlaggedSetStatusEnum

  /**  */
  applications: IdDTO[]
}

/** MultiselectOptionCreate */
export interface MultiselectOptionCreate {
  /**  */
  collectAddress?: boolean

  /**  */
  collectName?: boolean

  /**  */
  collectRelationship?: boolean

  /**  */
  description?: string

  /**  */
  exclusive?: boolean

  /**  */
  isOptOut?: boolean

  /**  */
  links?: MultiselectLink[]

  /**  */
  mapLayerId?: string

  /**  */
  mapPinPosition?: string

  /**  */
  multiselectQuestion?: IdDTO

  /**  */
  name?: string

  /**  */
  ordinal: number

  /**  */
  radiusSize?: number

  /**  */
  shouldCollectAddress?: boolean

  /**  */
  shouldCollectName?: boolean

  /**  */
  shouldCollectRelationship?: boolean

  /**  */
  text: string

  /**  */
  validationMethod?: ValidationMethodEnum
}

/** MultiselectQuestionCreate */
export interface MultiselectQuestionCreate {
  /**  */
  applicationSection: MultiselectQuestionsApplicationSectionEnum

  /**  */
  description?: string

  /**  */
  isExclusive?: boolean

  /**  */
  hideFromListing?: boolean

  /**  */
  jurisdiction?: IdDTO

  /**  */
  jurisdictions: IdDTO[]

  /**  */
  links?: MultiselectLink[]

  /**  */
  name?: string

  /**  */
  optOutText?: string

  /**  */
  status: MultiselectQuestionsStatusEnum

  /**  */
  subText?: string

  /**  */
  text: string

  /**  */
  untranslatedOptOutText?: string

  /**  */
  multiselectOptions?: MultiselectOptionCreate[]

  /**  */
  options?: MultiselectOptionCreate[]
}

/** MultiselectOptionUpdate */
export interface MultiselectOptionUpdate {
  /**  */
  collectAddress?: boolean

  /**  */
  collectName?: boolean

  /**  */
  collectRelationship?: boolean

  /**  */
  description?: string

  /**  */
  exclusive?: boolean

  /**  */
  isOptOut?: boolean

  /**  */
  links?: MultiselectLink[]

  /**  */
  mapLayerId?: string

  /**  */
  mapPinPosition?: string

  /**  */
  multiselectQuestion?: IdDTO

  /**  */
  name?: string

  /**  */
  ordinal: number

  /**  */
  radiusSize?: number

  /**  */
  shouldCollectAddress?: boolean

  /**  */
  shouldCollectName?: boolean

  /**  */
  shouldCollectRelationship?: boolean

  /**  */
  text: string

  /**  */
  validationMethod?: ValidationMethodEnum

  /**  */
  id?: string
}

/** MultiselectQuestionUpdate */
export interface MultiselectQuestionUpdate {
  /**  */
  id: string

  /**  */
  applicationSection: MultiselectQuestionsApplicationSectionEnum

  /**  */
  description?: string

  /**  */
  isExclusive?: boolean

  /**  */
  hideFromListing?: boolean

  /**  */
  jurisdiction?: IdDTO

  /**  */
  jurisdictions: IdDTO[]

  /**  */
  links?: MultiselectLink[]

  /**  */
  name?: string

  /**  */
  optOutText?: string

  /**  */
  status: MultiselectQuestionsStatusEnum

  /**  */
  subText?: string

  /**  */
  text: string

  /**  */
  untranslatedOptOutText?: string

  /**  */
  multiselectOptions?: MultiselectOptionUpdate[]

  /**  */
  options?: MultiselectOptionUpdate[]
}

/** MultiselectQuestionQueryParams */
export interface MultiselectQuestionQueryParams {
  /**  */
  page?: number

  /**  */
  limit?: number | "all"

  /**  */
  filter?: string[]

  /**  */
  orderBy?: MultiselectQuestionOrderByKeys[]

  /**  */
  orderDir?: OrderByEnum[]

  /**  */
  search?: string

  /**  */
  view?: MultiselectQuestionViews
}

/** MultiselectQuestionFilterParams */
export interface MultiselectQuestionFilterParams {
  /**  */
  $comparison: EnumMultiselectQuestionFilterParamsComparison

  /**  */
  applicationSection?: MultiselectQuestionsApplicationSectionEnum

  /**  */
  jurisdiction?: string

  /**  */
  status?: MultiselectQuestionsStatusEnum
}

/** PaginatedMultiselectQuestion */
export interface PaginatedMultiselectQuestion {
  /**  */
  items: MultiselectQuestion[]

  /**  */
  meta: PaginationMeta
}

/** AmiChartQueryParams */
export interface AmiChartQueryParams {
  /**  */
  jurisdictionId?: string
}

/** AmiChartCreate */
export interface AmiChartCreate {
  /**  */
  items: AmiChartItem[]

  /**  */
  name: string

  /**  */
  jurisdictions: IdDTO

  /**  */
  ordinal?: number
}

/** AmiChartUpdate */
export interface AmiChartUpdate {
  /**  */
  id: string

  /**  */
  items: AmiChartItem[]

  /**  */
  name: string

  /**  */
  ordinal?: number
}

/** ReservedCommunityTypeQueryParams */
export interface ReservedCommunityTypeQueryParams {
  /**  */
  jurisdictionId?: string
}

/** ReservedCommunityType */
export interface ReservedCommunityType {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  name: string

  /**  */
  description?: string

  /**  */
  jurisdictions: IdDTO
}

/** ReservedCommunityTypeCreate */
export interface ReservedCommunityTypeCreate {
  /**  */
  name: string

  /**  */
  description?: string

  /**  */
  jurisdictions: IdDTO
}

/** ReservedCommunityTypeUpdate */
export interface ReservedCommunityTypeUpdate {
  /**  */
  id: string

  /**  */
  name: string

  /**  */
  description?: string
}

/** UnitTypeCreate */
export interface UnitTypeCreate {
  /**  */
  name: UnitTypeEnum

  /**  */
  numBedrooms: number
}

/** UnitTypeUpdate */
export interface UnitTypeUpdate {
  /**  */
  id: string

  /**  */
  name: UnitTypeEnum

  /**  */
  numBedrooms: number
}

/** UnitRentTypeCreate */
export interface UnitRentTypeCreate {
  /**  */
  name: UnitRentTypeEnum
}

/** UnitRentTypeUpdate */
export interface UnitRentTypeUpdate {
  /**  */
  id: string

  /**  */
  name: UnitRentTypeEnum
}

/** ListingFeatureField */
export interface ListingFeatureField {
  /**  */
  id: string
}

/** ListingFeatureCategory */
export interface ListingFeatureCategory {
  /**  */
  id: string

  /**  */
  fields: ListingFeatureField[]

  /**  */
  required?: boolean
}

/** ListingFeaturesConfiguration */
export interface ListingFeaturesConfiguration {
  /** Categorized features (use this or the flat list, not both) */
  categories?: ListingFeatureCategory[]

  /** Flat list of features (use this or the categories, not both) */
  fields?: ListingFeatureField[]
}

/** RaceEthnicitySubOption */
export interface RaceEthnicitySubOption {
  /**  */
  id: string

  /**  */
  allowOtherText?: boolean
}

/** RaceEthnicityOption */
export interface RaceEthnicityOption {
  /**  */
  id: string

  /** The list of suboptions if this option has them */
  subOptions?: RaceEthnicitySubOption[]

  /** Whether this option allows free text input */
  allowOtherText?: boolean
}

/** RaceEthnicityConfiguration */
export interface RaceEthnicityConfiguration {
  /** List of race\/ethnicity options available for this jurisdiction */
  options: RaceEthnicityOption[]
}

/** BrandRampDTO */
export interface BrandRampDTO {
  /**  */
  base: string

  /**  */
  dark?: string

  /**  */
  darker?: string

  /**  */
  light?: string

  /**  */
  lighter?: string
}

/** BrandDTO */
export interface BrandDTO {
  /**  */
  primary?: BrandRampDTO

  /**  */
  secondary?: BrandRampDTO

  /**  */
  fontFamily?: string

  /**  */
  headingFontFamily?: string

  /**  */
  fontUrl?: string

  /**  */
  serifFontFamily?: string

  /**  */
  buttonRadius?: BrandRadiusEnum

  /**  */
  logoUrl?: string

  /**  */
  faviconUrl?: string
}

/** JurisdictionCreate */
export interface JurisdictionCreate {
  /**  */
  name: string

  /**  */
  notificationsSignUpUrl?: string

  /**  */
  languages: LanguagesEnum[]

  /**  */
  lotteryAutoPublishDays?: number

  /**  */
  minimumListingPublishImagesRequired?: number

  /**  */
  partnerTerms?: string

  /**  */
  publicUrl: string

  /**  */
  emailFromAddress: string

  /**  */
  referralSummaryDefault?: string

  /**  */
  rentalAssistanceDefault: string

  /**  */
  whatToExpect: string

  /**  */
  whatToExpectAdditionalText: string

  /**  */
  whatToExpectUnderConstruction: string

  /**  */
  enablePartnerSettings?: boolean

  /**  */
  enablePartnerDemographics?: boolean

  /**  */
  enableGeocodingPreferences?: boolean

  /**  */
  enableGeocodingRadiusMethod?: boolean

  /**  */
  allowSingleUseCodeLogin: boolean

  /**  */
  listingApprovalPermissions: UserRoleEnum[]

  /**  */
  duplicateListingPermissions: UserRoleEnum[]

  /**  */
  requiredListingFields: []

  /**  */
  visibleNeighborhoodAmenities: NeighborhoodAmenitiesEnum[]

  /**  */
  visibleAccessibilityPriorityTypes: UnitAccessibilityPriorityTypeEnum[]

  /**  */
  visibleSpokenLanguages: SpokenLanguageEnum[]

  /**  */
  visibleApplicationAccessibilityFeatures: ApplicationAccessibilityFeatureEnum[]

  /**  */
  visibleHouseholdMemberRelationships: HouseholdMemberRelationship[]

  /**  */
  regions: []

  /**  */
  enabledStopLightRuleKeys?: string[]

  /**  */
  listingFeaturesConfiguration?: ListingFeaturesConfiguration

  /**  */
  raceEthnicityConfiguration?: RaceEthnicityConfiguration

  /**  */
  brand?: CombinedBrandTypes

  /**  */
  brandLogoAssetId?: string

  /**  */
  brandFaviconAssetId?: string
}

/** JurisdictionUpdate */
export interface JurisdictionUpdate {
  /**  */
  id: string

  /**  */
  name: string

  /**  */
  notificationsSignUpUrl?: string

  /**  */
  languages: LanguagesEnum[]

  /**  */
  lotteryAutoPublishDays?: number

  /**  */
  minimumListingPublishImagesRequired?: number

  /**  */
  partnerTerms?: string

  /**  */
  publicUrl: string

  /**  */
  emailFromAddress: string

  /**  */
  referralSummaryDefault?: string

  /**  */
  rentalAssistanceDefault: string

  /**  */
  whatToExpect: string

  /**  */
  whatToExpectAdditionalText: string

  /**  */
  whatToExpectUnderConstruction: string

  /**  */
  enablePartnerSettings?: boolean

  /**  */
  enablePartnerDemographics?: boolean

  /**  */
  enableGeocodingPreferences?: boolean

  /**  */
  enableGeocodingRadiusMethod?: boolean

  /**  */
  allowSingleUseCodeLogin: boolean

  /**  */
  listingApprovalPermissions: UserRoleEnum[]

  /**  */
  duplicateListingPermissions: UserRoleEnum[]

  /**  */
  requiredListingFields: []

  /**  */
  visibleNeighborhoodAmenities: NeighborhoodAmenitiesEnum[]

  /**  */
  visibleAccessibilityPriorityTypes: UnitAccessibilityPriorityTypeEnum[]

  /**  */
  visibleSpokenLanguages: SpokenLanguageEnum[]

  /**  */
  visibleApplicationAccessibilityFeatures: ApplicationAccessibilityFeatureEnum[]

  /**  */
  visibleHouseholdMemberRelationships: HouseholdMemberRelationship[]

  /**  */
  regions: []

  /**  */
  enabledStopLightRuleKeys?: string[]

  /**  */
  listingFeaturesConfiguration?: ListingFeaturesConfiguration

  /**  */
  raceEthnicityConfiguration?: RaceEthnicityConfiguration

  /**  */
  brand?: CombinedBrandTypes

  /**  */
  brandLogoAssetId?: string

  /**  */
  brandFaviconAssetId?: string
}

/** JurisdictionBrandUpdate */
export interface JurisdictionBrandUpdate {
  /**  */
  brand?: CombinedBrandTypes

  /**  */
  logoFileId?: string

  /**  */
  faviconFileId?: string
}

/** FeatureFlag */
export interface FeatureFlag {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  name: FeatureFlagEnum

  /**  */
  description: string

  /**  */
  active: boolean

  /**  */
  jurisdictions: IdDTO[]
}

/** Jurisdiction */
export interface Jurisdiction {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  name: string

  /**  */
  notificationsSignUpUrl?: string

  /**  */
  languages: LanguagesEnum[]

  /**  */
  multiselectQuestions: IdDTO[]

  /**  */
  lotteryAutoPublishDays?: number

  /**  */
  minimumListingPublishImagesRequired?: number

  /**  */
  partnerTerms?: string

  /**  */
  publicUrl: string

  /**  */
  emailFromAddress: string

  /**  */
  referralSummaryDefault?: string

  /**  */
  rentalAssistanceDefault: string

  /**  */
  whatToExpect: string

  /**  */
  whatToExpectAdditionalText: string

  /**  */
  whatToExpectUnderConstruction: string

  /**  */
  enablePartnerSettings?: boolean

  /**  */
  enablePartnerDemographics?: boolean

  /**  */
  enableGeocodingPreferences?: boolean

  /**  */
  enableGeocodingRadiusMethod?: boolean

  /**  */
  allowSingleUseCodeLogin: boolean

  /**  */
  listingApprovalPermissions: UserRoleEnum[]

  /**  */
  duplicateListingPermissions: UserRoleEnum[]

  /**  */
  featureFlags: FeatureFlag[]

  /**  */
  requiredListingFields: []

  /**  */
  visibleNeighborhoodAmenities: NeighborhoodAmenitiesEnum[]

  /**  */
  visibleAccessibilityPriorityTypes: UnitAccessibilityPriorityTypeEnum[]

  /**  */
  visibleSpokenLanguages: SpokenLanguageEnum[]

  /**  */
  visibleApplicationAccessibilityFeatures: ApplicationAccessibilityFeatureEnum[]

  /**  */
  visibleHouseholdMemberRelationships: HouseholdMemberRelationship[]

  /**  */
  regions: []

  /**  */
  enabledStopLightRuleKeys?: string[]

  /**  */
  listingFeaturesConfiguration?: ListingFeaturesConfiguration

  /**  */
  raceEthnicityConfiguration?: RaceEthnicityConfiguration

  /**  */
  subJurisdictions?: IdDTO[]

  /**  */
  brand?: CombinedBrandTypes

  /**  */
  brandLogoAssetId?: string

  /**  */
  brandFaviconAssetId?: string
}

/** AddressInput */
export interface AddressInput {
  /**  */
  type: InputType

  /**  */
  key: string

  /**  */
  value: AddressCreate
}

/** BooleanInput */
export interface BooleanInput {
  /**  */
  type: InputType

  /**  */
  key: string

  /**  */
  value: boolean
}

/** TextInput */
export interface TextInput {
  /**  */
  type: InputType

  /**  */
  key: string

  /**  */
  value: string
}

/** PaginatedApplication */
export interface PaginatedApplication {
  /**  */
  items: Application[]

  /**  */
  meta: PaginationMeta
}

/** PublicAppsFiltered */
export interface PublicAppsFiltered {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  deletedAt?: Date

  /**  */
  appUrl?: string

  /**  */
  additionalPhone?: boolean

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  contactPreferences: string[]

  /**  */
  householdSize: number

  /**  */
  housingStatus?: string

  /**  */
  sendMailToMailingAddress?: boolean

  /**  */
  householdExpectingChanges?: boolean

  /**  */
  householdStudent?: boolean

  /**  */
  reasonableAccommodations?: string

  /**  */
  incomeVouchers?: string[]

  /**  */
  income?: string

  /**  */
  incomePeriod?: IncomePeriodEnum

  /**  */
  status: ApplicationStatusEnum

  /**  */
  applicationDeclineReason?: ApplicationDeclineReasonEnum

  /**  */
  applicationDeclineReasonAdditionalDetails?: string

  /**  */
  accessibleUnitWaitlistNumber?: number

  /**  */
  conventionalUnitWaitlistNumber?: number

  /**  */
  manualLotteryPositionNumber?: number

  /**  */
  language?: LanguagesEnum

  /**  */
  acceptedTerms?: boolean

  /**  */
  submissionType: ApplicationSubmissionTypeEnum

  /**  */
  submissionDate?: Date

  /**  */
  receivedBy?: string

  /**  */
  receivedAt?: Date

  /**  */
  markedAsDuplicate: boolean

  /**  */
  flagged?: boolean

  /**  */
  confirmationCode: string

  /**  */
  reviewStatus?: ApplicationReviewStatusEnum

  /**  */
  applicationsMailingAddress: Address

  /**  */
  applicationsAlternateAddress: Address

  /**  */
  accessibility: Accessibility

  /**  */
  demographics: Demographic

  /**  */
  preferredUnitTypes: UnitType[]

  /**  */
  applicant: Applicant

  /**  */
  alternateContact: AlternateContact

  /**  */
  householdMember: HouseholdMember[]

  /**  */
  applicationSelections?: ApplicationSelection[]

  /**  */
  preferences?: ApplicationMultiselectQuestion[]

  /**  */
  programs?: ApplicationMultiselectQuestion[]

  /**  */
  applicationLotteryPositions: ApplicationLotteryPosition[]

  /**  */
  isNewest?: boolean

  /**  */
  listings: Listing
}

/** PublicAppsCount */
export interface PublicAppsCount {
  /**  */
  total: number

  /**  */
  lottery: number

  /**  */
  closed: number

  /**  */
  open: number
}

/** PublicAppsViewResponse */
export interface PublicAppsViewResponse {
  /**  */
  items: PublicAppsFiltered[]

  /**  */
  meta: PaginationMeta

  /**  */
  applicationsCount: PublicAppsCount
}

/** ApplicationSelectionOptionCreate */
export interface ApplicationSelectionOptionCreate {
  /**  */
  addressHolderName?: string

  /**  */
  addressHolderRelationship?: string

  /**  */
  isGeocodingVerified?: boolean

  /**  */
  multiselectOption: IdDTO

  /**  */
  applicationSelection?: IdDTO

  /**  */
  addressHolderAddress?: AddressCreate
}

/** ApplicationSelectionCreate */
export interface ApplicationSelectionCreate {
  /**  */
  hasOptedOut?: boolean

  /**  */
  multiselectQuestion: IdDTO

  /**  */
  selections: ApplicationSelectionOptionCreate[]
}

/** AccessibilityCreate */
export interface AccessibilityCreate {
  /**  */
  mobility?: boolean

  /**  */
  vision?: boolean

  /**  */
  hearing?: boolean

  /**  */
  hearingAndVision?: boolean

  /**  */
  other?: boolean
}

/** AlternateContactCreate */
export interface AlternateContactCreate {
  /**  */
  type?: AlternateContactRelationship

  /**  */
  otherType?: string

  /**  */
  firstName?: string

  /**  */
  lastName?: string

  /**  */
  agency?: string

  /**  */
  phoneNumber?: string

  /**  */
  emailAddress?: string

  /**  */
  address: AddressCreate
}

/** ApplicantCreate */
export interface ApplicantCreate {
  /**  */
  firstName?: string

  /**  */
  middleName?: string

  /**  */
  lastName?: string

  /**  */
  birthMonth?: string

  /**  */
  birthDay?: string

  /**  */
  birthYear?: string

  /**  */
  emailAddress?: string

  /**  */
  noEmail?: boolean

  /**  */
  phoneNumber?: string

  /**  */
  phoneNumberType?: string

  /**  */
  noPhone?: boolean

  /**  */
  workInRegion?: YesNoEnum

  /**  */
  fullTimeStudent?: YesNoEnum

  /**  */
  applicantAddress: AddressCreate

  /**  */
  applicantWorkAddress: AddressCreate
}

/** DemographicCreate */
export interface DemographicCreate {
  /**  */
  ethnicity?: string

  /**  */
  gender?: string

  /**  */
  sexualOrientation?: string

  /**  */
  howDidYouHear: string[]

  /**  */
  race: string[]

  /**  */
  spokenLanguage?: string
}

/** HouseholdMemberCreate */
export interface HouseholdMemberCreate {
  /**  */
  orderId?: number

  /**  */
  firstName?: string

  /**  */
  middleName?: string

  /**  */
  lastName?: string

  /**  */
  birthMonth?: string

  /**  */
  birthDay?: string

  /**  */
  birthYear?: string

  /**  */
  sameAddress?: YesNoEnum

  /**  */
  relationship?: HouseholdMemberRelationship

  /**  */
  workInRegion?: YesNoEnum

  /**  */
  fullTimeStudent?: YesNoEnum

  /**  */
  householdMemberAddress: AddressCreate

  /**  */
  householdMemberWorkAddress?: AddressCreate
}

/** ApplicationCreate */
export interface ApplicationCreate {
  /**  */
  appUrl?: string

  /**  */
  additionalPhone?: boolean

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  contactPreferences: string[]

  /**  */
  householdSize: number

  /**  */
  housingStatus?: string

  /**  */
  sendMailToMailingAddress?: boolean

  /**  */
  householdExpectingChanges?: boolean

  /**  */
  householdStudent?: boolean

  /**  */
  reasonableAccommodations?: string

  /**  */
  incomeVouchers?: string[]

  /**  */
  income?: string

  /**  */
  incomePeriod?: IncomePeriodEnum

  /**  */
  status: ApplicationStatusEnum

  /**  */
  applicationDeclineReason?: ApplicationDeclineReasonEnum

  /**  */
  applicationDeclineReasonAdditionalDetails?: string

  /**  */
  accessibleUnitWaitlistNumber?: number

  /**  */
  conventionalUnitWaitlistNumber?: number

  /**  */
  manualLotteryPositionNumber?: number

  /**  */
  language?: LanguagesEnum

  /**  */
  acceptedTerms?: boolean

  /**  */
  submissionType: ApplicationSubmissionTypeEnum

  /**  */
  submissionDate?: Date

  /**  */
  receivedBy?: string

  /**  */
  receivedAt?: Date

  /**  */
  reviewStatus?: ApplicationReviewStatusEnum

  /**  */
  preferences?: ApplicationMultiselectQuestion[]

  /**  */
  programs?: ApplicationMultiselectQuestion[]

  /**  */
  listings: IdDTO

  /**  */
  isNewest?: boolean

  /**  */
  preferredUnitTypes: IdDTO[]

  /**  */
  applicationSelections?: ApplicationSelectionCreate[]

  /**  */
  accessibility: AccessibilityCreate

  /**  */
  alternateContact: AlternateContactCreate

  /**  */
  applicant: ApplicantCreate

  /**  */
  applicationsMailingAddress: AddressCreate

  /**  */
  applicationsAlternateAddress: AddressCreate

  /**  */
  demographics: DemographicCreate

  /**  */
  householdMember: HouseholdMemberCreate[]
}

/** ApplicationBulkUpdate */
export interface ApplicationBulkUpdate {
  /**  */
  s3Key: string

  /**  */
  listingId: string
}

/** AccessibilityUpdate */
export interface AccessibilityUpdate {
  /**  */
  mobility?: boolean

  /**  */
  vision?: boolean

  /**  */
  hearing?: boolean

  /**  */
  hearingAndVision?: boolean

  /**  */
  other?: boolean

  /**  */
  id?: string
}

/** AlternateContactUpdate */
export interface AlternateContactUpdate {
  /**  */
  type?: AlternateContactRelationship

  /**  */
  otherType?: string

  /**  */
  firstName?: string

  /**  */
  lastName?: string

  /**  */
  agency?: string

  /**  */
  phoneNumber?: string

  /**  */
  emailAddress?: string

  /**  */
  id?: string

  /**  */
  address: AddressUpdate
}

/** ApplicantUpdate */
export interface ApplicantUpdate {
  /**  */
  firstName?: string

  /**  */
  middleName?: string

  /**  */
  lastName?: string

  /**  */
  birthMonth?: string

  /**  */
  birthDay?: string

  /**  */
  birthYear?: string

  /**  */
  emailAddress?: string

  /**  */
  noEmail?: boolean

  /**  */
  phoneNumber?: string

  /**  */
  phoneNumberType?: string

  /**  */
  noPhone?: boolean

  /**  */
  workInRegion?: YesNoEnum

  /**  */
  fullTimeStudent?: YesNoEnum

  /**  */
  id?: string

  /**  */
  applicantAddress: AddressUpdate

  /**  */
  applicantWorkAddress: AddressUpdate
}

/** ApplicationSelectionOptionUpdate */
export interface ApplicationSelectionOptionUpdate {
  /**  */
  addressHolderName?: string

  /**  */
  addressHolderRelationship?: string

  /**  */
  isGeocodingVerified?: boolean

  /**  */
  multiselectOption: IdDTO

  /**  */
  id?: string

  /**  */
  addressHolderAddress?: AddressUpdate

  /**  */
  applicationSelection?: IdDTO
}

/** ApplicationSelectionUpdate */
export interface ApplicationSelectionUpdate {
  /**  */
  hasOptedOut?: boolean

  /**  */
  multiselectQuestion: IdDTO

  /**  */
  id?: string

  /**  */
  selections: ApplicationSelectionOptionUpdate[]
}

/** DemographicUpdate */
export interface DemographicUpdate {
  /**  */
  ethnicity?: string

  /**  */
  gender?: string

  /**  */
  sexualOrientation?: string

  /**  */
  howDidYouHear: string[]

  /**  */
  race: string[]

  /**  */
  spokenLanguage?: string

  /**  */
  id?: string
}

/** HouseholdMemberUpdate */
export interface HouseholdMemberUpdate {
  /**  */
  orderId?: number

  /**  */
  firstName?: string

  /**  */
  middleName?: string

  /**  */
  lastName?: string

  /**  */
  birthMonth?: string

  /**  */
  birthDay?: string

  /**  */
  birthYear?: string

  /**  */
  sameAddress?: YesNoEnum

  /**  */
  relationship?: HouseholdMemberRelationship

  /**  */
  workInRegion?: YesNoEnum

  /**  */
  fullTimeStudent?: YesNoEnum

  /**  */
  id?: string

  /**  */
  householdMemberAddress: AddressUpdate

  /**  */
  householdMemberWorkAddress?: AddressUpdate
}

/** ApplicationUpdate */
export interface ApplicationUpdate {
  /**  */
  id: string

  /**  */
  appUrl?: string

  /**  */
  additionalPhone?: boolean

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  contactPreferences: string[]

  /**  */
  householdSize: number

  /**  */
  housingStatus?: string

  /**  */
  sendMailToMailingAddress?: boolean

  /**  */
  householdExpectingChanges?: boolean

  /**  */
  householdStudent?: boolean

  /**  */
  reasonableAccommodations?: string

  /**  */
  incomeVouchers?: string[]

  /**  */
  income?: string

  /**  */
  incomePeriod?: IncomePeriodEnum

  /**  */
  status: ApplicationStatusEnum

  /**  */
  applicationDeclineReason?: ApplicationDeclineReasonEnum

  /**  */
  applicationDeclineReasonAdditionalDetails?: string

  /**  */
  accessibleUnitWaitlistNumber?: number

  /**  */
  conventionalUnitWaitlistNumber?: number

  /**  */
  manualLotteryPositionNumber?: number

  /**  */
  language?: LanguagesEnum

  /**  */
  acceptedTerms?: boolean

  /**  */
  submissionType: ApplicationSubmissionTypeEnum

  /**  */
  submissionDate?: Date

  /**  */
  receivedBy?: string

  /**  */
  receivedAt?: Date

  /**  */
  reviewStatus?: ApplicationReviewStatusEnum

  /**  */
  preferences?: ApplicationMultiselectQuestion[]

  /**  */
  programs?: ApplicationMultiselectQuestion[]

  /**  */
  listings: IdDTO

  /**  */
  isNewest?: boolean

  /**  */
  accessibility: AccessibilityUpdate

  /**  */
  alternateContact: AlternateContactUpdate

  /**  */
  applicant: ApplicantUpdate

  /**  */
  applicationSelections?: ApplicationSelectionUpdate[]

  /**  */
  applicationsMailingAddress: AddressUpdate

  /**  */
  applicationsAlternateAddress: AddressUpdate

  /**  */
  demographics: DemographicUpdate

  /**  */
  householdMember: HouseholdMemberUpdate[]

  /**  */
  preferredUnitTypes: IdDTO[]
}

/** ApplicationUpdateEmail */
export interface ApplicationUpdateEmail {
  /**  */
  previousStatus?: ApplicationStatusEnum

  /**  */
  previousApplicationDeclineReason?: ApplicationDeclineReasonEnum

  /**  */
  previousAccessibleUnitWaitlistNumber?: number

  /**  */
  previousConventionalUnitWaitlistNumber?: number
}

/** ApplicationBulkUrl */
export interface ApplicationBulkUrl {
  /**  */
  listingId: string

  /**  */
  contentType: string

  /**  */
  contentDisposition: string
}

/** ApplicationBulkPresignedUrl */
export interface ApplicationBulkPresignedUrl {
  /**  */
  key: string

  /**  */
  presignedUrl: string
}

/** BackgroundJob */
export interface BackgroundJob {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  listingId: string

  /**  */
  requestedByUserId: string

  /**  */
  status: BackgroundJobStatusEnum

  /**  */
  totalRecords?: number

  /**  */
  inputS3Key: string

  /**  */
  errorMessage?: string

  /**  */
  errorRow?: number

  /**  */
  completedAt?: Date
}

/** BackgroundJobCreate */
export interface BackgroundJobCreate {
  /**  */
  listingId: string

  /**  */
  inputS3Key: string
}

/** CreatePresignedUploadMetadata */
export interface CreatePresignedUploadMetadata {
  /**  */
  parametersToSign: object
}

/** CreatePresignedUploadMetadataResponse */
export interface CreatePresignedUploadMetadataResponse {
  /**  */
  signature: string
}

/** CreateS3UploadUrl */
export interface CreateS3UploadUrl {
  /**  */
  fileId: string

  /**  */
  uploadUrl: string

  /**  */
  publicUrl: string
}

/** CreateS3UploadMetadata */
export interface CreateS3UploadMetadata {
  /**  */
  contentType: string

  /**  */
  contentDisposition: string
}

/** EmailAndAppUrl */
export interface EmailAndAppUrl {
  /**  */
  email: string

  /**  */
  appUrl?: string
}

/** UserNotificationPreferences */
export interface UserNotificationPreferences {
  /**  */
  lottery?: boolean

  /**  */
  waitlist?: boolean

  /**  */
  mobility?: boolean

  /**  */
  hearing?: boolean

  /**  */
  vision?: boolean

  /**  */
  hearingAndVision?: boolean

  /**  */
  mobilityAndHearing?: boolean

  /**  */
  mobilityAndVision?: boolean

  /**  */
  mobilityHearingAndVision?: boolean

  /**  */
  wantsRegionNotifs?: boolean

  /**  */
  regions: string[]
}

/** UserRole */
export interface UserRole {
  /**  */
  isAdmin?: boolean

  /**  */
  isJurisdictionalAdmin?: boolean

  /**  */
  isLimitedJurisdictionalAdmin?: boolean

  /**  */
  isPartner?: boolean

  /**  */
  isSuperAdmin?: boolean

  /**  */
  isSupportAdmin?: boolean
}

/** PublicUserCreate */
export interface PublicUserCreate {
  /**  */
  confirmedAt?: Date

  /**  */
  email: string

  /**  */
  firstName: string

  /**  */
  middleName?: string

  /**  */
  lastName: string

  /**  */
  phoneNumber?: string

  /**  */
  listings: IdDTO[]

  /**  */
  notificationPreferences?: UserNotificationPreferences

  /**  */
  userRoles?: UserRole

  /**  */
  language?: LanguagesEnum

  /**  */
  mfaEnabled?: boolean

  /**  */
  lastLoginAt?: Date

  /**  */
  failedLoginAttemptsCount?: number

  /**  */
  phoneNumberVerified?: boolean

  /**  */
  agreedToTermsOfService: boolean

  /**  */
  hitConfirmationURL?: Date

  /**  */
  activeAccessToken?: string

  /**  */
  activeRefreshToken?: string

  /**  */
  favoriteListings?: IdDTO[]

  /**  */
  title?: string

  /**  */
  agency?: IdDTO

  /**  */
  address?: Address

  /**  */
  phoneType?: string

  /**  */
  phoneExtension?: string

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  additionalPhoneExtension?: string

  /**  */
  isApproved?: boolean

  /**  */
  isAdvocate?: boolean

  /**  */
  dob: Date

  /**  */
  appUrl?: string

  /**  */
  jurisdictions?: IdDTO[]

  /**  */
  password: string

  /**  */
  emailConfirmation?: string
}

/** PartnerUserCreate */
export interface PartnerUserCreate {
  /**  */
  confirmedAt?: Date

  /**  */
  email: string

  /**  */
  firstName: string

  /**  */
  middleName?: string

  /**  */
  lastName: string

  /**  */
  dob?: Date

  /**  */
  phoneNumber?: string

  /**  */
  listings: IdDTO[]

  /**  */
  notificationPreferences?: UserNotificationPreferences

  /**  */
  language?: LanguagesEnum

  /**  */
  mfaEnabled?: boolean

  /**  */
  lastLoginAt?: Date

  /**  */
  failedLoginAttemptsCount?: number

  /**  */
  phoneNumberVerified?: boolean

  /**  */
  agreedToTermsOfService: boolean

  /**  */
  hitConfirmationURL?: Date

  /**  */
  activeAccessToken?: string

  /**  */
  activeRefreshToken?: string

  /**  */
  favoriteListings?: IdDTO[]

  /**  */
  title?: string

  /**  */
  agency?: IdDTO

  /**  */
  address?: Address

  /**  */
  phoneType?: string

  /**  */
  phoneExtension?: string

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  additionalPhoneExtension?: string

  /**  */
  isApproved?: boolean

  /**  */
  isAdvocate?: boolean

  /**  */
  userRoles: UserRole

  /**  */
  appUrl?: string

  /**  */
  jurisdictions: IdDTO[]
}

/** AdvocateUserCreate */
export interface AdvocateUserCreate {
  /**  */
  confirmedAt?: Date

  /**  */
  email: string

  /**  */
  firstName: string

  /**  */
  middleName?: string

  /**  */
  lastName: string

  /**  */
  dob?: Date

  /**  */
  listings: IdDTO[]

  /**  */
  notificationPreferences?: UserNotificationPreferences

  /**  */
  userRoles?: UserRole

  /**  */
  language?: LanguagesEnum

  /**  */
  mfaEnabled?: boolean

  /**  */
  lastLoginAt?: Date

  /**  */
  failedLoginAttemptsCount?: number

  /**  */
  phoneNumberVerified?: boolean

  /**  */
  agreedToTermsOfService: boolean

  /**  */
  hitConfirmationURL?: Date

  /**  */
  activeAccessToken?: string

  /**  */
  activeRefreshToken?: string

  /**  */
  favoriteListings?: IdDTO[]

  /**  */
  isApproved?: boolean

  /**  */
  agency: IdDTO

  /**  */
  address: AddressUpdate

  /**  */
  appUrl?: string

  /**  */
  jurisdictions?: IdDTO[]
}

/** PublicUserUpdate */
export interface PublicUserUpdate {
  /**  */
  id: string

  /**  */
  confirmedAt?: Date

  /**  */
  email: string

  /**  */
  firstName: string

  /**  */
  middleName?: string

  /**  */
  lastName: string

  /**  */
  phoneNumber?: string

  /**  */
  listings: IdDTO[]

  /**  */
  notificationPreferences?: UserNotificationPreferences

  /**  */
  userRoles?: UserRole

  /**  */
  language?: LanguagesEnum

  /**  */
  mfaEnabled?: boolean

  /**  */
  lastLoginAt?: Date

  /**  */
  failedLoginAttemptsCount?: number

  /**  */
  phoneNumberVerified?: boolean

  /**  */
  agreedToTermsOfService: boolean

  /**  */
  hitConfirmationURL?: Date

  /**  */
  activeAccessToken?: string

  /**  */
  activeRefreshToken?: string

  /**  */
  favoriteListings?: IdDTO[]

  /**  */
  title?: string

  /**  */
  agency?: IdDTO

  /**  */
  address?: Address

  /**  */
  phoneType?: string

  /**  */
  phoneExtension?: string

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  additionalPhoneExtension?: string

  /**  */
  isApproved?: boolean

  /**  */
  isAdvocate?: boolean

  /**  */
  dob: Date

  /**  */
  newEmail?: string

  /**  */
  password?: string

  /**  */
  currentPassword?: string

  /**  */
  appUrl?: string

  /**  */
  jurisdictions?: IdDTO[]
}

/** PartnerUserUpdate */
export interface PartnerUserUpdate {
  /**  */
  id: string

  /**  */
  confirmedAt?: Date

  /**  */
  email: string

  /**  */
  firstName: string

  /**  */
  middleName?: string

  /**  */
  lastName: string

  /**  */
  dob?: Date

  /**  */
  phoneNumber?: string

  /**  */
  listings: IdDTO[]

  /**  */
  notificationPreferences?: UserNotificationPreferences

  /**  */
  language?: LanguagesEnum

  /**  */
  mfaEnabled?: boolean

  /**  */
  lastLoginAt?: Date

  /**  */
  failedLoginAttemptsCount?: number

  /**  */
  phoneNumberVerified?: boolean

  /**  */
  agreedToTermsOfService: boolean

  /**  */
  hitConfirmationURL?: Date

  /**  */
  activeAccessToken?: string

  /**  */
  activeRefreshToken?: string

  /**  */
  favoriteListings?: IdDTO[]

  /**  */
  title?: string

  /**  */
  agency?: IdDTO

  /**  */
  address?: Address

  /**  */
  phoneType?: string

  /**  */
  phoneExtension?: string

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  additionalPhoneExtension?: string

  /**  */
  isApproved?: boolean

  /**  */
  isAdvocate?: boolean

  /**  */
  userRoles: UserRole

  /**  */
  newEmail?: string

  /**  */
  password?: string

  /**  */
  currentPassword?: string

  /**  */
  appUrl?: string

  /**  */
  jurisdictions?: IdDTO[]
}

/** AdvocateUserUpdate */
export interface AdvocateUserUpdate {
  /**  */
  id: string

  /**  */
  confirmedAt?: Date

  /**  */
  email: string

  /**  */
  firstName: string

  /**  */
  middleName?: string

  /**  */
  lastName: string

  /**  */
  dob?: Date

  /**  */
  listings: IdDTO[]

  /**  */
  notificationPreferences?: UserNotificationPreferences

  /**  */
  userRoles?: UserRole

  /**  */
  language?: LanguagesEnum

  /**  */
  mfaEnabled?: boolean

  /**  */
  lastLoginAt?: Date

  /**  */
  failedLoginAttemptsCount?: number

  /**  */
  phoneNumberVerified?: boolean

  /**  */
  agreedToTermsOfService: boolean

  /**  */
  hitConfirmationURL?: Date

  /**  */
  activeAccessToken?: string

  /**  */
  activeRefreshToken?: string

  /**  */
  favoriteListings?: IdDTO[]

  /**  */
  title?: string

  /**  */
  phoneType?: string

  /**  */
  phoneExtension?: string

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  additionalPhoneExtension?: string

  /**  */
  isApproved?: boolean

  /**  */
  agency: IdDTO

  /**  */
  address: AddressUpdate

  /**  */
  phoneNumber: string

  /**  */
  newEmail?: string

  /**  */
  password?: string

  /**  */
  currentPassword?: string

  /**  */
  appUrl?: string

  /**  */
  jurisdictions?: IdDTO[]
}

/** AdvocateUserAccept */
export interface AdvocateUserAccept {
  /**  */
  advocateId: IdDTO

  /**  */
  isAccepted: boolean
}

/** User */
export interface User {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  passwordUpdatedAt: Date

  /**  */
  passwordValidForDays: number

  /**  */
  confirmedAt?: Date

  /**  */
  email: string

  /**  */
  firstName: string

  /**  */
  middleName?: string

  /**  */
  lastName: string

  /**  */
  dob?: Date

  /**  */
  phoneNumber?: string

  /**  */
  listings: IdDTO[]

  /**  */
  notificationPreferences?: UserNotificationPreferences

  /**  */
  userRoles?: UserRole

  /**  */
  language?: LanguagesEnum

  /**  */
  jurisdictions: Jurisdiction[]

  /**  */
  mfaEnabled?: boolean

  /**  */
  lastLoginAt?: Date

  /**  */
  failedLoginAttemptsCount?: number

  /**  */
  phoneNumberVerified?: boolean

  /**  */
  agreedToTermsOfService: boolean

  /**  */
  hitConfirmationURL?: Date

  /**  */
  activeAccessToken?: string

  /**  */
  activeRefreshToken?: string

  /**  */
  favoriteListings?: IdDTO[]

  /**  */
  title?: string

  /**  */
  agency?: IdDTO

  /**  */
  address?: Address

  /**  */
  phoneType?: string

  /**  */
  phoneExtension?: string

  /**  */
  additionalPhoneNumber?: string

  /**  */
  additionalPhoneNumberType?: string

  /**  */
  additionalPhoneExtension?: string

  /**  */
  isApproved?: boolean

  /**  */
  isAdvocate?: boolean
}

/** UserFilterParams */
export interface UserFilterParams {
  /**  */
  isPortalUser?: boolean

  /**  */
  isAdvocateUser?: boolean

  /**  */
  agencyId?: string
}

/** PaginatedUser */
export interface PaginatedUser {
  /**  */
  items: User[]

  /**  */
  meta: PaginationMeta
}

/** UserDeleteDTO */
export interface UserDeleteDTO {
  /**  */
  id: string

  /**  */
  shouldRemoveApplication?: boolean
}

/** RequestSingleUseCode */
export interface RequestSingleUseCode {
  /**  */
  email: string
}

/** ConfirmationRequest */
export interface ConfirmationRequest {
  /**  */
  token: string
}

/** UserFavoriteListing */
export interface UserFavoriteListing {
  /**  */
  id: string

  /**  */
  action: ModificationEnum
}

/** Login */
export interface Login {
  /**  */
  email: string

  /**  */
  password: string

  /**  */
  mfaCode?: string

  /**  */
  mfaType?: MfaType

  /**  */
  reCaptchaToken?: string

  /**  */
  agreedToTermsOfService?: boolean
}

/** LoginViaSingleUseCode */
export interface LoginViaSingleUseCode {
  /**  */
  email: string

  /**  */
  singleUseCode: string

  /**  */
  agreedToTermsOfService?: boolean
}

/** RequestMfaCode */
export interface RequestMfaCode {
  /**  */
  email: string

  /**  */
  password: string

  /**  */
  mfaType: MfaType

  /**  */
  phoneNumber?: string
}

/** RequestMfaCodeResponse */
export interface RequestMfaCodeResponse {
  /**  */
  phoneNumber?: string

  /**  */
  email?: string

  /**  */
  phoneNumberVerified?: boolean
}

/** UpdatePassword */
export interface UpdatePassword {
  /**  */
  password: string

  /**  */
  token: string

  /**  */
  agreedToTermsOfService?: boolean
}

/** Confirm */
export interface Confirm {
  /**  */
  token: string

  /**  */
  password?: string
}

/** MapLayer */
export interface MapLayer {
  /**  */
  id: string

  /**  */
  name: string

  /**  */
  jurisdictionId: string
}

/** BulkApplicationResendDTO */
export interface BulkApplicationResendDTO {
  /**  */
  listingId: string
}

/** AmiChartImportDTO */
export interface AmiChartImportDTO {
  /**  */
  values: string

  /**  */
  name: string

  /**  */
  jurisdictionId: string

  /**  */
  ordinal?: number
}

/** AmiChartUpdateImportDTO */
export interface AmiChartUpdateImportDTO {
  /**  */
  values: string

  /**  */
  ordinal?: number

  /**  */
  amiId: string
}

/** CommunityTypeDTO */
export interface CommunityTypeDTO {
  /**  */
  id: string

  /**  */
  name: string

  /**  */
  description?: string
}

/** TranslationOverrideMigrationDTO */
export interface TranslationOverrideMigrationDTO {
  /**  */
  jurisdictionName: string

  /**  */
  commit: boolean

  /**  */
  skipExisting: boolean

  /**  */
  languages?: LanguagesEnum[]

  /**  */
  repositoryUrl?: string

  /**  */
  gitRef?: string

  /**  */
  publicPath?: string

  /**  */
  partnersPath?: string
}

/** JurisdictionBrandingMigrationDTO */
export interface JurisdictionBrandingMigrationDTO {
  /**  */
  jurisdictionName: string

  /**  */
  commit: boolean

  /**  */
  repositoryUrl?: string

  /**  */
  gitRef?: string

  /**  */
  overridesPath?: string

  /**  */
  logoPath?: string

  /**  */
  faviconPath?: string

  /**  */
  brand?: BrandDTO
}

/** PaginationDTO */
export interface PaginationDTO {
  /**  */
  page?: number

  /**  */
  pageSize?: number
}

/** FeatureFlagAssociate */
export interface FeatureFlagAssociate {
  /**  */
  id: string

  /**  */
  associate: string[]

  /**  */
  remove: string[]
}

/** FeatureFlagCreate */
export interface FeatureFlagCreate {
  /**  */
  name: FeatureFlagEnum

  /**  */
  description: string

  /**  */
  active: boolean
}

/** FeatureFlagUpdate */
export interface FeatureFlagUpdate {
  /**  */
  id: string

  /**  */
  description: string

  /**  */
  active: boolean
}

/** ApplicationCsvQueryParams */
export interface ApplicationCsvQueryParams {
  /**  */
  id: string

  /**  */
  includeDemographics?: boolean

  /**  */
  timeZone?: string
}

/** ListingLotteryStatus */
export interface ListingLotteryStatus {
  /**  */
  id: string

  /**  */
  lotteryStatus: LotteryStatusEnum
}

/** LotteryActivityLogItem */
export interface LotteryActivityLogItem {
  /**  */
  status: string

  /**  */
  name: string

  /**  */
  logDate: Date
}

/** PublicLotteryResult */
export interface PublicLotteryResult {
  /**  */
  ordinal: number

  /**  */
  multiselectQuestionId?: string
}

/** PublicLotteryTotal */
export interface PublicLotteryTotal {
  /**  */
  total: number

  /**  */
  multiselectQuestionId?: string
}

/** PropertyCreate */
export interface PropertyCreate {
  /**  */
  name: string

  /**  */
  description?: string

  /**  */
  url?: string

  /**  */
  urlTitle?: string

  /**  */
  jurisdictions?: IdDTO
}

/** PropertyUpdate */
export interface PropertyUpdate {
  /**  */
  id: string

  /**  */
  name: string

  /**  */
  description?: string

  /**  */
  url?: string

  /**  */
  urlTitle?: string

  /**  */
  jurisdictions?: IdDTO
}

/** PropertyFilterParams */
export interface PropertyFilterParams {
  /**  */
  $comparison: EnumPropertyFilterParamsComparison

  /**  */
  jurisdiction?: string
}

/** PropertyQueryParams */
export interface PropertyQueryParams {
  /**  */
  page?: number

  /**  */
  limit?: number | "all"

  /**  */
  search?: string

  /**  */
  filter?: string[]
}

/** PaginatedProperty */
export interface PaginatedProperty {
  /**  */
  items: Property[]

  /**  */
  meta: PaginationMeta
}

/** AgencyCreate */
export interface AgencyCreate {
  /**  */
  name: string

  /**  */
  jurisdictions: IdDTO
}

/** Agency */
export interface Agency {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  name: string

  /**  */
  jurisdictions: IdDTO
}

/** AgencyUpdate */
export interface AgencyUpdate {
  /**  */
  id: string

  /**  */
  name: string

  /**  */
  jurisdictions: IdDTO
}

/** AgencyQueryParams */
export interface AgencyQueryParams {
  /**  */
  page?: number

  /**  */
  limit?: number | "all"

  /**  */
  search?: string

  /**  */
  filter?: string[]
}

/** AgencyFilterParams */
export interface AgencyFilterParams {
  /**  */
  $comparison: EnumAgencyFilterParamsComparison

  /**  */
  jurisdiction?: string
}

/** PaginatedAgency */
export interface PaginatedAgency {
  /**  */
  items: Agency[]

  /**  */
  meta: PaginationMeta
}

/** ExternalizedListing */
export interface ExternalizedListing {
  /**  */
  id: string

  /**  */
  name?: string

  /**  */
  ordinal?: number

  /**  */
  contentUpdatedAt: Date

  /**  */
  jurisdictionId: string
}

/** ExternalizedDetails */
export interface ExternalizedDetails {
  /**  */
  jurisdictions: IdDTO[]

  /**  */
  listings: ExternalizedListing[]

  /**  */
  reservedCommunityTypes: IdDTO[]

  /**  */
  unitRentTypes: IdDTO[]

  /**  */
  unitTypes: IdDTO[]
}

/** IngestParams */
export interface IngestParams {
  /**  */
  externalURL: string

  /**  */
  jurisdictionId: string

  /**  */
  targetName: string
}

/** TranslationOverrideRow */
export interface TranslationOverrideRow {
  /**  */
  key: string

  /**  */
  value: string

  /**  */
  updatedAt: Date

  /**  */
  origin: TranslationOrigin

  /**  */
  site: SiteEnum

  /**  */
  language: LanguagesEnum
}

/** TranslationRawKey */
export interface TranslationRawKey {
  /**  */
  key: string

  /**  */
  value: string

  /**  */
  updatedAt: Date

  /**  */
  origin: TranslationOrigin

  /**  */
  stale: boolean
}

/** TranslationKeyEdit */
export interface TranslationKeyEdit {
  /**  */
  key: string

  /**  */
  value: string

  /**  */
  lastUpdatedAt?: Date
}

/** TranslationUpdate */
export interface TranslationUpdate {
  /**  */
  edits: TranslationKeyEdit[]
}

/** FooterLinkDTO */
export interface FooterLinkDTO {
  /**  */
  id: string

  /**  */
  text: string

  /**  */
  href: string

  /**  */
  _deleted?: boolean
}

/** FooterLogoDTO */
export interface FooterLogoDTO {
  /**  */
  logoSrc?: string

  /**  */
  logoFileId?: string

  /**  */
  logoAltText?: string

  /**  */
  logoUrl?: string
}

/** FooterContentDTO */
export interface FooterContentDTO {
  /**  */
  textSectionsHtml?: string[]

  /**  */
  links?: FooterLinkDTO[]

  /**  */
  logo?: FooterLogoDTO
}

/** FaqItemDTO */
export interface FaqItemDTO {
  /**  */
  id: string

  /**  */
  question: string

  /**  */
  answerHtml: string

  /**  */
  _deleted?: boolean
}

/** FaqCategoryDTO */
export interface FaqCategoryDTO {
  /**  */
  id: string

  /**  */
  title?: string

  /**  */
  items?: FaqItemDTO[]

  /**  */
  _deleted?: boolean
}

/** FaqContentDTO */
export interface FaqContentDTO {
  /**  */
  categories?: FaqCategoryDTO[]
}

/** ContactCardDTO */
export interface ContactCardDTO {
  /**  */
  departmentTitle?: string

  /**  */
  description?: string

  /**  */
  email?: string
}

/** ResourceCardDTO */
export interface ResourceCardDTO {
  /**  */
  id: string

  /**  */
  title: string

  /**  */
  href?: string

  /**  */
  contentHtml: string

  /**  */
  _deleted?: boolean
}

/** ResourceSectionDTO */
export interface ResourceSectionDTO {
  /**  */
  id: string

  /**  */
  sectionTitle: string

  /**  */
  sectionSubtitle?: string

  /**  */
  cards?: ResourceCardDTO[]

  /**  */
  _deleted?: boolean
}

/** ResourcesContentDTO */
export interface ResourcesContentDTO {
  /**  */
  contactCard?: ContactCardDTO

  /**  */
  resourceSections?: ResourceSectionDTO[]
}

/** DisclaimersContentDTO */
export interface DisclaimersContentDTO {
  /**  */
  privacyHtml?: string

  /**  */
  disclaimerHtml?: string
}

/** ContactContentDTO */
export interface ContactContentDTO {
  /**  */
  phone?: string

  /**  */
  email?: string

  /**  */
  addressHtml?: string

  /**  */
  hours?: string
}

/** JurisdictionContentFields */
export interface JurisdictionContentFields {
  /**  */
  footer?: FooterContentDTO

  /**  */
  faq?: FaqContentDTO

  /**  */
  resources?: ResourcesContentDTO

  /**  */
  disclaimers?: DisclaimersContentDTO

  /**  */
  contact?: ContactContentDTO
}

/** JurisdictionContent */
export interface JurisdictionContent {
  /**  */
  id: string

  /**  */
  createdAt: Date

  /**  */
  updatedAt: Date

  /**  */
  footer?: FooterContentDTO

  /**  */
  faq?: FaqContentDTO

  /**  */
  resources?: ResourcesContentDTO

  /**  */
  disclaimers?: DisclaimersContentDTO

  /**  */
  contact?: ContactContentDTO

  /**  */
  jurisdictionId: string

  /**  */
  language: LanguagesEnum

  /**  */
  staleFields: string[]
}

/** JurisdictionContentUpdate */
export interface JurisdictionContentUpdate {
  /**  */
  footer?: FooterContentDTO

  /**  */
  faq?: FaqContentDTO

  /**  */
  resources?: ResourcesContentDTO

  /**  */
  disclaimers?: DisclaimersContentDTO

  /**  */
  contact?: ContactContentDTO

  /**  */
  lastUpdatedAt?: Date
}

/** ContentTransferTranslation */
export interface ContentTransferTranslation {
  /**  */
  site: SiteEnum

  /**  */
  language: LanguagesEnum

  /**  */
  key: string

  /**  */
  value: string

  /**  */
  origin: TranslationOrigin

  /**  */
  sourceHash: string
}

/** ContentTransferContent */
export interface ContentTransferContent {
  /**  */
  language: LanguagesEnum

  /**  */
  footer?: object

  /**  */
  faq?: object

  /**  */
  resources?: object

  /**  */
  disclaimers?: object

  /**  */
  contact?: object
}

/** ContentTransferBrand */
export interface ContentTransferBrand {
  /**  */
  brand: object

  /**  */
  logoFileId: string

  /**  */
  faviconFileId: string
}

/** ContentTransferAsset */
export interface ContentTransferAsset {
  /**  */
  fileId: string

  /**  */
  contentType: string

  /** The file, base64 encoded */
  data: string
}

/** ContentTransferFile */
export interface ContentTransferFile {
  /**  */
  format: string

  /**  */
  version: number

  /**  */
  exportedAt: Date

  /**  */
  jurisdictionName: string

  /**  */
  translations: ContentTransferTranslation[]

  /**  */
  content?: ContentTransferContent[]

  /**  */
  brand?: ContentTransferBrand

  /**  */
  assets: ContentTransferAsset[]
}

/** ContentTransferImport */
export interface ContentTransferImport {
  /**  */
  format: string

  /**  */
  version: number

  /**  */
  jurisdictionName: string

  /**  */
  translations: ContentTransferTranslation[]

  /**  */
  content?: ContentTransferContent[]

  /**  */
  brand?: ContentTransferBrand

  /**  */
  fileIds?: object
}

/** ContentTransferTranslationChanges */
export interface ContentTransferTranslationChanges {
  /**  */
  site: SiteEnum

  /**  */
  language: LanguagesEnum

  /**  */
  added: number

  /**  */
  changed: number

  /**  */
  removed: number
}

/** ContentTransferContentChange */
export interface ContentTransferContentChange {
  /**  */
  language: LanguagesEnum

  /**  */
  change: ContentTransferChange
}

/** ContentTransferBrandChanges */
export interface ContentTransferBrandChanges {
  /**  */
  fields: string[]

  /**  */
  logo: ContentTransferChange

  /**  */
  favicon: ContentTransferChange
}

/** ContentTransferPreview */
export interface ContentTransferPreview {
  /**  */
  jurisdictionName: string

  /**  */
  translations: ContentTransferTranslationChanges[]

  /**  */
  content: ContentTransferContentChange[]

  /**  */
  brand?: ContentTransferBrandChanges
}

export enum FilterAvailabilityEnum {
  "closedWaitlist" = "closedWaitlist",
  "comingSoon" = "comingSoon",
  "openWaitlist" = "openWaitlist",
  "waitlistOpen" = "waitlistOpen",
  "unitsAvailable" = "unitsAvailable",
}

export enum HomeTypeEnum {
  "apartment" = "apartment",
  "duplex" = "duplex",
  "house" = "house",
  "townhome" = "townhome",
}

export enum RegionEnum {
  "Greater_Downtown" = "Greater_Downtown",
  "Eastside" = "Eastside",
  "Southwest" = "Southwest",
  "Westside" = "Westside",
}

export enum ListingsStatusEnum {
  "active" = "active",
  "pending" = "pending",
  "scheduled" = "scheduled",
  "closed" = "closed",
  "pendingReview" = "pendingReview",
  "changesRequested" = "changesRequested",
}

export enum ListingTypeEnum {
  "regulated" = "regulated",
  "nonRegulated" = "nonRegulated",
  "landUse" = "landUse",
}

export enum ParkingTypeEnum {
  "onStreet" = "onStreet",
  "offStreet" = "offStreet",
  "garage" = "garage",
  "carport" = "carport",
}

export enum UnitAccessibilityPriorityTypeEnum {
  "mobility" = "mobility",
  "hearing" = "hearing",
  "vision" = "vision",
  "hearingAndVision" = "hearingAndVision",
  "mobilityAndHearing" = "mobilityAndHearing",
  "mobilityAndVision" = "mobilityAndVision",
  "mobilityHearingAndVision" = "mobilityHearingAndVision",
}
export enum EnumListingFilterParamsComparison {
  "=" = "=",
  "<>" = "<>",
  "IN" = "IN",
  ">=" = ">=",
  "<=" = "<=",
  "LIKE" = "LIKE",
  "NA" = "NA",
}
export enum ListingViews {
  "address" = "address",
  "base" = "base",
  "csv" = "csv",
  "full" = "full",
  "fundamentals" = "fundamentals",
  "map" = "map",
  "name" = "name",
}

export enum ListingOrderByKeys {
  "mostRecentlyUpdated" = "mostRecentlyUpdated",
  "applicationDates" = "applicationDates",
  "mostRecentlyClosed" = "mostRecentlyClosed",
  "mostRecentlyPublished" = "mostRecentlyPublished",
  "name" = "name",
  "waitlistOpen" = "waitlistOpen",
  "status" = "status",
  "unitsAvailable" = "unitsAvailable",
  "marketingType" = "marketingType",
  "marketingYear" = "marketingYear",
  "marketingSeason" = "marketingSeason",
  "listingType" = "listingType",
}

export enum OrderByEnum {
  "asc" = "asc",
  "desc" = "desc",
}

export enum ListingFilterKeys {
  "accessibilityPriorityTypes" = "accessibilityPriorityTypes",
  "availabilities" = "availabilities",
  "availability" = "availability",
  "bathrooms" = "bathrooms",
  "bedrooms" = "bedrooms",
  "bedroomTypes" = "bedroomTypes",
  "city" = "city",
  "configurableRegions" = "configurableRegions",
  "homeTypes" = "homeTypes",
  "ids" = "ids",
  "includeExternal" = "includeExternal",
  "isVerified" = "isVerified",
  "jurisdiction" = "jurisdiction",
  "jurisdictions" = "jurisdictions",
  "leasingAgent" = "leasingAgent",
  "listingFeatures" = "listingFeatures",
  "listingType" = "listingType",
  "monthlyRent" = "monthlyRent",
  "multiselectQuestions" = "multiselectQuestions",
  "name" = "name",
  "neighborhood" = "neighborhood",
  "parkingType" = "parkingType",
  "regions" = "regions",
  "reservedCommunityTypes" = "reservedCommunityTypes",
  "section8Acceptance" = "section8Acceptance",
  "status" = "status",
  "zipCode" = "zipCode",
}

export enum ApplicationAddressTypeEnum {
  "leasingAgent" = "leasingAgent",
}

export enum ApplicationMethodsTypeEnum {
  "Internal" = "Internal",
  "FileDownload" = "FileDownload",
  "ExternalLink" = "ExternalLink",
  "PaperPickup" = "PaperPickup",
  "POBox" = "POBox",
  "LeasingAgent" = "LeasingAgent",
  "Referral" = "Referral",
}

export enum LanguagesEnum {
  "en" = "en",
  "es" = "es",
  "vi" = "vi",
  "zh" = "zh",
  "tl" = "tl",
  "bn" = "bn",
  "ar" = "ar",
  "ko" = "ko",
  "hy" = "hy",
  "fa" = "fa",
}

export enum ListingEventsTypeEnum {
  "openHouse" = "openHouse",
  "publicLottery" = "publicLottery",
  "lotteryResults" = "lotteryResults",
}

export enum MultiselectQuestionsApplicationSectionEnum {
  "programs" = "programs",
  "preferences" = "preferences",
}

export enum ValidationMethodEnum {
  "radius" = "radius",
  "map" = "map",
  "none" = "none",
}

export enum MultiselectQuestionsStatusEnum {
  "draft" = "draft",
  "visible" = "visible",
  "active" = "active",
  "toRetire" = "toRetire",
  "retired" = "retired",
}

export enum LotteryStatusEnum {
  "errored" = "errored",
  "ran" = "ran",
  "approved" = "approved",
  "releasedToPartners" = "releasedToPartners",
  "publishedToPublic" = "publishedToPublic",
  "expired" = "expired",
}

export enum MonthEnum {
  "january" = "january",
  "february" = "february",
  "march" = "march",
  "april" = "april",
  "may" = "may",
  "june" = "june",
  "july" = "july",
  "august" = "august",
  "september" = "september",
  "october" = "october",
  "november" = "november",
  "december" = "december",
}

export enum MarketingSeasonEnum {
  "spring" = "spring",
  "summer" = "summer",
  "fall" = "fall",
  "winter" = "winter",
}

export enum MarketingTypeEnum {
  "marketing" = "marketing",
  "comingSoon" = "comingSoon",
}

export enum ReviewOrderTypeEnum {
  "lottery" = "lottery",
  "firstComeFirstServe" = "firstComeFirstServe",
  "waitlist" = "waitlist",
  "waitlistLottery" = "waitlistLottery",
}

export enum RentTypeEnum {
  "fixedRent" = "fixedRent",
  "rentRange" = "rentRange",
}
export enum EnumUnitGroupAmiLevelMonthlyRentDeterminationType {
  "flatRent" = "flatRent",
  "percentageOfIncome" = "percentageOfIncome",
}
export enum UnitTypeEnum {
  "studio" = "studio",
  "oneBdrm" = "oneBdrm",
  "twoBdrm" = "twoBdrm",
  "threeBdrm" = "threeBdrm",
  "fourBdrm" = "fourBdrm",
  "SRO" = "SRO",
  "fiveBdrm" = "fiveBdrm",
  "sixBdrm" = "sixBdrm",
  "sevenBdrm" = "sevenBdrm",
}

export enum UnitRentTypeEnum {
  "fixed" = "fixed",
  "percentageOfIncome" = "percentageOfIncome",
}
export enum EnumListingDepositType {
  "fixedDeposit" = "fixedDeposit",
  "depositRange" = "depositRange",
}
export enum EnumListingListingType {
  "regulated" = "regulated",
  "nonRegulated" = "nonRegulated",
  "landUse" = "landUse",
}
export enum EnumUnitGroupAmiLevelCreateMonthlyRentDeterminationType {
  "flatRent" = "flatRent",
  "percentageOfIncome" = "percentageOfIncome",
}
export enum EnumListingCreateDepositType {
  "fixedDeposit" = "fixedDeposit",
  "depositRange" = "depositRange",
}
export enum EnumListingCreateListingType {
  "regulated" = "regulated",
  "nonRegulated" = "nonRegulated",
  "landUse" = "landUse",
}
export enum EnumUnitGroupAmiLevelUpdateMonthlyRentDeterminationType {
  "flatRent" = "flatRent",
  "percentageOfIncome" = "percentageOfIncome",
}
export enum EnumListingUpdateDepositType {
  "fixedDeposit" = "fixedDeposit",
  "depositRange" = "depositRange",
}
export enum EnumListingUpdateListingType {
  "regulated" = "regulated",
  "nonRegulated" = "nonRegulated",
  "landUse" = "landUse",
}
export enum AfsView {
  "pending" = "pending",
  "pendingNameAndDoB" = "pendingNameAndDoB",
  "pendingEmail" = "pendingEmail",
  "resolved" = "resolved",
}

export enum RuleEnum {
  "nameAndDOB" = "nameAndDOB",
  "email" = "email",
  "combination" = "combination",
}

export enum FlaggedSetStatusEnum {
  "flagged" = "flagged",
  "pending" = "pending",
  "resolved" = "resolved",
}

export enum IncomePeriodEnum {
  "perMonth" = "perMonth",
  "perYear" = "perYear",
}

export enum ApplicationStatusEnum {
  "submitted" = "submitted",
  "declined" = "declined",
  "receivedUnit" = "receivedUnit",
  "waitlist" = "waitlist",
  "waitlistDeclined" = "waitlistDeclined",
}

export enum ApplicationDeclineReasonEnum {
  "householdIncomeTooHigh" = "householdIncomeTooHigh",
  "householdIncomeTooLow" = "householdIncomeTooLow",
  "householdSizeTooLarge" = "householdSizeTooLarge",
  "householdSizeTooSmall" = "householdSizeTooSmall",
  "attemptedToContactNoResponse" = "attemptedToContactNoResponse",
  "applicantDeclinedUnit" = "applicantDeclinedUnit",
  "doesNotMeetSeniorBuildingRequirement" = "doesNotMeetSeniorBuildingRequirement",
  "householdDoesNotNeedAccessibleUnit" = "householdDoesNotNeedAccessibleUnit",
  "other" = "other",
}

export enum ApplicationSubmissionTypeEnum {
  "paper" = "paper",
  "electronical" = "electronical",
}

export enum ApplicationReviewStatusEnum {
  "pending" = "pending",
  "pendingAndValid" = "pendingAndValid",
  "valid" = "valid",
  "duplicate" = "duplicate",
}

export enum YesNoEnum {
  "yes" = "yes",
  "no" = "no",
}

export enum AlternateContactRelationship {
  "familyMember" = "familyMember",
  "friend" = "friend",
  "caseManager" = "caseManager",
  "other" = "other",
  "noContact" = "noContact",
}

export enum HouseholdMemberRelationship {
  "spouse" = "spouse",
  "registeredDomesticPartner" = "registeredDomesticPartner",
  "parent" = "parent",
  "child" = "child",
  "sibling" = "sibling",
  "cousin" = "cousin",
  "aunt" = "aunt",
  "uncle" = "uncle",
  "nephew" = "nephew",
  "niece" = "niece",
  "grandparent" = "grandparent",
  "greatGrandparent" = "greatGrandparent",
  "inLaw" = "inLaw",
  "friend" = "friend",
  "aideOrAttendant" = "aideOrAttendant",
  "spousePartner" = "spousePartner",
  "girlfriendBoyfriend" = "girlfriendBoyfriend",
  "brotherSister" = "brotherSister",
  "auntUncle" = "auntUncle",
  "nephewNiece" = "nephewNiece",
  "grandparentGreatGrandparent" = "grandparentGreatGrandparent",
  "liveInAide" = "liveInAide",
  "other" = "other",
}
export type AllExtraDataTypes = BooleanInput | TextInput | AddressInput
export enum MultiselectQuestionOrderByKeys {
  "jurisdiction" = "jurisdiction",
  "name" = "name",
  "status" = "status",
  "updatedAt" = "updatedAt",
}

export enum MultiselectQuestionViews {
  "base" = "base",
  "fundamentals" = "fundamentals",
}
export enum EnumMultiselectQuestionFilterParamsComparison {
  "=" = "=",
  "<>" = "<>",
  "IN" = "IN",
  ">=" = ">=",
  "<=" = "<=",
  "LIKE" = "LIKE",
  "NA" = "NA",
}
export enum UserRoleEnum {
  "user" = "user",
  "partner" = "partner",
  "admin" = "admin",
  "jurisdictionAdmin" = "jurisdictionAdmin",
  "limitedJurisdictionAdmin" = "limitedJurisdictionAdmin",
  "supportAdmin" = "supportAdmin",
}

export enum NeighborhoodAmenitiesEnum {
  "groceryStores" = "groceryStores",
  "publicTransportation" = "publicTransportation",
  "schools" = "schools",
  "parksAndCommunityCenters" = "parksAndCommunityCenters",
  "pharmacies" = "pharmacies",
  "healthCareResources" = "healthCareResources",
  "shoppingVenues" = "shoppingVenues",
  "hospitals" = "hospitals",
  "seniorCenters" = "seniorCenters",
  "recreationalFacilities" = "recreationalFacilities",
  "playgrounds" = "playgrounds",
  "busStops" = "busStops",
}

export enum SpokenLanguageEnum {
  "chineseCantonese" = "chineseCantonese",
  "chineseMandarin" = "chineseMandarin",
  "english" = "english",
  "filipino" = "filipino",
  "korean" = "korean",
  "russian" = "russian",
  "spanish" = "spanish",
  "vietnamese" = "vietnamese",
  "farsi" = "farsi",
  "afghani" = "afghani",
  "notListed" = "notListed",
}

export enum ApplicationAccessibilityFeatureEnum {
  "hearing" = "hearing",
  "hearingAndVision" = "hearingAndVision",
  "mobility" = "mobility",
  "other" = "other",
  "vision" = "vision",
}

export enum BrandRadiusEnum {
  "sm" = "sm",
  "base" = "base",
  "md" = "md",
  "lg" = "lg",
  "xl" = "xl",
  "2xl" = "2xl",
  "3xl" = "3xl",
  "full" = "full",
}
export type CombinedBrandTypes = BrandDTO
export enum FeatureFlagEnum {
  "disableAccessibilityFeaturesTag" = "disableAccessibilityFeaturesTag",
  "disableBuildingSelectionCriteria" = "disableBuildingSelectionCriteria",
  "disableCommonApplication" = "disableCommonApplication",
  "disableEthnicityQuestion" = "disableEthnicityQuestion",
  "disableHowToContact" = "disableHowToContact",
  "disableJurisdictionalAdmin" = "disableJurisdictionalAdmin",
  "disableListingPreferences" = "disableListingPreferences",
  "disablePartnerPublicListingEdits" = "disablePartnerPublicListingEdits",
  "disableReferralOpportunity" = "disableReferralOpportunity",
  "disableReservedCommunityTypeEdit" = "disableReservedCommunityTypeEdit",
  "disableWorkInRegion" = "disableWorkInRegion",
  "enableAccessibilityFeatures" = "enableAccessibilityFeatures",
  "enableAccessibleUnitWaitlistOnly" = "enableAccessibleUnitWaitlistOnly",
  "enableAdditionalResources" = "enableAdditionalResources",
  "enableApplicationBulkCSVUpdates" = "enableApplicationBulkCSVUpdates",
  "enableApplicationExpirationNonAdmins" = "enableApplicationExpirationNonAdmins",
  "enableApplicationStatus" = "enableApplicationStatus",
  "enableApproveAndPublishOnEdit" = "enableApproveAndPublishOnEdit",
  "enableAutoOpenDate" = "enableAutoOpenDate",
  "enableAutopublish" = "enableAutopublish",
  "enableCompanyWebsite" = "enableCompanyWebsite",
  "enableConfigurableRegions" = "enableConfigurableRegions",
  "enableCreditScreeningFee" = "enableCreditScreeningFee",
  "enableCustomListingNotifications" = "enableCustomListingNotifications",
  "enableDbDrivenBranding" = "enableDbDrivenBranding",
  "enableDbDrivenContent" = "enableDbDrivenContent",
  "enableDuplicatesDetailsInEmail" = "enableDuplicatesDetailsInEmail",
  "enableExportTerms" = "enableExportTerms",
  "enableFaq" = "enableFaq",
  "enableFilterByAccessibleUnits" = "enableFilterByAccessibleUnits",
  "enableFilterByBathroom" = "enableFilterByBathroom",
  "enableFilterByCounty" = "enableFilterByCounty",
  "enableFilterByStatus" = "enableFilterByStatus",
  "enableFullTimeStudentQuestion" = "enableFullTimeStudentQuestion",
  "enableGenderQuestion" = "enableGenderQuestion",
  "enableGeocodingPreferences" = "enableGeocodingPreferences",
  "enableGeocodingRadiusMethod" = "enableGeocodingRadiusMethod",
  "enableGetAssistanceCard" = "enableGetAssistanceCard",
  "enableGetAssistancePage" = "enableGetAssistancePage",
  "enableHomeType" = "enableHomeType",
  "enableHomePageSearchHero" = "enableHomePageSearchHero",
  "enableHousingAdvocate" = "enableHousingAdvocate",
  "enableHousingBasics" = "enableHousingBasics",
  "enableHousingDeveloperOwner" = "enableHousingDeveloperOwner",
  "enableIsVerified" = "enableIsVerified",
  "enableLandUse" = "enableLandUse",
  "enableLeasingAgentAltText" = "enableLeasingAgentAltText",
  "enableLimitedHowDidYouHear" = "enableLimitedHowDidYouHear",
  "enableListingFavoriting" = "enableListingFavoriting",
  "enableListingFileNumber" = "enableListingFileNumber",
  "enableListingFiltering" = "enableListingFiltering",
  "enableListingImageAltText" = "enableListingImageAltText",
  "enableListingMap" = "enableListingMap",
  "enableListingOpportunity" = "enableListingOpportunity",
  "enableListingPagination" = "enableListingPagination",
  "enableListingUpdatedAt" = "enableListingUpdatedAt",
  "enableMarketingFlyer" = "enableMarketingFlyer",
  "enableMarketingStatus" = "enableMarketingStatus",
  "enableMarketingStatusMonths" = "enableMarketingStatusMonths",
  "enableMultiselectVoucherQuestion" = "enableMultiselectVoucherQuestion",
  "enableNeighborhoodAmenities" = "enableNeighborhoodAmenities",
  "enableNeighborhoodAmenitiesDropdown" = "enableNeighborhoodAmenitiesDropdown",
  "enableNonAdminLotteries" = "enableNonAdminLotteries",
  "enableNonRegulatedListings" = "enableNonRegulatedListings",
  "enableOnlyAdminCanAddAppsAfterClose" = "enableOnlyAdminCanAddAppsAfterClose",
  "enableOnlyAdminCanEditListingDates" = "enableOnlyAdminCanEditListingDates",
  "enableOnlyAdminCanManageUsers" = "enableOnlyAdminCanManageUsers",
  "enableParkingFee" = "enableParkingFee",
  "enableParkingType" = "enableParkingType",
  "enablePartnerDemographics" = "enablePartnerDemographics",
  "enablePartnerLotteryExport" = "enablePartnerLotteryExport",
  "enablePartnerSettings" = "enablePartnerSettings",
  "enablePetPolicyCheckbox" = "enablePetPolicyCheckbox",
  "enableProfessionalPartnersPage" = "enableProfessionalPartnersPage",
  "enableProperties" = "enableProperties",
  "enablePublicLotteryExpiration" = "enablePublicLotteryExpiration",
  "enablePublicTermsOfUse" = "enablePublicTermsOfUse",
  "enableReasonableAccommodations" = "enableReasonableAccommodations",
  "enableReceivedAtAndByFields" = "enableReceivedAtAndByFields",
  "enableReferralQuestionUnits" = "enableReferralQuestionUnits",
  "enableRegions" = "enableRegions",
  "enableRentsOnClosedListings" = "enableRentsOnClosedListings",
  "enableResources" = "enableResources",
  "enableResourcesCard" = "enableResourcesCard",
  "enableSection8Question" = "enableSection8Question",
  "enableSeeOurData" = "enableSeeOurData",
  "enableSexualOrientationQuestion" = "enableSexualOrientationQuestion",
  "enableSingleUseCode" = "enableSingleUseCode",
  "enableSmokingPolicyRadio" = "enableSmokingPolicyRadio",
  "enableSpokenLanguage" = "enableSpokenLanguage",
  "enableStopLights" = "enableStopLights",
  "enableSupportAdmin" = "enableSupportAdmin",
  "enableUnderConstructionHome" = "enableUnderConstructionHome",
  "enableUnitAccessibilityTypeTags" = "enableUnitAccessibilityTypeTags",
  "enableUnitGroups" = "enableUnitGroups",
  "enableUtilitiesIncluded" = "enableUtilitiesIncluded",
  "enableV2MSQ" = "enableV2MSQ",
  "enableVerifyIncome" = "enableVerifyIncome",
  "enableWaitlistAdditionalFields" = "enableWaitlistAdditionalFields",
  "enableWaitlistLottery" = "enableWaitlistLottery",
  "enableWhatToExpectAdditionalField" = "enableWhatToExpectAdditionalField",
  "example" = "example",
  "hideCloseListingButton" = "hideCloseListingButton",
  "swapCommunityTypeWithPrograms" = "swapCommunityTypeWithPrograms",
}

export enum InputType {
  "boolean" = "boolean",
  "text" = "text",
  "address" = "address",
  "hhMemberSelect" = "hhMemberSelect",
}

export enum ApplicationOrderByKeys {
  "firstName" = "firstName",
  "lastName" = "lastName",
  "submissionDate" = "submissionDate",
  "createdAt" = "createdAt",
}

export enum ApplicationsFilterEnum {
  "all" = "all",
  "lottery" = "lottery",
  "closed" = "closed",
  "open" = "open",
}

export enum BackgroundJobStatusEnum {
  "processing" = "processing",
  "completed" = "completed",
  "failed" = "failed",
}

export enum UserOrderByKeys {
  "isApproved" = "isApproved",
}

export enum ModificationEnum {
  "add" = "add",
  "remove" = "remove",
}

export enum MfaType {
  "sms" = "sms",
  "email" = "email",
}
export enum EnumPropertyFilterParamsComparison {
  "=" = "=",
  "<>" = "<>",
  "IN" = "IN",
  ">=" = ">=",
  "<=" = "<=",
  "LIKE" = "LIKE",
  "NA" = "NA",
}
export enum EnumAgencyFilterParamsComparison {
  "=" = "=",
  "<>" = "<>",
  "IN" = "IN",
  ">=" = ">=",
  "<=" = "<=",
  "LIKE" = "LIKE",
  "NA" = "NA",
}
export enum SiteEnum {
  "public" = "public",
  "partners" = "partners",
  "email" = "email",
}

export enum TranslationOrigin {
  "machine" = "machine",
  "human" = "human",
}

export enum ContentTransferChange {
  "added" = "added",
  "changed" = "changed",
  "removed" = "removed",
}
