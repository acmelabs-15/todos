/** Light or dark: the person's choice, or else what Claude and the system say. */
import { fill, h } from "./dom";
import { hideTooltipWhileOpen } from "./filters";

const KEY = "todo:appearance";
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const readAppearance = () => {
  try {
    return localStorage.getItem(KEY) ?? "auto";
  } catch {
    return "auto";
  }
};
let appearance = readAppearance();
/** The header has a switcher, and a menu in its place on a phone. */
const switcher = document.getElementById("appearance") as HTMLElement & { value: string };
const menu = document.getElementById("appearance-menu")!;
const CHOICES: Record<string, { name: string; icon: string }> = {
  auto: { name: "System", icon: "acme-desktop-windows-icon" },
  light: { name: "Light", icon: "acme-light-mode-icon" },
  dark: { name: "Dark", icon: "acme-dark-mode-icon" },
};

function applyAppearance() {
  const root = document.documentElement;
  const automatic = root.dataset.theme ?? (systemDark.matches ? "dark" : "light");
  const shown = appearance === "auto" ? automatic : appearance;
  if (root.dataset.acmeAppearance !== shown) root.dataset.acmeAppearance = shown;
  document.getElementById("theme")!.setAttribute("appearance", shown);
  switcher.value = appearance;
  const { name, icon } = CHOICES[appearance] ?? CHOICES.auto!;
  fill(menu.querySelector(".now")!, icon, h(icon));
  menu.querySelector("acme-menu-trigger")!.setAttribute("aria-label", `Appearance: ${name}`);
  for (const item of menu.querySelectorAll("acme-menu-item")) (item as HTMLElement & { checked: boolean }).checked = item.getAttribute("value") === appearance;
}
function chooseAppearance(value: string) {
  appearance = value;
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // The choice lasts for this visit only.
  }
  applyAppearance();
}

/** Follows the choice from now on. */
export function followAppearance() {
  switcher.addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value: string }>).detail;
    if (action === "appearance") chooseAppearance(value);
  });
  // The event of a choice does not travel up, so it is caught on its way down.
  menu.addEventListener("acme-change", (event) => chooseAppearance((event as CustomEvent<{ value: string }>).detail.value), { capture: true });
  hideTooltipWhileOpen(menu);
  systemDark.addEventListener("change", applyAppearance);
  new MutationObserver(applyAppearance).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  applyAppearance();
}
