import "@testing-library/jest-dom";

beforeEach(() => {
  // jsdom doesn't scroll, and the router tries to when the page changes.
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});
