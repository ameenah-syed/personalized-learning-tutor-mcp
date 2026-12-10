import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import { createFeedbackBrief, createLessonBrief, createQuizBrief, createViewBrief, FRAMEWORK } from "./pedagogy.js";

const server = new McpServer({
  name: "personalized-learning-tutor",
  version: "0.1.0",
});

const sourceText = z.string().min(1).max(60_000).describe("The source text to teach from. Paste a relevant excerpt; the server does not fetch or upload files.");
const topic = z.string().min(1).max(240).describe("The concept or topic the learner wants to understand.");

server.registerTool("start_lesson", {
  title: "Start a personalized lesson",
  description: "Create a source-grounded lesson brief that guides the host model to personalize first, then teach in small chunks and check understanding. Provide the relevant source excerpt when accuracy matters.",
  inputSchema: z.object({
    topic,
    sourceText,
    learnerContext: z.string().max(1_000).optional().describe("Optional prior knowledge, course level, accessibility needs, or learning preferences."),
    goal: z.string().max(500).optional().describe("What the learner wants to be able to explain or do."),
    challenge: z.string().max(500).optional().describe("A specific point of confusion or common misconception."),
    preferredStyle: z.string().max(300).optional().describe("For example: worked example, plain-language explanation, derivation, or professor-style lecture."),
  }),
}, async (input) => ({ content: [{ type: "text", text: createLessonBrief({ ...input, sourceText: input.sourceText.trim() }) }] }));

server.registerTool("create_learning_view", {
  title: "Create an alternate learning view",
  description: "Transform the same source-grounded concept into a learner-chosen representation: analogy, worked example, mind map, concept comparison, step-by-step process, timeline, flashcards, slide outline, or teacher-student dialogue.",
  inputSchema: z.object({
    topic,
    sourceText,
    view: z.enum(["analogy", "worked_example", "mind_map", "comparison", "step_by_step", "timeline", "flashcards", "slide_outline", "teacher_student_dialogue", "plain_language"]).describe("Choose the representation that may make this concept clearer."),
    personalizedText: z.string().max(60_000).optional().describe("Optional personalized explanation from start_lesson; using it helps keep views aligned."),
    learnerContext: z.string().max(1_000).optional(),
  }),
}, async (input) => ({ content: [{ type: "text", text: createViewBrief(input) }] }));

server.registerTool("make_practice_quiz", {
  title: "Make adaptive practice questions",
  description: "Prepare a formative quiz grounded in supplied source material. The host model should reveal questions one at a time, wait for the learner, and adapt based on responses.",
  inputSchema: z.object({
    topic,
    sourceText,
    count: z.number().int().min(1).max(12).default(5),
    difficulty: z.enum(["gentle", "course level", "challenging", "mixed"]).default("mixed"),
    format: z.enum(["short answer", "multiple choice", "worked problem", "mixed"]).default("mixed"),
    learnerContext: z.string().max(1_000).optional(),
  }),
}, async (input) => ({ content: [{ type: "text", text: createQuizBrief(input) }] }));

server.registerTool("give_formative_feedback", {
  title: "Give formative feedback",
  description: "Evaluate a learner's answer against the source, recognize correct reasoning, identify a specific gap, and prompt a useful next attempt rather than simply giving away the solution.",
  inputSchema: z.object({
    topic,
    sourceText,
    question: z.string().min(1).max(2_000),
    learnerAnswer: z.string().min(1).max(5_000),
    expectedPrinciples: z.string().max(2_000).optional().describe("Optional rubric or key principles. Treat as guidance and verify against the source."),
  }),
}, async (input) => ({ content: [{ type: "text", text: createFeedbackBrief(input) }] }));

server.registerTool("learning_framework", {
  title: "Read the teaching framework",
  description: "Return the pedagogical contract used by this server: source grounding, personalization, learner choice, active practice, feedback, and cognitive-load awareness.",
  inputSchema: z.object({}),
}, async () => ({ content: [{ type: "text", text: FRAMEWORK }] }));

void serveStdio(() => server);
