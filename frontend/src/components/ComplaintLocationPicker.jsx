
import { useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const markerIcon = L.divIcon({
  className: "",
  html: `<div style="
    width: 24px;
    height: 24px;
    background: #1d4ed8;
    border: 3px solid white;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 2px 6px #555;
  "></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 24],
});

async function getAddress(lat, lng) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
    );

    if (!response.ok) return "";

    const data = await response.json();
    return data.display_name || "";
  } catch {
    return "";
  }
}

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function MapRecenter({ position }) {
  const map = useMap();

  if (position) {
    map.setView(position, 17);
  }

  return null;
}

export default function ComplaintLocationPicker({
  latitude,
  longitude,
  location,
  setLocation,
  setLatitude,
  setLongitude,
}) {
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [mapMessage, setMapMessage] = useState("");

  const position =
    latitude != null && longitude != null
      ? [latitude, longitude]
      : null;

  async function selectPosition(lat, lng) {
    setLatitude(lat);
    setLongitude(lng);
    setMapMessage("Getting readable address...");

    const address = await getAddress(lat, lng);

    if (address) {
      setLocation(address.slice(0, 255));
      setMapMessage("Location selected successfully.");
    } else {
      setLocation(`Selected map location: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      setMapMessage("Coordinates selected. You can edit the location name below.");
    }
  }

  function useCurrentLocation() {
    setMapMessage("");

    if (!navigator.geolocation) {
      setMapMessage("Location is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (result) => {
        selectPosition(
          result.coords.latitude,
          result.coords.longitude
        );
      },
      () => {
        setMapMessage(
          "Unable to get your location. Allow location permission or select a point on the map."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 30000,
      }
    );
  }

  async function searchPlace(event) {
    event.preventDefault();

    if (!search.trim()) return;

    setSearching(true);
    setMapMessage("");

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(search.trim())}`
      );

      if (!response.ok) {
        throw new Error("Place search failed.");
      }

      const results = await response.json();

      if (!results.length) {
        setMapMessage("No matching place found. Try another search.");
        return;
      }

      await selectPosition(
        Number(results[0].lat),
        Number(results[0].lon)
      );
    } catch {
      setMapMessage("Place search is unavailable. Please try again.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Find your campus or building
        </label>

        <form onSubmit={searchPlace} className="flex gap-2">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search college, building or place"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-700"
          />

          <button
            type="submit"
            disabled={searching}
            className="rounded-xl bg-blue-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </form>
      </div>

      <button
        type="button"
        onClick={useCurrentLocation}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800 hover:bg-blue-100"
      >
        Use My Current Location
      </button>

      <div className="overflow-hidden rounded-xl border border-slate-300">
        <MapContainer
          center={position || [20.5937, 78.9629]}
          zoom={position ? 17 : 5}
          scrollWheelZoom
          style={{ height: "340px", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapRecenter position={position} />
          <MapClickHandler onSelect={selectPosition} />

          {position && (
            <Marker
              position={position}
              icon={markerIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const point = event.target.getLatLng();
                  selectPosition(point.lat, point.lng);
                },
              }}
            />
          )}
        </MapContainer>
      </div>

      <p className="text-xs text-slate-500">
        Click anywhere on the map or drag the marker to adjust the location.
      </p>

      {mapMessage && (
        <p className="text-sm text-blue-700">{mapMessage}</p>
      )}

      {position && (
        <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
          <p className="font-semibold">Selected coordinates</p>
          <p>Latitude: {latitude.toFixed(6)}</p>
          <p>Longitude: {longitude.toFixed(6)}</p>
        </div>
      )}
    </div>
  );
}
