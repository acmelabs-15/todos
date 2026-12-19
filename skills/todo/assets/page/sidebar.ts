/** The sidebar with the categories. On a phone it is a drawer behind a button, and the focus comes back to that button. */
import { hushTooltip } from "./choice-menu";
import { isPhone } from "./dom";

const $ = (id: string) => document.getElementById(id)!;
const sidebar = () => $("sidebar") as HTMLElement & { mobileOpen: boolean };

/** The drawer is closing, and the focus is on its way back to the button that opened it. */
let returning = false;

export function closeSidebar() {
  if (!sidebar().mobileOpen) return;
  returning = true;
  sidebar().mobileOpen = false;
}

export function followSidebar() {
  $("menu").addEventListener("click", () => {
    hushTooltip($("menu-close"));
    sidebar().mobileOpen = true;
  });
  $("menu-close").addEventListener("click", closeSidebar);
  sidebar().addEventListener("acme-open-change", () => void (returning = !sidebar().mobileOpen));
  $("menu").addEventListener("focusin", () => {
    if (returning) hushTooltip($("menu"));
    returning = false;
  });
  // A drawer that was not opened with the focus on the button gives it to one of its own that nobody sees.
  sidebar().addEventListener("focusin", () => {
    if (!isPhone() || sidebar().mobileOpen) return;
    returning = true;
    $("menu").focus();
  });
}
