export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "84",
  APP_SLUG: "habit100",
  APP_NAME: "100-Day Habit Heatmap",
  APP_SHORT_NAME: "Habit100",
  APP_TAGLINE: "Track daily habits and 100-day challenges offline with a GitHub-style contribution heatmap and streak stats.",
  CATEGORY: "utilities",
  DEFAULT_THEME: "terminal-dark" as Theme,
};
