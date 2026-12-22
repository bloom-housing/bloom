import React from "react"
import { cleanup, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import AdminListingApprovalDialog from "../../../../src/components/listings/PaperListingForm/dialogs/AdminListingApprovalDialog"
import { mockNextRouter, render } from "../../../testUtils"

dayjs.extend(utc)

afterEach(cleanup)

describe("AdminListingApprovalDialog", () => {
  beforeAll(() => {
    mockNextRouter()
  })

  beforeEach(() => {
    jest.useFakeTimers("modern")
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it("renders no-scheduled-date body copy when scheduledPublishAt is null", () => {
    render(
      <AdminListingApprovalDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        scheduledPublishAt={null}
      />
    )

    expect(screen.getByRole("heading", { name: "Approve listing" })).toBeInTheDocument()
    expect(
      screen.getByText(
        "This listing has no scheduled publish date entered. Approving it will publish it immediately. To delay publication, set a publish date before approving."
      )
    ).toBeInTheDocument()
  })

  it("renders future-scheduled body copy when publish window has not ended", () => {
    jest.setSystemTime(new Date("2026-06-14T23:30:00"))
    render(
      <AdminListingApprovalDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        scheduledPublishAt={"2026-06-15T00:00:00.000Z"}
      />
    )

    expect(
      screen.getByText(
        "This listing is scheduled to publish automatically on 06/15/2026 between 12:00 AM and 2:00 AM. Approving now will not publish it immediately."
      )
    ).toBeInTheDocument()
  })

  it("renders past-scheduled body copy when publish window has ended", () => {
    jest.setSystemTime(new Date("2026-06-15T00:00:01"))

    render(
      <AdminListingApprovalDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        scheduledPublishAt={"2026-06-15T00:00:00.000Z"}
      />
    )

    expect(
      screen.getByText(
        "The scheduled publish date entered on the listing has passed. Approving this listing will publish it immediately. To delay publication, update the scheduled publish date before approving."
      )
    ).toBeInTheDocument()
  })

  it("renders land use copy when publishesToClosed is true", () => {
    render(
      <AdminListingApprovalDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        scheduledPublishAt={null}
        publishesToClosed={true}
      />
    )

    expect(
      screen.getByText(
        "This is a land use listing without a scheduled publish date. Without an entered scheduled publish date, land use listings are published straight to Closed status. No notifications will be sent to applicants or partners. To publish as Open status, first add a scheduled publish date."
      )
    ).toBeInTheDocument()
  })

  it("keeps the past-date copy when publishesToClosed is true and a past date is entered", () => {
    jest.setSystemTime(new Date("2026-06-15T00:00:01"))

    render(
      <AdminListingApprovalDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        scheduledPublishAt={"2026-06-15T00:00:00.000Z"}
        publishesToClosed={true}
      />
    )

    expect(
      screen.getByText(
        "The scheduled publish date entered on the listing has passed. Approving this listing will publish it immediately. To delay publication, update the scheduled publish date before approving."
      )
    ).toBeInTheDocument()
  })
})

describe("AdminListingApprovalDialog send promotional email checkbox", () => {
  beforeAll(() => {
    mockNextRouter()
  })

  it("hides the checkbox when enableListingOpportunity is off and confirms with undefined", async () => {
    const onConfirm = jest.fn()
    render(<AdminListingApprovalDialog isOpen={true} onClose={jest.fn()} onConfirm={onConfirm} />)
    expect(screen.queryByLabelText("Send promotional email?")).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Approve" }))
    expect(onConfirm).toHaveBeenCalledWith(undefined)
  })

  it("confirms with true by default and false when unchecked", async () => {
    const onConfirm = jest.fn()
    render(
      <AdminListingApprovalDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={onConfirm}
        enableListingOpportunity={true}
      />
    )
    const checkbox = screen.getByLabelText("Send promotional email?")
    expect(checkbox).toBeChecked()
    await userEvent.click(screen.getByRole("button", { name: "Approve" }))
    expect(onConfirm).toHaveBeenLastCalledWith(true)
    await userEvent.click(checkbox)
    await userEvent.click(screen.getByRole("button", { name: "Approve" }))
    expect(onConfirm).toHaveBeenLastCalledWith(false)
  })

  it("shows the plain publish copy when autopublish is off", () => {
    render(
      <AdminListingApprovalDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        enableAutopublish={false}
        enableListingOpportunity={true}
      />
    )
    expect(
      screen.getByText("Publishing will push the listing live on the public site.")
    ).toBeInTheDocument()
  })
})
