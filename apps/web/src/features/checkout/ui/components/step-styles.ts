import type { StepDirection } from "../hooks/use-checkout-steps";

const ANIMATIONS: Record<StepDirection, string> = {
  forward: "animate-step-forward motion-reduce:animate-none",
  back: "animate-step-back motion-reduce:animate-none",
  none: "",
};

/** All the steps have the same height on desktop, so the modal doesn't jump between them. */
export const stepHeight = "min-h-full md:min-h-[min(39.5rem,calc(100dvh-6rem))]";

export function getStepAnimation(direction: StepDirection): string {
  return ANIMATIONS[direction];
}
