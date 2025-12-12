import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { FrequencyBandPower } from '../../types';
import styles from './EEGFrequencyChart.module.css';

interface EEGFrequencyChartProps {
  data: FrequencyBandPower[];
  showDetails?: boolean;
}

const BAND_COLORS: Record<string, string> = {
  delta: '#6366f1',
  theta: '#8b5cf6',
  alpha: '#10b981',
  beta: '#f59e0b',
  gamma: '#ef4444',
};

const BAND_DESCRIPTIONS: Record<string, string> = {
  delta: 'Deep sleep, healing',
  theta: 'Drowsiness, meditation',
  alpha: 'Relaxed, calm alertness',
  beta: 'Active thinking, focus',
  gamma: 'High cognitive function',
};

export const EEGFrequencyChart: React.FC<EEGFrequencyChartProps> = ({
  data,
  showDetails = true,
}) => {
  const chartData = data.map((band) => ({
    name: band.band.charAt(0).toUpperCase() + band.band.slice(1),
    power: band.normalizedPower * 100,
    frequency: `${band.frequency.min}-${band.frequency.max} Hz`,
    rawPower: band.power,
    band: band.band,
  }));

  return (
    <div className={styles.container}>
      <h4 className={styles.title}>Frequency Band Power Distribution</h4>
      
      <div className={styles.chartWrapper}>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#2a3444" />
            <XAxis
              type="number"
              domain={[0, 100]}
              stroke="#6b7280"
              fontSize={11}
              tickFormatter={(v) => `${v}%`}
            />
            <YAxis
              type="category"
              dataKey="name"
              stroke="#6b7280"
              fontSize={11}
              width={60}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1a1f2e',
                border: '1px solid #374151',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value: number) => [`${value.toFixed(1)}%`, 'Power']}
            />
            <Bar dataKey="power" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={BAND_COLORS[entry.band]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {showDetails && (
        <div className={styles.legend}>
          {data.map((band) => (
            <div key={band.band} className={styles.legendItem}>
              <span
                className={styles.legendDot}
                style={{ backgroundColor: BAND_COLORS[band.band] }}
              />
              <div className={styles.legendInfo}>
                <span className={styles.legendName}>
                  {band.band.charAt(0).toUpperCase() + band.band.slice(1)}
                </span>
                <span className={styles.legendFreq}>
                  {band.frequency.min}-{band.frequency.max} Hz
                </span>
                <span className={styles.legendDesc}>
                  {BAND_DESCRIPTIONS[band.band]}
                </span>
              </div>
              <span className={styles.legendValue}>
                {(band.normalizedPower * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
