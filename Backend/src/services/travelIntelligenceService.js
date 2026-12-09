
const {
  getWeatherByCoordinates,
  getForecastByCoordinates,
} = require("./weatherService");

const {
  getCrowdEstimation,
} = require("./crowdService");

// ==========================================
// HELPER: PREPARE WEATHER FORECAST
// ==========================================

const prepareForecast = (forecastData) => {
  if (!Array.isArray(forecastData?.list)) {
    return [];
  }

  const dailyForecast = {};

  forecastData.list.forEach((item) => {
    const date = item.dt_txt?.split(" ")[0];

    if (!date || !item.main) {
      return;
    }

    if (!dailyForecast[date]) {
      dailyForecast[date] = {
        date,
        minimumTemperature: item.main.temp_min,
        maximumTemperature: item.main.temp_max,
        conditions: [],
        precipitationProbability: 0,
      };
    }

    const day = dailyForecast[date];

    day.minimumTemperature = Math.min(
      day.minimumTemperature,
      item.main.temp_min
    );

    day.maximumTemperature = Math.max(
      day.maximumTemperature,
      item.main.temp_max
    );

    if (item.weather?.[0]?.description) {
      day.conditions.push(
        item.weather[0].description
      );
    }

    day.precipitationProbability = Math.max(
      day.precipitationProbability,
      Number(item.pop || 0)
    );
  });

  return Object.values(dailyForecast).map((day) => ({
    ...day,
    conditions: [...new Set(day.conditions)],
    precipitationProbability: Math.round(
      day.precipitationProbability * 100
    ),
  }));
};

// ==========================================
// HELPER: PREPARE CURRENT WEATHER
// ==========================================

const prepareCurrentWeather = (weather) => {
  if (!weather) {
    return null;
  }

  return {
    temperature: weather.main?.temp,
    feelsLike: weather.main?.feels_like,
    humidity: weather.main?.humidity,
    condition: weather.weather?.[0]?.main || "",
    description:
      weather.weather?.[0]?.description || "",
    windSpeed: weather.wind?.speed,
    rain: weather.rain?.["1h"] || 0,
    city: weather.name || "",
  };
};

// ==========================================
// HELPER: GENERATE TRAVEL DATE SCHEDULE
// ==========================================

const buildTravelDateSchedule = (
  startDate,
  numberOfDays
) => {
  if (
    typeof startDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
  ) {
    return [];
  }

  const [year, month, day] = startDate
    .split("-")
    .map(Number);

  const firstDate = new Date(
    Date.UTC(year, month - 1, day)
  );

  if (
    firstDate.getUTCFullYear() !== year ||
    firstDate.getUTCMonth() !== month - 1 ||
    firstDate.getUTCDate() !== day
  ) {
    return [];
  }

  const schedule = [];

  for (let index = 0; index < numberOfDays; index++) {
    const currentDate = new Date(firstDate);

    currentDate.setUTCDate(
      firstDate.getUTCDate() + index
    );

    schedule.push(
      currentDate.toISOString().split("T")[0]
    );
  }

  return schedule;
};

// ==========================================
// HELPER: MATCH FORECAST WITH TRAVEL DATES
// ==========================================

const prepareTravelDateForecast = (
  forecast,
  travelDates
) => {
  return travelDates.map((date) => {
    const matchingForecast = forecast.find(
      (item) => item.date === date
    );

    if (!matchingForecast) {
      return {
        date,
        available: false,
        weather: null,
        message:
          "Weather forecast is not available for this travel date.",
      };
    }

    return {
      date,
      available: true,
      weather: matchingForecast,
      message:
        "Weather forecast is available for this travel date.",
    };
  });
};

// ==========================================
// MAIN: GET DESTINATION INTELLIGENCE
// ==========================================

