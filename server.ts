import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-load Gemini helper
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured. Please set it in the Secrets panel.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

const contractCode = `/**
 *Submitted for verification at Etherscan.io on 2021-02-28
*/

contract Ownable { ... }
library SafeMath { ... }
interface Raindrop { ... }
contract ERFOURS is Ownable, IERC20 { ... }
// (For review of the custom logic of Ratio supply, Whitelisted Dapp Burning and Raindrop Authentication Challenge)
`;

// Contract explanation system instructions
const SYSTEM_INSTRUCTION = `You are an expert Web3 Solidity Developer and Smart Contract Auditor specializing in ERC-20 tokens, Hydro ancestry tokens, and security audits.
You are helping the user understand and analyze the "ERFOURS" (ERF) token smart contract deployed in 2021.

Key contract features to explain to users:
1. Ownership: Inherits from 'Ownable'.
2. Custom Supply Ratio: The constructor determines the _totalSupply = (1,000,000,000 * 10**18) / ratio.
3. Whitelisted Dapps & Burning: The _burn function requires whitelistedDapps[msg.sender] == true and verifies the burn exceeds MAX_BURN (initially 0.1 tokens). Real on-chain burn events 'dappBurned' are emitted.
4. Raindrop Authentication: Challenges and authenticate calls which transfer some token amount back to the Owner as fee/incentive using Raindrop identity protocol contract.

Analyze users' queries and provide clean, human-readable answers. Keep it professional, secure, and educational. Add Markdown formatting, warning notes about outdated solidity features (e.g. pragma solidity ^0.6.0, usage of SafeMath library which is obsolete in Solidity 0.8+), and coding feedback.`;

// API routes first
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    const { message, chatHistory } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    const ai = getGeminiClient();

    // Map chatHistory to Gemini API contents format
    const contents: any[] = [];
    if (chatHistory && Array.isArray(chatHistory)) {
      chatHistory.forEach((h: { role: string; content: string }) => {
        contents.push({
          role: h.role === "user" ? "user" : "model",
          parts: [{ text: h.content }]
        });
      });
    }

    // Append current message
    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error.message);
    res.status(500).json({ error: error.message || "An error occurred during AI analysis." });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
