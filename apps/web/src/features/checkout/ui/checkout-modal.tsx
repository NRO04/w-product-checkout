import { type ComponentType, useEffect, useRef, useState } from "react";
import { useAppSelector } from "#/app/hooks";
import { formatCop } from "#/shared/lib/money";
import { Modal } from "#/shared/ui/modal";
import { CHECKOUT_STEPS, type CheckoutStep, getReachableStep } from "../domain/checkout-step";
import { getDeliveryErrors } from "../domain/delivery";
import type { Purchase } from "../domain/purchase";
import { CardStep } from "./card-step";
import { DeliveryStep } from "./delivery-step";
import { OrderTotals } from "./order-totals";
import { SummaryStep } from "./summary-step";

export interface CheckoutStepProps {
  onNext: () => void;
  onBack: () => void;
}

type Direction = "forward" | "back" | "none";

const STEP_ANIMATIONS: Record<Direction, string> = {
  forward: "animate-step-forward motion-reduce:animate-none",
  back: "animate-step-back motion-reduce:animate-none",
  none: "",
};

/** All the steps have the same height on desktop, so the modal doesn't jump between them. */
const stepHeight = "min-h-full md:min-h-[min(39.5rem,calc(100dvh-6rem))]";

type FormStep = Exclude<CheckoutStep, "summary">;

const FORM_STEPS: Record<
  FormStep,
  { label: string; title: string; Content: ComponentType<CheckoutStepProps> }
> = {
  card: { label: "Step 1 of 2", title: "Card details", Content: CardStep },
  delivery: { label: "Step 2 of 2", title: "Delivery", Content: DeliveryStep },
};

interface CheckoutModalProps {
  /** The modal is closed when there isn't one. */
  step: CheckoutStep | undefined;
  purchase: Purchase;
  onStepChange: (step: CheckoutStep | undefined) => void;
}

export function CheckoutModal({ step, purchase, onStepChange }: CheckoutModalProps) {
  const { card, delivery } = useAppSelector((state) => state.checkout);
  const reachableStep =
    step &&
    getReachableStep(step, {
      hasCard: card !== undefined,
      hasDelivery: Object.keys(getDeliveryErrors(delivery)).length === 0,
    });

  // The last step stays while the modal closes, so its content doesn't disappear before.
  const [shown, setShown] = useState<Shown>({
    step: reachableStep ?? "card",
    isOpen: reachableStep !== undefined,
    direction: "none",
  });
  const nextShown = getNextShown(shown, reachableStep);

  if (nextShown.step !== shown.step || nextShown.isOpen !== shown.isOpen) setShown(nextShown);

  const { step: shownStep, direction } = shown;
  const animation = STEP_ANIMATIONS[direction];

  const titleRef = useRef<HTMLHeadingElement>(null);
  const announcedStep = useRef(shownStep);

  // The button that had the focus is gone, so the user starts from the title of the new step.
  useEffect(() => {
    if (announcedStep.current === shownStep) return;

    announcedStep.current = shownStep;
    if (!titleRef.current) return;

    // Only now, or the title would take the focus from the first field when the modal opens.
    titleRef.current.tabIndex = -1;
    titleRef.current.focus();
  }, [shownStep]);

  const move = (positions: number) => {
    const target: CheckoutStep | undefined =
      CHECKOUT_STEPS[CHECKOUT_STEPS.indexOf(shownStep) + positions];
    if (target) onStepChange(target);
  };

  const close = () => onStepChange(undefined);

  if (shownStep === "summary" && card) {
    return (
      <Modal isOpen={step !== undefined} title="Review and pay" onClose={close}>
        <SummaryStep
          className={`${stepHeight} ${animation}`}
          purchase={purchase}
          card={card}
          delivery={delivery}
          titleRef={titleRef}
          onBack={() => move(-1)}
        />
      </Modal>
    );
  }

  const { label, title, Content } = FORM_STEPS[shownStep === "summary" ? "card" : shownStep];

  return (
    <Modal isOpen={step !== undefined} title={title} onClose={close}>
      <div className={`grid ${stepHeight} md:grid-cols-[minmax(0,1fr)_18rem]`}>
        <div key={shownStep} className={`flex flex-col gap-5 p-5 md:p-8 ${animation}`}>
          <header className="flex flex-col gap-1">
            <p className="text-sm text-muted">{label}</p>
            <h2 ref={titleRef} className="text-title outline-none">
              {title}
            </h2>
          </header>

          <Content onNext={() => move(1)} onBack={() => move(-1)} />
        </div>

        <aside className="hidden flex-col gap-5 bg-surface p-7 md:flex">
          <img
            src={purchase.imageUrl}
            alt=""
            width={800}
            height={800}
            className="h-48 w-full object-cover"
          />
          <div>
            <p className="font-semibold">{purchase.productName}</p>
            <p className="text-body">
              {purchase.quantity} × {formatCop(purchase.unitPriceInCents)}
            </p>
          </div>
          <div className="mt-auto border-t border-line pt-5">
            <OrderTotals productId={purchase.productId} quantity={purchase.quantity} />
          </div>
        </aside>
      </div>
    </Modal>
  );
}

interface Shown {
  step: CheckoutStep;
  isOpen: boolean;
  direction: Direction;
}

/** The modal has its own animation, so a step only has one when it replaces another. */
function getNextShown(shown: Shown, step: CheckoutStep | undefined): Shown {
  if (!step) return { ...shown, isOpen: false };
  if (!shown.isOpen) return { step, isOpen: true, direction: "none" };

  const isForward = CHECKOUT_STEPS.indexOf(step) > CHECKOUT_STEPS.indexOf(shown.step);

  return { step, isOpen: true, direction: isForward ? "forward" : "back" };
}
