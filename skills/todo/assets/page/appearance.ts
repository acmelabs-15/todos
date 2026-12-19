/** Light or dark: the person's choice, or else what Claude and the system say. */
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
/** One in the header, and one in the drawer that a phone shows. */
const themeSwitchers = document.querySelectorAll<HTMLElement & { value: string }>(".theme");

function applyAppearance() {
  const root = document.documentElement;
  const automatic = root.dataset.theme ?? (systemDark.matches ? "dark" : "light");
  const shown = appearance === "auto" ? automatic : appearance;
  if (root.dataset.acmeAppearance !== shown) root.dataset.acmeAppearance = shown;
  document.getElementById("theme")!.setAttribute("appearance", shown);
  for (const switcher of themeSwitchers) switcher.value = appearance;
}
function chooseAppearance(event: Event) {
  const { action, value } = (event as CustomEvent<{ action: string; value: string }>).detail;
  if (action !== "appearance") return;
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
  for (const switcher of themeSwitchers) switcher.addEventListener("acme-request", chooseAppearance);
  systemDark.addEventListener("change", applyAppearance);
  new MutationObserver(applyAppearance).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  applyAppearance();
}
