import React from "react"
import DisclaimerSeeds from "../components/content-pages/DisclaimerSeeds"
import { sharedGetStaticProps } from "../lib/sharedPageProps"

const Disclaimer = () => <DisclaimerSeeds />

export default Disclaimer

export const getStaticProps = sharedGetStaticProps
