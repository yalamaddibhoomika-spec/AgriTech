import { addDays, format } from "date-fns";

/**
 * Crop cultivation duration & stage knowledge base
 */
const CROP_STAGE_DATA = {
  Paddy: {
    durationDays: 125,
    phases: [
      {
        name: "Land Prep & Nursery Setup",
        dayStart: 1,
        dayEnd: 15,
        title: "Field Puddling & Nursery Sowing",
        description: "Plough land 2-3 times, apply 10 tonnes FYM/acre. Prepare nursery beds and sow pre-treated paddy seeds.",
        irrigation: "Keep nursery beds moist (2-3 cm standing water).",
        fertilizer: "Basal dose: DAP 50 kg + MOP 25 kg per acre during land prep.",
        pestControl: "Treat seeds with Carbendazim (2g/kg seed) to prevent blast."
      },
      {
        name: "Transplanting & Early Establishment",
        dayStart: 16,
        dayEnd: 30,
        title: "Seedling Transplanting (25-30 days old)",
        description: "Transplant 2-3 seedlings per hill at 20x15 cm spacing in well-puddled field.",
        irrigation: "Maintain 3-5 cm water level continuously for 10 days.",
        fertilizer: "Apply Urea 35 kg/acre 15 days after transplanting.",
        pestControl: "Spray Chlorpyrifos 20 EC if stem borer dead hearts are noticed."
      },
      {
        name: "Active Tillering & Weed Management",
        dayStart: 31,
        dayEnd: 60,
        title: "Vegetative Phase & Tiller Development",
        description: "Maintain weed-free field using cono-weeder or manual weeding. Inspect tillers weekly.",
        irrigation: "Alternate wetting and drying (AWD) to save water and strengthen roots.",
        fertilizer: "Apply 2nd split Urea 35 kg/acre + Zinc Sulphate 10 kg/acre.",
        pestControl: "Monitor for Brown Plant Hopper (BPH). Spray Buprofezin if >10 BPH/hill."
      },
      {
        name: "Panicle Initiation & Flowering",
        dayStart: 61,
        dayEnd: 90,
        title: "Critical Moisture & Reproductive Stage",
        description: "Panicle formation stage. Avoid any water stress during panicle emergence.",
        irrigation: "Maintain standing water of 5 cm continuously during flowering.",
        fertilizer: "Apply final top dressing: MOP 20 kg/acre.",
        pestControl: "Spray Hexaconazole 5% EC (2ml/L) for sheath blight prevention."
      },
      {
        name: "Grain Filling & Dough Stage",
        dayStart: 91,
        dayEnd: 110,
        title: "Milking & Grain Hardening",
        description: "Grains fill with starch and harden. Keep birds away and drain field 10 days before harvest.",
        irrigation: "Keep soil moist; drain out excess water completely by Day 110.",
        fertilizer: "Foliar spray of 1% NPK 13-0-45 to improve grain weight.",
        pestControl: "Monitor for Gundy bug; dust Malathion 5% DP at 10 kg/acre if needed."
      },
      {
        name: "Maturity & Harvesting",
        dayStart: 111,
        dayEnd: 125,
        title: "Crop Harvesting & Threshing",
        description: "Harvest when 80-85% grains turn golden yellow. Dry grains to 12-14% moisture before storage.",
        irrigation: "No irrigation required.",
        fertilizer: "None.",
        pestControl: "Store in clean bags treated with Neem seed kernel powder."
      }
    ]
  },
  Cotton: {
    durationDays: 160,
    phases: [
      {
        name: "Soil Prep & Sowing",
        dayStart: 1,
        dayEnd: 20,
        title: "Deep Tillage & Ridge Sowing",
        description: "Deep ploughing, apply FYM 5 tonnes/acre. Sow Bt-Cotton at 90x60 cm spacing.",
        irrigation: "Light irrigation immediately after sowing.",
        fertilizer: "Basal: SSP 150 kg + MOP 30 kg/acre.",
        pestControl: "Treat seed with Imidacloprid for sucking pest protection."
      },
      {
        name: "Seedling & Square Emergence",
        dayStart: 21,
        dayEnd: 50,
        title: "Early Vegetative Growth & Squaring",
        description: "Thinning to 1 plant per hill. Inter-cultivation for weed control.",
        irrigation: "Irrigate every 10-12 days based on rainfall.",
        fertilizer: "First split Urea 35 kg/acre at 30 DAP.",
        pestControl: "Install yellow sticky traps (10/acre) for whitefly and thrips."
      },
      {
        name: "Peak Flowering & Boll Formation",
        dayStart: 51,
        dayEnd: 100,
        title: "Reproductive Flowering & Boll Set",
        description: "Critical growth stage. Avoid water logging and nutrient deficiency.",
        irrigation: "Regular irrigation every 7-10 days.",
        fertilizer: "Top dress Urea 35 kg + MOP 25 kg/acre. Foliar spray 1% Magnesium Sulphate.",
        pestControl: "Erect Pheromone traps (5/acre) for Pink Bollworm. Spray Profenofos if needed."
      },
      {
        name: "Boll Maturation & Bursting",
        dayStart: 101,
        dayEnd: 140,
        title: "Boll Opening & Lint Quality Development",
        description: "Bolls begin opening. Keep field clean for easy picking.",
        irrigation: "Reduce irrigation frequency; stop 15 days before picking.",
        fertilizer: "Foliar spray 1% Potassium Nitrate (13-0-45) to prevent square dropping.",
        pestControl: "Spray Spinetoram if bollworm damage exceeds 5% threshold."
      },
      {
        name: "Picking & Post-Harvest",
        dayStart: 141,
        dayEnd: 160,
        title: "First & Second Cotton Picking",
        description: "Pick clean, dry cotton after 10 AM. Store in dry ventilated room.",
        irrigation: "None.",
        fertilizer: "None.",
        pestControl: "Clean crop residue to disrupt pink bollworm carryover."
      }
    ]
  },
  Maize: {
    durationDays: 110,
    phases: [
      {
        name: "Field Preparation & Sowing",
        dayStart: 1,
        dayEnd: 15,
        title: "Seedbed Prep & Sowing",
        description: "Plough land 2-3 times. Sow seeds at 60x20 cm spacing at 4-5 cm depth.",
        irrigation: "Irrigate immediately after sowing.",
        fertilizer: "Basal: DAP 50 kg + MOP 25 kg + Zinc Sulphate 10 kg/acre.",
        pestControl: "Apply Atrazine 1 kg/acre within 3 days as pre-emergence herbicide."
      },
      {
        name: "Knee-High Stage",
        dayStart: 16,
        dayEnd: 40,
        title: "Rapid Vegetative Growth",
        description: "Weeding and earthing up around plant base for root support.",
        irrigation: "Irrigate every 8-10 days.",
        fertilizer: "Top dress Urea 40 kg/acre at knee-high stage (30 DAP).",
        pestControl: "Spray Emamectin Benzoate 5% SG (0.4g/L) inside whorls for Fall Armyworm."
      },
      {
        name: "Tasseling & Silking",
        dayStart: 41,
        dayEnd: 70,
        title: "Pollination & Cob Initiation",
        description: "Most moisture-critical phase. Tassels and silks emerge.",
        irrigation: "Ensure adequate moisture; do not let soil dry out.",
        fertilizer: "Final Urea split 35 kg/acre at tasseling.",
        pestControl: "Monitor for stem borer; release Trichogramma egg parasitoids."
      },
      {
        name: "Grain Filling & Cob Maturity",
        dayStart: 71,
        dayEnd: 95,
        title: "Milk & Dough Stage",
        description: "Grains fill in the cob. Protect cobs from birds.",
        irrigation: "Light irrigation every 10-12 days.",
        fertilizer: "Foliar spray of 0.5% Boron if tip filling is poor.",
        pestControl: "Dust Neem cake or spray bio-pesticide if armyworm persists."
      },
      {
        name: "Harvesting & Shelling",
        dayStart: 96,
        dayEnd: 110,
        title: "Cob Harvest & Grain Drying",
        description: "Harvest when cob sheath turns yellow-brown. Shell and dry to 12% moisture.",
        irrigation: "Stop irrigation 10 days before harvest.",
        fertilizer: "None.",
        pestControl: "Store in airtight Pusa bins or bags."
      }
    ]
  },
  Wheat: {
    durationDays: 120,
    phases: [
      {
        name: "Sowing & Crown Root Initiation (CRI)",
        dayStart: 1,
        dayEnd: 25,
        title: "Sowing & First Irrigation (CRI)",
        description: "Sow seeds at 22.5 cm row spacing. CRI stage at 20-25 DAP is critical.",
        irrigation: "1st crucial irrigation at CRI stage (Day 20-25).",
        fertilizer: "Basal: NPK 12-32-16 @ 50 kg/acre.",
        pestControl: "Seed treatment with Tebuconazole (1g/kg) for loose smut."
      },
      {
        name: "Tillering & Jointing",
        dayStart: 26,
        dayEnd: 60,
        title: "Tiller Growth & Stem Elongation",
        description: "Active tillering. Control broadleaf weeds using Clodinafop/2,4-D.",
        irrigation: "2nd & 3rd irrigations at jointing (40 DAP) and booting (60 DAP).",
        fertilizer: "Top dress Urea 45 kg/acre in 2 splits at Day 25 & Day 45.",
        pestControl: "Spray Propiconazole 25 EC (1ml/L) if yellow rust spots appear."
      },
      {
        name: "Flowering & Milk Stage",
        dayStart: 61,
        dayEnd: 95,
        title: "Heading & Grain Formation",
        description: "Flowering and grain development. High water requirement.",
        irrigation: "Irrigate at flowering (Day 75) and milk stage (Day 90).",
        fertilizer: "Foliar spray 1% KNO3 (13-0-45) to enhance grain size.",
        pestControl: "Monitor for aphids; spray Thiamethoxam if >5 aphids/earhead."
      },
      {
        name: "Dough & Maturity",
        dayStart: 96,
        dayEnd: 120,
        title: "Golden Maturity & Combined Harvest",
        description: "Grains harden. Harvest using combine harvester when moisture is 14%.",
        irrigation: "Stop irrigation 15 days before harvest.",
        fertilizer: "None.",
        pestControl: "Clean storage godowns and treat with Malathion spray."
      }
    ]
  }
};

