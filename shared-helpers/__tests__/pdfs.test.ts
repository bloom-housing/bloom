import { cleanup } from "@testing-library/react"
import { cloudinaryPdfFromId } from "../src/utilities/pdfs"

afterEach(cleanup)

describe("pdfs helpers", () => {
  const oldEnv = process.env

  beforeEach(() => {
    process.env = { ...oldEnv }
  })

  afterAll(() => {
    process.env = oldEnv
  })
  it("should format cloudinary url", () => {
    expect(cloudinaryPdfFromId("1234", "exygy")).toBe(
      `https://res.cloudinary.com/exygy/image/upload/1234.pdf`
    )
  })

  it("should return original id when cloudinary env is not set", () => {
    delete process.env.CLOUDINARY_CLOUD_NAME
    delete process.env.cloudinaryCloudName

    expect(cloudinaryPdfFromId("https://aws.example.com/file.pdf")).toBe(
      "https://aws.example.com/file.pdf"
    )
  })
})
