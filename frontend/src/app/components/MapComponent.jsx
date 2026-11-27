import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { stateDistrictData } from '../../data/india-states-districts.js';

function LocationMarker({ coordinates, onLocationSelect }) {
  const [position, setPosition] = useState(coordinates);

  useMapEvents({
    click(e) {
      setPosition(e.latlng);
      if (onLocationSelect) {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  useEffect(() => {
    if (coordinates) {
      setPosition(coordinates);
    }
  }, [coordinates]);

  return position === null ? null : (
    <Marker
      position={position}
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const marker = e.target;
          const pos = marker.getLatLng();
          if (onLocationSelect) {
            onLocationSelect(pos.lat, pos.lng);
          }
        },
      }}
    />
  );
}

function MapUpdater({ coordinates }) {
  const map = useMapEvents({});
  useEffect(() => {
    if (coordinates) {
      map.setView(coordinates, map.getZoom());
    }
  }, [coordinates, map]);
  return null;
}

console.log("DATA:", stateDistrictData);

export function MapComponent({ state, district, coordinates, onLocationSelect }) {
  const getCoordinates = (state, district) => {
    if (
      stateDistrictData[state] &&
      stateDistrictData[state].districts[district]
    ) {
      return stateDistrictData[state].districts[district];
    }
    return stateDistrictData[state]?.coordinates;
  };

  const center = getCoordinates(state, district) || coordinates || [20.5937, 78.9629];

  return (
    <div className="mt-6">
      <label className="block text-sm font-medium text-slate-700 mb-2">
        Your Exact Location
      </label>
      <p className="text-xs text-slate-500 mb-3">
        Drag the marker or click on the map to select your farm location
      </p>

      {/* 
        NO CLASSNAME, STRUCTURE, OR LAYOUT MUTATIONS ALLOWED HERE.
        Uses exact same container classes dynamically bridging React-Leaflet
      */}
      <div className="w-full h-[300px] md:h-[350px] rounded-2xl border-2 border-slate-200 shadow-md overflow-hidden">
        <MapContainer
          center={center}
          zoom={district ? 9 : 6}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker coordinates={coordinates} onLocationSelect={onLocationSelect} />
          <MapUpdater coordinates={coordinates} />
        </MapContainer>
      </div>
    </div>
  );
}