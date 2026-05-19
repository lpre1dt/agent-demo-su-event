import { BaseMessage } from "@langchain/core/messages";
import { Annotation, messagesStateReducer } from "@langchain/langgraph";

// The agent state holds the conversation history.
// messagesStateReducer appends new messages instead of overwriting.
export const AgentState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
  }),
});

export type AgentStateType = typeof AgentState.State;
