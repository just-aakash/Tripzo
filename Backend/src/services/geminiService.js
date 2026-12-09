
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
// HELPER: BUILD DATE-WISE TRAVEL SCHEDULE
// ==========================================

const buildTravelSchedule = (startDate, numberOfDays) => {
  if (
    typeof startDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
  ) {
    throw new Error(
      "A valid travel start date is required to generate the itinerary."
    );
  }

  const [year, month, day] = startDate
    .split("-")
    .map(Number);

  // Use UTC to avoid timezone-related date shifting
  const firstDate = new Date(
    Date.UTC(year, month - 1, day)
  );

  // Validate the actual calendar date
  if (
    firstDate.getUTCFullYear() !== year ||
    firstDate.getUTCMonth() !== month - 1 ||
    firstDate.getUTCDate() !== day
  ) {
    throw new Error("Invalid travel start date.");
  }

  const schedule = [];

  for (let index = 0; index < numberOfDays; index++) {
    const currentDate = new Date(firstDate);

    currentDate.setUTCDate(
      firstDate.getUTCDate() + index
    );

    const date = currentDate.toISOString().split("T")[0];

    const dayOfWeek = currentDate.toLocaleDateString(
      "en-IN",
      {
        weekday: "long",
        timeZone: "UTC",
      }
    );

    schedule.push({
      day: index + 1,
      date,
      dayOfWeek,
    });
  }

  return schedule;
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
  // PREPARE TRAVEL DATES
  // ========================================

  const travelSchedule = buildTravelSchedule(
    preferences.startDate,
    Number(preferences.days)
  );

  console.log(
    "Travel schedule:",
    travelSchedule
  );

  // ========================================
  // PREPARE INTELLIGENCE DATA
  // ========================================

  const destinationIntelligence = intelligence || {
    travelDate: preferences.startDate,

    travelDates: travelSchedule.map((item) => item.date),

    weather: {
      available: false,
      current: null,
      forecast: [],
      tripForecast: travelSchedule.map((item) => ({
        date: item.date,
        available: false,
        weather: null,
        message: "Weather forecast is unavailable.",
      })),
      forecastCoverage: {
        available: false,
        availableFrom: null,
        availableUntil: null,
        requestedDates: travelSchedule.map(
          (item) => item.date
        ),
        unavailableDates: travelSchedule.map(
          (item) => item.date
        ),
      },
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
EXACT TRAVEL SCHEDULE
========================================

${JSON.stringify(travelSchedule, null, 2)}

IMPORTANT DATE INSTRUCTIONS:

- The user has selected a specific travel start date.
- Follow the supplied travel schedule exactly.
- Day 1 must use the first supplied date.
- Each subsequent itinerary day must use its corresponding supplied date.
- Never substitute today's date for the selected travel date.
- Never change the order of the supplied dates.
- Use the supplied weekday information when planning activities.
- Consider whether each day falls on a weekday or weekend.
- Do not invent special events, festivals, holidays or closures.
- If you do not have verified opening-day information, do not claim that an attraction is closed on a particular weekday.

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
   - Selected travel dates.
   - Weekday and weekend information.
   - Weather information.
   - Crowd estimates.
   - Available attractions and nearby facilities.

3. DATE-AWARE PLANNING:

   - Every itinerary day must correspond to the supplied travel schedule.
   - Include the correct date in YYYY-MM-DD format.
   - Include the correct weekday.
   - Consider weekend crowd patterns when arranging activities.
   - Use the supplied crowd estimates for the selected travel date.
   - Do not use the current date as a substitute for the selected travel date.
   - Do not invent date-specific events or operating schedules.

   4. WEATHER-AWARE PLANNING:

       - Use the supplied current weather and forecast when available.
       - Give priority to weather.tripForecast when planning individual itinerary days.
       - Match each tripForecast entry with the corresponding itinerary date.
       - If tripForecast[].available is true, use its weather information for that date.
       - If tripForecast[].available is false, do not make any specific weather predictions for that date.
       - Use weather.forecastCoverage to understand which travel dates have forecast coverage.
       - Prefer suitable outdoor activities during favourable forecast conditions.
       - If rain or other unfavourable conditions are forecast, consider indoor attractions.
       - Do not schedule outdoor activities during periods of expected heavy rain when suitable alternatives exist.
       - Never invent weather conditions for dates beyond the available forecast.
       - Current weather describes current conditions, not necessarily future trip conditions.
       - Do not assume current weather will remain the same on the travel dates.
       - If weather data is unavailable, generate the itinerary normally without making weather claims.

5. CROWD-AWARE PLANNING:

   - Use the supplied hourly crowd estimates and best visiting slots.
   - Prefer lower-crowd visiting windows where practical.
   - Avoid expected peak periods when an alternative visiting time is available.
   - Treat the crowd information as an ESTIMATE based on the supplied estimation engine.
   - Never describe estimated crowd levels as verified live visitor counts.
   - Do not invent attraction-specific crowd data when only destination-level crowd information is supplied.
   - Consider whether each selected date is a weekday or weekend.
   - The supplied crowd information is an estimate for the requested travel date, not a live measurement for every attraction.

6. NEARBY PLACE PLANNING:

   - Prefer relevant attractions from the supplied OpenStreetMap data.
   - Consider their distance and geographical location.
   - Arrange attractions in a sensible geographical and chronological order.
   - Avoid unnecessary backtracking.
   - Include restaurants where appropriate.
   - Nearby essentials such as hospitals, pharmacies, ATMs, parking and police stations are primarily useful travel information.
   - Do not treat every essential facility as a sightseeing stop.
   - Do not invent coordinates, addresses, opening hours or exact ticket prices.
   - If suggesting a place not present in the supplied nearby places, identify it as an AI suggestion.

7. PRACTICAL ITINERARY:

   - Include realistic visit durations and suggested times.
   - Avoid scheduling too many activities in one day.
   - Consider reasonable travel time between activities.
   - Include useful travel notes.
   - Do not claim that a route or journey duration is verified unless supplied data supports it.
   - Use available information without fabricating missing details.

8. If any intelligence source is unavailable, continue planning using the remaining information.

9. Include practical travel tips and explain important planning decisions in rulesApplied.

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
      "date": "YYYY-MM-DD",
      "dayOfWeek": "Sunday",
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
- Every itinerary day must have the exact date and weekday from the supplied travel schedule.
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
  // APPLY EXACT TRAVEL DATES
  // ========================================

  // Use our calculated schedule as the source of truth.
  // This prevents incorrect dates from Gemini responses.

  itinerary.days = itinerary.days.map((day, index) => ({
    ...day,
    day: index + 1,
    date: travelSchedule[index].date,
    dayOfWeek: travelSchedule[index].dayOfWeek,
  }));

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
    "Travel start date:",
    preferences.startDate
  );

  console.log(
    "Travel schedule:",
    travelSchedule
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
