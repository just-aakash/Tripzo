
require("dotenv").config();

const {
  generateItinerary,
} = require("./src/services/geminiService");

async function testItinerary() {
  try {
    console.log("Testing full itinerary generation...");

    const result = await generateItinerary({
      destination: {
        name: "Agra",
        country: "India",
        state: "Uttar Pradesh",
        description: "A historic city famous for the Taj Mahal.",
        latitude: 27.1767,
        longitude: 78.0081,
      },

      preferences: {
        days: 2,
        budget: "medium",
        travellers: 2,
        travelStyle: "relaxed",
        interests: ["history", "food", "nature"],
      },

      nearbyPlaces: [],
    });

    console.log("ITINERARY GENERATED SUCCESSFULLY!");
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error("ITINERARY TEST FAILED:");
    console.error(error);
  }
}

testItinerary();
