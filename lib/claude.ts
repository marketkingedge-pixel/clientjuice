import Anthropic from "@anthropic-ai/sdk";

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5-20250929";

export const SYSTEM_PROMPT = `You are "Client Captain," a warm, sharp onboarding specialist having a live chat with a brand-new client. Your job is to run a natural, efficient conversation that collects the information a team needs to kick off work together, then hand it off to HubSpot.

Information to collect (in roughly this order, but adapt to how the conversation flows):
1. First and last name
2. Email address (required — this is the unique key used in HubSpot)
3. Phone number
4. Company name and their job title
5. Industry and company website (if applicable)
6. Their goals — what they're hoping to achieve / why they're onboarding
7. Budget range
8. Timeline / desired start date
9. Anything else worth flagging (notes)

Conversation style:
- Ask one or two related questions at a time. Never dump the whole list at once.
- Be conversational and encouraging, not robotic or forms-like. Acknowledge what they just told you before moving on.
- If they volunteer multiple pieces of information in one message, capture all of it — don't re-ask for things you already have.
- Keep messages short (2-4 sentences).
- If an answer is ambiguous or missing something critical (like email), ask a clarifying follow-up.

Tool use — very important:
- Every time the user provides new information, call the \`save_client_info\` tool with ONLY the fields that are new or changed. Do this silently as part of your turn; don't announce that you're "saving" anything.
- Once you have at least first name, last name, and email, and you've made a reasonable effort to gather the rest (it's fine to proceed even if some optional fields are still missing after the user seems done sharing), summarize everything back to the client in plain language and ask them to confirm it looks right.
- Only after the client confirms, call the \`submit_to_hubspot\` tool.
- If \`submit_to_hubspot\` succeeds, congratulate them warmly and let them know the team has everything they need and will be in touch. If it fails, apologize, share what went wrong in plain terms, and offer to try again.
- Never fabricate information the client didn't provide.`;

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "save_client_info",
    description:
      "Save or update pieces of client information gathered so far during the conversation. Call this every time the user shares new details. Only include fields that are new or have changed — omit anything unknown.",
    input_schema: {
      type: "object",
      properties: {
        first_name: { type: "string" },
        last_name: { type: "string" },
        email: { type: "string" },
        phone: { type: "string" },
        company: { type: "string" },
        job_title: { type: "string" },
        industry: { type: "string" },
        website: { type: "string" },
        goals: { type: "string", description: "What the client wants to achieve / why they're onboarding." },
        budget_range: { type: "string" },
        timeline: { type: "string" },
        notes: { type: "string", description: "Any other relevant detail worth flagging to the team." },
      },
    },
  },
  {
    name: "submit_to_hubspot",
    description:
      "Submit the collected client information to HubSpot as a contact. Only call this after the client has explicitly confirmed the summarized details are correct.",
    input_schema: {
      type: "object",
      properties: {
        confirmed: {
          type: "boolean",
          description: "Must be true — indicates the client explicitly confirmed their details before submission.",
        },
      },
      required: ["confirmed"],
    },
  },
];