const getDestinationIntelligence = async ({
  destination,
  nearbyPlaces = [],
  startDate,
  days = 1,
}) => {
  const latitude = Number(destination.latitude);
  const longitude = Number(destination.longitude);

  const hasCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const numberOfDays = Number(days);

  const travelDates = buildTravelDateSchedule(
    startDate,
    Number.isInteger(numberOfDays) &&
      numberOfDays > 0
      ? numberOfDays
      : 1
  );

  const intelligence = {
    travelDate: startDate || null,

    travelDates,

    weather: {
      available: false,
      current: null,
      forecast: [],
      tripForecast: [],
      forecastCoverage: {
        available: false,
        availableFrom: null,
        availableUntil: null,
        requestedDates: travelDates,
        unavailableDates: travelDates,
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
      totalCount: nearbyPlaces.length,
    },

    warnings: [],
  };

  // ========================================
  // 1. COLLECT WEATHER INFORMATION
  // ========================================

  if (hasCoordinates) {
    const weatherResults = await Promise.allSettled([
      getWeatherByCoordinates(latitude, longitude),
      getForecastByCoordinates(latitude, longitude),
    ]);

    const currentWeather = weatherResults[0];
    const forecastWeather = weatherResults[1];

    if (currentWeather.status === "fulfilled") {
      intelligence.weather.current =
        prepareCurrentWeather(currentWeather.value);
    } else {
      intelligence.warnings.push(
        "Current weather information is unavailable."
      );

      console.error(
        "Current weather intelligence error:",
        currentWeather.reason?.message
      );
    }

    if (forecastWeather.status === "fulfilled") {
      intelligence.weather.forecast =
        prepareForecast(forecastWeather.value);

      // Match available weather forecast with
      // the dates selected by the user.

      intelligence.weather.tripForecast =
        prepareTravelDateForecast(
          intelligence.weather.forecast,
          travelDates
        );

      const availableForecastDates =
        intelligence.weather.forecast.map(
          (item) => item.date
        );

      const unavailableDates =
        intelligence.weather.tripForecast
          .filter((item) => !item.available)
          .map((item) => item.date);

      intelligence.weather.forecastCoverage = {
        available:
          availableForecastDates.length > 0,

        availableFrom:
          availableForecastDates.length > 0
            ? availableForecastDates[0]
            : null,

        availableUntil:
          availableForecastDates.length > 0
            ? availableForecastDates[
                availableForecastDates.length - 1
              ]
            : null,

        requestedDates: travelDates,

        unavailableDates,
      };

      if (unavailableDates.length > 0) {
        intelligence.warnings.push(
          "Weather forecasts are not available for all selected travel dates. Unavailable dates will not be assigned invented weather conditions."
        );
      }
    } else {
      intelligence.warnings.push(
        "Weather forecast information is unavailable."
      );

      console.error(
        "Weather forecast intelligence error:",
        forecastWeather.reason?.message
      );

      intelligence.weather.tripForecast =
        travelDates.map((date) => ({
          date,
          available: false,
          weather: null,
          message:
            "Weather forecast could not be retrieved for this date.",
        }));
    }

    intelligence.weather.available = Boolean(
      intelligence.weather.current ||
      intelligence.weather.forecast.length
    );
  } else {
    intelligence.warnings.push(
      "Weather information could not be collected because destination coordinates are missing."
    );
  }

  // ========================================
  // 2. COLLECT CROWD INFORMATION
  // ========================================

  try {
    const crowdData = await getCrowdEstimation(
      destination._id.toString(),
      startDate
    );

    intelligence.crowd = {
      available: true,
      data: {
        requestedDate: startDate || null,
        currentCrowd: crowdData.currentCrowd,
        hourlyCrowd: crowdData.hourlyCrowd,
        bestVisitingSlots: crowdData.bestVisitingSlots,
        dayComparison: crowdData.dayComparison,
        factors: crowdData.factors,
        dataSource: crowdData.dataSource,
        dataType: "estimated",
      },
    };
  } catch (error) {
    console.error(
      "Crowd intelligence error:",
      error.message
    );

    intelligence.warnings.push(
      "Crowd estimation is currently unavailable."
    );
  }

  // ========================================
  // 3. ORGANIZE NEARBY PLACES
  // ========================================

  intelligence.nearbyPlaces.attractions =
    nearbyPlaces
      .filter((place) =>
        ["attraction", "museum", "viewpoint"].includes(
          place.type
        )
      )
      .slice(0, 20);

  intelligence.nearbyPlaces.restaurants =
    nearbyPlaces
      .filter((place) => place.type === "restaurant")
      .slice(0, 15);

  intelligence.nearbyPlaces.essentials =
    nearbyPlaces
      .filter((place) =>
        [
          "hospital",
          "pharmacy",
          "atm",
          "parking",
          "police",
        ].includes(place.type)
      )
      .slice(0, 20);

  // ========================================
  // 4. RETURN COMPLETE INTELLIGENCE
  // ========================================

  return intelligence;
};

module.exports = {
  getDestinationIntelligence,
};
