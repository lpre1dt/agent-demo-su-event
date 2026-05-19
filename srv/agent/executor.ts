import { v4 as uuidv4 } from "uuid";
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import {
  AgentExecutor,
  RequestContext,
  ExecutionEventBus,
} from "@a2a-js/sdk/server";
import { Message, TaskArtifactUpdateEvent } from "@a2a-js/sdk";
import { agentGraph } from "./graph.js";

const SYSTEM_PROMPT = `You are a helpful SAP sales assistant.
You help users look up products, check stock availability, calculate prices with discounts, and create sales orders.
Always use the available tools to look up real data before answering.
Be concise and professional in your responses.`;

function extractText(content: AIMessage["content"]): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter((c): c is { type: "text"; text: string } => c.type === "text")
      .map((c) => c.text)
      .join("");
  }
  return String(content);
}

export class SapAgentExecutor implements AgentExecutor {
  async execute(requestContext: RequestContext, eventBus: ExecutionEventBus): Promise<void> {
    const userText = requestContext.userMessage.parts
      .filter((p) => p.kind === "text")
      .map((p) => (p as { kind: "text"; text: string }).text)
      .join(" ");

    const result = await agentGraph.invoke({
      messages: [new SystemMessage(SYSTEM_PROMPT), new HumanMessage(userText)],
    });

    const lastMessage = result.messages.at(-1);
    const responseText = extractText(lastMessage?.content ?? "No response generated.");

    // Publish the response as an A2A Message — single text part so Joule can read parts[0].text
    const message: Message = {
      kind: "message",
      messageId: uuidv4(),
      role: "agent",
      contextId: requestContext.contextId,
      parts: [{ kind: "text", text: responseText }],
    };
    eventBus.publish(message);

    // Publish the final answer as an Artifact — required by Joule's agent-request action.
    // Joule reads: apiResponse.body.artifacts[0].parts[0].text
    const artifact: TaskArtifactUpdateEvent = {
      kind: "artifact-update",
      taskId: requestContext.taskId,
      contextId: requestContext.contextId,
      lastChunk: true,
      artifact: {
        artifactId: uuidv4(),
        name: "agent_response",
        parts: [{ kind: "text", text: responseText }],
      },
    };
    eventBus.publish(artifact);

    eventBus.finished();
  }

  cancelTask = async (): Promise<void> => {};
}
