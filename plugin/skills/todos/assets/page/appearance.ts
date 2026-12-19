/** Light or dark: the person's choice, or else what Claude and the system say. */

import { drawChoiceMenu, followChoiceMenu } from "./choice-menu";
import { $, fill, h, part } from "./dom";
import { tellPointed } from "./tooltips";

const KEY = "todos:appearance";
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
const switcher = $<HTMLElement & { value: string }>("appearance");
const menu = $("appearance-menu");
type Choice = { name: string; icon: string; says: string };
const AUTO: Choice = {
  name: "System",
  icon: "acme-desktop-windows-icon",
  says: "Light or dark, like your system",
};
const CHOICES: Record<string, Choice> = {
  auto: AUTO,
  light: { name: "Light", icon: "acme-light-mode-icon", says: "Always light" },
  dark: { name: "Dark", icon: "acme-dark-mode-icon", says: "Always dark" },
};

function applyAppearance() {
  const root = document.documentElement;
  const automatic = root.dataset.theme ?? (systemDark.matches ? "dark" : "light");
  const shown = appearance === "auto" ? automatic : appearance;
  if (root.dataset.acmeAppearance !== shown) {
    root.dataset.acmeAppearance = shown;
  }
  $("theme").setAttribute("appearance", shown);
  switcher.value = appearance;
  const { name, icon } = CHOICES[appearance] ?? AUTO;
  fill(part(menu, ".now"), icon, h(icon));
  drawChoiceMenu(menu, `Appearance: ${name}`, appearance);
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
    if (action === "appearance") {
      chooseAppearance(value);
    }
  });
  tellPointed(
    $("appearance-tip"),
    (path) =>
      CHOICES[
        path
          .find((each) => each.localName === "acme-segmented-control-item")
          ?.getAttribute("value") ?? ""
      ]?.says,
  );
  followChoiceMenu(menu, chooseAppearance);
  systemDark.addEventListener("change", applyAppearance);
  new MutationObserver(applyAppearance).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  applyAppearance();
}
