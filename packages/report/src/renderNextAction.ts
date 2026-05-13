import type { NextAction } from "../../core/src/index.js";

export function renderNextAction(action: NextAction): string {
  return `${JSON.stringify(action, null, 2)}\n`;
}
