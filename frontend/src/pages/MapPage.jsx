import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, Cloud, Crosshair, Leaf, LocateFixed, MapPin, MousePointer2, Navigation, RefreshCw, Search, Sprout, TreePine } from 'lucide-react';
import MapView from '../components/map/MapView';
import WorkspaceHeader from '../components/workspace/WorkspaceHeader';
import TreeDetailCard from '../components/map/TreeDetailCard';
import EnvironmentPanel from '../components/environment/EnvironmentPanel';
import SpeciesSelector from '../components/species/SpeciesSelector';
import SuitabilityPanel from '../components/suitability/SuitabilityPanel';
import mapService from '../services/map.service';
import environmentService, { environmentBucket } from '../services/environment.service';
import speciesService from '../services/species.service';
import suitabilityService from '../services/suitability.service';
import { ROLES } from '../utils/constants';
import './MapPage.css';

const DEFAULT_CENTER = { lat: 30.65, lng: 76.78 };
const MAP_CENTER = [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];
const DEBOUNCE_MS = 300;
const ANALYSIS_TABS = [
  { id: 'environment', label: 'Environment', Icon: Cloud },
  { id: 'suitability', label: 'Suitability', Icon: Sprout },
  { id: 'species', label: 'Species', Icon: Leaf },
];

/**
 * Milestone 14: Frontend Map & Environmental Information Experience.
 */
