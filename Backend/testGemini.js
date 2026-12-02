
require("dotenv").config();

async function testGemini() {
  try {
    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const model =
      process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    console.log("Testing model:", model);

    const response = await ai.models.generateContent({
      model: model,
      contents: "Reply with only the word SUCCESS.",
    });

    console.log("Gemini response:", response.text);
  } catch (error) {
    console.error("Gemini test failed:");
    console.error(error);
  }
}

testGemini();
