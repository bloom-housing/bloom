import { RequireLogin } from "@bloom-housing/shared-helpers"
import { ApplicationTimeout } from "../../components/applications/ApplicationTimeout"
import { t } from "@bloom-housing/ui-components"
import { fetchSharedPageProps } from "../../lib/hooks"
import { ValidatePhoneView } from "../../components/account/ValidatePhoneView"
import FormsLayout from "../../layouts/forms"
import { sharedGetServerSideProps } from "../../lib/sharedPageProps"

const ValidatePhone = () => {
  return (
    <RequireLogin signInPath="/sign-in" signInMessage={t("t.loginIsRequired")}>
      <ApplicationTimeout />
      <FormsLayout
        pageTitle={t("account.verifyThatsYou")}
        metaDescription={t("pageDescription.verifyPhone")}
      >
        <ValidatePhoneView />
      </FormsLayout>
    </RequireLogin>
  )
}

export default ValidatePhone

export const getServerSideProps = sharedGetServerSideProps
