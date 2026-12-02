import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  ThermometerSun,
  Umbrella,
} from 'lucide-react';
import type { PlanningLevel, PlanningRecommendation } from '../types/weather';

interface PlanningPanelProps {
  recommendations: PlanningRecommendation[];
}

function getLevelStyles(level: PlanningLevel): {
  statusText: string;
  iconBg: string;
  iconColor: string;
  cardBorder: string;
} {
  switch (level) {
    case 'alert':
      return {
        statusText: 'text-rose-700',
        iconBg: 'bg-rose-50',
        iconColor: 'text-rose-600',
        cardBorder: 'border-rose-200',
      };
    case 'advisory':
      return {
        statusText: 'text-amber-700',
        iconBg: 'bg-amber-50',
        iconColor: 'text-amber-600',
        cardBorder: 'border-amber-200',
      };
    case 'positive':
      return {
        statusText: 'text-emerald-700',
        iconBg: 'bg-emerald-50',
        iconColor: 'text-emerald-600',
        cardBorder: 'border-slate-200',
      };
  }
}

function RecommendationIcon({
  id,
  className,
}: {
  id: PlanningRecommendation['id'];
  className: string;
}) {
  switch (id) {
    case 'umbrella':
      return <Umbrella className={className} aria-hidden="true" />;
    case 'outdoor':
      return <Compass className={className} aria-hidden="true" />;
    case 'heat':
      return <ThermometerSun className={className} aria-hidden="true" />;
  }
}

export function PlanningPanel({ recommendations }: PlanningPanelProps) {
  return (
    <section id="planning" aria-labelledby="planning-heading">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
        <div>
          <h2
            id="planning-heading"
            className="text-lg font-semibold text-slate-900 tracking-tight"
          >
            Planning Recommendations
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Actionable daily guidance derived from live precipitation, wind, and thermal thresholds
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {recommendations.map((rec) => {
          const styles = getLevelStyles(rec.level);
          return (
            <article
              key={rec.id}
              className={`bg-white border ${styles.cardBorder} rounded-xl p-5 flex flex-col justify-between transition-colors`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg ${styles.iconBg} flex items-center justify-center shrink-0`}
                    >
                      <RecommendationIcon
                        id={rec.id}
                        className={`w-5 h-5 ${styles.iconColor}`}
                      />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {rec.title}
                      </h3>
                      <div
                        className={`flex items-center gap-1.5 text-xs font-semibold mt-0.5 ${styles.statusText}`}
                      >
                        {rec.level === 'positive' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{rec.statusLabel}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed mt-4">
                  {rec.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-mono tabular-nums text-slate-500">
                {rec.metricDetail}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
