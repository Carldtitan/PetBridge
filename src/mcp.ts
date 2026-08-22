import { randomUUID } from "node:crypto";
import { Arcade } from "@arcadeai/arcadejs";
import { MCPClient, MCPOAuthClientProvider } from "@mastra/mcp";
import {
  discoverAuthorizationServerMetadata,
  discoverOAuthProtectedResourceMetadata,
  exchangeAuthorization,
  registerClient,
  startAuthorization,
} from "@modelcontextprotocol/client";
import { callbackUrl, config } from "./config.js";
import { FileOAuthStorage } from "./file-oauth-storage.js";

type Metadata = Awaited<ReturnType<typeof discoverAuthorizationServerMetadata>>;
type ClientInfo = Awaited<ReturnType<typeof registerClient>>;
type Tokens = Awaited<ReturnType<typeof exchangeAuthorization>>;

type Pending = {
  state: string;
  asUrl: string;
  metadata: Metadata;
  clientInformation: ClientInfo;
  codeVerifier: string;
  redirectUri: string;
  resource: URL;
};

let pending: Pending | null = null;
let tools: Awaited<ReturnType<MCPClient["listTools"]>> | null = null;

const provider = new MCPOAuthClientProvider({
  redirectUrl: callbackUrl,
  clientMetadata: {
    client_name: "PetConnect",
    redirect_uris: [callbackUrl],
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
  },
  storage: new FileOAuthStorage(),
});

const client = new MCPClient({
  id: "petconnect-arcade",
  servers: {
    arcade: { url: new URL(config.gatewayUrl), authProvider: provider },
  },
});

export async function mcpStatus() {
  try {
    tools = await client.listTools();
    return { connected: client.getServerAuthState("arcade") === "authorized", toolCount: Object.keys(tools).length };
  } catch (error) {
    return { connected: false, toolCount: 0, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function beginMcpAuth() {
  const resourceMetadata = await discoverOAuthProtectedResourceMetadata(config.gatewayUrl);
  const asUrl = resourceMetadata.authorization_servers?.[0];
  if (!asUrl) throw new Error("The gateway has no authorization server.");
  const metadata = await discoverAuthorizationServerMetadata(asUrl);
  if (!metadata) throw new Error("Could not read Arcade authorization metadata.");
  const clientInformation = await registerClient(asUrl, {
    metadata,
    clientMetadata: {
      client_name: "PetConnect",
      redirect_uris: [callbackUrl],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
  });
  const state = randomUUID();
  const resource = new URL(resourceMetadata.resource ?? config.gatewayUrl);
  const scopes = new Set(resourceMetadata.scopes_supported ?? ["mcp"]);
  if (metadata.scopes_supported?.includes("offline_access")) scopes.add("offline_access");
  const { authorizationUrl, codeVerifier } = await startAuthorization(asUrl, {
    metadata,
    clientInformation,
    redirectUrl: callbackUrl,
    scope: [...scopes].join(" "),
    state,
    resource,
  });
  pending = { state, asUrl, metadata, clientInformation, codeVerifier, redirectUri: callbackUrl, resource };
  return authorizationUrl.toString();
}

export async function completeMcpAuth(params: URLSearchParams) {
  if (params.get("error")) throw new Error(`Arcade returned ${params.get("error")}.`);
  const flow = pending;
  if (!flow) throw new Error("No MCP authorization is running.");
  if (!params.get("code")) throw new Error("Arcade returned no authorization code.");
  if (params.get("state") !== flow.state) throw new Error("MCP authorization state mismatch.");
  const tokens: Tokens = await exchangeAuthorization(flow.asUrl, {
    metadata: flow.metadata,
    clientInformation: flow.clientInformation,
    authorizationCode: params.get("code")!,
    iss: params.get("iss") ?? undefined,
    codeVerifier: flow.codeVerifier,
    redirectUri: flow.redirectUri,
    resource: flow.resource,
  });
  await provider.saveClientInformation(flow.clientInformation);
  await provider.saveTokens(tokens);
  pending = null;
  tools = null;
  await client.reconnectServer("arcade").catch(() => {});
  return mcpStatus();
}

function resultText(result: unknown) {
  try { return JSON.stringify(result); } catch { return String(result); }
}

export async function sendSlack(message: string) {
  tools ??= await client.listTools();
  const tool = tools.arcade_Slack_SendMessage;
  if (!tool?.execute) throw new Error("Slack.SendMessage is not exposed by the MCP gateway.");
  const result = await tool.execute({ channel_name: config.slackChannel, message }, {} as never);
  const detail = resultText(result);
  const value = result as { authorization_url?: string; success?: boolean; data?: { ok?: boolean } };
  const authUrl = value.authorization_url
    ?? detail.match(/https:\/\/(?:slack\.com\/oauth|cloud\.arcade\.dev\/)[^\s"\\]+/)?.[0];
  const succeeded = value.success === true || value.data?.ok === true;
  const failed = /error|failed|not authorized|authorization required/i.test(detail);
  return { ok: succeeded || (!failed && !authUrl), detail, authUrl };
}

const arcade = new Arcade({ apiKey: config.arcadeKey });

export async function slackConnection() {
  const response = await arcade.tools.authorize({
    tool_name: "Slack.SendMessage",
    user_id: config.arcadeUserId,
  }) as unknown as Record<string, unknown>;
  const status = String(response.status ?? "unknown").toLowerCase();
  const url = typeof response.url === "string" ? response.url : undefined;
  return { connected: status === "completed" || status === "authorized", status, url };
}

export async function closeMcp() {
  await client.disconnect().catch(() => {});
}
