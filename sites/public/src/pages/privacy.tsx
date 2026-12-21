import React from "react"
import PrivacySeeds from "../components/content-pages/PrivacySeeds"
import { sharedGetStaticProps } from "../lib/sharedPageProps"

const Privacy = () => <PrivacySeeds />

export default Privacy

export const getStaticProps = sharedGetStaticProps
