import json
import uuid
import httpx
import chainlit as cl

A2A_URL = "http://localhost:4004/a2a/jsonrpc"


def build_a2a_request(text: str, context_id: str) -> dict:
    return {
        "jsonrpc": "2.0",
        "id": str(uuid.uuid4()),
        "method": "message/send",
        "params": {
            "message": {
                "messageId": str(uuid.uuid4()),
                "contextId": context_id,
                "role": "user",
                "kind": "message",
                "parts": [{"kind": "text", "text": text}],
            }
        },
    }


def extract_parts(result: dict) -> list[dict]:
    """Return the parts list from either a Message or Task response."""
    kind = result.get("kind")
    if kind == "message":
        return result.get("parts", [])
    if kind == "task":
        status_msg = result.get("status", {}).get("message") or {}
        parts = status_msg.get("parts", [])
        if parts:
            return parts
        for msg in reversed(result.get("history", [])):
            if msg.get("role") == "agent":
                return msg.get("parts", [])
    return []


@cl.on_chat_start
async def on_chat_start():
    cl.user_session.set("context_id", str(uuid.uuid4()))
    await cl.Message(
        content="Hi! I'm your SAP Sales Agent. I can look up products, check stock, calculate discounts, and create orders. How can I help?"
    ).send()


@cl.on_message
async def on_message(message: cl.Message):
    context_id = cl.user_session.get("context_id")
    payload = build_a2a_request(message.content, context_id)

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(A2A_URL, json=payload)
        response.raise_for_status()
        data = response.json()

    parts = extract_parts(data.get("result", {}))

    answer_text = ""
    for part in parts:
        text = part.get("text", "")

        if text.startswith("__TOOL__:"):
            # Render tool call as a collapsible Step
            tool = json.loads(text[len("__TOOL__:"):])
            async with cl.Step(name=tool["name"], type="tool") as step:
                step.input = json.dumps(tool["args"], indent=2)
                step.output = (
                    tool["result"]
                    if isinstance(tool["result"], str)
                    else json.dumps(tool["result"], indent=2)
                )
        else:
            answer_text = text  # last non-tool part is the final answer

    if answer_text:
        await cl.Message(content=answer_text).send()
