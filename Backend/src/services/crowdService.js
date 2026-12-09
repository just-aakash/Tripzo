
const mongoose = require("mongoose");
const Destination = require("../models/Destination");
const CrowdData = require("../models/CrowdData");

/**
 * Hourly crowd distribution curves (8 AM to 8 PM)
 * Keyed by time of day
 */
const HOURLY_FACTORS = {
  8: { label: "8:00 AM", short: "8 AM", baseWeight: 0.35 },
  9: { label: "9:00 AM", short: "9 AM", baseWeight: 0.5 },
  10: { label: "10:00 AM", short: "10 AM", baseWeight: 0.7 },
  11: { label: "11:00 AM", short: "11 AM", baseWeight: 0.85 },
  12: { label: "12:00 PM", short: "12 PM", baseWeight: 0.95 },
  13: { label: "1:00 PM", short: "1 PM", baseWeight: 1.0 },
  14: { label: "2:00 PM", short: "2 PM", baseWeight: 0.95 },
  15: { label: "3:00 PM", short: "3 PM", baseWeight: 0.9 },
  16: { label: "4:00 PM", short: "4 PM", baseWeight: 0.8 },
  17: { label: "5:00 PM", short: "5 PM", baseWeight: 0.7 },
  18: { label: "6:00 PM", short: "6 PM", baseWeight: 0.6 },
  19: { label: "7:00 PM", short: "7 PM", baseWeight: 0.45 },
  20: { label: "8:00 PM", short: "8 PM", baseWeight: 0.35 },
};

/**
 * HELPER: Parse travel date safely.
 *
 * Expected format: YYYY-MM-DD
 * Creates a local date to avoid UTC date shifting.
 */
const parseTravelDate = (startDate) => {
  if (!startDate) {
    return new Date();
  }

  if (
    typeof startDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
  ) {
    throw new Error("Invalid travel date format.");
  }

  const [year, month, day] = startDate
    .split("-")
    .map(Number);

  const travelDate = new Date(year, month - 1, day);

  // Ensure the supplied date actually exists
  if (
    travelDate.getFullYear() !== year ||
    travelDate.getMonth() !== month - 1 ||
    travelDate.getDate() !== day
  ) {
    throw new Error("Invalid travel date.");
  }

  return travelDate;
};

/**
 * Explainable Crowd Estimation Engine
 *
 * @param {string} destinationIdentifier
 * @param {string} startDate - YYYY-MM-DD
 */
