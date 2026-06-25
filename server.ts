import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());
const PORT = 3000;

// Lazy initialize Gemini client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not defined. Falling back to default responses.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Robust fallback wrapper for generating content when models are overloaded or unavailable (e.g. 503 Service Unavailable or 429 Quota Exceeded)
async function generateContentWithFallback(params: {
  contents: string;
  config?: any;
  defaultModel?: string;
}) {
  const { contents, config, defaultModel = "gemini-3.5-flash" } = params;
  // Try newer model options, then fall back to lite or legacy models
  const modelsToTry = [defaultModel, "gemini-2.5-flash", "gemini-1.5-flash", "gemini-1.5-flash-8b"];
  let lastError: any = null;

  for (const model of modelsToTry) {
    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model,
        contents,
        config,
      });
      return response;
    } catch (err: any) {
      const errMsg = err.message || "";
      console.warn(`[Gemini API] Failed with model ${model}. Error:`, errMsg);
      lastError = err;
      
      // If it's a quota limits or authorization error, avoid spamming all models since the project-wide quota or key is likely fully exhausted.
      if (errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("quota") || errMsg.includes("API_KEY_INVALID") || err.status === 429) {
        break;
      }
    }
  }
  throw lastError || new Error("All Gemini models failed or quota is fully exhausted.");
}

// 1. AI insight nudge endpoint
app.post("/api/gemini/insight", async (req, res) => {
  const { mood, pendingCount, date } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({
      insight: `Stay focused today! You have ${pendingCount || 0} tasks pending. Remember to take small breaks.`
    });
  }

  try {
    const response = await generateContentWithFallback({
      defaultModel: "gemini-3.5-flash",
      contents: `The user's current mood is "${mood || 'unknown'}". They have ${pendingCount || 0} pending tasks today. The date is ${date || 'today'}. Provide a single-sentence highly motivating, calm, and direct AI productivity nudge/insight (maximum 15 words) for this user. Avoid any flowery words or system prefix.`,
    });
    res.json({ insight: response.text?.trim() || "Ready to conquer your tasks? Let's take them one step at a time." });
  } catch (error) {
    console.error("Gemini insight error:", error);
    res.json({ insight: "You're doing great. Focus on what you can control right now." });
  }
});

// 2. Autopilot suggestions endpoint
app.post("/api/gemini/autopilot-suggestions", async (req, res) => {
  const { tasks } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({
      suggestions: [
        { id: "1", type: "Focus block", title: "Schedule 45m deep focus", desc: "Block calendar from 2 PM - 2:45 PM for critical tasks.", actionLabel: "Approve" },
        { id: "2", type: "Reschedule", title: "Defer non-urgent task", desc: "Push 'Review archives' to tomorrow to protect your energy.", actionLabel: "Approve" },
        { id: "3", type: "Draft", title: "Slack check-in draft", desc: "Drafted: 'Hi team, currently focusing on deliverables, will update soon.'", actionLabel: "Send" }
      ]
    });
  }

  try {
    const tasksSummary = (tasks || []).map((t: any) => `- ${t.name} (Urgency: ${t.urgency}, Pushed: ${t.pushedCount || 0}x)`).join("\n");
    const response = await generateContentWithFallback({
      defaultModel: "gemini-3.5-flash",
      contents: `Based on the following tasks today:\n${tasksSummary || "No tasks logged yet."}\n\nSuggest 3 highly tailored, specific Autopilot productivity actions for the user. Output ONLY a valid JSON array matching this schema:
[{ "id": "string", "type": "Focus block | Reschedule | Draft", "title": "short action title", "desc": "description of the recommendation", "actionLabel": "Approve | Send" }]
Do not include any markdown backticks or formatting outside the JSON array.`,
      config: {
        responseMimeType: "application/json",
      }
    });
    const suggestions = JSON.parse(response.text?.trim() || "[]");
    res.json({ suggestions });
  } catch (error) {
    console.error("Autopilot suggestions error:", error);
    res.json({
      suggestions: [
        { id: "s1", type: "Focus block", title: "Schedule 45m deep focus", desc: "Block calendar from 2 PM - 2:45 PM for critical tasks.", actionLabel: "Approve" },
        { id: "s2", type: "Reschedule", title: "Defer non-urgent task", desc: "Push 'Review archives' to tomorrow to protect your energy.", actionLabel: "Approve" },
        { id: "s3", type: "Draft", title: "Slack check-in draft", desc: "Drafted: 'Hi team, currently focusing on deliverables, will update soon.'", actionLabel: "Send" }
      ]
    });
  }
});

