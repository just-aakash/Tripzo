let geminiClient = null;

// Initialize Gemini only when required
const getGeminiClient = async () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is missing from the backend .env file."
    );
  }

  if (!geminiClient) {
    const { GoogleGenAI } = await import("@google/genai");

    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  return geminiClient;
};

// Identify temporary Gemini API errors
const isTemporaryError = (error) => {
  const status = Number(error.status || error.code);

  return [429, 500, 502, 503, 504].includes(status);
};

// Wait before retrying
const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

// Generate content with automatic retries
const generateWithRetry = async (ai, model, prompt) => {
  const maxRetries = 3;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      console.log(
        `Gemini request: ${model} | Attempt ${attempt + 1}/${maxRetries + 1}`
      );

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      return response;
    } catch (error) {
      if (!isTemporaryError(error) || attempt === maxRetries) {
        throw error;
      }

      const delay = 2000 * Math.pow(2, attempt);

      console.warn(
        `Gemini temporarily unavailable. Retrying in ${delay / 1000} seconds...`
      );

      await wait(delay);
    }
  }
};

// Generate an AI travel itinerary and budget
const generateItinerary = async ({
  destination,
  preferences,
  nearbyPlaces,
}) => {
  const ai = await getGeminiClient();

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL;

  console.log("Primary Gemini model:", model);

  const prompt = `
You are TravelMate AI, an intelligent travel planner for tourists visiting destinations in India.

Generate a practical, personalised travel itinerary AND an indicative trip budget in one response.

DESTINATION:
${JSON.stringify(destination, null, 2)}

TRAVELLER PREFERENCES:
${JSON.stringify(preferences, null, 2)}

AVAILABLE NEARBY PLACES FROM OPENSTREETMAP:
${JSON.stringify(nearbyPlaces, null, 2)}

ITINERARY RULES:

1. Create exactly ${preferences.days} days.
2. Personalise the itinerary using the traveller's budget, interests, travel style and group size.
3. Arrange activities in a sensible geographical and chronological order.
4. Prefer the supplied nearby places when relevant.
5. Do not invent coordinates, addresses, opening hours or exact ticket prices.
6. If suggesting a place not present in the supplied nearby places, identify it as an AI suggestion.
7. Include realistic visit durations and suggested times.
8. Avoid scheduling too many activities in one day.
9. Include practical travel tips and planning decisions.

BUDGET RULES:

1. Generate an approximate budget for the WHOLE GROUP for the COMPLETE trip, in INR.
2. Use the destination, trip length, number of travellers, selected budget, travel style and planned itinerary.
3. Give minimum, typical and maximum estimates for total, perPerson and daily.
4. Give minimum, typical and maximum estimates for accommodation, food, transport, attractions and miscellaneous.
5. All total and breakdown amounts must cover the WHOLE GROUP, not one traveller.
6. perPerson must be the corresponding total divided by the number of travellers.
7. daily must be the whole-group daily cost (total divided by number of days).
8. Keep arithmetic internally consistent: breakdown typical values should approximately add up to total.typical. Do the same for minimum and maximum.
9. Per-person and daily figures should agree with the totals.
10. Use reasonable destination-specific assumptions.
11. Do not claim estimates are live, verified or exact prices.
12. Do not invent precise vendor quotations.
13. If information is uncertain, provide a sensible range and explain assumptions.
14. Confidence must be "low", "moderate" or "high".

RETURN ONLY VALID JSON.

Use exactly this structure:

{
  "summary": "A short personalised trip summary",
  "days": [
    {
      "day": 1,
      "title": "Day title",
      "description": "Description of the day",
      "stops": [
        {
          "title": "Place name",
          "category": "attraction",
          "time": "09:00 AM",
          "duration": "1.5 hours",
          "notes": "Why the traveller should visit",
          "crowdLevel": "medium",
          "source": "nearby_data"
        }
      ],
      "travelNotes": "Practical travel advice"
    }
  ],
  "travelTips": [
    "Travel tip"
  ],
  "rulesApplied": [
    "Explanation of a planning decision"
  ],
  "budgetEstimate": {
    "currency": "INR",
    "total": {
      "minimum": 0,
      "typical": 0,
      "maximum": 0
    },
    "perPerson": {
      "minimum": 0,
      "typical": 0,
      "maximum": 0
    },
    "daily": {
      "minimum": 0,
      "typical": 0,
      "maximum": 0
    },
    "breakdown": {
      "accommodation": {
        "minimum": 0,
        "typical": 0,
        "maximum": 0
      },
      "food": {
        "minimum": 0,
        "typical": 0,
        "maximum": 0
      },
      "transport": {
        "minimum": 0,
        "typical": 0,
        "maximum": 0
      },
      "attractions": {
        "minimum": 0,
        "typical": 0,
        "maximum": 0
      },
      "miscellaneous": {
        "minimum": 0,
        "typical": 0,
        "maximum": 0
      }
    },
    "assumptions": [
      "Budget assumption"
    ],
    "confidence": "moderate"
  }
}

Allowed crowdLevel values: low, medium, high.
Allowed source values: nearby_data, ai_suggestion.
`;

  let response;

  // First try the primary model
  try {
    response = await generateWithRetry(ai, model, prompt);
  } catch (primaryError) {
    console.error(
      "Primary Gemini model failed:",
      primaryError.message
    );

    // Use fallback only when configured and different
    if (
      !fallbackModel ||
      fallbackModel === model ||
      !isTemporaryError(primaryError)
    ) {
      throw primaryError;
    }

    console.warn(
      `Switching to fallback Gemini model: ${fallbackModel}`
    );

    response = await generateWithRetry(
      ai,
      fallbackModel,
      prompt
    );
  }

  const responseText = response.text;

  if (!responseText) {
    throw new Error("Gemini returned an empty response.");
  }

  let itinerary;

  try {
    itinerary = JSON.parse(responseText);
  } catch (error) {
    console.error("Gemini JSON parsing failed:", responseText);

    throw new Error("Gemini returned an invalid itinerary format.");
  }

  // Preserve original day-count validation
  if (
    !itinerary ||
    !Array.isArray(itinerary.days) ||
    itinerary.days.length !== Number(preferences.days)
  ) {
    throw new Error("Gemini returned an incomplete itinerary.");
  }

  // Validate Gemini budget response
  if (
    !itinerary.budgetEstimate ||
    !itinerary.budgetEstimate.total ||
    !itinerary.budgetEstimate.breakdown
  ) {
    throw new Error("Gemini returned an incomplete budget estimate.");
  }

  return itinerary;
};

module.exports = {
  generateItinerary,
};
