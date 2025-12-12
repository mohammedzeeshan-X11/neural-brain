import React, { useState, useRef, useEffect, useCallback } from 'react';
import styles from './MRIViewer.module.css';
import type { MRISlice } from '../../types';

interface MRIViewerProps {
  slices: MRISlice[];
  showSegmentation?: boolean;
  onSliceChange?: (index: number) => void;
}

export const MRIViewer: React.FC<MRIViewerProps> = ({
  slices,
  showSegmentation = true,
  onSliceChange,
}) => {
  const [currentSliceIndex, setCurrentSliceIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);

  const currentSlice = slices[currentSliceIndex];

  // Draw MRI and overlay
  const drawSlice = useCallback(() => {
    if (!currentSlice) return;

    const canvas = canvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!canvas || !overlayCanvas) return;

    const ctx = canvas.getContext('2d');
    const overlayCtx = overlayCanvas.getContext('2d');
    if (!ctx || !overlayCtx) return;

    // Clear canvases
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    // Get image URL from either imageUrl or imageData
    const imageSource = currentSlice.imageUrl || currentSlice.imageData;
    if (!imageSource) return;

    // Draw MRI image
    const mriImg = new Image();
    mriImg.onload = () => {
      ctx.save();
      ctx.translate(canvas.width / 2 + pan.x, canvas.height / 2 + pan.y);
      ctx.scale(zoom, zoom);
      ctx.drawImage(mriImg, -mriImg.width / 2, -mriImg.height / 2);
      ctx.restore();

      // Draw segmentation mask if enabled
      if (showSegmentation && currentSlice.segmentationMask) {
        const maskImg = new Image();
        maskImg.onload = () => {
          overlayCtx.save();
          overlayCtx.globalAlpha = 0.4;
          overlayCtx.translate(overlayCanvas.width / 2 + pan.x, overlayCanvas.height / 2 + pan.y);
          overlayCtx.scale(zoom, zoom);
          overlayCtx.drawImage(maskImg, -maskImg.width / 2, -maskImg.height / 2);
          overlayCtx.restore();
        };
        maskImg.src = currentSlice.segmentationMask;
      }
    };
    mriImg.src = imageSource;
  }, [currentSlice, showSegmentation, zoom, pan]);

  useEffect(() => {
    drawSlice();
  }, [drawSlice]);

  const handleSliceChange = (index: number) => {
    setCurrentSliceIndex(index);
    onSliceChange?.(index);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom(prev => Math.min(Math.max(prev + delta, 0.5), 3));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  if (slices.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.noData}>No MRI slices available</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3>MRI Viewer</h3>
        <div className={styles.controls}>
          <button onClick={() => setZoom(z => Math.min(z + 0.2, 3))} title="Zoom In">
            🔍+
          </button>
          <button onClick={() => setZoom(z => Math.max(z - 0.2, 0.5))} title="Zoom Out">
            🔍−
          </button>
          <button onClick={resetView} title="Reset View">
            ↺
          </button>
          <span className={styles.zoomLevel}>{Math.round(zoom * 100)}%</span>
        </div>
      </div>

      <div
        className={styles.viewerArea}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <canvas
          ref={canvasRef}
          width={512}
          height={512}
          className={styles.mriCanvas}
        />
        <canvas
          ref={overlayCanvasRef}
          width={512}
          height={512}
          className={styles.overlayCanvas}
        />
      </div>

      <div className={styles.sliceNav}>
        <label>Slice: {currentSliceIndex + 1} / {slices.length}</label>
        <input
          type="range"
          min={0}
          max={slices.length - 1}
          value={currentSliceIndex}
          onChange={(e) => handleSliceChange(Number(e.target.value))}
          className={styles.sliceSlider}
        />
      </div>

      {currentSlice && (
        <div className={styles.sliceInfo}>
          <div className={styles.infoItem}>
            <span>Slice Index:</span>
            <strong>{currentSlice.sliceIndex ?? currentSlice.index}</strong>
          </div>
          <div className={styles.infoItem}>
            <span>Plane:</span>
            <strong>{currentSlice.plane ?? 'axial'}</strong>
          </div>
          {currentSlice.metadata && (
            <>
              <div className={styles.infoItem}>
                <span>Thickness:</span>
                <strong>{currentSlice.metadata.sliceThickness ?? 5}mm</strong>
              </div>
              <div className={styles.infoItem}>
                <span>Window:</span>
                <strong>C:{currentSlice.metadata.windowCenter ?? 40} W:{currentSlice.metadata.windowWidth ?? 80}</strong>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
