import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { HourlyData } from '../types';
import { Skeleton } from './Skeleton';

interface Props {
  data: HourlyData[];
  isLoading: boolean;
}

export default function HourlyChart({ data, isLoading }: Props) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-white">Horários de Pico</h2>
        <p className="text-xs text-gray-500 mt-0.5">Commits por hora do dia (UTC)</p>
      </div>

      {isLoading ? (
        <div className="space-y-2 pt-2">
          <Skeleton className="h-[200px] w-full" />
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis
              dataKey="hour"
              tick={{ fill: '#6b7280', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(h: number) => `${h}h`}
              interval={2}
            />
            <YAxis
              tick={{ fill: '#6b7280', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(99,102,241,0.08)' }}
              contentStyle={{
                backgroundColor: '#111827',
                border: '1px solid #374151',
                borderRadius: 10,
                fontSize: 12,
              }}
              labelStyle={{ color: '#f3f4f6', marginBottom: 4 }}
              itemStyle={{ color: '#818cf8' }}
              labelFormatter={(h) => `${String(h).padStart(2, '0')}:00`}
              formatter={(value) => [value, 'Commits']}
            />
            <Bar
              dataKey="count"
              fill="#6366f1"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              name="Commits"
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
