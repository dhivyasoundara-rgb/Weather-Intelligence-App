import { useMemo, useState } from 'react';
import type { DailyForecast, HourlyPoint, TemperatureUnit } from '../types/weather';
import {
  convertTempValue,
  formatDayName,
  formatShortTime,
  formatTemp,
  getWeatherCondition,
} from '../utils/weatherCodes';

interface TemperatureTrendChartProps {
  hourly: HourlyPoint[];
  daily: DailyForecast[];
  unit: TemperatureUnit;
}

type TrendMode = '24h' | '7d';

interface ChartPoint {
  x: number;
  y: number;
  label: string;
  shortLabel?: string;
  primaryC: number;
  secondaryC?: number;
  precipProb: number;
  weatherCode: number;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    path += ` C ${midX.toFixed(2)} ${curr.y.toFixed(2)}, ${midX.toFixed(2)} ${next.y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
  }
  return path;
}

export function TemperatureTrendChart({
  hourly,
  daily,
  unit,
}: TemperatureTrendChartProps) {
  const [mode, setMode] = useState<TrendMode>('24h');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const svgWidth = 860;
  const svgHeight = 290;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 42;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const chartData = useMemo(() => {
    if (mode === '24h') {
      const temps = hourly.map((h) => convertTempValue(h.temperatureC, unit));
      const rawMin = temps.length ? Math.min(...temps) : 0;
      const rawMax = temps.length ? Math.max(...temps) : 20;
      const padding = Math.max(2, (rawMax - rawMin) * 0.22);
      const yMin = Math.floor(rawMin - padding);
      const yMax = Math.ceil(rawMax + padding);
      const span = Math.max(1, yMax - yMin);

      const points: ChartPoint[] = hourly.map((h, idx) => {
        const x =
          hourly.length > 1
            ? padLeft + (idx / (hourly.length - 1)) * plotW
            : padLeft + plotW / 2;
        const val = convertTempValue(h.temperatureC, unit);
        const y = padTop + plotH - ((val - yMin) / span) * plotH;
        return {
          x,
          y,
          label: formatShortTime(h.time),
          primaryC: h.temperatureC,
          precipProb: h.precipitationProbability,
          weatherCode: h.weatherCode,
        };
      });

      return {
        yMin,
        yMax,
        points,
        secondaryPoints: [] as Array<{ x: number; y: number; valC: number }>,
      };
    }

    // 7-day mode
    const allTemps = daily.flatMap((d) => [
      convertTempValue(d.tempMaxC, unit),
      convertTempValue(d.tempMinC, unit),
    ]);
    const rawMin = allTemps.length ? Math.min(...allTemps) : 0;
    const rawMax = allTemps.length ? Math.max(...allTemps) : 25;
    const padding = Math.max(2, (rawMax - rawMin) * 0.18);
    const yMin = Math.floor(rawMin - padding);
    const yMax = Math.ceil(rawMax + padding);
    const span = Math.max(1, yMax - yMin);

    const points: ChartPoint[] = daily.map((d, idx) => {
      const x =
        daily.length > 1
          ? padLeft + (idx / (daily.length - 1)) * plotW
          : padLeft + plotW / 2;
      const maxVal = convertTempValue(d.tempMaxC, unit);
      const y = padTop + plotH - ((maxVal - yMin) / span) * plotH;
      const { day, dateLabel } = formatDayName(d.date, idx);
      return {
        x,
        y,
        label: `${day} (${dateLabel})`,
        shortLabel: day,
        primaryC: d.tempMaxC,
        secondaryC: d.tempMinC,
        precipProb: d.precipitationProbabilityMax,
        weatherCode: d.weatherCode,
      };
    });

    const secondaryPoints = daily.map((d, idx) => {
      const x =
        daily.length > 1
          ? padLeft + (idx / (daily.length - 1)) * plotW
          : padLeft + plotW / 2;
      const minVal = convertTempValue(d.tempMinC, unit);
      const y = padTop + plotH - ((minVal - yMin) / span) * plotH;
      return { x, y, valC: d.tempMinC };
    });

    return { yMin, yMax, points, secondaryPoints };
  }, [mode, hourly, daily, unit, plotW, plotH]);

  const primaryPath = useMemo(() => buildSmoothPath(chartData.points), [chartData.points]);
  const secondaryPath = useMemo(
    () => buildSmoothPath(chartData.secondaryPoints),
    [chartData.secondaryPoints]
  );

  const areaPath = useMemo(() => {
    if (chartData.points.length === 0) return '';
    if (mode === '7d' && chartData.secondaryPoints.length === chartData.points.length) {
      const top = buildSmoothPath(chartData.points);
      const reversedBottom = [...chartData.secondaryPoints].reverse();
      let bottomConnect = ` L ${reversedBottom[0].x.toFixed(2)} ${reversedBottom[0].y.toFixed(2)}`;
      for (let i = 0; i < reversedBottom.length - 1; i++) {
        const curr = reversedBottom[i];
        const next = reversedBottom[i + 1];
        const midX = (curr.x + next.x) / 2;
        bottomConnect += ` C ${midX.toFixed(2)} ${curr.y.toFixed(2)}, ${midX.toFixed(2)} ${next.y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
      }
      return `${top}${bottomConnect} Z`;
    }
    const first = chartData.points[0];
    const last = chartData.points[chartData.points.length - 1];
    const base = padTop + plotH;
    return `${primaryPath} L ${last.x.toFixed(2)} ${base} L ${first.x.toFixed(2)} ${base} Z`;
  }, [chartData.points, chartData.secondaryPoints, mode, primaryPath, plotH]);

  const yTicks = useMemo(() => {
    const count = 4;
    const ticks: Array<{ value: number; y: number }> = [];
    for (let i = 0; i <= count; i++) {
      const ratio = i / count;
      const value = chartData.yMin + (chartData.yMax - chartData.yMin) * ratio;
      const y = padTop + plotH - ratio * plotH;
      ticks.push({ value: Math.round(value), y });
    }
    return ticks;
  }, [chartData.yMin, chartData.yMax, plotH]);

  const activeIdx =
    hoverIndex !== null && hoverIndex < chartData.points.length
      ? hoverIndex
      : 0;
  const activePoint = chartData.points[activeIdx];
  const activeSecondary = chartData.secondaryPoints[activeIdx];

  return (
    <section
      id="trend-chart"
      className="bg-white border border-slate-200 rounded-xl p-6"
      aria-labelledby="trend-chart-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2
            id="trend-chart-heading"
            className="text-lg font-semibold text-slate-900 tracking-tight"
          >
            Temperature Trend
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {mode === '24h'
              ? 'Next 24-hour thermal trajectory and precipitation probability'
              : '7-day daily high and low temperature envelope'}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Interactive mode switcher */}
          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/70"
            role="tablist"
            aria-label="Chart timeframe"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === '24h'}
              onClick={() => {
                setMode('24h');
                setHoverIndex(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === '24h'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              24-Hour Curve
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === '7d'}
              onClick={() => {
                setMode('7d');
                setHoverIndex(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === '7d'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7-Day High / Low
            </button>
          </div>
        </div>
      </div>

      {/* Live readout strip directly above plot */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span className="font-semibold text-slate-900">{activePoint.label}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            {mode === '24h' ? (
              <span className="text-blue-700 font-semibold">
                {formatTemp(activePoint.primaryC, unit, 1)}{unit}
              </span>
            ) : (
              <>
                <span className="text-blue-700 font-semibold">
                  High {formatTemp(activePoint.primaryC, unit, 1)}{unit}
                </span>
                <span aria-hidden="true" className="text-slate-300">/</span>
                <span className="text-slate-600 font-medium">
                  Low {formatTemp(activeSecondary?.valC ?? activePoint.primaryC, unit, 1)}{unit}
                </span>
              </>
            )}
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{getWeatherCondition(activePoint.weatherCode).label}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Rain {activePoint.precipProb}%</span>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-blue-600 inline-block" aria-hidden="true" />
              {mode === '24h' ? `Temp (°${unit})` : `Daily High (°${unit})`}
            </span>
            {mode === '7d' ? (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-0.5 border-t-2 border-dashed border-slate-500 inline-block"
                  aria-hidden="true"
                />
                Daily Low (°{unit})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2 bg-sky-200 inline-block rounded-xs" aria-hidden="true" />
                Rain Chance (%)
              </span>
            )}
          </div>
        </div>
      )}

      {/* Responsive SVG Line Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto min-w-[540px] select-none cursor-crosshair"
          role="img"
          aria-label={
            mode === '24h'
              ? '24-hour temperature trend line chart'
              : '7-day high and low temperature trend line chart'
          }
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Y gridlines & labels */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={svgWidth - padRight}
                y2={tick.y}
                stroke="#E2E8F0"
                strokeDasharray={idx === 0 ? undefined : '4 4'}
                strokeWidth={1}
              />
              <text
                x={padLeft - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-mono tabular-nums"
              >
                {tick.value}°
              </text>
            </g>
          ))}

          {/* Subtle precipitation bars along baseline in 24h mode */}
          {mode === '24h' &&
            chartData.points.map((pt, idx) => {
              const barH = (pt.precipProb / 100) * (plotH * 0.28);
              if (barH <= 0) return null;
              return (
                <rect
                  key={`precip-${idx}`}
                  x={pt.x - 5}
                  y={padTop + plotH - barH}
                  width={10}
                  height={barH}
                  rx={2}
                  className="fill-sky-200/80"
                />
              );
            })}

          {/* Shaded area under curve / between high & low */}
          {areaPath && <path d={areaPath} fill="url(#tempAreaGrad)" />}

          {/* Secondary dashed curve for 7-day low */}
          {mode === '7d' && secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              stroke="#64748B"
              strokeWidth={2}
              strokeDasharray="5 4"
              strokeLinecap="round"
            />
          )}

          {/* Primary solid temperature curve */}
          {primaryPath && (
            <path
              d={primaryPath}
              fill="none"
              stroke="#2563EB"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          )}

          {/* Active vertical crosshair */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={padTop + plotH}
              stroke="#94A3B8"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}

          {/* Data vertices + X axis labels */}
          {chartData.points.map((pt, idx) => {
            const isHighlighted = idx === activeIdx;
            const showXTick =
              mode === '7d' || idx % 3 === 0 || idx === chartData.points.length - 1;
            const secPt = chartData.secondaryPoints[idx];

            return (
              <g key={`pt-${idx}`}>
                {showXTick && (
                  <text
                    x={pt.x}
                    y={svgHeight - 14}
                    textAnchor="middle"
                    className={`text-[11px] font-mono tabular-nums ${
                      isHighlighted ? 'fill-slate-900 font-semibold' : 'fill-slate-400'
                    }`}
                  >
                    {pt.shortLabel ?? pt.label}
                  </text>
                )}

                {secPt && (
                  <circle
                    cx={secPt.x}
                    cy={secPt.y}
                    r={isHighlighted ? 4.5 : 3}
                    className={
                      isHighlighted
                        ? 'fill-slate-700 stroke-white stroke-2'
                        : 'fill-slate-500'
                    }
                  />
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHighlighted ? 5 : mode === '7d' ? 3.5 : 2.5}
                  className={
                    isHighlighted
                      ? 'fill-blue-600 stroke-white stroke-2'
                      : 'fill-blue-600'
                  }
                />

                {/* Invisible wide hover target column */}
                <rect
                  x={pt.x - plotW / Math.max(1, chartData.points.length) / 2}
                  y={padTop}
                  width={plotW / Math.max(1, chartData.points.length)}
                  height={plotH + padBottom}
                  fill="transparent"
                  onMouseEnter={() => setHoverIndex(idx)}
                  onFocus={() => setHoverIndex(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
