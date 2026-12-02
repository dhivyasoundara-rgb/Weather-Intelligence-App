import { useState } from 'react';
import { Droplets, Sunrise, Sunset, Wind } from 'lucide-react';
import type { DailyForecast, TemperatureUnit } from '../types/weather';
import {
  formatDayName,
  formatShortTime,
  formatTemp,
  formatWindSpeed,
  getWeatherCondition,
} from '../utils/weatherCodes';
import { WeatherIcon } from './WeatherIcon';

interface ForecastGridProps {
  daily: DailyForecast[];
  unit: TemperatureUnit;
}

export function ForecastGrid({ daily, unit }: ForecastGridProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const globalMinC = daily.length ? Math.min(...daily.map((d) => d.tempMinC)) : 0;
  const globalMaxC = daily.length ? Math.max(...daily.map((d) => d.tempMaxC)) : 30;
  const tempRange = Math.max(1, globalMaxC - globalMinC);

  const selectedDay = daily[selectedIndex] ?? daily[0];
  const selectedMeta = selectedDay
    ? formatDayName(selectedDay.date, selectedIndex)
    : null;
  const selectedCond = selectedDay
    ? getWeatherCondition(selectedDay.weatherCode)
    : null;

  return (
    <section id="forecast" aria-labelledby="forecast-heading">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
        <div>
          <h2
            id="forecast-heading"
            className="text-lg font-semibold text-slate-900 tracking-tight"
          >
            7-Day Forecast
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Select any day card to inspect solar, UV, and precipitation details
          </p>
        </div>
      </div>

      {/* 7-Day Weather Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {daily.map((day, idx) => {
          const { day: dayLabel, dateLabel } = formatDayName(day.date, idx);
          const condition = getWeatherCondition(day.weatherCode);
          const isSelected = idx === selectedIndex;

          const leftPct = ((day.tempMinC - globalMinC) / tempRange) * 100;
          const widthPct = Math.max(
            8,
            ((day.tempMaxC - day.tempMinC) / tempRange) * 100
          );

          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-pressed={isSelected}
              className={`text-left rounded-xl p-4 border transition-colors cursor-pointer flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2 ${
                isSelected
                  ? 'bg-white border-blue-600 ring-1 ring-blue-600/15'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {dayLabel}
                  </span>
                  <span className="text-xs font-mono text-slate-400 shrink-0">
                    {dateLabel}
                  </span>
                </div>

                <div className="my-3.5 flex items-center gap-2.5">
                  <WeatherIcon code={day.weatherCode} isDay className="w-7 h-7 shrink-0" />
                  <span className="text-xs text-slate-600 line-clamp-2 leading-snug">
                    {condition.label}
                  </span>
                </div>
              </div>

              <div>
                {/* High / Low Temperatures + Range Bar */}
                <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                  <span className="font-semibold text-slate-900">
                    {formatTemp(day.tempMaxC, unit)}
                  </span>
                  <span className="text-slate-400">
                    {formatTemp(day.tempMinC, unit)}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden relative">
                  <div
                    className="h-full bg-blue-600 rounded-full absolute top-0"
                    style={{
                      left: `${Math.min(92, Math.max(0, leftPct))}%`,
                      width: `${Math.min(100 - leftPct, widthPct)}%`,
                    }}
                  />
                </div>

                {/* Compact Precipitation & Wind row */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="w-3 h-3 text-blue-500" aria-hidden="true" />
                    {day.precipitationProbabilityMax}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wind className="w-3 h-3 text-slate-400" aria-hidden="true" />
                    {Math.round(unit === 'F' ? day.windSpeedMaxKmh * 0.621371 : day.windSpeedMaxKmh)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Detailed Inspection Strip */}
      {selectedDay && selectedMeta && selectedCond && (
        <div className="mt-4 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <WeatherIcon code={selectedDay.weatherCode} isDay className="w-8 h-8 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {selectedMeta.day} · {selectedMeta.dateLabel}
                  </h3>
                  <span className="text-slate-300" aria-hidden="true">/</span>
                  <span className="text-sm font-medium text-slate-700">
                    {selectedCond.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{selectedCond.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 md:gap-6 text-xs">
              <div>
                <div className="text-slate-400">Temperature Span</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {formatTemp(selectedDay.tempMinC, unit)} – {formatTemp(selectedDay.tempMaxC, unit)}{unit}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Precipitation</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {selectedDay.precipitationProbabilityMax}% · {selectedDay.precipitationSumMm.toFixed(1)} mm
                </div>
              </div>
              <div>
                <div className="text-slate-400">Max Wind</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {formatWindSpeed(selectedDay.windSpeedMaxKmh, unit)}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Peak UV Index</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {selectedDay.uvIndexMax.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Daylight</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Sunrise className="w-3 h-3 text-amber-500" aria-hidden="true" />
                    {formatShortTime(selectedDay.sunrise)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Sunset className="w-3 h-3 text-slate-400" aria-hidden="true" />
                    {formatShortTime(selectedDay.sunset)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