/**
 * Fallback generic template for any other crop
 */
const GENERIC_CROP_TEMPLATE = {
  durationDays: 110,
  phases: [
    {
      name: "Land Prep & Sowing",
      dayStart: 1,
      dayEnd: 20,
      title: "Field Preparation & Seed Sowing",
      description: "Plough field 2-3 times, incorporate organic compost (FYM 5 tonnes/acre). Sow seeds at recommended depth.",
      irrigation: "Light irrigation immediately after sowing.",
      fertilizer: "Basal dose: DAP 40 kg + MOP 20 kg per acre.",
      pestControl: "Apply bio-fungicide Trichoderma viride to soil."
    },
    {
      name: "Vegetative Growth",
      dayStart: 21,
      dayEnd: 55,
      title: "Active Growth & Weeding",
      description: "Perform manual weeding at 25 DAP. Keep root zone aerated.",
      irrigation: "Irrigate every 8-10 days depending on soil moisture.",
      fertilizer: "Top dress Urea 30 kg/acre at 30 DAP.",
      pestControl: "Spray Neem oil 1500 ppm for general sucking pests."
    },
    {
      name: "Flowering & Fruit/Grain Set",
      dayStart: 56,
      dayEnd: 85,
      title: "Flowering & Crop Protection",
      description: "Critical reproductive stage. Maintain consistent soil moisture.",
      irrigation: "Regular irrigation every 7 days; avoid waterlogging.",
      fertilizer: "Apply NPK 19-19-19 foliar spray (5g/L).",
      pestControl: "Install pheromone traps and sticky cards."
    },
    {
      name: "Maturity & Harvest",
      dayStart: 86,
      dayEnd: 110,
      title: "Crop Harvesting & Drying",
      description: "Harvest when crop reaches physical maturity. Clean and grade produce.",
      irrigation: "Stop irrigation 10 days before harvest.",
      fertilizer: "None.",
      pestControl: "Store harvested produce in dry ventilated area."
    }
  ]
};

