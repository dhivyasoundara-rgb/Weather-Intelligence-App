import type { GeocodedLocation, WeatherDataset } from '../types/weather';

interface OpenMeteoGeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
}

interface OpenMeteoGeocodingResponse {
  results?: OpenMeteoGeocodingResult[];
}

interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  utc_offset_seconds: number;
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    surface_pressure: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
  };
}

export class WeatherServiceError extends Error {
  public readonly code: 'INVALID_INPUT' | 'CITY_NOT_FOUND' | 'NETWORK_ERROR';

  constructor(
    message: string,
    code: 'INVALID_INPUT' | 'CITY_NOT_FOUND' | 'NETWORK_ERROR'
  ) {
    super(message);
    this.name = 'WeatherServiceError';
    this.code = code;
  }
}

export async function geocodeCity(query: string): Promise<GeocodedLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    throw new WeatherServiceError(
      'Please enter at least 2 characters for a city name.',
      'INVALID_INPUT'
    );
  }

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  let response: Response;
  try {
    response = await fetch(url.toString());
  } catch {
    throw new WeatherServiceError(
      'Unable to reach Open-Meteo Geocoding service. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    throw new WeatherServiceError(
      `Geocoding request failed (HTTP ${response.status}).`,
      'NETWORK_ERROR'
    );
  }

  const data = (await response.json()) as OpenMeteoGeocodingResponse;

  if (!data.results || data.results.length === 0) {
    throw new WeatherServiceError(
      `No matching city found for "${trimmed}". Check the spelling or try a nearby major city.`,
      'CITY_NOT_FOUND'
    );
  }

  return data.results.map((item) => ({
    id: item.id,
    name: item.name,
    latitude: item.latitude,
    longitude: item.longitude,
    elevation: item.elevation,
    country: item.country,
    countryCode: item.country_code,
    admin1: item.admin1,
    timezone: item.timezone,
  }));
}

export async function fetchForecastForLocation(
  location: GeocodedLocation
): Promise<WeatherDataset> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', location.latitude.toString());
  url.searchParams.set('longitude', location.longitude.toString());
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
    ].join(',')
  );
  url.searchParams.set(
    'hourly',
    ['temperature_2m', 'precipitation_probability', 'weather_code'].join(',')
  );
  url.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
    ].join(',')
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '7');

  let response: Response;
  try {
    response = await fetch(url.toString());
  } catch {
    throw new WeatherServiceError(
      'Unable to reach Open-Meteo Forecast service. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    throw new WeatherServiceError(
      `Forecast request failed (HTTP ${response.status}).`,
      'NETWORK_ERROR'
    );
  }

  const raw = (await response.json()) as OpenMeteoForecastResponse;

  // Extract next 24 hourly slices starting from the current hour in location timezone
  const currentHourPrefix = raw.current.time.slice(0, 13);
  let startIndex = raw.hourly.time.findIndex((t) => t.startsWith(currentHourPrefix));
  if (startIndex < 0) startIndex = 0;

  const hourlyNext24 = raw.hourly.time
    .slice(startIndex, startIndex + 24)
    .map((time, idx) => {
      const actualIdx = startIndex + idx;
      return {
        time,
        temperatureC: raw.hourly.temperature_2m[actualIdx] ?? raw.current.temperature_2m,
        precipitationProbability: raw.hourly.precipitation_probability[actualIdx] ?? 0,
        weatherCode: raw.hourly.weather_code[actualIdx] ?? raw.current.weather_code,
      };
    });

  const daily = raw.daily.time.map((date, idx) => ({
    date,
    weatherCode: raw.daily.weather_code[idx] ?? 0,
    tempMaxC: raw.daily.temperature_2m_max[idx] ?? 0,
    tempMinC: raw.daily.temperature_2m_min[idx] ?? 0,
    sunrise: raw.daily.sunrise[idx] ?? '',
    sunset: raw.daily.sunset[idx] ?? '',
    uvIndexMax: raw.daily.uv_index_max[idx] ?? 0,
    precipitationSumMm: raw.daily.precipitation_sum[idx] ?? 0,
    precipitationProbabilityMax: raw.daily.precipitation_probability_max[idx] ?? 0,
    windSpeedMaxKmh: raw.daily.wind_speed_10m_max[idx] ?? 0,
  }));

  return {
    location,
    timezone: raw.timezone,
    utcOffsetSeconds: raw.utc_offset_seconds,
    current: {
      time: raw.current.time,
      temperatureC: raw.current.temperature_2m,
      apparentTemperatureC: raw.current.apparent_temperature,
      relativeHumidity: raw.current.relative_humidity_2m,
      isDay: raw.current.is_day === 1,
      precipitationMm: raw.current.precipitation,
      weatherCode: raw.current.weather_code,
      cloudCover: raw.current.cloud_cover,
      surfacePressureHpa: raw.current.surface_pressure,
      windSpeedKmh: raw.current.wind_speed_10m,
      windDirectionDeg: raw.current.wind_direction_10m,
    },
    hourlyNext24,
    daily,
    fetchedAt: new Date().toISOString(),
  };
}
