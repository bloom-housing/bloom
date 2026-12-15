import type axiosType from "axios"

// The caches are module state, so each case gets a fresh module registry and the spy has to come
// from the same one the module under test will import.
type Hooks = typeof import("../../src/lib/hooks")

let mockedGet: jest.SpyInstance
let mockedPost: jest.SpyInstance
let hooks: Hooks

describe("clearCachedApiReads", () => {
  beforeEach(() => {
    jest.resetModules()
    const axios = require("axios") as typeof axiosType
    mockedGet = jest.spyOn(axios, "get")
    mockedPost = jest.spyOn(axios, "post")
    hooks = require("../../src/lib/hooks") as Hooks
    // The caches live on globalThis so the revalidation route can clear them, which means
    // jest.resetModules() no longer isolates them.
    hooks.clearCachedApiReads()
    process.env.backendApiBase = "http://localhost:3100"
    process.env.jurisdictionName = "Bloomington"
    process.env.API_PASS_KEY = "test-passkey"
    process.env.cacheRevalidate = "3600"
    delete process.env.NEXT_PHASE
  })

  it("sends the next public override read back to the api", async () => {
    mockedGet.mockResolvedValue({ data: { en: { "a.key": "First" } } })
    await hooks.fetchPublicOverrides("en")
    await hooks.fetchPublicOverrides("en")
    expect(mockedGet).toHaveBeenCalledTimes(1)

    hooks.clearCachedApiReads()
    await hooks.fetchPublicOverrides("en")

    expect(mockedGet).toHaveBeenCalledTimes(2)
  })

  // A read sent before an admin's save can answer after the clear that save triggers.
  it.each([
    ["public overrides", (h: Hooks) => h.fetchPublicOverrides("en"), { en: { "a.key": "Old" } }],
    ["the jurisdiction", (h: Hooks) => h.fetchJurisdictionByName(), { id: "jurisdiction-id" }],
  ])("does not cache %s read before a clear that answers after it", async (_label, read, data) => {
    let answer: (value: unknown) => void = () => undefined
    mockedGet.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    mockedGet.mockResolvedValue({ data })

    const inFlight = read(hooks)
    hooks.clearCachedApiReads()
    answer({ data })
    await inFlight

    await read(hooks)
    expect(mockedGet).toHaveBeenCalledTimes(2)
  })

  // A jurisdiction read that fails after the clear must not hold back the retry the clear asked for.
  it("does not hold a failed jurisdiction read from before a clear", async () => {
    let fail: (reason: unknown) => void = () => undefined
    mockedGet.mockReturnValueOnce(new Promise((_resolve, reject) => (fail = reject)))
    mockedGet.mockResolvedValue({ data: { id: "jurisdiction-id" } })

    const inFlight = hooks.fetchJurisdictionByName()
    hooks.clearCachedApiReads()
    fail(new Error("unreachable"))
    await inFlight

    await expect(hooks.fetchJurisdictionByName()).resolves.toEqual({ id: "jurisdiction-id" })
    expect(mockedGet).toHaveBeenCalledTimes(2)
  })

  it("clears every language, not only the one last read", async () => {
    mockedGet.mockResolvedValue({ data: { en: { "a.key": "First" } } })
    await hooks.fetchPublicOverrides("en")
    await hooks.fetchPublicOverrides("es")
    expect(mockedGet).toHaveBeenCalledTimes(2)

    hooks.clearCachedApiReads()
    await hooks.fetchPublicOverrides("en")
    await hooks.fetchPublicOverrides("es")

    expect(mockedGet).toHaveBeenCalledTimes(4)
  })

  it("clears the jurisdiction content cache", async () => {
    mockedGet.mockResolvedValue({ data: { footer: {} } })
    await hooks.fetchJurisdictionContent("en")
    await hooks.fetchJurisdictionContent("en")
    expect(mockedGet).toHaveBeenCalledTimes(1)

    hooks.clearCachedApiReads()
    await hooks.fetchJurisdictionContent("en")

    expect(mockedGet).toHaveBeenCalledTimes(2)
  })

  // The jurisdiction is held in module scalars rather than a Map, and the brand and feature flags
  // sit behind it, so a brand edit depends on this one being cleared too.
  it("clears the jurisdiction cache", async () => {
    mockedGet.mockResolvedValue({ data: { id: "a-jurisdiction" } })
    await hooks.fetchJurisdictionByName()
    await hooks.fetchJurisdictionByName()
    expect(mockedGet).toHaveBeenCalledTimes(1)

    hooks.clearCachedApiReads()
    await hooks.fetchJurisdictionByName()

    expect(mockedGet).toHaveBeenCalledTimes(2)
  })

  // These two reads do not depend on the language, so without a cache a rebuild pays for them once
  // per locale rather than once in total.
  it("clears the under construction listings cache", async () => {
    mockedGet.mockResolvedValue({ data: { id: "a-jurisdiction", featureFlags: [] } })
    mockedPost.mockResolvedValue({ data: { items: [], meta: null } })

    await hooks.fetchLimitedUnderConstructionListings()
    await hooks.fetchLimitedUnderConstructionListings()
    expect(mockedPost).toHaveBeenCalledTimes(1)

    hooks.clearCachedApiReads()
    await hooks.fetchLimitedUnderConstructionListings()

    expect(mockedPost).toHaveBeenCalledTimes(2)
  })

  it("does not cache a failed listing read", async () => {
    mockedGet.mockResolvedValue({ data: { id: "a-jurisdiction", featureFlags: [] } })
    mockedPost.mockRejectedValue(new Error("nope"))

    await hooks.fetchLimitedUnderConstructionListings()
    await hooks.fetchLimitedUnderConstructionListings()

    expect(mockedPost).toHaveBeenCalledTimes(2)
  })

  it("clears the multiselect programs cache", async () => {
    mockedGet.mockResolvedValue({ data: [{ id: "a-question" }] })

    await hooks.fetchMultiselectProgramData(undefined, "a-jurisdiction")
    await hooks.fetchMultiselectProgramData(undefined, "a-jurisdiction")
    expect(mockedGet).toHaveBeenCalledTimes(1)

    hooks.clearCachedApiReads()
    await hooks.fetchMultiselectProgramData(undefined, "a-jurisdiction")

    expect(mockedGet).toHaveBeenCalledTimes(2)
  })

  it("does not cache a failed multiselect read", async () => {
    mockedGet.mockRejectedValue(new Error("nope"))

    await hooks.fetchMultiselectProgramData(undefined, "a-jurisdiction")
    await hooks.fetchMultiselectProgramData(undefined, "a-jurisdiction")

    expect(mockedGet).toHaveBeenCalledTimes(2)
  })

  /*
    The revalidation route and the page bundles are separate server entries, each with its own
    instance of the hooks module. The caches sit on globalThis so a clear from one reaches the
    other; a fresh module registry stands in for a separate entry here.
  */
  it("shares one cache across module instances, and clears it across them too", async () => {
    mockedGet.mockResolvedValue({ data: { en: { "a.key": "First" } } })
    await hooks.fetchPublicOverrides("en")
    expect(mockedGet).toHaveBeenCalledTimes(1)

    jest.resetModules()
    const other = require("../../src/lib/hooks") as Hooks

    // A second entry reads through the same cache rather than going back to the api.
    await other.fetchPublicOverrides("en")
    expect(mockedGet).toHaveBeenCalledTimes(1)

    // Clearing from that entry is what the route does, and the first one must see it.
    other.clearCachedApiReads()
    await hooks.fetchPublicOverrides("en")

    expect(mockedGet).toHaveBeenCalledTimes(2)
  })

  it("is safe to call when nothing has been read yet", () => {
    expect(() => hooks.clearCachedApiReads()).not.toThrow()
  })

  // This number decides how long a revalidation that never arrived stays visible, and every other
  // spec sets it explicitly, so the fallback is worth pinning.
  it("serves a cached read for 30 seconds when cacheRevalidate is unset", async () => {
    delete process.env.cacheRevalidate
    mockedGet.mockResolvedValue({ data: { en: { "a.key": "First" } } })
    const readAt = Date.now()
    const clock = jest.spyOn(Date, "now")

    await hooks.fetchPublicOverrides("en")

    clock.mockReturnValue(readAt + 29 * 1000)
    await hooks.fetchPublicOverrides("en")
    expect(mockedGet).toHaveBeenCalledTimes(1)

    clock.mockReturnValue(readAt + 31 * 1000)
    await hooks.fetchPublicOverrides("en")
    expect(mockedGet).toHaveBeenCalledTimes(2)

    clock.mockRestore()
  })
})
