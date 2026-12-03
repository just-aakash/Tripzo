
let geminiClient = null;

// ==========================================
// INITIALIZE GEMINI CLIENT
// ==========================================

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

// ==========================================
// IDENTIFY TEMPORARY GEMINI ERRORS
// ==========================================

const isTemporaryError = (error) => {
  const status = Number(error.status || error.code);

  return [429, 500, 502, 503, 504].includes(status);
};

// ==========================================
// WAIT BEFORE RETRYING
// ==========================================

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

// ==========================================
// GENERATE CONTENT WITH AUTOMATIC RETRIES
// ==========================================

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

// ==========================================
// GENERATE AI TRAVEL ITINERARY AND BUDGET
// ==========================================

const generateItinerary = async ({
  destination,
  preferences,
  nearbyPlaces,
  intelligence,
}) => {
  const ai = await getGeminiClient();

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL;

  console.log("Primary Gemini model:", model);

  // ========================================
  // PREPARE INTELLIGENCE DATA
  // ========================================

  const destinationIntelligence = intelligence || {
    weather: {
      available: false,
      current: null,
      forecast: [],
    },

    crowd: {
      available: false,
      data: null,
    },

    nearbyPlaces: {
      attractions: [],
      restaurants: [],
      essentials: [],
      totalCount: 0,
    },

    warnings: [
      "Destination intelligence was not available.",
    ],
  };

  // ========================================
  // GEMINI PROMPT
  // ========================================

  const prompt = `
You are TravelMate AI, an intelligent and practical travel planner for tourists visiting destinations in India.

Your job is to generate a personalised travel itinerary AND an indicative trip budget.

You must use the supplied destination intelligence to make the itinerary more practical, weather-aware, crowd-aware and geographically sensible.

========================================
DESTINATION
========================================

${JSON.stringify(destination, null, 2)}

========================================
TRAVELLER PREFERENCES
========================================

${JSON.stringify(preferences, null, 2)}

========================================
NEARBY PLACES FROM OPENSTREETMAP
========================================

${JSON.stringify(nearbyPlaces || [], null, 2)}

========================================
DESTINATION INTELLIGENCE
========================================

${JSON.stringify(destinationIntelligence, null, 2)}

========================================
INTELLIGENT PLANNING RULES
========================================

1. Create exactly ${preferences.days} days.

2. Personalise the itinerary using:
   - Destination information.
   - Traveller budget.
   - Number of travellers.
   - Travel style.
   - Interests.
   - Weather information.
   - Crowd estimates.
   - Available attractions and nearby facilities.

3. WEATHER-AWARE PLANNING:

   - Use the supplied current weather and forecast when available.
   - Prefer suitable outdoor activities during favourable weather.
   - If rain or other unfavourable conditions are forecast, consider indoor attractions.
   - Do not schedule outdoor activities during periods of expected heavy rain when suitable alternatives exist.
   - Use the forecast only for dates actually covered by the supplied forecast.
   - Never invent weather conditions for dates beyond the available forecast.
   - Current weather describes the current conditions, not necessarily future trip conditions.
   - If weather data is unavailable, generate the itinerary normally without making weather claims.

4. CROWD-AWARE PLANNING:

   - Use the supplied hourly crowd estimates and best visiting slots.
   - Prefer lower-crowd visiting windows where practical.
   - Avoid expected peak periods when an alternative visiting time is available.
   - Treat the crowd information as an ESTIMATE based on the supplied estimation engine.
   - Never describe estimated crowd levels as verified live visitor counts.
   - Do not invent attraction-specific crowd data when only destination-level crowd information is supplied.

5. NEARBY PLACE PLANNING:

   - Prefer relevant attractions from the supplied OpenStreetMap data.
   - Consider their distance and geographical location.
   - Arrange attractions in a sensible geographical and chronological order.
   - Avoid unnecessary backtracking.
   - Include restaurants where appropriate.
   - Nearby essentials such as hospitals, pharmacies, ATMs, parking and police stations are primarily useful travel information.
   - Do not treat every essential facility as a sightseeing stop.
   - Do not invent coordinates, addresses, opening hours or exact ticket prices.
   - If suggesting a place not present in the supplied nearby places, identify it as an AI suggestion.

6. PRACTICAL ITINERARY:

   - Include realistic visit durations and suggested times.
   - Avoid scheduling too many activities in one day.
   - Consider reasonable travel time between activities.
   - Include useful travel notes.
   - Do not claim that a route or journey duration is verified unless supplied data supports it.
   - Use available information without fabricating missing details.

7. If any intelligence source is unavailable, continue planning using the remaining information.

8. Include practical travel tips and explain important planning decisions in rulesApplied.

========================================
BUDGET RULES
========================================

1. Generate an approximate budget for the WHOLE GROUP for the COMPLETE trip, in INR.

2. Use the destination, trip length, number of travellers, selected budget, travel style and planned itinerary.

3. Give minimum, typical and maximum estimates for:
   - Total trip cost.
   - Per-person trip cost.
   - Daily group cost.

4. Give minimum, typical and maximum estimates for:
   - Accommodation.
   - Food.
   - Transport.
   - Attractions.
   - Miscellaneous.

5. All total and breakdown amounts must cover the WHOLE GROUP, not one traveller.

6. perPerson must be the corresponding total divided by the number of travellers.

7. daily must be the whole-group total divided by the number of days.

8. Keep arithmetic internally consistent:
   - Breakdown minimum values should approximately add up to total.minimum.
   - Breakdown typical values should approximately add up to total.typical.
   - Breakdown maximum values should approximately add up to total.maximum.

9. Per-person and daily figures should agree with the totals.

10. Use reasonable destination-specific assumptions.

11. Do not claim estimates are live, verified or exact prices.

12. Do not invent precise vendor quotations.

13. If information is uncertain, provide a sensible range and explain assumptions.

14. Confidence must be "low", "moderate" or "high".

========================================
RETURN ONLY VALID JSON
========================================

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

Allowed crowdLevel values:
- low
- medium
- high

Allowed source values:
- nearby_data
- ai_suggestion

IMPORTANT:
- Do not add extra top-level properties.
- Do not return Markdown.
- Return exactly the requested number of itinerary days.
- All budget values must be numeric.
- Do not fabricate weather or crowd information.
`;

  // ========================================
  // GENERATE USING PRIMARY GEMINI MODEL
  // ========================================

  let response;

  try {
    response = await generateWithRetry(
      ai,
      model,
      prompt
    );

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

  // ========================================
  // EXTRACT GEMINI RESPONSE
  // ========================================

  const responseText = response.text;

  if (!responseText) {
    throw new Error("Gemini returned an empty response.");
  }

  let itinerary;

  try {
    itinerary = JSON.parse(responseText);

  } catch (error) {
    console.error(
      "Gemini JSON parsing failed:",
      responseText
    );

    throw new Error(
      "Gemini returned an invalid itinerary format."
    );
  }

  // ========================================
  // VALIDATE ITINERARY
  // ========================================

  if (
    !itinerary ||
    !Array.isArray(itinerary.days) ||
    itinerary.days.length !== Number(preferences.days)
  ) {
    throw new Error(
      "Gemini returned an incomplete itinerary."
    );
  }

  // ========================================
  // VALIDATE BUDGET ESTIMATE
  // ========================================

  if (
    !itinerary.budgetEstimate ||
    !itinerary.budgetEstimate.total ||
    !itinerary.budgetEstimate.breakdown
  ) {
    throw new Error(
      "Gemini returned an incomplete budget estimate."
    );
  }

  console.log(
    "Gemini generated itinerary using destination intelligence."
  );

  console.log(
    "Weather available:",
    destinationIntelligence.weather.available
  );

  console.log(
    "Crowd information available:",
    destinationIntelligence.crowd.available
  );

  return itinerary;
};

module.exports = {
  generateItinerary,
};
