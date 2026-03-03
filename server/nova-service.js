import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";

const DEFAULT_MODEL_ID = "amazon.nova-lite-v1:0";

let client = null;

function getClient() {
  if (!client) {
    client = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || "us-east-1",
    });
  }
  return client;
}

/**
 * Invoke Amazon Nova via AWS Bedrock Converse API.
 * @param {string} prompt - The user prompt text.
 * @param {boolean} jsonMode - Whether to request JSON output.
 * @returns {Promise<string>} The model's response text.
 */
export async function invokeNova(prompt, jsonMode = false) {
  const modelId = process.env.NOVA_MODEL_ID || DEFAULT_MODEL_ID;
  const bedrockClient = getClient();

  const systemPrompt = jsonMode
    ? "You are a helpful AI assistant. Always respond with valid JSON only, no markdown formatting or extra text."
    : "You are a helpful AI assistant.";

  const input = {
    modelId,
    messages: [
      {
        role: "user",
        content: [{ text: prompt }],
      },
    ],
    system: [{ text: systemPrompt }],
    inferenceConfig: {
      maxTokens: 2048,
      temperature: 0.7,
      topP: 0.9,
    },
  };

  const command = new ConverseCommand(input);
  const response = await bedrockClient.send(command);

  const outputText =
    response.output?.message?.content?.[0]?.text || "";

  return outputText;
}
