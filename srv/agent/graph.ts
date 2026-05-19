import { StateGraph } from "@langchain/langgraph";
import { AgentState } from "./state.js";
import { agentNode, toolsNode, shouldContinue } from "./nodes.js";

// ---------------------------------------------------------------------------
//  Agent Graph
//
//  __start__
//      |
//    agent  <─────────────────────┐
//      |                          |
//   [shouldContinue]              |
//      |              ──tools────►┘
//      └── __end__
//
// ---------------------------------------------------------------------------
const workflow = new StateGraph(AgentState)
  .addNode("agent", agentNode)
  .addNode("tools", toolsNode)
  .addEdge("__start__", "agent")
  .addConditionalEdges("agent", shouldContinue)
  .addEdge("tools", "agent");

export const agentGraph = workflow.compile();
