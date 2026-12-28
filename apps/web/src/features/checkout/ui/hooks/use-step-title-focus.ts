import { useEffect, useRef } from "react";
import type { CheckoutStep } from "../../domain/checkout-step";

/**
 * Moves the focus to the title when the step changes, because the button that had it is gone.
 *
 * @returns The ref of the title.
 * @author Nicolas Rengifo
 */
export function useStepTitleFocus(step: CheckoutStep) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const announcedStep = useRef(step);

  useEffect(() => {
    if (announcedStep.current === step) return;

    announcedStep.current = step;
    if (!titleRef.current) return;

    // Only now, or the title would take the focus from the first field when the modal opens.
    titleRef.current.tabIndex = -1;
    titleRef.current.focus();
  }, [step]);

  return titleRef;
}
