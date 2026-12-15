import { useContext, useEffect, useMemo, useState } from "react"
import Head from "next/head"
import { useRouter } from "next/router"
import { AuthContext, MessageContext } from "@bloom-housing/shared-helpers"
import {
  Jurisdiction,
  JurisdictionUpdate,
} from "@bloom-housing/shared-helpers/src/types/backend-swagger"
import { TabView } from "@bloom-housing/shared-helpers/src/views/components/TabView"
import PencilSquareIcon from "@heroicons/react/24/solid/PencilSquareIcon"
import { MinimalTable, t } from "@bloom-housing/ui-components"
import { Card, Heading, Icon } from "@bloom-housing/ui-seeds"
import Layout from "../../layouts"
import { NavigationHeader } from "../../components/shared/NavigationHeader"
import { AdminIndexEnum, useAdminTabs } from "../../components/admin/AdminViewHelpers"
import {
  JurisdictionConfigurationDrawer,
  JurisdictionConfigurationUpdate,
} from "../../components/admin/JurisdictionConfigurationDrawer"

const Configuration = () => {
  const router = useRouter()
  const { jurisdictionsService } = useContext(AuthContext)
  const { addToast } = useContext(MessageContext)
  const { authorized, hideTabs, tabs } = useAdminTabs(AdminIndexEnum.configuration)
  const [isLoading, setIsLoading] = useState(true)
  const [jurisdictions, setJurisdictions] = useState<Jurisdiction[]>([])
  const [selectedJurisdictionId, setSelectedJurisdictionId] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      const retrievedJurisdictions = await jurisdictionsService.list()
      setJurisdictions(retrievedJurisdictions)
      setIsLoading(false)
    }
    if (isLoading && authorized) {
      void fetchData()
    }
  }, [jurisdictionsService, isLoading, authorized])

  const tableData = useMemo(() => {
    return jurisdictions?.map((juris) => {
      return {
        jurisdiction: {
          content: juris.name,
        },
        actions: {
          content: (
            <div className={"flex justify-end gap-5"}>
              <button
                className="text-primary"
                onClick={() => setSelectedJurisdictionId(juris.id)}
                aria-label={`${t("t.edit")} ${juris.name}`}
              >
                <Icon size="md">
                  <PencilSquareIcon />
                </Icon>
              </button>
            </div>
          ),
        },
      }
    })
  }, [jurisdictions])

  const onSave = async (data: JurisdictionConfigurationUpdate) => {
    setIsSaving(true)
    try {
      // The update validates every required jurisdiction field, so the drawer sends them all.
      // Cast because null (which clears a json configuration) isn't in the generated type.
      await jurisdictionsService.update({ body: data as JurisdictionUpdate })
      addToast(t("admin.configuration.saved"), { variant: "success" })
      setSelectedJurisdictionId("")
      setIsLoading(true)
    } catch (e) {
      console.error(e)
      addToast(t("errors.alert.badRequest"), { variant: "alert" })
    } finally {
      setIsSaving(false)
    }
  }

  if (!authorized) {
    void router.push("/unauthorized")
    return null
  }

  return (
    <>
      <Layout>
        <Head>
          <title>
            {`${t("nav.admin")} - ${t("admin.configuration.title")} - ${t(
              "nav.siteTitlePartners"
            )}`}
          </title>
        </Head>
        <NavigationHeader className="relative" title={t("nav.admin")} />
        <TabView hideTabs={hideTabs} tabs={tabs}>
          <section>
            <article className="flex-row flex-wrap relative max-w-screen-xl mx-auto py-8 px-4">
              <Card.Header className={"seeds-m-be-header"}>
                <Heading size="2xl" priority={2}>
                  {t("admin.configuration.title")}
                </Heading>
                <p>{t("admin.configuration.description")}</p>
              </Card.Header>
              <Card.Section>
                <MinimalTable
                  headers={{ jurisdiction: "t.jurisdiction", actions: "" }}
                  data={tableData}
                  cellClassName={"px-5 py-3"}
                  flushRight={true}
                />
              </Card.Section>
            </article>
          </section>
        </TabView>
      </Layout>

      <JurisdictionConfigurationDrawer
        jurisdiction={jurisdictions.find((juris) => juris.id === selectedJurisdictionId) || null}
        isLoading={isSaving}
        onClose={() => setSelectedJurisdictionId("")}
        onSave={(data) => void onSave(data)}
      />
    </>
  )
}

export default Configuration
