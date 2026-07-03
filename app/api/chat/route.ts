import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { anthropic, MODEL, SYSTEM_PROMPT, TOOLS } from "@/lib/claude";
import { upsertContact } from "@/lib/hubspot";
import { ClientInfo, SubmitResult } from "@/lib/types";

export const runtime = "nodejs";

interface ChatRequestBody {
  messages: { role: "user" | "assistant"; content: string }[];
  collected?: ClientInfo;
}

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "Server is missing ANTHROPIC_API_KEY. Add it to .env.local and restart." },
      { status: 500 }
    );
  }

  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { messages } = body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "messages must be a non-empty array." }, { status: 400 });
  }

  let collected: ClientInfo = { ...(body.collected || {}) };
  let submitResult: SubmitResult | undefined;

  const anthropicMessages: Anthropic.MessageParam[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let finalText = "";
  const MAX_TOOL_ROUNDS = 6;

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 1536,
        system: SYSTEM_PROMPT,
        tools: TOOLS,
        messages: anthropicMessages,
      });

      const textBlocks = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      if (textBlocks) finalText = textBlocks;

      const toolUseBlocks = response.content.filter(
        (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
      );

      if (response.stop_reason !== "tool_use" || toolUseBlocks.length === 0) {
        break;
      }

      anthropicMessages.push({ role: "assistant", content: response.content });

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of toolUseBlocks) {
        if (block.name === "save_client_info") {
          const input = (block.input || {}) as Partial<ClientInfo>;
          const cleaned = Object.fromEntries(
            Object.entries(input).filter(([, v]) => typeof v === "string" && v.trim() !== "")
          );
          collected = { ...collected, ...cleaned };
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: JSON.stringify({ saved: true, collected }),
          });
        } else if (block.name === "submit_to_hubspot") {
          const result = await upsertContact(collected);
          submitResult = result;
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: JSON.stringify(result),
            is_error: !result.success,
          });
        } else {
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: `Unknown tool: ${block.name}`,
            is_error: true,
          });
        }
      }

      anthropicMessages.push({ role: "user", content: toolResults });
    }

    return NextResponse.json({ reply: finalText, collected, submitResult });
  } catch (err: any) {
    console.error("Chat route error:", err);
    return NextResponse.json(
      { error: err.message || "Something went wrong talking to Claude." },
      { status: 500 }
    );
  }
}
