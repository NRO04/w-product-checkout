import { useState } from "react";
import { useAppSelector } from "#/app/hooks";
import { CHECKOUT_STEPS, type CheckoutStep, getReachableStep } from "../../domain/checkout-step";
import { isDeliveryComplete } from "../../domain/delivery";

/** Where the user is going, so the step comes from that side. */
export type StepDirection = "forward" | "back" | "none";

interface ShownStep {
  step: CheckoutStep;
  isOpen: boolean;
  direction: StepDirection;
}

interface CheckoutStepsOptions {
  /** The one in the URL. The checkout is closed when there isn't one. */
  step: CheckoutStep | undefined;
  onStepChange: (step: CheckoutStep | undefined) => void;
}

/**
 * Decides which step the user sees, and how to move between them.
 *
 * @author Nicolas Rengifo
 */
export function useCheckoutSteps({ step, onStepChange }: CheckoutStepsOptions) {
  const hasCard = useAppSelector(({ checkout }) => checkout.card !== undefined);
  const hasDelivery = useAppSelector(({ checkout }) => isDeliveryComplete(checkout.delivery));
  const reachableStep = step && getReachableStep(step, { hasCard, hasDelivery });

  const [shown, setShown] = useState<ShownStep>({
    step: reachableStep ?? "card",
    isOpen: reachableStep !== undefined,
    direction: "none",
  });
  const next = getNextShown(shown, reachableStep);

  if (next.step !== shown.step || next.isOpen !== shown.isOpen) setShown(next);

  const move = (positions: number) => {
    const target: CheckoutStep | undefined =
      CHECKOUT_STEPS[CHECKOUT_STEPS.indexOf(shown.step) + positions];
    if (target) onStepChange(target);
  };

  return {
    ...shown,
    goNext: () => move(1),
    goBack: () => move(-1),
    close: () => onStepChange(undefined),
  };
}

function getNextShown(shown: ShownStep, step: CheckoutStep | undefined): ShownStep {
  // The last step stays while the modal closes, so its content doesn't disappear before.
  if (!step) return { ...shown, isOpen: false };
  // The modal has its own animation, so a step only has one when it replaces another.
  if (!shown.isOpen) return { step, isOpen: true, direction: "none" };

  const isForward = CHECKOUT_STEPS.indexOf(step) > CHECKOUT_STEPS.indexOf(shown.step);

  return { step, isOpen: true, direction: isForward ? "forward" : "back" };
}
