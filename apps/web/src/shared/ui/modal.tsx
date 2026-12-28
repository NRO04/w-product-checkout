import { type ReactNode, useEffect, useRef, useState } from "react";

interface ModalProps {
  isOpen: boolean;
  /** What a screen reader says when it opens. The content shows its own title. */
  title: string;
  dismissible?: boolean;
  onClose: () => void;
  children: ReactNode;
}

const panelClasses =
  "fixed inset-0 mt-14 h-auto max-h-none w-full max-w-none overflow-x-hidden overflow-y-auto rounded-t-2xl bg-white text-ink md:m-auto md:h-fit md:max-h-[calc(100dvh-6rem)] md:max-w-230 md:rounded-2xl";

/** Slides up on mobile and grows on desktop. */
const transitionClasses =
  "translate-y-4 opacity-0 transition transition-discrete duration-200 ease-in open:translate-y-0 open:opacity-100 open:duration-300 open:ease-out motion-reduce:transition-none starting:open:translate-y-4 starting:open:opacity-0 md:translate-y-0 md:scale-95 md:open:scale-100 md:starting:open:translate-y-0 md:starting:open:scale-95";

const backdropClasses =
  "backdrop:bg-ink/60 backdrop:opacity-0 backdrop:transition backdrop:transition-discrete backdrop:duration-200 open:backdrop:opacity-100 open:backdrop:duration-300 motion-reduce:backdrop:transition-none starting:open:backdrop:opacity-0";

export function Modal({ children, isOpen, title, onClose, dismissible = true }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [hasContent, setHasContent] = useState(isOpen);

  if (isOpen && !hasContent) setHasContent(true);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      dialog.showModal();
      return;
    }

    dialog.close();

    // The content stays until the transition ends, or the user would see an empty box.
    let isStillClosed = true;
    const transitions = dialog.getAnimations().map(({ finished }) => finished);
    void Promise.allSettled(transitions).then(() => {
      if (isStillClosed) setHasContent(false);
    });

    return () => {
      isStillClosed = false;
    };
  }, [isOpen]);

  return (
    <dialog
      className={`${panelClasses} ${transitionClasses} ${backdropClasses}`}
      ref={dialogRef}
      aria-label={title}
      // Esc closes the dialog without asking React, so the parent must know.
      onClose={() => {
        if (isOpen) onClose();
      }}
      onCancel={(event) => {
        if (dismissible) return;
        event.preventDefault();
      }}
    >
      {hasContent && children}
      {dismissible && (
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center rounded-full bg-white"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="size-5"
          >
            <path d="M4 4l12 12M16 4L4 16" />
          </svg>
        </button>
      )}
    </dialog>
  );
}
