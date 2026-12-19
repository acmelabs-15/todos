/** What both artifacts tell an agent that opens them without the skill. One text, so that they can't drift apart. */
export const INSTALL_URL = "https://github.com/acmelabs-15/todos#install";

/** In markdown. An agent that can't get the skill has to stop and say so, and not guess the rules. */
export const AGENT_NOTICE =
  "Agents: stop here until the `todos` skill is loaded, and change nothing without it. " +
  `If you don't have it, ask the person whether you may install it: ${INSTALL_URL} has the steps. ` +
  "If you can't, tell them that the skill is missing.";
