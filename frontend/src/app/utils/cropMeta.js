export const getCropMeta = (crop) => {
  const key = String(crop || "").toLowerCase();

  const map = {
    rice: {
      icon: "🌾",
      color: "#EAB308",
      lightColor: "#FEF9C3",
    },

    wheat: {
      icon: "🌾",
      color: "#EAB308",
      lightColor: "#FEF9C3",
    },

    maize: {
      icon: "🌽",
      color: "#FACC15",
      lightColor: "#FEF9C3",
    },

    chickpea: {
      icon: "🫘",
      color: "#4ADE80",
      lightColor: "#DCFCE7",
    },

    moong: {
      icon: "🌱",
      color: "#86EFAC",
      lightColor: "#DCFCE7",
    },

    pulses: {
      icon: "🫘",
      color: "#86EFAC",
      lightColor: "#DCFCE7",
    },

    mustard: {
      icon: "🌼",
      color: "#FACC15",
      lightColor: "#FEF9C3",
    },

    cotton: {
      icon: "☁️",
      color: "#D1D5DB",
      lightColor: "#F3F4F6",
    },

    sugarcane: {
      icon: "🎋",
      color: "#4ADE80",
      lightColor: "#DCFCE7",
    },

    watermelon: {
      icon: "🍉",
      color: "#4ADE80",
      lightColor: "#DCFCE7",
    },

    default: {
      icon: "🌿",
      color: "#9CA3AF",
      lightColor: "#F3F4F6",
    },
  };

  const matchedKey = Object.keys(map).find(
    (name) => name !== "default" && key.includes(name)
  );

  return matchedKey ? map[matchedKey] : map.default;
};