import React, { useRef, useEffect } from 'react';
import styles from './TumorOverlay.module.css';
import type { MRIAnalysis } from '../../types';

interface TumorOverlayProps {
  analysis: MRIAnalysis | null;
  mriImageUrl: string;
}

export const TumorOverlay: React.FC<TumorOverlayProps> = ({ analysis, mriImageUrl }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw MRI image
    const mriImg = new Image();
    mriImg.onload = () => {
      ctx.drawImage(mriImg, 0, 0, canvas.width, canvas.height);

      // Draw tumor region if detected
      if (analysis?.tumorDetected && analysis.size) {
        // Calculate approximate bounding box from tumor location/size
        const x = canvas.width * 0.3;
        const y = canvas.height * 0.35;
        const width = analysis.size.width * 3;
        const height = analysis.size.height * 3;

        // Draw bounding box
        ctx.strokeStyle = '#ff4444';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 4]);
        ctx.strokeRect(x, y, width, height);

        // Draw semi-transparent fill
        ctx.fillStyle = 'rgba(255, 68, 68, 0.2)';
        ctx.fillRect(x, y, width, height);

        // Draw corner markers
        const markerSize = 12;
        ctx.setLineDash([]);
        ctx.lineWidth = 3;
        
        // Top-left
        ctx.beginPath();
        ctx.moveTo(x, y + markerSize);
        ctx.lineTo(x, y);
        ctx.lineTo(x + markerSize, y);
        ctx.stroke();

        // Top-right
        ctx.beginPath();
        ctx.moveTo(x + width - markerSize, y);
        ctx.lineTo(x + width, y);
        ctx.lineTo(x + width, y + markerSize);
        ctx.stroke();

        // Bottom-left
        ctx.beginPath();
        ctx.moveTo(x, y + height - markerSize);
        ctx.lineTo(x, y + height);
        ctx.lineTo(x + markerSize, y + height);
        ctx.stroke();

        // Bottom-right
        ctx.beginPath();
        ctx.moveTo(x + width - markerSize, y + height);
        ctx.lineTo(x + width, y + height);
        ctx.lineTo(x + width, y + height - markerSize);
        ctx.stroke();

        // Draw label
        const label = `Tumor: ${(analysis.confidence * 100).toFixed(1)}%`;
        ctx.font = 'bold 14px Inter, sans-serif';
        const textWidth = ctx.measureText(label).width;
        
        // Label background
        ctx.fillStyle = 'rgba(255, 68, 68, 0.9)';
        ctx.fillRect(x, y - 28, textWidth + 16, 24);
        
        // Label text
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, x + 8, y - 10);
      }

      // Draw segmentation mask overlay
      if (analysis?.segmentationMask) {
        const maskImg = new Image();
        maskImg.onload = () => {
          ctx.globalAlpha = 0.35;
          ctx.drawImage(maskImg, 0, 0, canvas.width, canvas.height);
          ctx.globalAlpha = 1;
        };
        maskImg.src = analysis.segmentationMask;
      }
    };
    mriImg.src = mriImageUrl;
  }, [mriImageUrl, analysis]);

  const getSeverityColor = (severity: string | undefined) => {
    switch (severity) {
      case 'high':
        return '#ff4444';
      case 'moderate':
        return '#ffaa00';
      case 'low':
        return '#44aaff';
      case 'benign':
        return '#10b981';
      default:
        return '#888888';
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3>Tumor Analysis Overlay</h3>
        {analysis?.tumorDetected && (
          <span 
            className={styles.detectedBadge}
            style={{ backgroundColor: getSeverityColor(analysis.severity) }}
          >
            {analysis.severity?.toUpperCase()} Risk Detected
          </span>
        )}
      </div>

      <div className={styles.canvasWrapper}>
        <canvas
          ref={canvasRef}
          width={512}
          height={512}
          className={styles.canvas}
        />
      </div>

      {analysis && (
        <div className={styles.analysisDetails}>
          <div className={styles.detailRow}>
            <span>Detection Status:</span>
            <strong className={analysis.tumorDetected ? styles.detected : styles.clear}>
              {analysis.tumorDetected ? 'Tumor Detected' : 'No Tumor Detected'}
            </strong>
          </div>
          
          {analysis.tumorDetected && (
            <>
              <div className={styles.detailRow}>
                <span>Severity:</span>
                <strong style={{ color: getSeverityColor(analysis.severity) }}>
                  {analysis.severity}
                </strong>
              </div>
              
              <div className={styles.detailRow}>
                <span>Confidence:</span>
                <div className={styles.confidenceBar}>
                  <div 
                    className={styles.confidenceFill}
                    style={{ 
                      width: `${analysis.confidence * 100}%`,
                      backgroundColor: getSeverityColor(analysis.severity)
                    }}
                  />
                  <span>{(analysis.confidence * 100).toFixed(1)}%</span>
                </div>
              </div>

              {analysis.size && (
                <div className={styles.detailRow}>
                  <span>Estimated Area:</span>
                  <strong>{analysis.size.area.toFixed(2)} mm²</strong>
                </div>
              )}

              {analysis.location && (
                <div className={styles.detailRow}>
                  <span>Location:</span>
                  <strong>{analysis.location}</strong>
                </div>
              )}
            </>
          )}

          <div className={styles.detailRow}>
            <span>File:</span>
            <strong>{analysis.filename}</strong>
          </div>
        </div>
      )}

      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <span className={styles.legendColor} style={{ backgroundColor: '#ff4444' }} />
          <span>High Risk</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendColor} style={{ backgroundColor: '#ffaa00' }} />
          <span>Moderate Risk</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendColor} style={{ backgroundColor: '#44aaff' }} />
          <span>Low Risk</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.legendColor} style={{ backgroundColor: '#10b981' }} />
          <span>Benign</span>
        </div>
      </div>
    </div>
  );
};
