import { useEffect, useRef } from "react";

type BackHandler = () => void;

const stack: { id: number; handler: BackHandler }[] = [];
let nextId = 1;

/**
 * Registers a LIFO back-button handler while a modal/bottom sheet is open.
 * Pressing Android Back closes the topmost overlay before navigating screens.
 */
export function useModalBackHandler(open: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = nextId++;
    stack.push({ id, handler: () => onCloseRef.current() });
    return () => {
      const idx = stack.findIndex((entry) => entry.id === id);
      if (idx !== -1) {
        stack.splice(idx, 1);
      }
    };
  }, [open]);
}

/** Invokes the topmost open modal close handler; returns true if handled. */
export function consumeModalBack(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top.handler();
  return true;
}

/** Clears all registered handlers (test helper). */
export function resetModalBackStack(): void {
  stack.length = 0;
}
