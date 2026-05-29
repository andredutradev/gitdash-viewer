import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { HeatmapData } from '../types';
import { Skeleton } from './Skeleton';

interface Props {
  data: HeatmapData[];
  isLoading: boolean;
}

// Limit to last N days so the X-axis stays readable
const MAX_DAYS = 90;

export default function HeatmapChart({ data, isLoading }: Props) {
  const sliced = data.slice(-MAX_DAYS);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-white">Atividade Recente</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Volume de commits — últimos {MAX_DAYS} dias
        </p>
      </div>

      {isLoading ? (
        <Skeleton className="h-[220px] w-full" />
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={sliced} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: '#6b7280', fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              // Show only MM-DD to save space
              tickFormatter={(d: string) => d.slice(5)}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: '#6b7280', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#111827',
                border: '1px solid #374151',
                borderRadius: 10,
                fontSize: 12,
              }}
              labelStyle={{ color: '#f3f4f6', marginBottom: 4 }}
              itemStyle={{ color: '#818cf8' }}
              formatter={(value) => [value, 'Commits']}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#areaGradient)"
              name="Commits"
              dot={false}
              activeDot={{ r: 4, fill: '#818cf8', strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
