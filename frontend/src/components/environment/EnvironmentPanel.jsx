import { Cloud, Droplets, Wind, Thermometer, Layers, AlertCircle, CheckCircle2, Info, RefreshCw, Compass, Building2, Clock } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorAlert from '../common/ErrorAlert';
import './EnvironmentPanel.css';

/**
 * Environmental Information Panel with Partial Failure Support.
 */
export default function EnvironmentPanel({
  environment,
  loading = false,
  error = null,
  onRefresh,
  compact = false,
}) {
  if (loading && !environment) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-warm-400 flex flex-col items-center justify-center min-h-[300px] shadow-card">
        <LoadingSpinner size="lg" message="Fetching normalized environmental metrics..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-white border border-warm-400 p-6 shadow-card">
        <ErrorAlert
          title="Environmental Service Error"
          message={error.message || 'Unable to retrieve environmental data for this location.'}
          onRetry={onRefresh}
        />
      </div>
    );
  }

  if (!environment) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-warm-400 text-center space-y-3 shadow-card">
        <div className="w-12 h-12 rounded-xl bg-warm-200 text-forest-800 flex items-center justify-center mx-auto">
          <Info className="w-6 h-6" />
        </div>
        <h3 className="font-serif font-bold text-charcoal-900 text-base">No Location Selected</h3>
        <p className="text-xs text-charcoal-600 max-w-xs mx-auto leading-relaxed">
          Hover over the map, click a location or choose a verified tree marker to inspect weather and soil metrics.
        </p>
      </div>
    );
  }

  const { weather, soil, location } = environment;

  return (
    <div data-testid="environment-panel" className={compact ? 'environment-panel--compact' : 'space-y-4'}>
      {/* Header bar */}
      {!compact && <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-forest-600" />
          <h2 className="font-serif font-bold text-charcoal-900 text-base">Environmental Assessment</h2>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="p-1.5 rounded-lg text-charcoal-500 hover:text-charcoal-900 hover:bg-warm-200 transition-colors"
            title="Refresh Metrics"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>}

      {!compact && location && (
        <div className="px-3.5 py-1.5 rounded-xl bg-warm-100 border border-warm-300 text-[11px] font-mono text-charcoal-600 flex items-center justify-between">
          <span className="text-charcoal-500 font-sans">Coordinates:</span>
          <span className="font-semibold text-charcoal-900">
            {location.latitude?.toFixed(4)}° N, {location.longitude?.toFixed(4)}° E
          </span>
        </div>
      )}

      {/* Atmospheric Weather Section */}
      <div className="environment-source-card p-4 sm:p-5 rounded-2xl bg-white border border-warm-400 space-y-3.5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-forest-700" />
            <h3 className="font-semibold text-charcoal-900 text-sm">Atmospheric Weather</h3>
          </div>
          {weather?.status === 'available' ? (
            weather.stale ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                <Clock className="w-3 h-3 text-amber-600" />
                Cached ({weather.staleAgeHours ? `${weather.staleAgeHours}h ago` : 'Stale'})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-[10px] font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-3 h-3 text-forest-600" />
                Available ({weather.source || 'Open-Meteo'})
              </span>
            )
          ) : weather?.status === 'loading' ? (
            <span className="text-xs text-charcoal-600" role="status">Loading weather...</span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warm-200 border border-warm-400 text-charcoal-700 text-[10px] font-semibold uppercase tracking-wider">
              <AlertCircle className="w-3 h-3 text-charcoal-500" />
              Unavailable
            </span>
          )}
        </div>

        {weather?.status === 'loading' ? <LoadingSpinner size="sm" message={weather.message || 'Loading weather...'} /> : weather?.status === 'available' && weather.data ? (
          <div className="space-y-3">
            {weather.verifiedAt && <p className="text-xs text-charcoal-500">{weather.stale ? 'Cached' : 'Retrieved'}: {new Date(weather.verifiedAt).toLocaleString()}</p>}
            {weather.warning && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">{weather.metadata?.dataKind === 'model_forecast' ? 'Model Forecast: ' : 'Cached Weather Observation: '}</span>
                  <span>{weather.warning}</span>
                </div>
              </div>
            )}
            <div className="environment-metrics environment-metrics--weather">
              <div className="p-3 rounded-xl bg-warm-50 border border-warm-300 space-y-1">
                <div className="flex items-center gap-1 text-[11px] text-charcoal-500">
                  <Thermometer className="w-3.5 h-3.5 shrink-0 text-forest-700" />
                  <span>Temperature</span>
                </div>
                <div className="text-sm font-bold font-mono text-charcoal-900">
                  {weather.data.temperature !== null ? `${weather.data.temperature} ${weather.data.temperatureUnit || '°C'}` : 'N/A'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-warm-50 border border-warm-300 space-y-1">
                <div className="flex items-center gap-1 text-[11px] text-charcoal-500">
                  <Droplets className="w-3.5 h-3.5 shrink-0 text-forest-700" />
                  <span>Humidity</span>
                </div>
                <div className="text-sm font-bold font-mono text-charcoal-900">
                  {weather.data.humidity !== null ? `${weather.data.humidity} ${weather.data.humidityUnit || '%'}` : 'N/A'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-warm-50 border border-warm-300 space-y-1">
                <div className="flex items-center gap-1 text-[11px] text-charcoal-500">
                  <Wind className="w-3.5 h-3.5 shrink-0 text-forest-700" />
                  <span>Wind Speed</span>
                </div>
                <div className="text-sm font-bold font-mono text-charcoal-900">
                  {weather.data.windSpeed !== null ? `${weather.data.windSpeed} ${weather.data.windSpeedUnit || 'km/h'}` : 'N/A'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-warm-50 border border-warm-300 space-y-1">
                <div className="flex items-center gap-1 text-[11px] text-charcoal-500">
                  <Cloud className="w-3.5 h-3.5 shrink-0 text-forest-700" />
                  <span>Condition</span>
                </div>
                <div className="text-xs font-semibold text-charcoal-800 break-words">
                  {weather.data.condition || 'Clear'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-charcoal-600">
              <div>Precipitation{weather.data.precipitationPeriod === 'next_hour' ? ' (next hour)' : ''}: <strong>{weather.data.precipitation ?? '--'} {weather.data.precipitationUnit || 'mm'}</strong></div>
              {weather.data.pressure != null && <div>Pressure: <strong>{weather.data.pressure} hPa</strong></div>}
            </div>
            {weather.metadata?.forecastTime && <p className="text-xs text-charcoal-500">Forecast valid: {new Date(weather.metadata.forecastTime).toLocaleString()}</p>}
            {weather.metadata?.attribution && <a href={weather.metadata.attributionUrl} className="text-xs text-forest-700 underline" target="_blank" rel="noreferrer">{weather.metadata.attribution}</a>}

            {weather.data.forecast && (weather.data.forecast.minTemp != null || weather.data.forecast.maxTemp != null) && (
              <div className="px-3.5 py-2 rounded-xl bg-warm-50 border border-warm-300 text-xs text-charcoal-600 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span>Daily Forecast Range:</span>
                <span className="font-semibold text-charcoal-900 font-mono">
                  Min: {weather.data.forecast.minTemp ?? '--'}°C / Max: {weather.data.forecast.maxTemp ?? '--'}°C
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-warm-100 border border-warm-300 text-xs text-charcoal-700 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-charcoal-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-charcoal-900">Weather Provider Unavailable</div>
              <div className="text-charcoal-600 text-[11px] mt-0.5 leading-normal">
                {weather?.error || 'Atmospheric metrics temporarily unavailable from Open-Meteo.'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Soil Properties Section */}
      <div className="environment-source-card p-4 sm:p-5 rounded-2xl bg-white border border-warm-400 space-y-3.5 shadow-card">
        {(() => {
          const isSoilLoading = soil?.status === 'loading';
          const isExactAvailable =
            soil?.status === 'available' &&
            !soil?.isRegional &&
            soil?.data &&
            [soil.data.ph, soil.data.clayPercentage, soil.data.sandPercentage, soil.data.siltPercentage, soil.data.organicCarbon].some(Number.isFinite);
          const isRegional = Boolean(
            (soil?.status === 'regional_baseline' || soil?.isRegional) && soil?.data
          );
          const isUrbanMask = Boolean(
            !isExactAvailable && !isRegional && (soil?.reason === 'urban_mask' || soil?.reason === 'no_data')
          );

          return (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-forest-700" />
                  <h3 className="font-semibold text-charcoal-900 text-sm">Soil Properties (0–5cm)</h3>
                </div>
                {isExactAvailable ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-[10px] font-bold uppercase tracking-wider">
                    <CheckCircle2 className="w-3 h-3 text-forest-600" />
                    Available ({soil.source || 'ISRIC SoilGrids'})
                  </span>
                ) : isRegional ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                    <Compass className="w-3 h-3 text-amber-600" />
                    Regional Baseline ({soil.distanceKm ? `${soil.distanceKm} km` : 'Nearby'})
                  </span>
                ) : isUrbanMask ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-bold uppercase tracking-wider">
                    <Building2 className="w-3 h-3 text-blue-600" />
                    Urban Soil Check Required
                  </span>
                ) : isSoilLoading ? (
                  <span className="text-xs text-charcoal-600" role="status">Loading soil...</span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warm-200 border border-warm-400 text-charcoal-700 text-[10px] font-semibold uppercase tracking-wider">
                    <AlertCircle className="w-3 h-3 text-charcoal-500" />
                    Unavailable
                  </span>
                )}
              </div>

              {isSoilLoading ? <LoadingSpinner size="sm" message={soil.message || 'Loading soil...'} /> : isExactAvailable || isRegional ? (
                <div className="space-y-3">
                  {isRegional && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                      <Compass className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Regional Baseline Estimate: </span>
                        <span>
                          {soil.warning ||
                            `Derived from nearby non-urban profile (${soil.distanceKm} km from site). Exact-site urban soil conditions may differ.`}
                        </span>
                      </div>
                    </div>
                  )}
                  {soil.warning && !isRegional && (
                    <p className="text-xs text-amber-900">{soil.warning}</p>
                  )}
                  {isRegional && soil.sampleLocation && (
                    <p className="text-xs text-charcoal-600">
                      Sample: {soil.direction}, {soil.distanceKm} km; {soil.sampleLocation.latitude.toFixed(5)}, {soil.sampleLocation.longitude.toFixed(5)}
                    </p>
                  )}
                  {soil.verifiedAt && <p className="text-xs text-charcoal-500">{soil.stale ? 'Cached' : 'Retrieved'}: {new Date(soil.verifiedAt).toLocaleString()}</p>}
                  {soil.metadata?.sourceLocation && !isRegional && <p className="text-xs text-charcoal-500">Modeled sample: {soil.metadata.sourceLocation.latitude.toFixed(5)}, {soil.metadata.sourceLocation.longitude.toFixed(5)}</p>}
                  {soil.metadata?.attribution && <a href={soil.metadata.attributionUrl} className="text-xs text-forest-700 underline" target="_blank" rel="noreferrer">{soil.metadata.attribution}</a>}

                  <div className="environment-metrics environment-metrics--soil">
                    <div className="p-3 rounded-xl bg-warm-50 border border-warm-300 space-y-1">
                      <div className="text-[11px] text-charcoal-500">
                        {isRegional ? 'Regional pH' : 'Topsoil pH'}
                      </div>
                      <div className="text-sm font-bold font-mono text-forest-800">
                        {soil.data.ph !== null && soil.data.ph !== undefined
                          ? soil.data.ph.toFixed(1)
                          : 'N/A'}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-warm-50 border border-warm-300 space-y-1">
                      <div className="text-[11px] text-charcoal-500">Texture Class</div>
                      <div className="text-sm font-bold text-charcoal-900 break-words">
                        {soil.data.texture || 'Unclassified'}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-warm-50 border border-warm-300 space-y-1">
                      <div className="text-[11px] text-charcoal-500">Organic Carbon</div>
                      <div className="text-sm font-bold font-mono text-charcoal-900">
                        {soil.data.organicCarbon !== null && soil.data.organicCarbon !== undefined
                          ? `${soil.data.organicCarbon} ${soil.data.organicCarbonUnit || 'g/kg'}`
                          : 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-warm-50 border border-warm-300 text-xs text-charcoal-600 space-y-1">
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px]">
                      <span>Texture Composition:</span>
                      <span className="text-charcoal-800 font-mono">
                        Clay: {soil.data.clayPercentage !== null && soil.data.clayPercentage !== undefined ? `${soil.data.clayPercentage}%` : '--'} | Sand: {soil.data.sandPercentage !== null && soil.data.sandPercentage !== undefined ? `${soil.data.sandPercentage}%` : '--'} | Silt: {soil.data.siltPercentage !== null && soil.data.siltPercentage !== undefined ? `${soil.data.siltPercentage}%` : '--'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : isUrbanMask ? (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-blue-950">Urban Soil Verification Required</div>
                    <div className="text-blue-800 text-[11px] mt-0.5 leading-normal">
                      {soil?.error ||
                        'Location is within an urban built-up area masked by ISRIC SoilGrids. Satellite/covariate soil models do not measure built-up city infrastructure. On-site verification or caretaker testing is recommended.'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-warm-100 border border-warm-300 text-xs text-charcoal-700 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-charcoal-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-charcoal-900">Soil Provider Unavailable</div>
                    <div className="text-charcoal-600 text-[11px] mt-0.5 leading-normal">
                      {soil?.error || 'Soil properties temporarily unavailable from ISRIC SoilGrids.'}
                    </div>
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </div>

      {/* Additional Providers Scope Footnote */}
      <div className="col-span-full p-3 rounded-xl bg-warm-100 border border-warm-300 text-[11px] text-charcoal-500 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 text-charcoal-400" />
          Terrain, Land Cover & Hydrology
        </span>
        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-warm-200 border border-warm-300 text-charcoal-600">
          V1 External Placeholders
        </span>
      </div>
    </div>
  );
}
