import { stateDistrictData } from "../../data/india-states-districts";
import { getGeoLocation } from "../../services/apiService"; // Wire directly to backend geocoding layer

export async function reverseGeocode(lat, lng) {
  try {
    // 1st priority: use Backend API Geolocation proxy flow 
    // This allows backend mapping to mapcn.dev seamlessly
    const geoData = await getGeoLocation(lat, lng);

    if (geoData && geoData.places && geoData.places.length > 0) {
      // Find the nearest area dynamically mapped by Backend
      const validRegion = geoData.places[0].region || geoData.places[0].name;
      return {
        state: validRegion,
        district: validRegion,
        success: true
      };
    }
    throw new Error('Fallback coordinates mapping triggered.');
  } catch (error) {
    console.error("Reverse geocoding error through backend:", error);

    // 2nd priority: Fallback deterministic mapping (No UI freeze)
    let closestState = null;
    let minDistance = Infinity;

    Object.entries(stateDistrictData).forEach(([stateName, data]) => {
      const [stateLat, stateLng] = data.coordinates;
      const distance = Math.sqrt(
        Math.pow(lat - stateLat, 2) + Math.pow(lng - stateLng, 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        closestState = stateName;
      }
    });

    return {
      state: closestState,
      district: null,
      success: closestState !== null
    };
  }
}

export async function forwardGeocode(state, district) {
  try {
    if (stateDistrictData[state]) {
      return {
        coordinates: stateDistrictData[state].coordinates,
        success: true
      };
    }
    return { coordinates: null, success: false };
  } catch (error) {
    console.error("Forward geocoding error:", error);
    return { coordinates: null, success: false };
  }
}