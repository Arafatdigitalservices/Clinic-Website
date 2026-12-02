import React, { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation } from 'lucide-react';

interface ClinicMapProps {
  clinicName: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

const ClinicMarkerWithInfo: React.FC<ClinicMapProps> = ({ clinicName, address, phone, lat, lng }) => {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${lat},${lng}`
  )}`;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat, lng }}
        title={clinicName}
        onClick={() => setInfoOpen(true)}
      >
        <Pin background="#1677FF" borderColor="#0958D9" glyphColor="#FFFFFF" scale={1.15} />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => setInfoOpen(false)}>
          <div className="p-1 text-slate-900">
            <p className="font-semibold text-sm">{clinicName}</p>
            <p className="text-xs text-slate-600 mt-1">{address}</p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{phone}</p>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-xs font-medium text-[#1677FF] hover:underline"
            >
              <Navigation className="h-3 w-3" />
              Get Directions
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const ClinicMap: React.FC<ClinicMapProps> = ({ clinicName, address, phone, lat, lng }) => {
  const position = { lat, lng };
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${lat},${lng}`
  )}`;

  if (!MAPS_API_KEY) {
    return (
      <div className="h-[380px] w-full rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <MapPin className="h-8 w-8 text-[#1677FF] mb-3" />
        <p className="font-display text-base font-semibold text-slate-900">{clinicName}</p>
        <p className="text-sm text-slate-600 mt-1 max-w-sm">{address}</p>
        <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9] transition-colors"
        >
          <Navigation className="h-4 w-4" />
          Open in Google Maps
        </a>
      </div>
    );
  }

  return (
    <div className="h-[380px] w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
      <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']} language="en" region="US">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={position}
          center={position}
          defaultZoom={15}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="w-full h-full"
        >
          <ClinicMarkerWithInfo
            clinicName={clinicName}
            address={address}
            phone={phone}
            lat={lat}
            lng={lng}
          />
        </GoogleMap>
      </APIProvider>
    </div>
  );
};
