/** The button that was pressed last, by pointer or keyboard. */
let pressed: HTMLElement | null = null;
if (typeof document !== "undefined") {
  document.addEventListener("click", ({ target }) => (pressed = target instanceof Element ? target.closest("button") : null), true);
}

/**
 * Opens a dialog from a button. Closing it returns the keyboard to whatever had focus before, but Safari does not
 * focus a button that is clicked, so this does it first.
 */
export function openDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  if (pressed?.isConnected) pressed.focus({ preventScroll: true });
  dialog.showModal();
}
