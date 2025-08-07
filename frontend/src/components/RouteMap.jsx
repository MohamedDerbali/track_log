import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';

// Fix for default markers in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const RouteMap = ({ mapData }) => {
  const mapRef = useRef();

  if (!mapData || !mapData.coordinates) {
    return (
      <div className="map-container">
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100%', 
          color: '#666' 
        }}>
          <p>Enter route details to see the map</p>
        </div>
      </div>
    );
  }

  const { coordinates, route_segments, fuel_stops } = mapData;
  
  // Get coordinates for map center and markers
  const currentCoords = coordinates.current;
  const pickupCoords = coordinates.pickup;
  const dropoffCoords = coordinates.dropoff;

  // Calculate map center (midpoint between current and dropoff)
  const centerLat = currentCoords && dropoffCoords ? 
    (currentCoords[0] + dropoffCoords[0]) / 2 : 39.8283;
  const centerLng = currentCoords && dropoffCoords ? 
    (currentCoords[1] + dropoffCoords[1]) / 2 : -98.5795;

  // Create route line coordinates
  const routeCoordinates = [];
  if (currentCoords) routeCoordinates.push([currentCoords[0], currentCoords[1]]);
  if (pickupCoords) routeCoordinates.push([pickupCoords[0], pickupCoords[1]]);
  if (dropoffCoords) routeCoordinates.push([dropoffCoords[0], dropoffCoords[1]]);

  // Custom icons
  const currentIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const pickupIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const dropoffIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const fuelIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [20, 33],
    iconAnchor: [10, 33],
    popupAnchor: [1, -28],
    shadowSize: [33, 33]
  });

  return (
    <div className="map-container">
      <h3 style={{ color: '#fff', marginBottom: '1rem', fontWeight: '700' }}>Route Map</h3>
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={6}
        style={{ height: '400px', width: '100%' }}
        ref={mapRef}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        
        {/* Route line */}
        {routeCoordinates.length > 1 && (
          <Polyline
            positions={routeCoordinates}
            color="blue"
            weight={4}
            opacity={0.7}
          />
        )}

        {/* Current location marker */}
        {currentCoords && (
          <Marker position={[currentCoords[0], currentCoords[1]]} icon={currentIcon}>
            <Popup>
              <strong>Current Location</strong>
              <br />
              Starting point of your journey
            </Popup>
          </Marker>
        )}

        {/* Pickup location marker */}
        {pickupCoords && (
          <Marker position={[pickupCoords[0], pickupCoords[1]]} icon={pickupIcon}>
            <Popup>
              <strong>Pickup Location</strong>
              <br />
              Load pickup point
              <br />
              <small>Estimated time for pickup: 1 hour</small>
            </Popup>
          </Marker>
        )}

        {/* Dropoff location marker */}
        {dropoffCoords && (
          <Marker position={[dropoffCoords[0], dropoffCoords[1]]} icon={dropoffIcon}>
            <Popup>
              <strong>Dropoff Location</strong>
              <br />
              Load delivery point
              <br />
              <small>Estimated time for dropoff: 1 hour</small>
            </Popup>
          </Marker>
        )}

        {/* Fuel stop markers */}
        {fuel_stops && fuel_stops.map((stop, index) => {
          // For simplicity, place fuel stops along the route
          // In a real app, you'd have actual coordinates for fuel stops
          const progress = (index + 1) / (fuel_stops.length + 1);
          const fuelLat = currentCoords[0] + progress * (dropoffCoords[0] - currentCoords[0]);
          const fuelLng = currentCoords[1] + progress * (dropoffCoords[1] - currentCoords[1]);
          
          return (
            <Marker key={index} position={[fuelLat, fuelLng]} icon={fuelIcon}>
              <Popup>
                <strong>{stop.location}</strong>
                <br />
                Distance: {stop.distance_from_start?.toFixed(0)} miles
                <br />
                <small>Fuel stop required every 1000 miles</small>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      
      {/* Route info */}
      <div style={{ marginTop: '1rem', textAlign: 'left', color: '#fff' }}>
        <h4 style={{ color: '#fff', fontWeight: '600', marginBottom: '0.8rem' }}>Route Information</h4>
        {route_segments && route_segments.map((segment, index) => (
          <div key={index} style={{ marginBottom: '0.8rem', fontSize: '0.9rem' }}>
            <strong>{segment.from}</strong> → <strong>{segment.to}</strong>
            <br />
            <span style={{ opacity: 0.9 }}>
              Distance: {segment.distance?.toFixed(0)} miles | 
              Time: {segment.time?.toFixed(1)} hours
            </span>
          </div>
        ))}
        {fuel_stops && fuel_stops.length > 0 && (
          <div style={{ marginTop: '0.8rem', fontSize: '0.9rem' }}>
            <strong>Fuel Stops:</strong> {fuel_stops.length} required
          </div>
        )}
      </div>
    </div>
  );
};

export default RouteMap;