// 3. Deadline reverse-planner endpoint
app.post("/api/gemini/reverse-planner", async (req, res) => {
  const { goal, deadline } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({
      tasks: [
        { name: `Define outline for: ${goal}`, urgency: "Urgent", time: "09:00" },
        { name: `Draft first section of ${goal}`, urgency: "Later Today", time: "14:00" },
        { name: `Refine and review before deadline: ${deadline}`, urgency: "Later Today", time: "17:00" }
      ]
    });
  }

  try {
    const response = await generateContentWithFallback({
      defaultModel: "gemini-3.5-flash",
      contents: `Break down the goal "${goal}" with final deadline "${deadline}" into exactly 3 clear, actionable micro-tasks for today to make step-by-step progress. Output ONLY a valid JSON array matching this schema:
[{ "name": "string (specific actionable step)", "urgency": "Urgent | Later Today", "time": "HH:MM" }]
Do not include any markdown formatting or prefix.`,
      config: {
        responseMimeType: "application/json",
      }
    });
    const tasks = JSON.parse(response.text?.trim() || "[]");
    res.json({ tasks });
  } catch (error) {
    console.error("Reverse planner error:", error);
    res.json({
      tasks: [
        { name: `Define outline for: ${goal}`, urgency: "Urgent", time: "09:00" },
        { name: `Draft first section of ${goal}`, urgency: "Later Today", time: "14:00" },
        { name: `Refine and review before deadline: ${deadline}`, urgency: "Later Today", time: "17:00" }
      ]
    });
  }
});

// 4. Mood-based reordering endpoint
app.post("/api/gemini/mood-reorder", async (req, res) => {
  const { tasks, mood } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({ useFallback: true });
  }

  try {
    const tasksInput = (tasks || []).map((t: any) => ({ id: t.id, name: t.name, urgency: t.urgency, category: t.category, completed: t.completed }));
    const response = await generateContentWithFallback({
      defaultModel: "gemini-3.5-flash",
      contents: `You are an AI scheduler. The user's mood is "${mood}".
Guidelines for moods:
- "Low energy": Move shallow, easy, simple, light tasks to the top so they can make progress without friction.
- "Stressed": Reduce the visible list to exactly the 3 absolute must-do/urgent tasks to prevent feeling overwhelmed.
- "Focused" or "Okay": Smart sort by urgency (Urgent -> Later Today).

Here is the list of tasks:
${JSON.stringify(tasksInput)}

Reorder or filter these tasks according to the mood rule. Output a JSON object containing:
- "taskIds": an array of strings representing the reordered/filtered task IDs
- "reason": a 1-sentence supportive tip/explanation of why it is sorted this way (max 15 words)

Output ONLY the JSON object, no markdown wrappers.`,
      config: {
        responseMimeType: "application/json",
      }
    });
    const result = JSON.parse(response.text?.trim() || "{}");
    res.json({ success: true, taskIds: result.taskIds, reason: result.reason });
  } catch (error) {
    console.error("Mood sort error:", error);
    res.json({ useFallback: true });
  }
});

// 5. Weekly focus report endpoint
app.post("/api/gemini/report", async (req, res) => {
  const { completedCount, pendingCount, habitsStreak, completedTaskNames } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({
      report: `### Weekly Focus Report\n\nGreat work! You have completed **${completedCount}** tasks this week with **${pendingCount}** tasks still pending. Your current streak is **${habitsStreak}** days.\n\nKeep up the steady pace!`
    });
  }

  try {
    const response = await generateContentWithFallback({
      defaultModel: "gemini-3.5-flash",
      contents: `Generate a concise, motivating, and highly direct Weekly Focus Report for a productivity app.
Stats:
- Completed Tasks: ${completedCount} (Examples: ${completedTaskNames?.join(", ") || "none"})
- Pending Tasks: ${pendingCount}
- Habits completed streak: ${habitsStreak} days

Keep the report brief (under 100 words), direct, and structured with clear markdown bullet points. Highlight achievements and provide one short piece of actionable advice to keep momentum.`,
    });
    res.json({ report: response.text?.trim() || "Excellent momentum this week!" });
  } catch (error) {
    console.error("Weekly report error:", error);
    res.json({ report: "Focus report generation failed. Keep up the high energy and keep completing tasks!" });
  }
});

async function startServer() {
  // Vite middleware for development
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
