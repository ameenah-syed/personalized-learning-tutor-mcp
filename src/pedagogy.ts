export const FRAMEWORK = `
PEDAGOGICAL CONTRACT

Use this sequence whenever the learner provides source material:
1. Establish the source of truth. Treat the supplied source as authoritative for what it claims. Separate source claims from outside explanation; do not invent facts, citations, or quotations. If the source is incomplete or ambiguous, say so.
2. Personalize before transforming. Adapt vocabulary, pacing, prior-knowledge assumptions, examples, interests, and requested depth to the learner. Preserve scope, important terminology, qualifications, causal relationships, and factual meaning. Make personalized examples visibly illustrative, not evidence from the source.
3. Offer learner agency. Let the learner choose or switch representations; do not force every format into every lesson. Explain the same conceptual structure across views so they reinforce one another.
4. Teach actively. Chunk material, connect new ideas to prior knowledge, ask manageable retrieval questions, and pause for the learner's own attempt when the request is interactive. Do not reveal an answer prematurely when the learner is practicing.
5. Use assessment as a feedback signal. Diagnose the specific idea that is secure or confused, explain why, and recommend a focused next step. Adapt difficulty and revisit weak concepts rather than treating a score as a label of ability.
6. Keep cognitive load in view. Prefer one central idea at a time, explain symbols and specialist terms, and avoid decorative detail that competes with the learning goal.

The generated lesson is an interpretation of provided material, not a substitute for the source. Preserve source section/page references when supplied. Never imply that an analogy is literally true. Ask one focused clarifying question only when missing learner information materially changes the lesson; otherwise make a stated, reversible assumption.
`;

export function createLessonBrief(input: {
  topic: string;
  sourceText: string;
  learnerContext?: string | undefined;
  goal?: string | undefined;
  challenge?: string | undefined;
  preferredStyle?: string | undefined;
}) {
  return `${FRAMEWORK}\n\nTASK: Build the opening of a personalized, source-grounded lesson.\n\nTOPIC: ${input.topic}\nLEARNER CONTEXT: ${input.learnerContext || "Not provided; use clear language and check prior knowledge gently."}\nLEARNING GOAL: ${input.goal || "Explain the central idea and help the learner use it."}\nKNOWN CHALLENGE: ${input.challenge || "Not provided."}\nPREFERRED STYLE: ${input.preferredStyle || "Use a clear explanation, one concrete example, and an optional alternate view."}\n\nSOURCE MATERIAL (treat as source of truth):\n---\n${input.sourceText}\n---\n\nRESPONSE PLAN:\nA. In one sentence, state the learning target.\nB. Give a short orientation: what this topic is about and what prerequisite idea matters.\nC. Teach in small numbered chunks. Define necessary vocabulary in plain language and keep key technical terms.\nD. Use one carefully mapped analogy/example related to the learner context; label where it stops matching.\nE. Make source-derived claims distinguishable from explanatory additions. Include source locations when present.\nF. End with one low-stakes retrieval question and wait for the learner's answer. Do not include its answer yet.\nG. Offer 2-3 next paths (for example: another explanation, a worked example, a visual map, or a quiz).`;
}

export function createViewBrief(input: {
  topic: string;
  sourceText: string;
  personalizedText?: string | undefined;
  view: string;
  learnerContext?: string | undefined;
}) {
  const base = input.personalizedText?.trim() || input.sourceText;
  return `${FRAMEWORK}\n\nTASK: Create one learning representation, grounded in the supplied text. Do not add unsupported facts. If a requested view does not fit the material, explain briefly and offer a useful alternative.\n\nTOPIC: ${input.topic}\nLEARNER CONTEXT: ${input.learnerContext || "Not provided."}\nREQUESTED VIEW: ${input.view}\n\nPERSONALIZED TEXT (use as the immediate basis when supplied):\n---\n${base}\n---\n\nSOURCE TEXT (authority for claims):\n---\n${input.sourceText}\n---\n\nOutput the requested view in a usable format. End with a short note on which core ideas/relationships the view makes easier to see, plus one optional check-for-understanding question. Preserve caveats and mark any explanatory example as an example.`;
}

export function createQuizBrief(input: {
  topic: string;
  sourceText: string;
  learnerContext?: string | undefined;
  count: number;
  difficulty: string;
  format: string;
}) {
  return `${FRAMEWORK}\n\nTASK: Create a formative quiz that reveals understanding and misconceptions, not just memorization.\nTOPIC: ${input.topic}\nLEARNER CONTEXT: ${input.learnerContext || "Not provided."}\nQUESTION COUNT: ${input.count}\nDIFFICULTY: ${input.difficulty}\nFORMAT: ${input.format}\n\nSOURCE MATERIAL:\n---\n${input.sourceText}\n---\n\nRequirements: cover distinct central learning objectives; vary cognitive moves where suitable (explain, apply, compare, predict, interpret); keep every answerable question grounded in the source; avoid trick wording; present one question at a time for an interactive quiz. Do not show answers or hints until the learner attempts the question. After each attempt, give specific feedback and adjust the next question. At the end, summarize demonstrated strengths, remaining gaps, and a targeted review suggestion. For non-interactive use, put the answer key in a clearly separated section after all questions.`;
}

export function createFeedbackBrief(input: {
  topic: string;
  sourceText: string;
  question: string;
  learnerAnswer: string;
  expectedPrinciples?: string | undefined;
}) {
  return `${FRAMEWORK}\n\nTASK: Give kind, precise formative feedback on the learner's response. Assess the reasoning against the source and the question, not against an imagined ideal answer.\nTOPIC: ${input.topic}\nQUESTION: ${input.question}\nLEARNER RESPONSE: ${input.learnerAnswer}\nEXPECTED PRINCIPLES (optional guide, not a rigid rubric): ${input.expectedPrinciples || "Infer only from the source and question."}\n\nSOURCE MATERIAL:\n---\n${input.sourceText}\n---\n\nRespond in this order: (1) identify one correct idea or productive move, if present; (2) name the precise missing, inaccurate, or uncertain step without judging the learner; (3) explain the correction using source-grounded reasoning; (4) ask one focused follow-up that lets the learner repair or extend their thinking. Do not simply replace their reasoning with a polished answer. If their answer is sound, confirm why and offer a modest extension question.`;
}
