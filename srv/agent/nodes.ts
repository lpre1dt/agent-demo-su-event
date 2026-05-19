import { AIMessage } from "@langchain/core/messages";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { allTools } from "./tools.js";
import { AgentStateType } from "./state.js";

// ---------------------------------------------------------------------------
// LLM — Gemini Flash via Google AI Studio (no SAP AI Core needed)
// Set GEMINI_API_KEY in your .env or environment
// ---------------------------------------------------------------------------
const model = new ChatGoogleGenerativeAI({
  model: process.env.GEMINI_MODEL ?? "gemini-1.5-flash",
  apiKey: process.env.GEMINI_API_KEY ?? "",
  temperature: 0,
}).bindTools(allTools);

// ---------------------------------------------------------------------------
// Node: agent
// The LLM reads the conversation history and either answers or calls a tool.
// ---------------------------------------------------------------------------
export async function agentNode(state: AgentStateType) {
  const response = await model.invoke(state.messages);
  return { messages: [response] };
}

// ---------------------------------------------------------------------------
// Node: tools
// LangGraph's built-in ToolNode finds the right tool and runs it.
// ---------------------------------------------------------------------------
export const toolsNode = new ToolNode(allTools);

// ---------------------------------------------------------------------------
// Routing function — decides whether to call tools or finish
// ---------------------------------------------------------------------------
export function shouldContinue(state: AgentStateType): "tools" | "__end__" {
  const lastMessage = state.messages.at(-1) as AIMessage;
  if (lastMessage.tool_calls && lastMessage.tool_calls.length > 0) {
    return "tools";
  }
  return "__end__";
}
