import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import styles from './EEGWaveformChart.module.css';

interface EEGWaveformChartProps {
  data: number[];
  timestamps: number[];
  channel: string;
  samplingRate: number;
  highlightRange?: { start: number; end: number };
  anomalyTimestamps?: number[];
}

export const EEGWaveformChart: React.FC<EEGWaveformChartProps> = ({
  data,
  timestamps,
  channel,
  samplingRate,
  highlightRange,
  anomalyTimestamps = [],
}) => {
  // Downsample for performance (display ~500 points max)
  const chartData = useMemo(() => {
    const targetPoints = 500;
    const step = Math.max(1, Math.floor(data.length / targetPoints));
    
    return data
      .filter((_, i) => i % step === 0)
      .map((value, i) => ({
        time: (i * step) / samplingRate,
        value,
        isAnomaly: anomalyTimestamps.some(
          t => Math.abs(t - (i * step) / samplingRate) < 0.5
        ),
      }));
  }, [data, timestamps, samplingRate, anomalyTimestamps]);

  const minValue = Math.min(...chartData.map(d => d.value));
  const maxValue = Math.max(...chartData.map(d => d.value));
  const padding = (maxValue - minValue) * 0.1;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.channelLabel}>{channel}</span>
        <span className={styles.info}>
          {samplingRate} Hz | {(data.length / samplingRate).toFixed(1)}s
        </span>
      </div>
      <ResponsiveContainer width="100%" height={120}>
        <LineChart
          data={chartData}
          margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#2a3444" />
          <XAxis
            dataKey="time"
            stroke="#6b7280"
            fontSize={10}
            tickFormatter={(v) => `${v.toFixed(0)}s`}
          />
          <YAxis
            stroke="#6b7280"
            fontSize={10}
            domain={[minValue - padding, maxValue + padding]}
            tickFormatter={(v) => `${v.toFixed(0)}`}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1a1f2e',
              border: '1px solid #374151',
              borderRadius: '8px',
              fontSize: '12px',
            }}
            formatter={(value: number) => [`${value.toFixed(2)} μV`, 'Amplitude']}
            labelFormatter={(label) => `Time: ${Number(label).toFixed(2)}s`}
          />
          {highlightRange && (
            <>
              <ReferenceLine
                x={highlightRange.start}
                stroke="#ef4444"
                strokeDasharray="3 3"
              />
              <ReferenceLine
                x={highlightRange.end}
                stroke="#ef4444"
                strokeDasharray="3 3"
              />
            </>
          )}
          <Line
            type="monotone"
            dataKey="value"
            stroke="#4da6ff"
            strokeWidth={1}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
