import type { ReactNode, Ref } from "react";
import type { Purchase } from "../../domain/purchase";
import type { StepDirection } from "../hooks/use-checkout-steps";
import { getStepAnimation, stepHeight } from "./step-styles";
import { PurchasePanel } from "./purchase-panel";

interface FormStepLayoutProps {
  /** Which step it is, like `Step 1 of 2`. */
  label: string;
  title: string;
  titleRef: Ref<HTMLHeadingElement>;
  direction: StepDirection;
  purchase: Purchase;
  children: ReactNode;
}

/** The form on one side, and what the user is buying on the other. Only the form moves. */
export function FormStepLayout({
  label,
  title,
  titleRef,
  direction,
  purchase,
  children,
}: FormStepLayoutProps) {
  return (
    <div className={`grid ${stepHeight} md:grid-cols-[minmax(0,1fr)_18rem]`}>
      <div key={title} className={`flex flex-col gap-5 p-5 md:p-8 ${getStepAnimation(direction)}`}>
        <header className="flex flex-col gap-1">
          <p className="text-sm text-muted">{label}</p>
          <h2 ref={titleRef} className="text-title outline-none">
            {title}
          </h2>
        </header>

        {children}
      </div>

      <PurchasePanel purchase={purchase} />
    </div>
  );
}
