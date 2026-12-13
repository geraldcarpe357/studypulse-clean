import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: Request) {
  try {
    const { notes } = await req.json();
    if (!notes?.trim()) {
      return NextResponse.json({ error: "Please paste some study notes first." }, { status: 400 });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Turn these study notes into a concise summary, 4 study flashcards, and 3 multiple-choice quiz questions:\n\n${notes}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.ARRAY, items: { type: Type.STRING } },
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  front: { type: Type.STRING },
                  back: { type: Type.STRING },
                },
                required: ["front", "back"],
              },
            },
            quiz: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  answerIndex: { type: Type.INTEGER },
                },
                required: ["question", "options", "answerIndex"],
              },
            },
          },
          required: ["summary", "flashcards", "quiz"],
        },
      },
    });

    return NextResponse.json(JSON.parse(response.text || "{}"));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate study kit";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}