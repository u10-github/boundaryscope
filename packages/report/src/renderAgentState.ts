import type { AgentState } from "../../core/src/index.js";

export function renderAgentState(state: AgentState): string {
  return `${JSON.stringify(state, null, 2)}\n`;
}
