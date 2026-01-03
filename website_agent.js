import readlineSync from "readline-sync";
import fs from "fs";
import path from "path";
import os from "os";

const ollamaBase = "http://127.0.0.1:11434/api/generate";
const platform = os.platform();

const ollamaModel = "llama3.2:latest";

console.log(`Using Ollama model: ${ollamaModel}`);

async function ollamaChat(messages) {
  const res = await fetch(ollamaBase, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: ollamaModel,
      prompt: formatPrompt(messages),
      stream: false,
      options: { temperature: 0.25 }
    }),
  });

  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return data.response;
}

function formatPrompt(messages) {
  return (
    messages.map(m => `${m.role}: ${m.content}`).join("\n\n") +
    "\n\nassistant:"
  );
}

/* ---------- FLEXIBLE FILE PARSER ---------- */

function parseFiles(text) {
  const files = [];

  // supports BOTH:
  // === file: blog/index.html ===
  // === blog/index.html ===
  const regex = /===\s*(?:file:\s*)?(.+?)\s*===\s*\n([\s\S]*?)(?=\n===|$)/g;

  let match;
  while ((match = regex.exec(text)) !== null) {
    const filePath = match[1].trim();

    // ignore garbage labels like "project-name/blog"
    if (filePath.toLowerCase().includes("project-name")) continue;

    files.push({
      path: filePath.startsWith(".") ? filePath.slice(1) : filePath,
      content: match[2]
    });
  }

  return files;
}

/* -------- CORE AGENT -------- */

async function runAgent(userProblem) {
  const messages = [
    {
      role: "system",
      content: `
You create beautiful, modern, production-ready websites.

DESIGN REQUIREMENTS:
- navigation header
- hero section with CTA button
- card/grid layout
- spacing, shadows, clean typography
- responsive on mobile
- footer with links + copyright
- add enough placeholder text (not empty)

BLOG REQUIREMENTS (if blog requested):
- hero intro
- posts grid (cards)
- sidebar OR categories
- readable post content styling

IMPORTANT — OUTPUT FORMAT ONLY:

Write files like this, with NO markdown and NO explanations:

=== file: <project-name>/index.html ===
<html>...</html>

=== file: <project-name>/style.css ===
...

=== file: <project-name>/script.js ===
...

No backticks. No JSON. No commentary.
Only these file blocks.

OS: ${platform}
`
    },
    { role: "user", content: userProblem }
  ];

  const raw = await ollamaChat(messages);
  const files = parseFiles(raw);

  if (!files.length) {
    console.error("\n Could not detect files:\n", raw);
    return;
  }

  console.log("\n Writing files...");

  for (const file of files) {
    const dir = path.dirname(file.path);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file.path, file.content, "utf-8");
    console.log(" Created:", file.path);
  }

  console.log("\n Done — open index.html in your browser.");
}

async function main() {
  console.log(" Website Builder (stable file format)");

  while (true) {
    const userProblem = readlineSync.question("\n What website should I build? --> ");
    await runAgent(userProblem);
  }
}

main();
