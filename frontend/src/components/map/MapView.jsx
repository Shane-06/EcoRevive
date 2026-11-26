import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Crosshair } from 'lucide-react';

/**
 * Creates a Leaflet DivIcon for a verified tree marker.
 */
function createTreeIcon() {
  return L.divIcon({
    className: 'custom-tree-pin',
    html: `
      <div class="pin-circle">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="m12 3-5 7h2l-4 6h14l-4-6h2L12 3ZM12 16v5" />
        </svg>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

/**
 * Creates a Leaflet DivIcon for the user's selected location pin.
 */
function createSelectedLocationIcon() {
  return L.divIcon({
    className: 'custom-selected-pin',
    html: `
      <div class="pin-circle" title="Selected Location">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3" />
          <path d="M12 19v3" />
          <path d="M2 12h3" />
          <path d="M19 12h3" />
        </svg>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  });
}

/**
 * Interactive Leaflet Map Component with OpenStreetMap tiles.
 */
export default function MapView({
  trees = [],
  selectedLocation = null,
  focusLocation = null,
  onSelectLocation,
  onHoverLocation,
  onSelectTree,
  onViewportChange,
  center = [30.65, 76.78],
  zoom = 12,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const treeLayerRef = useRef(null);
  const selectedPinLayerRef = useRef(null);
  const handlersRef = useRef({});
  handlersRef.current = { onSelectLocation, onHoverLocation, onViewportChange };

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center,
      zoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const treeLayer = L.layerGroup().addTo(map);
    const selectedPinLayer = L.layerGroup().addTo(map);

    treeLayerRef.current = treeLayer;
    selectedPinLayerRef.current = selectedPinLayer;
    mapInstanceRef.current = map;

    // Handle Map Clicks for Location Selection
    map.on('click', (e) => {
      const lat = parseFloat(e.latlng.lat.toFixed(6));
      const lng = parseFloat(e.latlng.lng.toFixed(6));
      handlersRef.current.onSelectLocation?.({ lat, lng });
    });

    let dragging = false;
    map.on('dragstart', () => { dragging = true; handlersRef.current.onHoverLocation?.(null); });
    map.on('dragend', () => { dragging = false; });
    map.on('mousemove', (e) => {
      if (!dragging) handlersRef.current.onHoverLocation?.({ lat: e.latlng.lat, lng: e.latlng.lng });
    });
    map.on('mouseout', () => handlersRef.current.onHoverLocation?.(null));

    // Handle Viewport Changes (Pan / Zoom)
    const handleViewportChange = () => {
      if (!handlersRef.current.onViewportChange) return;
      const bounds = map.getBounds();
      handlersRef.current.onViewportChange({
        minLat: parseFloat(bounds.getSouth().toFixed(6)),
        minLng: parseFloat(bounds.getWest().toFixed(6)),
        maxLat: parseFloat(bounds.getNorth().toFixed(6)),
        maxLng: parseFloat(bounds.getEast().toFixed(6)),
      });
    };

    map.on('moveend', handleViewportChange);

    // Initial viewport query
    handleViewportChange();

    return () => {
      map.off('moveend', handleViewportChange);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (focusLocation) mapInstanceRef.current?.panTo([focusLocation.lat, focusLocation.lng], { animate: false });
  }, [focusLocation]);

  // Render Tree Markers
  useEffect(() => {
    if (!treeLayerRef.current) return;
    treeLayerRef.current.clearLayers();

    trees.forEach((tree) => {
      if (typeof tree.latitude !== 'number' || typeof tree.longitude !== 'number') return;

      const marker = L.marker([tree.latitude, tree.longitude], {
        icon: createTreeIcon(),
        title: tree.species || 'Verified tree',
      });

      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 text-charcoal-900 text-xs space-y-1';
      for (const [value, className] of [
        [tree.species || 'Verified tree', 'font-bold text-forest-900 text-sm font-serif'],
        [tree.treeId || 'ID Pending', 'text-charcoal-600 font-mono text-[11px]'],
        [`${tree.latitude.toFixed(4)}, ${tree.longitude.toFixed(4)}`, 'text-charcoal-500 text-[11px] font-mono'],
        [tree.status || 'Verified', 'inline-block mt-1 px-2 py-0.5 rounded bg-forest-50 text-forest-800 text-[10px] font-bold'],
      ]) {
        const detail = document.createElement('div');
        detail.className = className;
        detail.textContent = value;
        popupContent.appendChild(detail);
      }

      marker.bindPopup(popupContent);

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (onSelectTree) {
          onSelectTree(tree);
        }
      });

      treeLayerRef.current.addLayer(marker);
    });
  }, [trees, onSelectTree]);

  // Render Selected Location Marker
  useEffect(() => {
    if (!selectedPinLayerRef.current) return;
    selectedPinLayerRef.current.clearLayers();

    if (selectedLocation && typeof selectedLocation.lat === 'number' && typeof selectedLocation.lng === 'number') {
      const marker = L.marker([selectedLocation.lat, selectedLocation.lng], {
        icon: createSelectedLocationIcon(),
        zIndexOffset: -1000,
      });

      marker.bindPopup(`
        <div class="p-1 text-xs text-charcoal-900 space-y-1">
          <div class="font-bold text-slate-800 text-sm font-serif">Selected Assessment Point</div>
          <div class="font-mono text-charcoal-700 text-[11px]">${selectedLocation.lat.toFixed(5)}, ${selectedLocation.lng.toFixed(5)}</div>
          <div class="text-charcoal-500 text-[11px]">Ready for environmental and suitability analysis</div>
        </div>
      `);

      selectedPinLayerRef.current.addLayer(marker);
    }
  }, [selectedLocation]);

  // Center on the current assessment point at the current zoom.
  const handleRecenter = () => {
    const target = selectedLocation ? [selectedLocation.lat, selectedLocation.lng] : center;
    mapInstanceRef.current?.panTo(target, { animate: false });
  };

  return (
    <div className="relative w-full h-full">
      {/* The Leaflet map DOM node */}
      <div
        id="leaflet-map"
        data-testid="leaflet-map"
        role="region"
        aria-label="Interactive tree map"
        ref={mapContainerRef}
        className="w-full h-full"
      />

      <button type="button" onClick={handleRecenter} title="Recenter map" aria-label="Recenter map"
        className="map-icon-button map-recenter-button">
        <Crosshair size={19} aria-hidden="true" />
      </button>
    </div>
  );
}
