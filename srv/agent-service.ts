import cds from "@sap/cds";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { agentGraph } from "./agent/graph.js";

const SYSTEM_PROMPT = `You are a helpful SAP sales assistant.
You help users look up products, check stock availability, calculate prices with discounts, and create sales orders.
Always use the available tools to look up real data before answering.
Be concise and professional in your responses.`;

export class AgentService extends cds.ApplicationService {
  async init() {
    this.on("chat", async (req) => {
      const { message } = req.data as { message: string };

      const result = await agentGraph.invoke({
        messages: [new SystemMessage(SYSTEM_PROMPT), new HumanMessage(message)],
      });

      const lastMessage = result.messages.at(-1);
      return String(lastMessage?.content ?? "No response generated.");
    });

    return super.init();
  }
}
