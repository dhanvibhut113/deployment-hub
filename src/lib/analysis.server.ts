import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";

/** Asks the model for JSON matching the schema and returns the parsed value. */
export async function askJson(
  instructions: string,
  input: string,
  name: string,
  schema: Record<string, unknown>,
): Promise<unknown> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input: [{ role: "user", content: input }],
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return JSON.parse(text);
}

export function assistantFailure(error: unknown): string {
  console.error("assistant call failed", error instanceof GatewayError ? { code: error.code, ids: error.ids } : error);
  if (error instanceof PaymentRequiredError) return "The assistant is out of credits. The record was saved without AI details.";
  if (error instanceof RateLimitError) return "The assistant is busy. Try again in a minute.";
  return "The assistant could not finish. Nothing was added.";
}
