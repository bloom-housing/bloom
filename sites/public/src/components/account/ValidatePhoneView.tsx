import { AuthContext, BloomCard } from "@bloom-housing/shared-helpers"
import { AlertBox, Field, Form, t } from "@bloom-housing/ui-components"
import { Button } from "@bloom-housing/ui-seeds"
import { CardSection } from "@bloom-housing/ui-seeds/src/blocks/Card"
import { useContext, useState } from "react"
import { useForm } from "react-hook-form"
import styles from "./ValidatePhoneView.module.scss"

export const ValidatePhoneView = () => {
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { register, handleSubmit } = useForm()
  const { profile } = useContext(AuthContext)
  const [isAlertVisible, setIsAlertVisible] = useState<boolean>(true)

  const onSubmit = () => {
    console.log("Phone Number Validated")
    return true
  }

  return (
    <BloomCard
      iconSymbol="userCircle"
      iconClass={"card-icon"}
      title={t("account.validatePhone.verifyThatsYou")}
      headingPriority={1}
      headingClass={"seeds-large-heading"}
    >
      <CardSection divider={"inset"}>
        {isAlertVisible && (
          <AlertBox type="notice" onClose={() => setIsAlertVisible(false)}>
            {t("account.validatePhone.alerBoxText", {
              phoneMask: profile.phoneNumber,
            })}
          </AlertBox>
        )}
        <Form id="validate=phone" onSubmit={handleSubmit(onSubmit)}>
          <div className={styles["code-input-wrapper"]}>
            <Field
              label="Your code"
              name="phoneCode"
              labelClassName="text__caps-spaced"
              className={styles["code-input"]}
              validation={{ required: true }}
              register={register}
            />
            <div className={styles["code-input-resend"]}>
              <p className={styles["code-input-resend-text"]}>
                {t("account.validatePhone.codeResendLabel")}
              </p>
              <Button
                variant="text"
                size={"sm"}
                onClick={() => console.log("Resend")}
                className={styles["code-input-resend-button"]}
              >
                {t("account.validatePhone.codeResendButton")}
              </Button>
            </div>
          </div>

          <Button type="submit">{t("t.submit")}</Button>
        </Form>
      </CardSection>
    </BloomCard>
  )
}
