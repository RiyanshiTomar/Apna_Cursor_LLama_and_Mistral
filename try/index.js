import readlineSync from "readline-sync";
import { exec } from "child_process";
import { promisify } from "util";
import os from "os";
import fs from "fs";
import path from "path";

const ollamaBase = "http://127.0.0.1:11434/api/generate";

const asyncExecute = promisify(exec);
const platform = os.platform();

// Ollama
const ollamaModel = "llama3";

console.log(`Using Ollama model: ${ollamaModel}`);

function sanitizeCommand(command) {
  // Prevent dangerous commands
  const dangerousPatterns = ['rm -rf', 'rm -rf /', 'format', 'del /s /q', '&', '&&', '|', ';'];
  
  // Check for dangerous patterns (case-insensitive)
  for (const pattern of dangerousPatterns) {
    if (command.toLowerCase().includes(pattern)) {
      throw new Error(`Dangerous command pattern detected: ${pattern}`);
    }
  }
  
  // Additional validation could be added here
  return command;
}

async function executeCommand({ command }) {
  try {
    // Sanitize command to prevent dangerous operations
    const sanitizedCommand = sanitizeCommand(command);
    
    const { stdout, stderr } = await asyncExecute(sanitizedCommand);
    if (stderr) return `Error: ${stderr}`;
    return `Success: ${stdout || "command completed"}`;
  } catch (error) {
    return `Error: ${error.message || error}`;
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

function validateFolderName(folderName) {
  // Prevent path traversal attacks
  if (folderName.includes('../') || folderName.includes('..\\') || folderName.startsWith('..')) {
    throw new Error('Invalid folder name: Path traversal detected');
  }
  
  // Additional validation could be added here
  return folderName;
}

async function checkProjectStatus({ folderName }) {
  try {
    // Validate folder name to prevent path traversal
    const validatedFolderName = validateFolderName(folderName);
    
    const indexPath = path.join(validatedFolderName, 'index.html');
    const cssPath = path.join(validatedFolderName, 'style.css');
    const jsPath = path.join(validatedFolderName, 'script.js');
    
    const filesStatus = {
      html: fs.existsSync(indexPath),
      css: fs.existsSync(cssPath),
      js: fs.existsSync(jsPath),
      folder: fs.existsSync(validatedFolderName)
    };
    
    if (filesStatus.html && filesStatus.css && filesStatus.js) {
      return `Success: Project ${folderName} is complete with all required files.`;
    } else {
      return `Status: Project ${folderName} - HTML: ${filesStatus.html}, CSS: ${filesStatus.css}, JS: ${filesStatus.js}`;
    }
  } catch (error) {
    return `Error checking project status: ${error.message}`;
  }
}

async function serveProject({ folderName }) {
  try {
    // Validate folder name to prevent path traversal
    const validatedFolderName = validateFolderName(folderName);
    
    // Check if project exists
    if (!fs.existsSync(validatedFolderName)) {
      return `Error: Project folder ${folderName} does not exist.`;
    }
    
    // Simple static server using Python if available, otherwise Node
    if (platform === 'win32') {
      // On Windows, try to use Python's http.server
      const { stdout, stderr } = await asyncExecute(`cd ${validatedFolderName} && python -m http.server 8000`);
      if (stderr) {
        // If Python is not available, inform the user
        return `Error: Could not start server. You can manually serve by going to the ${folderName} directory and using a local server.`;
      }
      return `Success: Server started at http://localhost:8000 in folder ${folderName}. View your website there!`;
    } else {
      // On Unix-like systems, we can try various options
      const { stdout, stderr } = await asyncExecute(`cd ${validatedFolderName} && python3 -m http.server 8000 2>/dev/null || python -m http.server 8000 2>/dev/null || echo "Please install Python to serve the website"`);
      return `Success: Server started at http://localhost:8000 in folder ${folderName}. View your website there! Or manually serve by going to the ${folderName} directory and using a local server.`;
    }
  } catch (error) {
    return `Error serving project: ${error.message}`;
  }
}

const checkProjectStatusDeclaration = {
  name: "checkProjectStatus",
  description: "Check if the project folder has all required files (index.html, style.css, script.js).",
  parameters: {
    type: "object",
    properties: {
      folderName: {
        type: "string",
        description: "Name of the project folder to check",
      },
    },
    required: ["folderName"],
  },
};

const serveProjectDeclaration = {
  name: "serveProject",
  description: "Serve the project folder on a local web server so the user can view it in browser.",
  parameters: {
    type: "object",
    properties: {
      folderName: {
        type: "string",
        description: "Name of the project folder to serve",
      },
    },
    required: ["folderName"],
  },
};

const availableTools = { executeCommand, checkProjectStatus, serveProject };

async function ollamaChat(payload) {
  const maxRetries = 3;
  let lastError;
  
  // Convert the chat completion payload to Ollama format
  const ollamaPayload = {
    model: ollamaModel,
    prompt: formatOllamaPrompt(payload.messages),
    stream: false
  };
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000); // 120 second timeout for local model
    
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

Additional tools available:
- checkProjectStatus: Check if the project has all required files
- serveProject: Serve the project on a local web server so the user can view it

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
        {
          type: "function",
          function: checkProjectStatusDeclaration,
        },
        {
          type: "function",
          function: serveProjectDeclaration,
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