export default function MapPage({ workspaceRole }) {
  // Map and Trees State
  const [trees, setTrees] = useState([]);
  const [viewportStatus, setViewportStatus] = useState('loading');
  const [focusLocation, setFocusLocation] = useState(null);
  const [selectedTree, setSelectedTree] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(DEFAULT_CENTER);
  const [activeTab, setActiveTab] = useState('environment'); // 'environment' | 'suitability' | 'species'
  const [selectionLocked, setSelectionLocked] = useState(false);
  const selectionLockedRef = useRef(false);

  // Coordinate Search Input State
  const [inputLat, setInputLat] = useState(String(DEFAULT_CENTER.lat));
  const [inputLng, setInputLng] = useState(String(DEFAULT_CENTER.lng));
  const [coordError, setCoordError] = useState(null);

  // Environmental Metrics State
  const [environment, setEnvironment] = useState(null);
  const [envLoading, setEnvLoading] = useState(false);
  const [envError, setEnvError] = useState(null);

  // Species Catalog State
  const [speciesList, setSpeciesList] = useState([]);
  const [selectedSpecies, setSelectedSpecies] = useState('Neem');
  const [speciesLoading, setSpeciesLoading] = useState(false);
  const [speciesError, setSpeciesError] = useState(null);

  // Suitability Evaluation State
  const [suitability, setSuitability] = useState(null);
  const [suitabilityLoading, setSuitabilityLoading] = useState(false);
  const [suitabilityError, setSuitabilityError] = useState(null);

  // Refs for request lifecycle, debounce, and stale protection
  const viewportRequestIdRef = useRef(0);
  const hasInitializedRef = useRef(false);
  const debounceTimerRef = useRef(null);
  const envRequestIdRef = useRef(0);
  const envAbortRef = useRef(null);
  const recoveryTimerRef = useRef(null);
  const hoverKeyRef = useRef(null);
  const lastHoverAtRef = useRef(0);
  const mountedRef = useRef(true);
  const suitabilityRequestIdRef = useRef(0);
  const latestCoordKeyRef = useRef(`${DEFAULT_CENTER.lat.toFixed(4)}:${DEFAULT_CENTER.lng.toFixed(4)}`);

  // 1. Fetch Species Catalog on Mount
  const loadSpeciesCatalog = useCallback(async () => {
    setSpeciesLoading(true);
    setSpeciesError(null);
    try {
      const data = await speciesService.getSpeciesCatalog();
      const list = data?.species || [];
      setSpeciesList(list);
      setSelectedSpecies((current) => current || (list.length > 0 ? list[0].name : 'Neem'));
    } catch (err) {
      setSpeciesError(err);
    } finally {
      setSpeciesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSpeciesCatalog();
  }, [loadSpeciesCatalog]);

  // 2. Fetch Environmental Data for Coordinates with Stale Protection
  const fetchEnvironment = useCallback(async (coords, force = false, allowRecovery = true) => {
    if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number') return;
    const reqId = ++envRequestIdRef.current;
    clearTimeout(recoveryTimerRef.current);
    suitabilityRequestIdRef.current++;
    setSuitability(null);
    setSuitabilityLoading(false);
    envAbortRef.current?.abort();
    const controller = new AbortController();
    envAbortRef.current = controller;
    const targetKey = `${coords.lat.toFixed(4)}:${coords.lng.toFixed(4)}`;
    latestCoordKeyRef.current = targetKey;

    setEnvLoading(true);
    setEnvError(null);
    setEnvironment(environmentService.getCachedEnvironment(coords));
    try {
      const data = await environmentService.getEnvironment({ lat: coords.lat, lng: coords.lng }, {
        signal: controller.signal, force,
        onUpdate: (partial) => {
          if (mountedRef.current && reqId === envRequestIdRef.current) setEnvironment(partial);
        },
      });
      // Stale response protection: ignore if a newer request was dispatched
      if (!mountedRef.current || reqId !== envRequestIdRef.current || controller.signal.aborted) return false;
      setEnvironment(data);
      const retryable = ['provider_busy', 'provider_cooldown', 'request_budget', 'timeout', 'connection_error'];
      const delays = [data?.weather, data?.soil]
        .filter((part) => part?.status === 'unavailable' && (part.isRateLimited || retryable.includes(part.reason)))
        .map((part) => Math.max(1, part.remainingCooldownSeconds || (part.reason === 'provider_busy' ? 1 : 10)) * 1000);
      if (allowRecovery && delays.length) {
        recoveryTimerRef.current = setTimeout(() => {
          if (mountedRef.current && reqId === envRequestIdRef.current) fetchEnvironment(coords, false, false);
        }, Math.min(...delays) + 100);
      }
      return true;
    } catch (err) {
      if (!mountedRef.current || reqId !== envRequestIdRef.current || controller.signal.aborted) return false;
      setEnvError(err);
      setEnvironment(null);
    } finally {
      if (mountedRef.current && reqId === envRequestIdRef.current) {
        setEnvLoading(false);
      }
    }
  }, []);

  // 3. Fetch Suitability Evaluation for Coordinates & Species with Stale Protection
  const fetchSuitability = useCallback(async (coords, speciesName) => {
    if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number' || !speciesName) return;
    const reqId = ++suitabilityRequestIdRef.current;

    setSuitabilityLoading(true);
    setSuitabilityError(null);
    try {
      const data = await suitabilityService.assessSuitability({
        lat: coords.lat,
        lng: coords.lng,
        species: speciesName,
      });
      // Stale response protection: ignore if a newer request was dispatched
      if (reqId !== suitabilityRequestIdRef.current) return;
      setSuitability(data);
    } catch (err) {
      if (reqId !== suitabilityRequestIdRef.current) return;
      setSuitabilityError(err);
      setSuitability(null);
    } finally {
      if (reqId === suitabilityRequestIdRef.current) {
        setSuitabilityLoading(false);
      }
    }
  }, []);

  // Central Coordinator Trigger
  // Awaits environment retrieval before triggering suitability evaluation,
  // ensuring the backend cache is populated and eliminating simultaneous duplicate calls.
  const triggerAssessment = useCallback(
    async (coords, speciesName) => {
      if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number') return;
      try {
        const current = await fetchEnvironment(coords);
        if (!current) return;
      } catch {
        // Handled within fetchEnvironment state
      }
      if (speciesName) {
        fetchSuitability(coords, speciesName);
      }
    },
    [fetchEnvironment, fetchSuitability]
  );

  // Run initial environment and suitability query on mount (preventing duplicate requests)
  useEffect(() => {
    mountedRef.current = true;
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      triggerAssessment(DEFAULT_CENTER, 'Neem');
    }

    return () => {
      mountedRef.current = false;
      clearTimeout(recoveryTimerRef.current);
      envAbortRef.current?.abort();
      hasInitializedRef.current = false;
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [triggerAssessment]);

  const handleHoverLocation = useCallback((coords) => {
    if (selectionLockedRef.current) return;
    if (!coords) {
      clearTimeout(debounceTimerRef.current);
      hoverKeyRef.current = null;
      return;
    }
    const key = `${environmentBucket(coords)}:${coords.lat.toFixed(2)}:${coords.lng.toFixed(2)}`;
    if (hoverKeyRef.current === key) return;
    hoverKeyRef.current = key;
    clearTimeout(debounceTimerRef.current);
    // A cursor must dwell in a bucket; requests start at most once per second.
    debounceTimerRef.current = setTimeout(() => {
      lastHoverAtRef.current = Date.now();
      setSelectedLocation(coords);
      setSelectedTree(null);
      setInputLat(String(coords.lat));
      setInputLng(String(coords.lng));
      fetchEnvironment(coords);
    }, Math.max(450, 1000 - (Date.now() - lastHoverAtRef.current)));
  }, [fetchEnvironment]);

  // 4. Handle Viewport Change (Fetch verified trees in bounding box)
  const handleViewportChange = useCallback(async (bounds) => {
    const requestId = ++viewportRequestIdRef.current;
    setViewportStatus('loading');
    try {
      const data = await mapService.getTreesInViewport({
        minLat: bounds.minLat,
        minLng: bounds.minLng,
        maxLat: bounds.maxLat,
        maxLng: bounds.maxLng,
        page: 1,
        pageSize: 50,
      });
      if (!mountedRef.current || requestId !== viewportRequestIdRef.current) return;
      setTrees(data?.trees || []);
      setViewportStatus('ready');
    } catch {
      if (mountedRef.current && requestId === viewportRequestIdRef.current) setViewportStatus('unavailable');
    }
  }, []);

  // 5. Handle Location Selection on Map (Debounced 300ms for rapid clicks)
  const handleSelectLocation = useCallback(
    (coords) => {
      selectionLockedRef.current = true;
      setSelectionLocked(true);
      setActiveTab('environment');
      hoverKeyRef.current = null;
      envRequestIdRef.current++;
      envAbortRef.current?.abort();
      // Immediate UI update for pin responsiveness
      setSelectedLocation(coords);
      setSelectedTree(null);
      setInputLat(String(coords.lat));
      setInputLng(String(coords.lng));
      setCoordError(null);

      // Debounce network queries
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        triggerAssessment(coords, selectedSpecies);
      }, DEBOUNCE_MS);
    },
    [selectedSpecies, triggerAssessment]
  );

  // 6. Handle Tree Marker Click
  const handleSelectTree = useCallback(
    (tree) => {
      selectionLockedRef.current = true;
      setSelectionLocked(true);
      setActiveTab('environment');
      hoverKeyRef.current = null;
      envRequestIdRef.current++;
      envAbortRef.current?.abort();
      setSelectedTree(tree);
      const coords = { lat: tree.latitude, lng: tree.longitude };
      setSelectedLocation(coords);
      setInputLat(String(tree.latitude));
      setInputLng(String(tree.longitude));

      const speciesName = tree.species || selectedSpecies || 'Neem';
      setSelectedSpecies(speciesName);

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        triggerAssessment(coords, speciesName);
      }, DEBOUNCE_MS);
    },
    [selectedSpecies, triggerAssessment]
  );

  // 7. Handle Species Change (Avoid unnecessary environment-provider requests)
  const handleSelectSpecies = (speciesName) => {
    setSelectedSpecies(speciesName);
    if (selectedLocation) {
      fetchSuitability(selectedLocation, speciesName);
    }
  };

  // 8. Handle Manual Coordinate Input Submit (Immediate evaluation)
  const handleCoordinateSubmit = (e) => {
    e.preventDefault();
    const lat = parseFloat(inputLat.trim());
    const lng = parseFloat(inputLng.trim());

    if (isNaN(lat) || !isFinite(lat) || lat < -90 || lat > 90) {
      setCoordError('Latitude must be a valid number between -90 and 90');
      return;
    }
    if (isNaN(lng) || !isFinite(lng) || lng < -180 || lng > 180) {
      setCoordError('Longitude must be a valid number between -180 and 180');
      return;
    }

    assessCoordinates({ lat, lng });
  };

  const assessCoordinates = (coords) => {
    clearTimeout(debounceTimerRef.current);
    selectionLockedRef.current = true;
    hoverKeyRef.current = null;
    setSelectionLocked(true);
    setActiveTab('environment');
    setSelectedLocation(coords);
    setFocusLocation(coords);
    setSelectedTree(null);
    setInputLat(String(coords.lat));
    setInputLng(String(coords.lng));
    setCoordError(null);
    triggerAssessment(coords, selectedSpecies);
  };

  const displayedLocation = activeTab === 'environment' ? environment?.location : null;
  const analysisLatitude = displayedLocation?.latitude ?? selectedLocation.lat;
  const analysisLongitude = displayedLocation?.longitude ?? selectedLocation.lng;

  return (
    <div className="map-page">
      {workspaceRole ? (
        <WorkspaceHeader
          role={workspaceRole}
          title="Environmental Map"
          description="Explore verified trees and assess local weather, soil, and planting suitability."
          compact
        />
      ) : (
        <header className="map-masthead">
          <img src={`${import.meta.env.BASE_URL}map-terrain.jpg`} alt="" className="map-masthead-photo" width="1680" height="560" />
          <div className="map-masthead-copy">
            <h1>Environmental Map</h1>
            <p>Explore verified trees and assess local weather, soil, and planting suitability.</p>
          </div>
        </header>
      )}

      <div className="map-workspace">
        <div className="map-primary">
          <section className="map-frame" aria-label="Tree map and coordinates">
            <form onSubmit={handleCoordinateSubmit} className="map-coordinate-form" aria-label="Assess coordinates">
              <label>
                <span>Latitude</span>
                <input type="text" inputMode="decimal" placeholder="Lat (e.g. 30.65)" value={inputLat}
                  onChange={(event) => setInputLat(event.target.value)} aria-describedby={coordError ? 'map-coordinate-error' : undefined} />
              </label>
              <label>
                <span>Longitude</span>
                <input type="text" inputMode="decimal" placeholder="Lng (e.g. 76.78)" value={inputLng}
                  onChange={(event) => setInputLng(event.target.value)} aria-describedby={coordError ? 'map-coordinate-error' : undefined} />
              </label>
              <div className="map-coordinate-actions">
                <button type="submit" className="map-assess-button">
                  <Search size={16} aria-hidden="true" /> Assess
                </button>
                <button type="button" className="map-icon-button" title="Reset to Chandigarh" aria-label="Reset to Chandigarh"
                  onClick={() => assessCoordinates({ ...DEFAULT_CENTER })}>
                  <LocateFixed size={18} aria-hidden="true" />
                </button>
              </div>
              {coordError && <p id="map-coordinate-error" className="map-coordinate-error" role="alert">{coordError}</p>}
            </form>

            <div className="map-stage">
              <MapView
                trees={trees}
                selectedLocation={selectedLocation}
                focusLocation={focusLocation}
                onSelectLocation={handleSelectLocation}
                onHoverLocation={handleHoverLocation}
                onSelectTree={handleSelectTree}
                onViewportChange={handleViewportChange}
                center={MAP_CENTER}
                zoom={12}
              />
            </div>

            <div className="map-legend" aria-label="Map legend">
              <div className="map-legend-items">
                <span><i className="map-legend-tree"><TreePine size={12} aria-hidden="true" /></i> Verified tree</span>
                <span><i className="map-legend-point"><Crosshair size={12} aria-hidden="true" /></i> Assessment point</span>
              </div>
              <div className="map-legend-actions">
                <span className="map-viewport-status" role="status">
                  {viewportStatus === 'loading' && 'Loading trees…'}
                  {viewportStatus === 'unavailable' && 'Tree data unavailable'}
                  {viewportStatus === 'ready' && `${trees.length} ${trees.length === 1 ? 'tree' : 'trees'} in view`}
                </span>
                <a className="map-analysis-link" href="#site-analysis">View site analysis <ArrowDown size={14} aria-hidden="true" /></a>
              </div>
            </div>
          </section>

          <div className="map-interaction-hint">
            <p><MousePointer2 size={15} aria-hidden="true" />
              {selectionLocked ? 'Selected location locked. Choose another point to update.' : 'Select a point on the map to assess it.'}
            </p>
            {selectionLocked && <button type="button" className="map-resume-button" onClick={() => {
              selectionLockedRef.current = false;
              setSelectionLocked(false);
              hoverKeyRef.current = null;
            }}>Resume hover preview</button>}
            {selectionLocked && workspaceRole === ROLES.CONTRIBUTOR && (
              <Link to="/trees?view=register" state={{ coords: selectedLocation }} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-forest-900 px-3 text-sm font-semibold text-white hover:bg-forest-800">
                Register at this location
              </Link>
            )}
          </div>

          {selectedTree && (
            <TreeDetailCard
              tree={selectedTree}
              onClose={() => setSelectedTree(null)}
              onAssessLocation={handleSelectLocation}
              monitoringLink={workspaceRole === ROLES.CARETAKER && selectedTree.treeId ? `/monitor?treeId=${encodeURIComponent(selectedTree.treeId)}` : undefined}
            />
          )}
        </div>

        <section id="site-analysis" tabIndex={-1} className="map-analysis" aria-labelledby="map-analysis-title">
          <div className="map-analysis-toolbar">
            <div className="map-analysis-heading">
              <div>
                <h2 id="map-analysis-title">Site analysis</h2>
                <p><MapPin size={14} aria-hidden="true" /> {analysisLatitude.toFixed(4)}, {analysisLongitude.toFixed(4)}</p>
              </div>
              {activeTab === 'environment' && (
                <button type="button" className="map-icon-button" title="Refresh environmental metrics" aria-label="Refresh environmental metrics"
                  onClick={() => fetchEnvironment(selectedLocation, true)}>
                  <RefreshCw size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="map-analysis-tabs" role="group" aria-label="Site analysis views">
              {ANALYSIS_TABS.map(({ id, label, Icon }) => (
                <button key={id} type="button" aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>
                  <Icon size={15} aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          </div>

          <div className="map-analysis-content">
            {activeTab === 'environment' && (
              <EnvironmentPanel
                environment={environment}
                loading={envLoading}
                error={envError}
                onRefresh={() => fetchEnvironment(selectedLocation, true)}
                compact
              />
            )}

            {activeTab === 'suitability' && (
              <div className="map-suitability-grid">
                <SpeciesSelector
                  speciesList={speciesList}
                  selectedSpecies={selectedSpecies}
                  onSelectSpecies={handleSelectSpecies}
                  loading={speciesLoading}
                  error={speciesError}
                  onRetry={loadSpeciesCatalog}
                />

                <SuitabilityPanel
                  suitability={suitability}
                  loading={suitabilityLoading}
                  error={suitabilityError}
                  onAssess={() => fetchSuitability(selectedLocation, selectedSpecies)}
                />
              </div>
            )}

            {activeTab === 'species' && (
              <div className="map-species-grid">
                <SpeciesSelector
                  speciesList={speciesList}
                  selectedSpecies={selectedSpecies}
                  onSelectSpecies={handleSelectSpecies}
                  loading={speciesLoading}
                  error={speciesError}
                  onRetry={loadSpeciesCatalog}
                />

                <div className="p-5 rounded-2xl bg-white border border-warm-400 space-y-3 shadow-card">
                  <h4 className="text-xs font-bold text-charcoal-900 uppercase tracking-wider">
                    Species Catalog Overview
                  </h4>
                  <p className="text-xs text-charcoal-600 leading-relaxed">
                    EcoRevive supports 10 canonical native tree species defined in the project baseline. Biological parameters (soil type, minimum spacing, sunlight, water requirements) are authoritatively managed in PostgreSQL rules and evaluated deterministically.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('suitability')}
                    className="w-full py-2.5 px-3 rounded-xl bg-forest-50 hover:bg-forest-100 border border-forest-300 text-forest-900 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5 text-forest-700" />
                    <span>Run Suitability for {selectedSpecies}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
