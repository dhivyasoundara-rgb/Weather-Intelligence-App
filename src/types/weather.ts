export type TemperatureUnit = 'C' | 'F';

export interface GeocodedLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  country?: string;
  countryCode?: string;
  admin1?: string;
  timezone?: string;
}

export interface CurrentWeather {
  time: string;
  temperatureC: number;
  apparentTemperatureC: number;
  relativeHumidity: number;
  isDay: boolean;
  precipitationMm: number;
  weatherCode: number;
  cloudCover: number;
  surfacePressureHpa: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
}

export interface HourlyPoint {
  time: string;
  temperatureC: number;
  precipitationProbability: number;
  weatherCode: number;
}

export interface DailyForecast {
  date: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
  precipitationSumMm: number;
  precipitationProbabilityMax: number;
  windSpeedMaxKmh: number;
}

export interface WeatherDataset {
  location: GeocodedLocation;
  timezone: string;
  utcOffsetSeconds: number;
  current: CurrentWeather;
  hourlyNext24: HourlyPoint[];
  daily: DailyForecast[];
  fetchedAt: string;
}

export type PlanningLevel = 'positive' | 'advisory' | 'alert';

export interface PlanningRecommendation {
  id: 'umbrella' | 'outdoor' | 'heat';
  title: string;
  statusLabel: string;
  level: PlanningLevel;
  summary: string;
  metricDetail: string;
}