const getCrowdEstimation = async (
  destinationIdentifier,
  startDate
) => {
  let destination = null;

  // ========================================
  // 1. FIND DESTINATION
  // ========================================

  if (mongoose.Types.ObjectId.isValid(destinationIdentifier)) {
    destination = await Destination.findById(
      destinationIdentifier
    );
  }

  if (!destination) {
    destination = await Destination.findOne({
      name: {
        $regex: new RegExp(
          `^${destinationIdentifier}$`,
          "i"
        ),
      },
    });
  }

  if (!destination) {
    throw new Error("Destination not found.");
  }

  // ========================================
  // 2. GET SELECTED TRAVEL DATE
  // ========================================

  const now = new Date();

  // If no date is supplied, retain today's behavior
  const travelDate = parseTravelDate(startDate);

  const year = travelDate.getFullYear();
  const currentMonth = travelDate.getMonth() + 1;

  // 0 = Sunday, 6 = Saturday
  const dayOfWeek = travelDate.getDay();

  const isWeekend =
    dayOfWeek === 0 || dayOfWeek === 6;

  const isToday =
    travelDate.getFullYear() === now.getFullYear() &&
    travelDate.getMonth() === now.getMonth() &&
    travelDate.getDate() === now.getDate();

  // For today's estimate, use the actual current hour.
  // For future travel, use 1 PM as the reference hour.
  const referenceHour = isToday
    ? now.getHours()
    : 13;

  // ========================================
  // 3. HISTORICAL CROWD OBSERVATIONS
  // ========================================

  const historicalRecords = await CrowdData.find({
    destinationId: destination._id,
    month: currentMonth,
    dayType: isWeekend ? "weekend" : "weekday",
  });

  const historicalMap = new Map();

  historicalRecords.forEach((rec) => {
    historicalMap.set(
      rec.hourSlot,
      rec.observedVisitorIndex
    );
  });

  // ========================================
  // 4. BASE DESTINATION CROWD INTENSITY
  // ========================================

  let baseScore = 50;

  if (destination.crowdPreference === "low") {
    baseScore = 32;
  } else if (destination.crowdPreference === "high") {
    baseScore = 78;
  }

  // ========================================
  // 5. WEEKEND MULTIPLIER
  // ========================================

  const weekendMultiplier = isWeekend
    ? 1.25
    : 1.0;

  // ========================================
  // 6. SEASONAL MULTIPLIER
  // ========================================

  // Peak tourist season in India: October to March
  const isPeakSeason =
    currentMonth >= 10 || currentMonth <= 3;

  const seasonalMultiplier = isPeakSeason
    ? 1.15
    : 0.95;

  const season = isPeakSeason
    ? "Peak Tourist Season"
    : "Regular Tourist Season";

  // ========================================
  // 7. GENERATE HOURLY CROWD ESTIMATES
  // ========================================

  const hourlyCrowd = Object.entries(
    HOURLY_FACTORS
  ).map(([hourStr, info]) => {
    const hourNum = Number(hourStr);

    let score;

    if (historicalMap.has(hourNum)) {
      score = historicalMap.get(hourNum);
    } else {
      score = Math.round(
        baseScore *
          info.baseWeight *
          weekendMultiplier *
          seasonalMultiplier
      );
    }

    // Keep crowd index between 10 and 100
    score = Math.max(
      10,
      Math.min(100, score)
    );

    let level = "Low";

    if (score >= 70) {
      level = "High";
    } else if (score >= 45) {
      level = "Medium";
    }

    return {
      hour: info.label,
      time: info.short,
      hourNumber: hourNum,
      crowdIndex: score,
      level,
      isPeak: score >= 75,
    };
  });

  // ========================================
  // 8. WEEKDAY VS WEEKEND COMPARISON
  // ========================================

  const weekdayAvg = Math.round(
    baseScore * 0.7 * seasonalMultiplier
  );

  const weekendAvg = Math.round(
    baseScore *
      0.7 *
      1.25 *
      seasonalMultiplier
  );

  const weekendSurgePercentage =
    weekdayAvg > 0
      ? Math.round(
          ((weekendAvg - weekdayAvg) / weekdayAvg) *
            100
        )
      : 0;

  // ========================================
  // 9. SELECT REFERENCE CROWD LEVEL
  // ========================================

  const referenceHourData = hourlyCrowd.find(
    (hour) => hour.hourNumber === referenceHour
  );

  // If the reference hour is outside 8 AM–8 PM,
  // use the 1 PM peak estimate.
  const peakHourData = hourlyCrowd.find(
    (hour) => hour.hourNumber === 13
  );

  const selectedCrowdData =
    referenceHourData || peakHourData;

  const currentScore =
    selectedCrowdData?.crowdIndex || 50;

  let currentLevel = "Medium";

  if (currentScore >= 70) {
    currentLevel = "High";
  } else if (currentScore < 45) {
    currentLevel = "Low";
  }

  // ========================================
  // 10. EXPLAINABLE CROWD FACTORS
  // ========================================

  const dayName = travelDate.toLocaleDateString(
    "en-IN",
    { weekday: "long" }
  );

  const factors = [
    isWeekend
      ? "Weekend visitor surge (+25% typical increase in footfall)"
      : "Weekday schedule (moderate baseline local and tourist traffic)",

    isPeakSeason
      ? "High seasonal tourism window (October–March)"
      : "Regular seasonal period with balanced off-peak accessibility",

    `Selected travel day: ${dayName}, ${travelDate.toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    )}`,

    `Destination footfall profile: ${
      destination.crowdPreference?.toUpperCase() ||
      "MODERATE"
    } historical popularity`,

    "Hourly distribution: peak density between 12:30 PM and 3:30 PM",
  ];

  // ========================================
  // 11. BEST VISITING WINDOWS
  // ========================================

  const bestVisitingSlots = [
    {
      time: "07:30 AM – 10:00 AM",
      label: "Early Morning Window",
      crowdLevel: "Low",
      reason:
        "Shortest admission queues, clear lighting for photography, and pleasant ambient temperatures.",
    },
    {
      time: "05:00 PM – 07:00 PM",
      label: "Late Afternoon / Sunset",
      crowdLevel: "Medium",
      reason:
        "Cooler evening breeze and manageable crowds following the midday tour bus departures.",
    },
  ];

  // ========================================
  // 12. RETURN CROWD INTELLIGENCE
  // ========================================

  return {
    destinationId: destination._id,
    destinationName: destination.name,
    city: destination.city,
    country: destination.country,

    // Selected date used for this estimation
    requestedDate: startDate || null,

    dayName,
    isWeekend,
    season,

    // For today: current-hour estimate.
    // For future dates: 1 PM reference estimate.
    referenceTime:
      selectedCrowdData?.time || "1 PM",

    referenceLabel: isToday
      ? "Estimated crowd at current hour"
      : "Estimated crowd at 1 PM",

    currentCrowd: {
      score: currentScore,
      level: currentLevel,
      label:
        currentLevel === "Low"
          ? "Pleasant & Quiet"
          : currentLevel === "High"
          ? "Active & Busy"
          : "Moderate Activity",
    },

    dayComparison: {
      weekdayAvg: Math.min(100, weekdayAvg),
      weekendAvg: Math.min(100, weekendAvg),
      weekendSurgePercentage,
    },

    hourlyCrowd,

    bestVisitingSlots,

    factors,

    dataSource:
      "Tripzo Explainable Crowd Estimation Engine & Historical Sample Dataset",
  };
};

module.exports = {
  getCrowdEstimation,
};
