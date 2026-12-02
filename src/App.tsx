import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Droplets,
  Gauge,
  MapPin,
  RefreshCw,
  Search,
  Umbrella,
  Wind,
  X,
} from 'lucide-react';
import { ForecastGrid } from './components/ForecastGrid';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { PlanningPanel } from './components/PlanningPanel';
import { TemperatureTrendChart } from './components/TemperatureTrendChart';
import { WeatherIcon } from './components/WeatherIcon';
import {
  fetchForecastForLocation,
  geocodeCity,
  WeatherServiceError,
} from './services/openMeteo';
import type {
  GeocodedLocation,
  TemperatureUnit,
  WeatherDataset,
} from './types/weather';
import {
  buildPlanningRecommendations,
  formatCoordinates,
  formatShortTime,
  formatTemp,
  formatWindSpeed,
  getWeatherCondition,
  getWindCardinal,
} from './utils/weatherCodes';

const PRESET_CITIES = ['San Francisco', 'Tokyo', 'London', 'Reykjavik', 'Dubai'];

export default function App() {
  const [searchInput, setSearchInput] = useState('San Francisco');
  const [unit, setUnit] = useState<TemperatureUnit>('C');
  const [weather, setWeather] = useState<WeatherDataset | null>(null);
  const [candidateLocations, setCandidateLocations] = useState<GeocodedLocation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadLocationWeather = useCallback(async (location: GeocodedLocation) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const dataset = await fetchForecastForLocation(location);
      setWeather(dataset);
    } catch (err) {
      if (err instanceof WeatherServiceError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('An unexpected error occurred while loading forecast data.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const searchAndLoadCity = useCallback(
    async (cityQuery: string) => {
      const trimmed = cityQuery.trim();
      if (trimmed.length < 2) {
        setErrorMessage('Please enter at least 2 characters for a city name.');
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const matches = await geocodeCity(trimmed);
        setCandidateLocations(matches);
        const primary = matches[0];
        const dataset = await fetchForecastForLocation(primary);
        setWeather(dataset);
      } catch (err) {
        if (err instanceof WeatherServiceError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage('Unable to complete city lookup. Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void searchAndLoadCity('San Francisco');
  }, [searchAndLoadCity]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void searchAndLoadCity(searchInput);
  };

  const handlePresetClick = (city: string) => {
    setSearchInput(city);
    void searchAndLoadCity(city);
  };

  const handleRefresh = () => {
    if (weather?.location) {
      void loadLocationWeather(weather.location);
    } else {
      void searchAndLoadCity(searchInput);
    }
  };

  const planningRecommendations = useMemo(() => {
    if (!weather) return [];
    return buildPlanningRecommendations(
      weather.current,
      weather.hourlyNext24,
      weather.daily[0],
      unit
    );
  }, [weather, unit]);

  const alternateMatches = useMemo(() => {
    if (!weather || candidateLocations.length <= 1) return [];
    return candidateLocations.filter((loc) => loc.id !== weather.location.id).slice(0, 4);
  }, [candidateLocations, weather]);

  const currentCondition = weather
    ? getWeatherCondition(weather.current.weatherCode)
    : null;
  const todayForecast = weather?.daily[0];
  const peak24hRainProb = weather
    ? Math.max(
        todayForecast?.precipitationProbabilityMax ?? 0,
        ...weather.hourlyNext24.map((h) => h.precipitationProbability)
      )
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Meridian Weather
          </a>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Primary"
          >
            <a
              href="#overview"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#planning"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Planning
            </a>
            <a
              href="#trend-chart"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Trend Chart
            </a>
            <a
              href="#forecast"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              7-Day Forecast
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Workspace Search & Unit Toolbar */}
        <section aria-label="City Search and Controls" className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <form
              onSubmit={handleSubmit}
              className="flex-1 flex items-center gap-2 max-w-2xl"
              role="search"
            >
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Enter a city name (e.g., Seattle, Paris, Seoul)..."
                  aria-label="City name"
                  className="w-full h-11 pl-10 pr-9 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear city input"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="h-11 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
              >
                Search City
              </button>
            </form>

            {/* Quick Cities & Temperature Unit Toggle */}
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
              <div className="flex items-center gap-1 flex-wrap" aria-label="Quick city presets">
                {PRESET_CITIES.map((city) => {
                  const isCurrent =
                    weather?.location.name.toLowerCase() === city.toLowerCase();
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => handlePresetClick(city)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isCurrent
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>

              <div
                className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg border border-slate-200 shrink-0"
                role="group"
                aria-label="Temperature unit"
              >
                <button
                  type="button"
                  onClick={() => setUnit('C')}
                  aria-pressed={unit === 'C'}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    unit === 'C'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  °C
                </button>
                <button
                  type="button"
                  onClick={() => setUnit('F')}
                  aria-pressed={unit === 'F'}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    unit === 'F'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  °F
                </button>
              </div>
            </div>
          </div>

          {/* Geocoding Disambiguation Bar when multiple matches exist */}
          {alternateMatches.length > 0 && !errorMessage && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>Other matching locations:</span>
              {alternateMatches.map((loc, idx) => (
                <span key={loc.id} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput(loc.name);
                      void loadLocationWeather(loc);
                    }}
                    className="text-blue-700 hover:text-blue-900 hover:underline font-medium cursor-pointer"
                  >
                    {[loc.name, loc.admin1, loc.country].filter(Boolean).join(', ')}
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Error Banner for Invalid City Names or API Failures */}
          {errorMessage && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="w-5 h-5 text-rose-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-rose-900">
                    Location Lookup Issue
                  </p>
                  <p className="text-sm text-rose-700 mt-0.5">{errorMessage}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    if (weather?.location) {
                      setSearchInput(weather.location.name);
                    } else {
                      handlePresetClick('San Francisco');
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-800 bg-white border border-rose-200 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {weather ? 'Dismiss' : 'Load San Francisco'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Loading State */}
        {isLoading && <LoadingSkeleton />}

        {/* Populated Weather Intelligence Workspace */}
        {!isLoading && weather && currentCondition && (
          <div className="space-y-6">
            {/* Section 1: Current Weather Hero + Telemetry Weather Cards */}
            <section
              id="overview"
              aria-labelledby="location-heading"
              className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
            >
              {/* Dominant Visual Anchor: Current City & Temperature */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700 mb-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {[weather.location.admin1, weather.location.country]
                            .filter(Boolean)
                            .join(', ') || 'Resolved Coordinates'}
                        </span>
                      </div>
                      <h1
                        id="location-heading"
                        className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance"
                      >
                        {weather.location.name}
                      </h1>
                    </div>
                    <WeatherIcon
                      code={weather.current.weatherCode}
                      isDay={weather.current.isDay}
                      className="w-11 h-11 shrink-0"
                    />
                  </div>

                  {/* Clean unboxed metadata with typographic separators */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-500 mt-2">
                    <span>
                      {formatCoordinates(
                        weather.location.latitude,
                        weather.location.longitude
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{weather.timezone}</span>
                    <span aria-hidden="true">·</span>
                    <span>Local {formatShortTime(weather.current.time)}</span>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-end justify-between gap-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl sm:text-6xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                      {formatTemp(weather.current.temperatureC, unit)}
                    </span>
                    <span className="text-lg font-mono text-slate-400">
                      {unit}
                    </span>
                  </div>

                  <div className="text-right">
                    <div className="text-base font-semibold text-slate-900">
                      {currentCondition.label}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                      Feels like {formatTemp(weather.current.apparentTemperatureC, unit)}
                      {unit}
                      {todayForecast && (
                        <>
                          {' '}
                          · H {formatTemp(todayForecast.tempMaxC, unit)} / L{' '}
                          {formatTemp(todayForecast.tempMinC, unit)}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Current Weather Cards */}
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {/* Wind Speed Card */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                    <span>Wind Speed</span>
                    <Wind className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="my-3">
                    <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      {formatWindSpeed(weather.current.windSpeedKmh, unit)}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Direction {getWindCardinal(weather.current.windDirectionDeg)} (
                      {Math.round(weather.current.windDirectionDeg)}°)
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 text-xs font-mono tabular-nums text-slate-500">
                    Peak {todayForecast ? formatWindSpeed(todayForecast.windSpeedMaxKmh, unit) : '—'}
                  </div>
                </div>

                {/* Humidity Card */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                    <span>Humidity</span>
                    <Droplets className="w-4 h-4 text-blue-500 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="my-3">
                    <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      {Math.round(weather.current.relativeHumidity)}%
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {weather.current.relativeHumidity >= 75
                        ? 'High atmospheric moisture'
                        : weather.current.relativeHumidity <= 35
                          ? 'Dry air profile'
                          : 'Balanced humidity'}
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 text-xs font-mono tabular-nums text-slate-500">
                    Cloud cover {Math.round(weather.current.cloudCover)}%
                  </div>
                </div>

                {/* Precipitation Card */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                    <span>Precipitation</span>
                    <Umbrella className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="my-3">
                    <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      {weather.current.precipitationMm.toFixed(1)} mm
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      24h peak chance {peak24hRainProb}%
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 text-xs font-mono tabular-nums text-slate-500">
                    Today sum {todayForecast ? `${todayForecast.precipitationSumMm.toFixed(1)} mm` : '—'}
                  </div>
                </div>

                {/* Pressure & UV Card */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                    <span>Pressure & UV</span>
                    <Gauge className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="my-3">
                    <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      {Math.round(weather.current.surfacePressureHpa)}{' '}
                      <span className="text-sm font-normal text-slate-500">hPa</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {weather.current.surfacePressureHpa >= 1018
                        ? 'High pressure ridge'
                        : weather.current.surfacePressureHpa <= 1006
                          ? 'Low pressure trough'
                          : 'Standard surface pressure'}
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 text-xs font-mono tabular-nums text-slate-500">
                    Peak UV {todayForecast ? todayForecast.uvIndexMax.toFixed(1) : '—'}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Planning Recommendations */}
            <PlanningPanel recommendations={planningRecommendations} />

            {/* Section 3: Temperature Trend Line Chart */}
            <TemperatureTrendChart
              hourly={weather.hourlyNext24}
              daily={weather.daily}
              unit={unit}
            />

            {/* Section 4: 7-Day Forecast Cards */}
            <ForecastGrid daily={weather.daily} unit={unit} />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Meridian Weather Intelligence</span>
          <span>
            Forecast & geocoding data sourced from Open-Meteo · Local timezone adjusted
          </span>
        </div>
      </footer>
    </div>
  );
}
