/**
 * Lets any component open the NavBar's login modal without its own copy of it.
 * NavBar (rendered on every page) listens for this event.
 */
export const OPEN_LOGIN_EVENT = "travel-explore:open-login";

export const openLoginModal = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_LOGIN_EVENT));
  }
};
