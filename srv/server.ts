import cds from "@sap/cds";
import { AGENT_CARD_PATH, AgentCard } from "@a2a-js/sdk";
import {
  DefaultRequestHandler,
  InMemoryTaskStore,
} from "@a2a-js/sdk/server";
import {
  agentCardHandler,
  jsonRpcHandler,
  restHandler,
  UserBuilder,
} from "@a2a-js/sdk/server/express";
import { SapAgentExecutor } from "./agent/executor.js";

// ---------------------------------------------------------------------------
// A2A Agent Card — describes this agent to other agents and tools
// ---------------------------------------------------------------------------
function resolveAgentUrl(): string {
  try {
    const vcap = JSON.parse(process.env.VCAP_APPLICATION ?? "{}");
    const host = vcap.uris?.[0];
    if (host) return `https://${host}/a2a/jsonrpc`;
  } catch { /* ignore */ }
  return "http://localhost:4004/a2a/jsonrpc";
}

const agentCard: AgentCard = {
  name: "SAP Sales Agent",
  description:
    "An AI agent that can look up products, check stock, calculate discounts, and create sales orders.",
  protocolVersion: "0.3.0",
  version: "1.0.0",
  url: resolveAgentUrl(),
  skills: [
    {
      id: "product-lookup",
      name: "Product Lookup",
      description: "Look up product details from the SAP catalog",
      tags: ["sap", "products"],
    },
    {
      id: "stock-check",
      name: "Stock Check",
      description: "Check inventory levels for products",
      tags: ["sap", "inventory"],
    },
    {
      id: "price-calculation",
      name: "Price Calculation",
      description: "Calculate discounted prices for different customer types",
      tags: ["sap", "pricing"],
    },
    {
      id: "order-creation",
      name: "Order Creation",
      description: "Create sales orders in SAP",
      tags: ["sap", "orders"],
    },
  ],
  capabilities: { pushNotifications: false, streaming: false },
  defaultInputModes: ["text"],
  defaultOutputModes: ["text"],
};

// ---------------------------------------------------------------------------
// CAP bootstrap hook — runs after CDS is initialized, gives us the Express app
// ---------------------------------------------------------------------------
cds.on("bootstrap", (app) => {
  const requestHandler = new DefaultRequestHandler(
    agentCard,
    new InMemoryTaskStore(),
    new SapAgentExecutor()
  );

  // A2A Agent Card endpoint (mandatory for A2A discovery)
  app.use(`/${AGENT_CARD_PATH}`, agentCardHandler({ agentCardProvider: requestHandler }));

  // Log incoming POST / requests so we can inspect what Joule sends
  app.use("/", (req: any, res: any, next: any) => {
    if (req.method === "POST") {
      console.log("[A2A] Incoming POST /", JSON.stringify(req.body ?? {}));
      const origJson = res.json.bind(res);
      res.json = (body: any) => {
        console.log("[A2A] Outgoing response:", JSON.stringify(body));
        return origJson(body);
      };
    }
    next();
  });

  // A2A JSON-RPC transport — both root (Joule posts here) and explicit path
  const rpcHandler = jsonRpcHandler({ requestHandler, userBuilder: UserBuilder.noAuthentication });
  app.use("/", rpcHandler);
  app.use("/a2a/jsonrpc", rpcHandler);

  // A2A REST transport
  app.use("/a2a/rest", restHandler({ requestHandler, userBuilder: UserBuilder.noAuthentication }));
});

// Re-export default CAP server so cds-serve still works normally
export default cds.server;
