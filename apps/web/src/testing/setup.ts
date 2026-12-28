import "@testing-library/jest-dom";

// jsdom has `<dialog>`, but it can't open it, close it or animate it.
Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.open = true;
  },
  close(this: HTMLDialogElement) {
    if (!this.open) return;

    this.open = false;
    this.dispatchEvent(new Event("close"));
  },
  getAnimations: () => [],
});

beforeEach(() => {
  sessionStorage.clear();
  // jsdom doesn't scroll, and the router tries to when the page changes.
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});
