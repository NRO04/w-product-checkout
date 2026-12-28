import type { ComponentType } from "react";
import { useAppSelector } from "#/app/hooks";
import { Modal } from "#/shared/ui/modal";
import type { CheckoutStep } from "../domain/checkout-step";
import type { Purchase } from "../domain/purchase";
import { FormStepLayout } from "./components/form-step-layout";
import { useCheckoutSteps } from "./hooks/use-checkout-steps";
import { useStepTitleFocus } from "./hooks/use-step-title-focus";
import { CardStep } from "./steps/card-step";
import type { CheckoutStepProps } from "./steps/checkout-step-props";
import { DeliveryStep } from "./steps/delivery-step";
import { SummaryStep } from "./steps/summary-step";

interface FormStep {
  label: string;
  title: string;
  Content: ComponentType<CheckoutStepProps>;
}

const FORM_STEPS: Record<Exclude<CheckoutStep, "summary">, FormStep> = {
  card: { label: "Step 1 of 2", title: "Card details", Content: CardStep },
  delivery: { label: "Step 2 of 2", title: "Delivery", Content: DeliveryStep },
};

interface CheckoutModalProps {
  /** The modal is closed when there isn't one. */
  step: CheckoutStep | undefined;
  purchase: Purchase;
  onStepChange: (step: CheckoutStep | undefined) => void;
  onPaid: (transactionId: string) => Promise<void>;
}

export function CheckoutModal({ purchase, onPaid, ...options }: CheckoutModalProps) {
  const { card, delivery } = useAppSelector((state) => state.checkout);
  const { step, isOpen, direction, goNext, goBack, close } = useCheckoutSteps(options);
  const titleRef = useStepTitleFocus(step);

  if (step === "summary" && card) {
    return (
      <Modal isOpen={isOpen} title="Review and pay" onClose={close}>
        <SummaryStep
          purchase={purchase}
          card={card}
          delivery={delivery}
          titleRef={titleRef}
          direction={direction}
          onBack={goBack}
          onPaid={onPaid}
        />
      </Modal>
    );
  }

  const { label, title, Content } = FORM_STEPS[step === "summary" ? "card" : step];

  return (
    <Modal isOpen={isOpen} title={title} onClose={close}>
      <FormStepLayout
        label={label}
        title={title}
        titleRef={titleRef}
        direction={direction}
        purchase={purchase}
      >
        <Content onNext={goNext} onBack={goBack} />
      </FormStepLayout>
    </Modal>
  );
}