/**
 * Generate calendar dates & schedule object
 * @param {string} cropName Name of crop
 * @param {Date|string} startDate Starting date (default today)
 * @param {number} landSize Size in acres
 * @param {string} state State name
 * @returns {object} Schedule details with computed date ranges
 */
export function generateCropSchedule(cropName = "Paddy", startDate = new Date(), landSize = 1, state = "India") {
  const normalizedCrop = Object.keys(CROP_STAGE_DATA).find(
    (c) => c.toLowerCase() === cropName.toLowerCase()
  ) || "Paddy";

  const template = CROP_STAGE_DATA[normalizedCrop] || GENERIC_CROP_TEMPLATE;
  const baseDate = new Date(startDate);

  const calculatedPhases = template.phases.map((phase) => {
    const startDateObj = addDays(baseDate, phase.dayStart - 1);
    const endDateObj = addDays(baseDate, phase.dayEnd - 1);

    return {
      ...phase,
      formattedStartDate: format(startDateObj, "MMM dd, yyyy"),
      formattedEndDate: format(endDateObj, "MMM dd, yyyy"),
      dateRangeLabel: `${format(startDateObj, "MMM dd")} - ${format(endDateObj, "MMM dd, yyyy")}`,
      daysDuration: phase.dayEnd - phase.dayStart + 1
    };
  });

  const totalEndDate = addDays(baseDate, template.durationDays - 1);

  return {
    cropName: normalizedCrop,
    durationDays: template.durationDays,
    startDateFormatted: format(baseDate, "MMMM dd, yyyy"),
    harvestDateFormatted: format(totalEndDate, "MMMM dd, yyyy"),
    landSize: landSize || 1,
    state: state || "India",
    phases: calculatedPhases
  };
}
