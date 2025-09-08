// Using legacy build for better compatibility with bundlers
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf";

export interface ParsedQuestion {
  questionNumber: number;
  question: string;
  options: string[];
  correctAnswer?: number; // index 0-based
  explanation?: string;
}

// Extracts all text from a PDF File using pdfjs-dist
export async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await (pdfjsLib as any).getDocument({ data: arrayBuffer }).promise;

  let fullText = "";
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = (content.items as any[]).map((item: any) => item.str);
    fullText += strings.join(" ") + "\n"; // join items and add newline between pages
  }
  return normalizeSpaces(fullText);
}

function normalizeSpaces(text: string): string {
  return text.replace(/\u00A0/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n");
}

// Parse MCQ questions from extracted text
// Heuristics: questions like "1.", "1)", "Q1.", "Q.1"; options like "A.", "(A)", "A)", "a)", etc.
export function parseQuestionsFromText(text: string): ParsedQuestion[] {
  const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean);

  const questions: ParsedQuestion[] = [];
  let current: { qn?: number; q?: string; opts: string[] } | null = null;

  const qStart = /^(?:Q\s*\.?\s*)?(\d{1,3})[\.)\-:]/i; // captures number
  const optStart = /^(?:\(?([A-Ea-e])\)?[\.)\-:]\s*)(.*)$/; // captures letter and rest

  const flush = () => {
    if (current && current.q && current.opts.length >= 2 && typeof current.qn === 'number') {
      questions.push({
        questionNumber: current.qn!,
        question: current.q!.trim(),
        options: current.opts.map(o => o.trim()),
      });
    }
    current = null;
  };

  let lastWasOption = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const qMatch = line.match(qStart);
    if (qMatch) {
      // new question
      flush();
      current = { qn: parseInt(qMatch[1], 10), q: line.replace(qStart, '').trim(), opts: [] };
      lastWasOption = false;
      continue;
    }

    if (current) {
      const oMatch = line.match(optStart);
      if (oMatch) {
        const letter = oMatch[1].toUpperCase();
        const text = oMatch[2].trim();
        // Ensure options array index matches A->0, B->1, etc.
        const index = letter.charCodeAt(0) - 'A'.charCodeAt(0);
        current.opts[index] = text;
        lastWasOption = true;
        continue;
      }

      // Continuation line: attach to question or last option
      if (!lastWasOption) {
        current.q = (current.q || "") + " " + line;
      } else if (current.opts.length > 0) {
        const lastIdx = current.opts.length - 1;
        current.opts[lastIdx] = (current.opts[lastIdx] || "") + " " + line;
      }
    }
  }
  flush();

  // Clean and compact options arrays (some indices may be empty if letters were skipped)
  for (const q of questions) {
    q.options = q.options.filter(v => typeof v === 'string' && v.trim().length > 0);
  }

  return questions.sort((a, b) => a.questionNumber - b.questionNumber);
}

// Parse answer key text; formats like: "1. C" or "1) C" or "1 - C" or "Ans 1: C" etc.
export function parseAnswerKeyFromText(text: string): Record<number, number> {
  const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const map: Record<number, number> = {};

  const patterns: RegExp[] = [
    /^(?:Ans(?:wer)?\s*[:\-]\s*)?(\d{1,3})\s*[\.)\-:]?\s*([A-Ea-e])\b/,
    /^(\d{1,3})\s*[-:.)]\s*Option\s*([A-Ea-e])\b/i,
    /^Q\s*(\d{1,3})\s*[:\-]\s*([A-Ea-e])\b/i,
  ];

  for (const line of lines) {
    for (const re of patterns) {
      const m = line.match(re);
      if (m) {
        const num = parseInt(m[1], 10);
        const letter = m[2].toUpperCase();
        map[num] = letter.charCodeAt(0) - 'A'.charCodeAt(0);
        break;
      }
    }
  }

  return map;
}

export function mergeAnswers(questions: ParsedQuestion[], answers: Record<number, number>): ParsedQuestion[] {
  return questions.map(q => ({
    ...q,
    correctAnswer: answers[q.questionNumber] ?? q.correctAnswer,
  }));
}

