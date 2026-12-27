// The system the app runs on, for the words that name its file manager.
export type Platform = "windows" | "mac" | "other";

export function platformOf(agent: string = navigator.userAgent): Platform {
  if (agent.includes("Windows")) {
    return "windows";
  }
  return agent.includes("Macintosh") || agent.includes("Mac OS X") ? "mac" : "other";
}
