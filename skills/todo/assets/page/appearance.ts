/** Light or dark: the person's choice, or else what Claude and the system say. */
import { fill, h } from "./dom";
import { drawChoiceMenu, followChoiceMenu, tellPointed } from "./choice-menu";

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
const CHOICES: Record<string, { name: string; icon: string; says: string }> = {
  auto: { name: "System", icon: "acme-desktop-windows-icon", says: "Light or dark, like your system" },
  light: { name: "Light", icon: "acme-light-mode-icon", says: "Always light" },
  dark: { name: "Dark", icon: "acme-dark-mode-icon", says: "Always dark" },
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
  drawChoiceMenu(menu, appearance, `Appearance: ${name}`);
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
  tellPointed(switcher.parentElement!, (path) => CHOICES[path.find((each) => each.localName === "acme-segmented-control-item")?.getAttribute("value") ?? ""]?.says);
  followChoiceMenu(menu, chooseAppearance);
  systemDark.addEventListener("change", applyAppearance);
  new MutationObserver(applyAppearance).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  applyAppearance();
}
