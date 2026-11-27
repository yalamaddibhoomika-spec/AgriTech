# Geocoding API Integration Guide

This document explains how to integrate a real geocoding API to replace the current approximation-based location detection.

## Current Implementation

The application currently uses coordinate-based approximation to detect the state from GPS coordinates. This works but is not accurate for district-level detection.

## Recommended APIs

### 1. OpenCage Geocoder (Recommended)
- **Website**: https://opencagedata.com/
- **Free Tier**: 2,500 requests/day
- **Pricing**: Affordable for small projects
- **Accuracy**: Very good for Indian locations
- **Documentation**: https://opencagedata.com/api

### 2. Google Geocoding API
- **Website**: https://developers.google.com/maps/documentation/geocoding
- **Free Tier**: $200 credit/month (~40,000 requests)
- **Accuracy**: Excellent
- **Note**: Requires billing setup even for free tier

### 3. Mapbox Geocoding API
- **Website**: https://docs.mapbox.com/api/search/geocoding/
- **Free Tier**: 100,000 requests/month
- **Accuracy**: Very good

### 4. HERE Geocoding API
- **Website**: https://developer.here.com/documentation/geocoding-search-api
- **Free Tier**: 250,000 transactions/month
- **Accuracy**: Good

## Integration Steps

### Step 1: Get API Key

1. Sign up for your chosen provider
2. Get your API key from the dashboard
3. Add it to your environment variables:

```bash
# Create .env file in project root
REACT_APP_GEOCODING_API_KEY=your_api_key_here
REACT_APP_GEOCODING_PROVIDER=opencage  # or google, mapbox, here
```

### Step 2: Update the Geocoding Utility

Open `/src/app/utils/geocoding.ts` and replace the functions with actual API calls.

#### Example: OpenCage Implementation

```typescript
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<{ state: string | null; district: string | null; success: boolean }> {
  const API_KEY = GEOCODING_CONFIG.API_KEY;
  const url = `https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${API_KEY}&language=en`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.results && data.results.length > 0) {
      const components = data.results[0].components;
      
      return {
        state: components.state || null,
        district: components.state_district || components.county || null,
        success: true,
      };
    }

    return { state: null, district: null, success: false };
  } catch (error) {
    console.error("Reverse geocoding API error:", error);
    return { state: null, district: null, success: false };
  }
}
```

#### Example: Google Geocoding Implementation

```typescript
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<{ state: string | null; district: string | null; success: boolean }> {
  const API_KEY = GEOCODING_CONFIG.API_KEY;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${API_KEY}&language=en`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results.length > 0) {
      let state = null;
      let district = null;

      // Parse address components
      data.results[0].address_components.forEach((component: any) => {
        if (component.types.includes('administrative_area_level_1')) {
          state = component.long_name;
        }
        if (component.types.includes('administrative_area_level_3')) {
          district = component.long_name;
        }
      });

      return { state, district, success: true };
    }

    return { state: null, district: null, success: false };
  } catch (error) {
    console.error("Reverse geocoding API error:", error);
    return { state: null, district: null, success: false };
  }
}
```

### Step 3: Testing

After implementing the API:

1. Test with location permission enabled
2. Verify the detected state matches your actual location
3. Check if district is correctly identified
4. Test error handling when API fails or is unavailable

### Step 4: Production Considerations

1. **Rate Limiting**: Implement caching to reduce API calls
2. **Error Handling**: Always have fallback to manual entry
3. **Cost Management**: Monitor API usage
4. **Security**: Never expose API keys in client-side code for production

## Advanced Features

### Boundary Highlighting

To highlight the exact district/state boundary on the map, you can use the bounds data from geocoding APIs:

```typescript
// In MapComponent.tsx
if (bounds) {
  const boundsLayer = L.rectangle(
    [[bounds.northeast.lat, bounds.northeast.lng], 
     [bounds.southwest.lat, bounds.southwest.lng]],
    {
      color: '#10b981',
      weight: 2,
      fillOpacity: 0.1
    }
  ).addTo(mapRef.current);
}
```

### Forward Geocoding

Implement forward geocoding to get exact coordinates when user types state/district:

```typescript
export async function forwardGeocode(state: string, district?: string) {
  const query = district ? `${district}, ${state}, India` : `${state}, India`;
  const API_KEY = GEOCODING_CONFIG.API_KEY;
  const url = `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(query)}&key=${API_KEY}`;
  
  // ... implementation
}
```

## Notes

- Current implementation works without API but is less accurate
- API integration will significantly improve user experience
- Consider implementing caching for frequently accessed locations
- Always handle API failures gracefully
