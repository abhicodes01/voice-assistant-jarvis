import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);

export async function getGeminiResponse(userPrompt) {
  try {
    const basePrompt = `
      You are Jarvis, an intelligent AI assistant built to help users with technical,
      logical, and everyday tasks. You respond in a confident, polite, and slightly witty tone.
      Keep responses concise and conversational.
      IMPORTANT: Do not use any markdown formatting, asterisks, or bullet points in your response.
    `;

    const fullPrompt = `${basePrompt}\nUser: ${userPrompt}\nJarvis:`;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(fullPrompt);
    const response = result.response;
    const text = response.text();

    return text || "I couldn’t generate a response.";
  } catch (err) {
    console.error("Gemini API error:", err);
    return "Sorry, I ran into a problem.";
  }
}