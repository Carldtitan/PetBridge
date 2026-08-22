import "dotenv/config";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name} in the root .env file.`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4111),
  anthropicKey: required("ANTHROPIC_API_KEY"),
  computerModel: process.env.COMPUTER_MODEL?.trim() || "claude-sonnet-5",
  cloneUrl: required("CLONE_URL"),
  cloneUsername: required("CLONE_USERNAME"),
  clonePassword: required("CLONE_PASSWORD"),
  petPointDemoMode: process.env.PETPOINT_DEMO_MODE !== "false",
  gatewayUrl: required("ARCADE_GATEWAY_URL"),
  arcadeKey: required("ARCADE_API_KEY"),
  arcadeUserId: required("ARCADE_USER_ID"),
  slackChannel: process.env.SLACK_CHANNEL?.trim() || "shelter-ops",
  headless: process.env.COMPUTER_HEADLESS === "true",
  computerDemoMode: process.env.COMPUTER_DEMO_MODE !== "false",
  computerActionDelayMs: Number(process.env.COMPUTER_ACTION_DELAY_MS ?? 700),
  computerTabPauseMs: Number(process.env.COMPUTER_TAB_PAUSE_MS ?? 500),
  computerPhaseTargetMs: Number(process.env.COMPUTER_PHASE_TARGET_MS ?? 12000),
  maxComputerSteps: Number(process.env.COMPUTER_MAX_STEPS ?? 36),
  petPointCacheTtlMs: Number(process.env.PETPOINT_CACHE_TTL_MS ?? 120_000),
  petPointRefreshIntervalMs: Number(process.env.PETPOINT_REFRESH_INTERVAL_MS ?? 300_000),
  petPointActiveWindowMs: Number(process.env.PETPOINT_ACTIVE_WINDOW_MS ?? 1_800_000),
  petPointMaxStaleMs: Number(process.env.PETPOINT_MAX_STALE_MS ?? 3_600_000),
};

export const callbackUrl = `http://127.0.0.1:${config.port}/oauth/callback`;
