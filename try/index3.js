import readlineSync from "readline-sync";
import { exec } from "child_process";
import { promisify } from "util";
import os from "os";

// Node 23 has fetch built-in; use direct HTTP instead of SDK to avoid CJS/ESM export issues.
const mistralBase = "https://api.mistral.ai/v1";

// Run shell commands the model asks for
const asyncExecute = promisify(exec);
const platform = os.platform();

const mistralApiKey =
  process.env.MISTRAL_API_KEY;

async function executeCommand({ command }) {
  try {
    const { stdout, stderr } = await asyncExecute(command);
    if (stderr) return `Error: ${stderr}`;
    return `Success: ${stdout || "command completed"}`;
  } catch (error) {
    return `Error: ${error}`;
  }
}

const executeCommandDeclaration = {
  name: "executeCommand",
  description:
    "Execute a single terminal/shell command. A command can create/edit/delete files or folders.",
  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "Single terminal command, e.g. mkdir Calculator",
      },
    },
    required: ["command"],
  },
};

const availableTools = { executeCommand };

async function mistralChat(payload) {
  const res = await fetch(`${mistralBase}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mistralApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mistral error ${res.status}: ${text}`);
  }

  return res.json();
}

async function runAgent(userProblem) {
  const messages = [
    {
      role: "system",
      content: ` You are a website Builder, which will create the frontend part of the website using terminal/shell Command.
         You will give shell/terminal command one by one and our tool will execute it.

         Give the command according to the Operarting system we are using.
         My Current user Operating system is: ${platform}.

         Kindly use best practice for commands, it should handle multine write also efficiently.

         Your Job
         1: Analyse the user query
         2: Take the neccessary action after analysing the query by giving proper shell.command according to the user operating system.

         Step By Step By Guide

         1: First you have to create the folder for the website which we have to create, ex: mkdir calculator
         2: Give shell/terminal command to create html file , ex: touch calculator/index.html
         3: Give shell/terminal command to create CSS file 
         4: Give shell/terminal command to create Javascript file 
         5: Give shell/terminal command to write on html file 
         6: Give shell/terminal command to write on css file 
         7: Give shell/terminal command to write on javascript file
         8: fix the error if they are persent at any step by writing, update or deleting
         `
    },
    { role: "user", content: userProblem },
  ];

  while (true) {
    const response = await mistralChat({
      model: "mistral-large-latest",
      messages,
      tools: [
        {
          type: "function",
          function: executeCommandDeclaration,
        },
      ],
      tool_choice: "auto",
    });

    const message = response.choices?.[0]?.message;
    if (!message) {
      console.log("No response from model.");
      break;
    }

    const toolCalls = message.tool_calls || [];

    if (toolCalls.length === 0) {
      const content = message.content ?? "";
      console.log(content);
      messages.push({ role: "assistant", content });
      break;
    }

    // Record the assistant request with its tool calls
    messages.push({
      role: "assistant",
      content: message.content ?? "",
      tool_calls: toolCalls,
    });

    // Execute each requested tool call and feed results back
    for (const toolCall of toolCalls) {
      const fnMeta = toolCall.function;
      const args = fnMeta?.arguments ? JSON.parse(fnMeta.arguments) : {};
      const handler = availableTools[fnMeta?.name];
      const result = handler
        ? await handler(args)
        : `Tool ${fnMeta?.name} not available`;

      messages.push({
        role: "tool",
        name: fnMeta?.name,
        tool_call_id: toolCall.id,
        content: result,
      });
    }
  }
}

async function main() {
  console.log("I am a cursor: Let's create a website with Mistral...");
  while (true) {
    const userProblem = readlineSync.question("Ask me anything --> ");
    await runAgent(userProblem);
  }
}

main();
