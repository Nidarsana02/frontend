import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function RiskMap({ alerts }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef([]);

  // Initialize map only once
  useEffect(() => {
    if (mapInstance.current || !mapRef.current) return;

    mapInstance.current = L.map(mapRef.current, {
      center: [22.7196, 75.8577],
      zoom: 11,
      scrollWheelZoom: true,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "© OpenStreetMap contributors"
    }).addTo(mapInstance.current);

    // Force resize after initialization
    setTimeout(() => {
      if (mapInstance.current) {
        mapInstance.current.invalidateSize();
      }
    }, 100);

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // Update markers when alerts change
  useEffect(() => {
    if (!mapInstance.current || !alerts) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => {
      if (marker && mapInstance.current) {
        marker.remove();
      }
    });
    markersRef.current = [];

    const usedPincodes = new Set();
    let pendingRequests = 0;

    alerts.forEach(async (alert) => {
      if (!alert.pincode || usedPincodes.has(alert.pincode)) return;
      usedPincodes.add(alert.pincode);

      try {
        pendingRequests++;
        
        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, pendingRequests * 200));
        
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?postalcode=${alert.pincode}&country=India&format=json&limit=1`,
          {
            headers: { 
              "User-Agent": "H2O-Guardian/1.0"
            }
          }
        );

        if (!res.ok) {
          console.warn(`Failed to geocode pincode ${alert.pincode}`);
          return;
        }

        const data = await res.json();
        
        if (!data || data.length === 0) {
          console.warn(`No location found for pincode ${alert.pincode}`);
          return;
        }

        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);

        if (isNaN(lat) || isNaN(lng)) {
          console.warn(`Invalid coordinates for pincode ${alert.pincode}`);
          return;
        }

        const color = alert.status === "active" ? "#ef4444" : "#10b981";
        const fillColor = alert.status === "active" ? "#ef4444" : "#10b981";

        if (!mapInstance.current) return;

        const marker = L.circleMarker([lat, lng], {
          radius: 10,
          color: color,
          fillColor: fillColor,
          fillOpacity: 0.7,
          weight: 2
        })
          .addTo(mapInstance.current)
          .bindPopup(
            `<div style="font-family: sans-serif;">
              <strong>Pincode:</strong> ${alert.pincode}<br/>
              <strong>Status:</strong> ${alert.status || 'N/A'}<br/>
              <strong>Cases:</strong> ${alert.caseCount || 0}
            </div>`
          );

        markersRef.current.push(marker);
      } catch (error) {
        console.error(`Error geocoding pincode ${alert.pincode}:`, error);
      }
    });
  }, [alerts]);

  return (
    <div
      ref={mapRef}
      style={{
        width: "100%",
        height: "100%",
        minHeight: "400px",
        position: "relative",
        zIndex: 1
      }}
    />
  );
}

export default RiskMap;