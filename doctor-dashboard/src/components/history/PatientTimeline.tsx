import React, { useState } from 'react';
import styles from './PatientTimeline.module.css';
import type { PatientHistoryRecord } from '../../types';

interface PatientTimelineProps {
  records: PatientHistoryRecord[];
  onRecordClick?: (record: PatientHistoryRecord) => void;
}

export const PatientTimeline: React.FC<PatientTimelineProps> = ({
  records,
  onRecordClick,
}) => {
  const [filter, setFilter] = useState<PatientHistoryRecord['type'] | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getTypeIcon = (type: PatientHistoryRecord['type']) => {
    switch (type) {
      case 'eeg':
        return '🧠';
      case 'mri':
        return '🔬';
      case 'bill':
        return '💰';
      case 'alert':
        return '🚨';
      case 'visit':
        return '🏥';
      case 'medication':
        return '💊';
      default:
        return '📋';
    }
  };

  const getTypeColor = (type: PatientHistoryRecord['type']) => {
    switch (type) {
      case 'eeg':
        return '#58a6ff';
      case 'mri':
        return '#a371f7';
      case 'bill':
        return '#3fb950';
      case 'alert':
        return '#f85149';
      case 'visit':
        return '#f0883e';
      case 'medication':
        return '#db61a2';
      default:
        return '#8b949e';
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return {
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      year: date.getFullYear(),
    };
  };

  const filteredRecords = records.filter(
    (r) => filter === 'all' || r.type === filter
  );

  // Group records by date
  const groupedRecords = filteredRecords.reduce((groups, record) => {
    const dateKey = new Date(record.timestamp).toLocaleDateString();
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(record);
    return groups;
  }, {} as Record<string, PatientHistoryRecord[]>);

  const recordTypes: Array<{ type: PatientHistoryRecord['type'] | 'all'; label: string }> = [
    { type: 'all', label: 'All' },
    { type: 'eeg', label: 'EEG' },
    { type: 'mri', label: 'MRI' },
    { type: 'visit', label: 'Visits' },
    { type: 'medication', label: 'Medications' },
    { type: 'bill', label: 'Bills' },
    { type: 'alert', label: 'Alerts' },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3>Patient History Timeline</h3>
        <span className={styles.recordCount}>{filteredRecords.length} records</span>
      </div>

      <div className={styles.filters}>
        {recordTypes.map(({ type, label }) => (
          <button
            key={type}
            className={`${styles.filterBtn} ${filter === type ? styles.active : ''}`}
            onClick={() => setFilter(type)}
            style={filter === type && type !== 'all' ? { 
              borderColor: getTypeColor(type as PatientHistoryRecord['type']),
              color: getTypeColor(type as PatientHistoryRecord['type'])
            } : undefined}
          >
            {type !== 'all' && getTypeIcon(type as PatientHistoryRecord['type'])} {label}
          </button>
        ))}
      </div>

      <div className={styles.timeline}>
        {Object.entries(groupedRecords).map(([date, dayRecords]) => (
          <div key={date} className={styles.dayGroup}>
            <div className={styles.dayHeader}>
              <span className={styles.dayDate}>{date}</span>
              <span className={styles.dayCount}>{(dayRecords as PatientHistoryRecord[]).length} events</span>
            </div>

            <div className={styles.dayRecords}>
              {(dayRecords as PatientHistoryRecord[]).map((record: PatientHistoryRecord) => {
                const { time } = formatDate(record.timestamp);
                const isExpanded = expandedId === record.id;

                return (
                  <div
                    key={record.id}
                    className={`${styles.record} ${isExpanded ? styles.expanded : ''}`}
                    style={{ borderLeftColor: getTypeColor(record.type) }}
                    onClick={() => {
                      setExpandedId(isExpanded ? null : record.id);
                      onRecordClick?.(record);
                    }}
                  >
                    <div className={styles.recordHeader}>
                      <div className={styles.recordLeft}>
                        <span 
                          className={styles.typeIcon}
                          style={{ backgroundColor: getTypeColor(record.type) }}
                        >
                          {getTypeIcon(record.type)}
                        </span>
                        <div className={styles.recordInfo}>
                          <span className={styles.recordTitle}>{record.title}</span>
                          <span className={styles.recordTime}>{time}</span>
                        </div>
                      </div>
                      <div className={styles.recordRight}>
                        <span 
                          className={styles.typeBadge}
                          style={{ 
                            backgroundColor: `${getTypeColor(record.type)}20`,
                            color: getTypeColor(record.type)
                          }}
                        >
                          {record.type.toUpperCase()}
                        </span>
                        <span className={styles.expandIcon}>
                          {isExpanded ? '▼' : '▶'}
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className={styles.recordDetails}>
                        <p className={styles.description}>{record.description}</p>
                        
                        {record.metadata && Object.keys(record.metadata).length > 0 && (
                          <div className={styles.metadata}>
                            {Object.entries(record.metadata).map(([key, value]) => (
                              <div key={key} className={styles.metaItem}>
                                <span className={styles.metaKey}>{key}:</span>
                                <span className={styles.metaValue}>
                                  {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {record.attachments && record.attachments.length > 0 && (
                          <div className={styles.attachments}>
                            <span className={styles.attachLabel}>Attachments:</span>
                            {record.attachments.map((att: { type: string; url: string; name: string }, idx: number) => (
                              <a key={idx} href={att.url} className={styles.attachment}>
                                📎 {att.name}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {filteredRecords.length === 0 && (
          <div className={styles.noRecords}>
            <span>📭</span>
            <p>No {filter === 'all' ? '' : filter} records found</p>
          </div>
        )}
      </div>
    </div>
  );
};
