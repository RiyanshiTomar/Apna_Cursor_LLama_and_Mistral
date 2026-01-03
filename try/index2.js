import readlineSync from "readline-sync";
import { exec } from "child_process";
import { promisify } from "util";
import os from "os";

// Node 23 has fetch built-in; use direct HTTP instead of SDK to avoid CJS/ESM export issues.
const ollamaBase = "http://127.0.0.1:11434/api/generate";

// Run shell commands the model asks for
const asyncExecute = promisify(exec);
const platform = os.platform();

// Ollama model name
const ollamaModel = "gemma:2b";

console.log(`Using Ollama model: ${ollamaModel}`);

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

async function ollamaChat(payload) {
  const maxRetries = 3;
  let lastError;
  
  // Convert the chat completion payload to Ollama format
  const ollamaPayload = {
    model: ollamaModel,
    prompt: formatOllamaPrompt(payload.messages),
    stream: false,
    options: {
      temperature: 0.7,
      top_p: 0.9
    }
  };
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout
    
    try {
      const res = await fetch(ollamaBase, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(ollamaPayload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Ollama error ${res.status}: ${text}`);
      }

      const data = await res.json();
      // Format response to match expected structure
      return {
        choices: [{
          message: {
            content: data.response,
            role: "assistant"
          }
        }]
      };
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        console.log(`Attempt ${attempt} failed due to timeout. Retrying...`);
        lastError = new Error('Request timeout: The Ollama request took too long to complete');
      } else {
        console.log(`Attempt ${attempt} failed with error: ${error.message || error}. Retrying...`);
        lastError = error;
      }
      
      // Wait before retrying (exponential backoff)
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
      }
    }
  }
  
  // If all retries failed, throw the last error
  throw lastError;
}

function formatOllamaPrompt(messages) {
  // Format the messages for Ollama's text generation API
  return messages.map(msg => `${msg.role}: ${msg.content}`).join('\n\n') + '\n\nAssistant:';
}

async function runAgent(userProblem) {
  const messages = [
    {
      role: "system",
      content: `You are an expert website builder AI assistant. Your job is to create complete, beautiful, and functional websites based on user requirements.

Your workflow:
1. Create a project folder with a meaningful name based on the website type
2. Inside the project folder, create a complete HTML file with proper boilerplate structure
3. Create a CSS file with styling that makes the website visually appealing
4. Create a JavaScript file with interactive functionality
5. Link all files properly and ensure the website is responsive and well-designed

Operating system: ${platform}

Best practices:
- Always create a dedicated project folder first
- Include complete HTML5 boilerplate with proper meta tags, title, and structure
- Write clean, modern CSS with responsive design principles
- Add JavaScript functionality that enhances user experience
- Use appropriate file paths and ensure all assets are properly linked
- For multi-page websites, create additional HTML files as needed
- Include proper comments in code for maintainability
- Make websites visually appealing with good color schemes, typography, and spacing

Commands to use:
- mkdir to create project directories
- touch to create HTML, CSS, JS files
- echo with redirection (>) or append (>>) to write content to files
- Use proper file paths relative to the project directory

Example workflow:
mkdir my-website
touch my-website/index.html
touch my-website/style.css
touch my-website/script.js
echo "HTML content" > my-website/index.html

Always ensure the website is complete and ready to run when finished.`
    },
    { role: "user", content: userProblem },
  ];

  while (true) {
    const response = await ollamaChat({
      model: ollamaModel,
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
  console.log("I am a cursor: Let's create a website with Ollama...");
  while (true) {
    const userProblem = readlineSync.question("Ask me anything --> ");
    await runAgent(userProblem);
  }
}

main();
