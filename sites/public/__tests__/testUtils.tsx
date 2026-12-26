import React, { FC, ReactElement } from "react"
import { render, RenderOptions } from "@testing-library/react"
import {
  AuthProvider,
  ConfigProvider,
  blankApplication,
  MessageContext,
  MessageProvider,
} from "@bloom-housing/shared-helpers"
import { Listing } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { Toast } from "@bloom-housing/ui-seeds"
import {
  AppSubmissionContext,
  retrieveApplicationConfig,
} from "../src/lib/applications/AppSubmissionContext"
import ApplicationConductor from "../src/lib/applications/ApplicationConductor"

// Declared at module scope so rerender() keeps the same component type and doesn't remount the tree.
const ToastProvider = (props: { children: React.ReactNode }) => {
  const { toastMessagesRef } = React.useContext(MessageContext)
  return (
    <MessageProvider>
      {toastMessagesRef.current?.map((toastMessage) => (
        <Toast {...toastMessage.props} testId="toast-alert" key={toastMessage.timestamp}>
          {toastMessage.message}
        </Toast>
      ))}
      {props.children}
    </MessageProvider>
  )
}

const AllTheProviders: FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appSubmission] = React.useState(() => {
    const conductor = new ApplicationConductor({}, {})
    conductor.config = retrieveApplicationConfig(conductor.listing, [])
    return {
      conductor: conductor,
      application: JSON.parse(JSON.stringify(blankApplication)),
      listing: {} as Listing,
      syncApplication: () => {
        return
      },
      syncListing: () => {
        return
      },
    }
  })

  return (
    <AppSubmissionContext.Provider value={appSubmission}>
      <ConfigProvider apiUrl={"http://localhost:3100"}>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </ConfigProvider>
    </AppSubmissionContext.Provider>
  )
}

const customRender = (ui: ReactElement, options?: Omit<RenderOptions, "wrapper">) =>
  render(ui, { wrapper: AllTheProviders, ...options })

// re-export everything
// eslint-disable-next-line import/export
export * from "@testing-library/react"

// override render method
// eslint-disable-next-line import/export
export { customRender as render }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mockNextRouter = (query?: any) => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const router = require("next/router")
  const useRouter = jest.spyOn(router, "useRouter")
  const pushMock = jest.fn().mockResolvedValue(true)
  const backMock = jest.fn()
  const replaceMock = jest.fn()
  const prefetchMock = jest.fn().mockResolvedValue(undefined)
  useRouter.mockImplementation(() => ({
    pathname: "/",
    query: query ?? "",
    push: pushMock,
    back: backMock,
    replace: replaceMock,
    prefetch: prefetchMock,
  }))
  if (router.default) {
    router.default.push = pushMock
    router.default.replace = replaceMock
    router.default.prefetch = prefetchMock
  }

  return { useRouter, pushMock, backMock, replaceMock, prefetchMock }
}
