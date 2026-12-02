import type {
  CurrentWeather,
  DailyForecast,
  HourlyPoint,
  PlanningRecommendation,
  TemperatureUnit,
} from '../types/weather';

export type WeatherIconKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface WeatherConditionMeta {
  label: string;
  description: string;
  icon: WeatherIconKind;
  isPrecipitation: boolean;
  isSevere: boolean;
}

const WMO_MAP: Record<number, WeatherConditionMeta> = {
  0: { label: 'Clear Sky', description: 'Unobstructed sunshine and clear visibility', icon: 'clear', isPrecipitation: false, isSevere: false },
  1: { label: 'Mainly Clear', description: 'Mostly clear sky with minimal cloud cover', icon: 'clear', isPrecipitation: false, isSevere: false },
  2: { label: 'Partly Cloudy', description: 'Scattered clouds with intermittent sun', icon: 'partly-cloudy', isPrecipitation: false, isSevere: false },
  3: { label: 'Overcast', description: 'Continuous high cloud cover', icon: 'cloudy', isPrecipitation: false, isSevere: false },
  45: { label: 'Fog', description: 'Low-lying mist reducing visibility', icon: 'fog', isPrecipitation: false, isSevere: false },
  48: { label: 'Rime Fog', description: 'Freezing fog depositing frost', icon: 'fog', isPrecipitation: false, isSevere: false },
  51: { label: 'Light Drizzle', description: 'Fine, gentle precipitation', icon: 'drizzle', isPrecipitation: true, isSevere: false },
  53: { label: 'Moderate Drizzle', description: 'Steady light drizzle', icon: 'drizzle', isPrecipitation: true, isSevere: false },
  55: { label: 'Dense Drizzle', description: 'Persistent heavy drizzle', icon: 'drizzle', isPrecipitation: true, isSevere: false },
  56: { label: 'Freezing Drizzle', description: 'Light freezing drizzle on cool surfaces', icon: 'drizzle', isPrecipitation: true, isSevere: true },
  57: { label: 'Dense Freezing Drizzle', description: 'Heavy freezing drizzle creating slick surfaces', icon: 'drizzle', isPrecipitation: true, isSevere: true },
  61: { label: 'Slight Rain', description: 'Light intermittent rainfall', icon: 'rain', isPrecipitation: true, isSevere: false },
  63: { label: 'Moderate Rain', description: 'Steady rainfall expected', icon: 'rain', isPrecipitation: true, isSevere: false },
  65: { label: 'Heavy Rain', description: 'Intense rainfall with wet conditions', icon: 'rain', isPrecipitation: true, isSevere: true },
  66: { label: 'Freezing Rain', description: 'Cold rain freezing on contact', icon: 'rain', isPrecipitation: true, isSevere: true },
  67: { label: 'Heavy Freezing Rain', description: 'Severe icy rainfall', icon: 'rain', isPrecipitation: true, isSevere: true },
  71: { label: 'Slight Snow', description: 'Light snowfall accumulation', icon: 'snow', isPrecipitation: true, isSevere: false },
  73: { label: 'Moderate Snow', description: 'Steady snowfall', icon: 'snow', isPrecipitation: true, isSevere: false },
  75: { label: 'Heavy Snow', description: 'Dense snowfall reducing visibility', icon: 'snow', isPrecipitation: true, isSevere: true },
  77: { label: 'Snow Grains', description: 'Fine frozen precipitation', icon: 'snow', isPrecipitation: true, isSevere: false },
  80: { label: 'Slight Rain Showers', description: 'Brief light passing showers', icon: 'rain', isPrecipitation: true, isSevere: false },
  81: { label: 'Moderate Rain Showers', description: 'Periodic moderate showers', icon: 'rain', isPrecipitation: true, isSevere: false },
  82: { label: 'Violent Rain Showers', description: 'Heavy downpours and gusty bursts', icon: 'rain', isPrecipitation: true, isSevere: true },
  85: { label: 'Slight Snow Showers', description: 'Intermittent light snow squalls', icon: 'snow', isPrecipitation: true, isSevere: false },
  86: { label: 'Heavy Snow Showers', description: 'Heavy convective snow bursts', icon: 'snow', isPrecipitation: true, isSevere: true },
  95: { label: 'Thunderstorm', description: 'Active convective storm with lightning risk', icon: 'storm', isPrecipitation: true, isSevere: true },
  96: { label: 'Thunderstorm with Hail', description: 'Severe storm accompanied by light hail', icon: 'storm', isPrecipitation: true, isSevere: true },
  99: { label: 'Severe Hail Storm', description: 'Hazardous thunderstorm with heavy hail', icon: 'storm', isPrecipitation: true, isSevere: true },
};

