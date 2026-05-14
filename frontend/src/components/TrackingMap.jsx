import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import L from 'leaflet';

// Fix for default marker icons in Leaflet with Webpack/Vite
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

const RecenterMap = ({ lat, lon }) => {
    const map = useMap();
    useEffect(() => {
        if (lat && lon) {
            map.setView([lat, lon], map.getZoom());
        }
    }, [lat, lon, map]);
    return null;
};

export default function TrackingMap({ location, carrierName }) {
    if (!location || !location.latitude || !location.longitude) {
        return (
            <div style={{
                height: '300px',
                width: '100%',
                backgroundColor: 'rgba(255,255,255,0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '8px',
                color: 'rgba(255,255,255,0.4)',
                border: '1px dashed rgba(255,255,255,0.1)'
            }}>
                Waiting for carrier location...
            </div>
        );
    }

    const position = [location.latitude, location.longitude];

    return (
        <div style={{ height: '300px', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
            <MapContainer center={position} zoom={13} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                <Marker position={position}>
                    <Popup>
                        {carrierName ? `${carrierName} is here` : 'Carrier is here'}
                    </Popup>
                </Marker>
                <RecenterMap lat={location.latitude} lon={location.longitude} />
            </MapContainer>
        </div>
    );
}
