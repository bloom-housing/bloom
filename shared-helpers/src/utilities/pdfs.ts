import { Asset } from "../types/backend-swagger"

export const CLOUDINARY_PDF_LABEL = "cloudinaryPDF"
export const S3_PDF_LABEL = "pdf"

export const cloudinaryPdfFromId = (publicId: string) => {
  const cloudinaryCloudName: string | undefined =
    process.env.cloudinaryCloudName || process.env.CLOUDINARY_CLOUD_NAME
  if (!cloudinaryCloudName) {
    return publicId
  }
  return `https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/${publicId}.pdf`
}

export const getUrlForPdf = (pdf: Asset) => {
  if (!pdf) return null

  if (pdf.label == CLOUDINARY_PDF_LABEL) {
    return cloudinaryPdfFromId(pdf.fileId)
  } else {
    return encodeURI(pdf.fileId)
  }
}