export function getWeatherCondition(code: number): WeatherConditionMeta {
  return (
    WMO_MAP[code] ?? {
      label: 'Variable Conditions',
      description: 'Changing atmospheric conditions',
      icon: 'partly-cloudy',
      isPrecipitation: false,
      isSevere: false,
    }
  );
}

export function formatTemp(tempC: number, unit: TemperatureUnit, decimals = 0): string {
  const value = unit === 'F' ? (tempC * 9) / 5 + 32 : tempC;
  return `${value.toFixed(decimals)}°`;
}

export function convertTempValue(tempC: number, unit: TemperatureUnit): number {
  return unit === 'F' ? (tempC * 9) / 5 + 32 : tempC;
}

export function formatWindSpeed(kmh: number, unit: TemperatureUnit): string {
  if (unit === 'F') {
    const mph = kmh * 0.621371;
    return `${Math.round(mph)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

export function getWindCardinal(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(((degrees % 360) / 45)) % 8;
  return dirs[index];
}

export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${latDir}, ${Math.abs(lon).toFixed(2)}°${lonDir}`;
}

export function formatShortTime(isoTime: string): string {
  const timePart = isoTime.split('T')[1];
  if (!timePart) return isoTime;
  return timePart.slice(0, 5);
}

export function formatDayName(isoDate: string, index: number): { day: string; dateLabel: string } {
  const [year, month, day] = isoDate.split('-').map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const dayName =
    index === 0
      ? 'Today'
      : dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const dateLabel = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return { day: dayName, dateLabel };
}

export function buildPlanningRecommendations(
  current: CurrentWeather,
  hourlyNext24: HourlyPoint[],
  today: DailyForecast | undefined,
  unit: TemperatureUnit
): PlanningRecommendation[] {
  const condition = getWeatherCondition(current.weatherCode);

  // 1. Carry Umbrella
  const peakHourlyRainProb = hourlyNext24.reduce(
    (max, h) => (h.precipitationProbability > max ? h.precipitationProbability : max),
    0
  );
  const peakRainHour = hourlyNext24.find((h) => h.precipitationProbability === peakHourlyRainProb);
  const todayRainProb = today?.precipitationProbabilityMax ?? peakHourlyRainProb;
  const effectiveRainProb = Math.max(peakHourlyRainProb, todayRainProb);
  const todayRainMm = today?.precipitationSumMm ?? current.precipitationMm;

  let umbrella: PlanningRecommendation;
  if (current.precipitationMm > 0.2 || condition.isPrecipitation || effectiveRainProb >= 55) {
    umbrella = {
      id: 'umbrella',
      title: 'Carry Umbrella',
      statusLabel: 'Recommended',
      level: 'alert',
      summary:
        current.precipitationMm > 0.2
          ? `Active ${condition.label.toLowerCase()} detected right now. Keep rain protection handy throughout the day.`
          : `High likelihood of showers over the next 24 hours${peakRainHour ? ` peaking around ${formatShortTime(peakRainHour.time)}` : ''}.`,
      metricDetail: `${effectiveRainProb}% peak rain chance · ${todayRainMm.toFixed(1)} mm 24h total`,
    };
  } else if (effectiveRainProb >= 25 || todayRainMm >= 1.0) {
    umbrella = {
      id: 'umbrella',
      title: 'Carry Umbrella',
      statusLabel: 'Standby',
      level: 'advisory',
      summary: `Isolated showers are possible${peakRainHour ? ` near ${formatShortTime(peakRainHour.time)}` : ''}. Pack a compact umbrella if commuting.`,
      metricDetail: `${effectiveRainProb}% peak rain chance · ${todayRainMm.toFixed(1)} mm expected`,
    };
  } else {
    umbrella = {
      id: 'umbrella',
      title: 'Carry Umbrella',
      statusLabel: 'Not Needed',
      level: 'positive',
      summary: 'Dry atmospheric profile expected for the next 24 hours with negligible precipitation risk.',
      metricDetail: `${effectiveRainProb}% peak rain chance · ${todayRainMm.toFixed(1)} mm expected`,
    };
  }

  // 2. Good for Outdoor Activities
  const tempC = current.temperatureC;
  const windKmh = current.windSpeedKmh;
  const isComfortableTemp = tempC >= 12 && tempC <= 29;
  const isModerateTemp = tempC >= 5 && tempC <= 33;

  let outdoor: PlanningRecommendation;
  if (
    condition.isSevere ||
    current.precipitationMm > 1.0 ||
    windKmh >= 42 ||
    tempC >= 35 ||
    tempC <= 0
  ) {
    outdoor = {
      id: 'outdoor',
      title: 'Good for Outdoor Activities',
      statusLabel: 'Stay Indoors',
      level: 'alert',
      summary: condition.isSevere
        ? `${condition.label} makes outdoor exposure unsafe or uncomfortable right now.`
        : windKmh >= 42
          ? 'Strong sustained winds create challenging outdoor conditions.'
          : 'Extreme thermal conditions limit prolonged outdoor exertion.',
      metricDetail: `${condition.label} · Wind ${formatWindSpeed(windKmh, unit)} · ${formatTemp(tempC, unit)}`,
    };
  } else if (
    !condition.isPrecipitation &&
    effectiveRainProb < 35 &&
    windKmh < 26 &&
    isComfortableTemp
  ) {
    outdoor = {
      id: 'outdoor',
      title: 'Good for Outdoor Activities',
      statusLabel: 'Ideal Conditions',
      level: 'positive',
      summary:
        'Balanced temperature, calm-to-light breeze, and low rain risk support running, cycling, or outdoor dining.',
      metricDetail: `Feels like ${formatTemp(current.apparentTemperatureC, unit)} · Wind ${formatWindSpeed(windKmh, unit)}`,
    };
  } else {
    outdoor = {
      id: 'outdoor',
      title: 'Good for Outdoor Activities',
      statusLabel: 'Fair with Caution',
      level: 'advisory',
      summary: isModerateTemp
        ? 'Outdoor plans are workable with weather-appropriate layers and attention to passing gusts or cloud shifts.'
        : 'Chilly or warm edge conditions call for shorter outdoor sessions and proper gear.',
      metricDetail: `${condition.label} · Wind ${formatWindSpeed(windKmh, unit)} · ${effectiveRainProb}% rain risk`,
    };
  }

  // 3. High Temperature Alert
  const maxTempC = Math.max(current.temperatureC, today?.tempMaxC ?? current.temperatureC);
  const uvMax = today?.uvIndexMax ?? 0;

  let heat: PlanningRecommendation;
  if (maxTempC >= 32 || current.apparentTemperatureC >= 34) {
    heat = {
      id: 'heat',
      title: 'High Temperature Alert',
      statusLabel: 'Heat Advisory',
      level: 'alert',
      summary:
        'Peak temperatures exceed the 32°C (90°F) heat threshold. Prioritize hydration, shade, and midday sun avoidance.',
      metricDetail: `Peak ${formatTemp(maxTempC, unit)} · Apparent ${formatTemp(current.apparentTemperatureC, unit)} · UV ${uvMax.toFixed(1)}`,
    };
  } else if (maxTempC >= 27 || current.apparentTemperatureC >= 28) {
    heat = {
      id: 'heat',
      title: 'High Temperature Alert',
      statusLabel: 'Warm / Elevated',
      level: 'advisory',
      summary:
        'Warm afternoon peak approaching heat threshold. Carry water and wear sun protection during peak daylight hours.',
      metricDetail: `Peak ${formatTemp(maxTempC, unit)} · Apparent ${formatTemp(current.apparentTemperatureC, unit)} · UV ${uvMax.toFixed(1)}`,
    };
  } else {
    heat = {
      id: 'heat',
      title: 'High Temperature Alert',
      statusLabel: 'No Heat Alert',
      level: 'positive',
      summary:
        'Temperatures remain safely below high-heat advisory thresholds throughout the current forecast window.',
      metricDetail: `Daily high ${formatTemp(maxTempC, unit)} · Feels like ${formatTemp(current.apparentTemperatureC, unit)}`,
    };
  }

  return [umbrella, outdoor, heat];
}
