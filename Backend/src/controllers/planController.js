const Destination = require("../models/Destination");

const {
  generateItinerary,
} = require("../services/geminiService");

const {
  getNearbyPlaces,
} = require("../services/placesService");

const {
  calculateTripBudget,
} = require("../services/costService");

const generatePlan = async (req, res) => {
  try {
    const {
      destinationId,
      days,
      budget,
      travellers,
      travelStyle,
      interests,
    } = req.body;

    // ---------------------------------------
    // 1. Validate user input
    // ---------------------------------------

    const numberOfDays = Number(days);
    const numberOfTravellers = Number(travellers);

    if (
      !destinationId ||
      !Number.isInteger(numberOfDays) ||
      numberOfDays < 1 ||
      numberOfDays > 14 ||
      !budget ||
      !Number.isInteger(numberOfTravellers) ||
      numberOfTravellers < 1 ||
      numberOfTravellers > 20 ||
      !travelStyle
    ) {
      return res.status(400).json({
        success: false,
<<<<<<< Updated upstream
        message: "Planning details are required.",
=======
        message: "Please provide valid travel planning details.",
>>>>>>> Stashed changes
      });
    }

    // ---------------------------------------
    // 2. Find destination in MongoDB
    // ---------------------------------------

    const destination =
      await Destination.findById(destinationId);

    if (!destination) {
      return res.status(404).json({
        success: false,
        message: "Destination not found.",
      });
    }

    // ---------------------------------------
    // 3. Prepare preferences
    // ---------------------------------------

    const selectedInterests = Array.isArray(interests)
      ? interests
          .filter((item) => typeof item === "string")
          .slice(0, 15)
      : [];

    const preferences = {
      days: numberOfDays,
      budget,
      travellers: numberOfTravellers,
      travelStyle,
      interests: selectedInterests,
    };

    // ---------------------------------------
       // 4. Fetch and optimize nearby places
       // ---------------------------------------

       let nearbyPlaces = [];
       let aiNearbyPlaces = [];

       const latitude = Number(destination.latitude);
       const longitude = Number(destination.longitude);

       if (
         Number.isFinite(latitude) &&
         Number.isFinite(longitude)
       ) {
         try {
           // Fetch all nearby places from OpenStreetMap
           nearbyPlaces = await getNearbyPlaces(
             latitude,
             longitude,
             5000
           );

           // Keep complete data for backend calculations
           console.log(
             "Total nearby places received:",
             nearbyPlaces.length
           );

           // Prioritize tourist attractions and restaurants
           const relevantPlaces = nearbyPlaces.filter(
             (place) =>
               ["attraction", "museum", "viewpoint", "restaurant"].includes(
                 place.type
               )
           );

           // Limit the number of places sent to Gemini
           aiNearbyPlaces = relevantPlaces
             .slice(0, 15)
             .map((place) => ({
               id: place.id,
               name: place.name,
               type: place.type,
               category: place.category,
               latitude: place.latitude,
               longitude: place.longitude,
               distance: place.distance,
               openingHours: place.openingHours || "",
               fee: place.fee,
               price: place.price,
             }));

           console.log(
             "Places sent to Gemini:",
             aiNearbyPlaces.length
           );

         } catch (placesError) {
           console.error(
             "Nearby places could not be fetched:",
             placesError.message
           );

           nearbyPlaces = [];
           aiNearbyPlaces = [];
         }
       }

    // ---------------------------------------
    // 5. Generate itinerary using Gemini
    // ---------------------------------------

    const aiItinerary = await generateItinerary({
      destination: {
        id: destination._id.toString(),
        name: destination.name,
        city: destination.city,
        state: destination.state,
        country: destination.country,
        description: destination.description,
        categories: destination.categories || [],
        latitude: destination.latitude,
        longitude: destination.longitude,
      },
      preferences,
      nearbyPlaces: aiNearbyPlaces,
    });

    // ---------------------------------------
    // 6. Calculate budget using backend service
    // ---------------------------------------

    const tripBudget = calculateTripBudget({
      destination,
      nearbyPlaces,
      days: numberOfDays,
      travellers: numberOfTravellers,
    });

    const budgetBreakdown = {
      available: tripBudget.daily.available,

      accommodation: tripBudget.daily.accommodation,
      food: tripBudget.daily.food,
      transport: tripBudget.daily.transport,
      attractions: tripBudget.daily.attractions,
      miscellaneous: tripBudget.daily.miscellaneous,

      daily: tripBudget.daily.daily,
      trip: tripBudget.trip,

      currency: tripBudget.currency,
      confidence: tripBudget.confidence,
      methodology: tripBudget.daily.methodology,
    };

    // ---------------------------------------
    // 7. Build final response
    // ---------------------------------------

    const plan = {
      generation: "gemini",

      destination: {
        id: destination._id,
        name: destination.name,
        city: destination.city,
        state: destination.state,
        country: destination.country,
        description: destination.description,
        image: destination.image,
        latitude: destination.latitude,
        longitude: destination.longitude,
      },

      preferences,

      summary: aiItinerary.summary || "",

      days: aiItinerary.days,

      travelTips: Array.isArray(aiItinerary.travelTips)
        ? aiItinerary.travelTips
        : [],

      budgetBreakdown,

      rulesApplied: Array.isArray(aiItinerary.rulesApplied)
        ? aiItinerary.rulesApplied
        : [],

      nearbyPlacesCount: nearbyPlaces.length,

      generatedAt: new Date().toISOString(),

      message: "Your AI travel itinerary was generated successfully.",
    };

    return res.status(200).json({
      success: true,
      plan,
    });

  } catch (error) {
    console.error("Generate plan error:", error);

    return res.status(500).json({
      success: false,
<<<<<<< Updated upstream
      message: "Unable to generate plan.",
=======
      message: "Unable to generate your AI travel itinerary.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
>>>>>>> Stashed changes
    });
  }
};

module.exports = {
  generatePlan,
};
