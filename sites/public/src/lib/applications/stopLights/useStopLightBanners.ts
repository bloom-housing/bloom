import { useState } from "react"
import { Application, Listing } from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { ApplicationStepName, ApplicationStepPendingSave } from "../stepSaveTypes"
import { StopLightRule, stopLightRules } from "./stopLightRules"

export interface StopLightBanners {
  onFieldBlur: () => void
  banner: StopLightRule | null
}

export const useStopLightBanners = <S extends ApplicationStepName>(
  stepName: S,
  application: Application,
  listing: Listing,
  enabledRuleKeys: string[],
  getPendingSave: () => ApplicationStepPendingSave<S>
): StopLightBanners => {
  const rule = stopLightRules.find(
    (rule) => rule.step === stepName && enabledRuleKeys.includes(rule.key)
  )

  const [banner, setBanner] = useState<StopLightRule | null>(null)

  const onFieldBlur = () => {
    if (!rule) return
    const draftApplication = { ...application, ...getPendingSave() } as Application
    setBanner(rule.evaluate(draftApplication, listing) ? rule : null)
  }

  return { onFieldBlur, banner }
}
