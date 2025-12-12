import React, { useState, useRef, useEffect } from 'react';
import { MRIViewer, TumorOverlay } from '../components';
import { analyzeMRI, generateDemoMRISlice, generateDemoMRIAnalysis } from '../api/mriAnalysis';
import type { MRIAnalysis, MRISlice } from '../types';
import styles from './TumorAnalysis.module.css';

export const TumorAnalysis: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<MRIAnalysis | null>(null);
  const [mriSlices, setMriSlices] = useState<MRISlice[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load demo slices on mount
  useEffect(() => {
    const loadDemoData = async () => {
      // Generate demo slices
      const demoSlices: MRISlice[] = [];
      for (let i = 0; i < 10; i++) {
        const slice = generateDemoMRISlice(i);
        demoSlices.push(slice);
      }
      setMriSlices(demoSlices);
      setPreviewUrl(demoSlices[0]?.imageData);
    };
    loadDemoData();
  }, []);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setAnalysisResult(null);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.name.endsWith('.dcm') || file.name.endsWith('.nii'))) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setAnalysisResult(null);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const runAnalysis = async () => {
    setIsAnalyzing(true);

    try {
      if (selectedFile) {
        // Real file upload
        const result = await analyzeMRI(selectedFile);
        setAnalysisResult(result);
      } else {
        // Demo analysis
        await new Promise((resolve) => setTimeout(resolve, 2000));
        
        const demoResult = generateDemoMRIAnalysis();
        setAnalysisResult(demoResult);
      }
    } catch (err) {
      console.error('Analysis failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetAnalysis = () => {
    setSelectedFile(null);
    setAnalysisResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={styles.page}>
      {/* Upload Section */}
      <div className={styles.uploadSection}>
        <h2 className={styles.sectionTitle}>MRI Image Analysis</h2>
        <div
          className={styles.uploadArea}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.dcm,.nii"
            onChange={handleFileSelect}
            className={styles.fileInput}
          />
          <div className={styles.uploadContent}>
            <div className={styles.uploadIcon}>📤</div>
            <p className={styles.uploadText}>
              {selectedFile ? selectedFile.name : 'Drag and drop MRI image or click to browse'}
            </p>
            <span className={styles.uploadHint}>Supports: DICOM, NIfTI, PNG, JPEG</span>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            className={styles.analyzeBtn}
            onClick={runAnalysis}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <span className={styles.spinner}></span>
                Analyzing...
              </>
            ) : (
              'Run Tumor Analysis'
            )}
          </button>
          {selectedFile && (
            <button className={styles.resetBtn} onClick={resetAnalysis}>
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Viewer Panels */}
      <div className={styles.viewerSection}>
        {/* MRI Viewer */}
        <div className={styles.viewerPanel}>
          <MRIViewer 
            slices={mriSlices}
            showSegmentation={!!analysisResult?.tumorDetected}
          />
        </div>

        {/* Tumor Overlay */}
        <div className={styles.overlayPanel}>
          <TumorOverlay 
            analysis={analysisResult}
            mriImageUrl={previewUrl || mriSlices[0]?.imageData || ''}
          />
        </div>
      </div>

      {/* Analysis Results */}
      {analysisResult && (
        <div className={styles.resultsSection}>
          <h2 className={styles.sectionTitle}>Analysis Results</h2>
          <div className={styles.resultsGrid}>
            <div className={`${styles.resultCard} ${analysisResult.tumorDetected ? styles.detected : styles.clear}`}>
              <span className={styles.resultLabel}>Detection Status</span>
              <span className={styles.resultValue}>
                {analysisResult.tumorDetected ? 'Tumor Detected' : 'No Tumor Detected'}
              </span>
            </div>

            <div className={styles.resultCard}>
              <span className={styles.resultLabel}>Confidence</span>
              <span className={styles.resultValue}>
                {(analysisResult.confidence * 100).toFixed(1)}%
              </span>
            </div>

            {analysisResult.tumorDetected && (
              <>
                <div className={styles.resultCard}>
                  <span className={styles.resultLabel}>Severity</span>
                  <span className={styles.resultValue}>{analysisResult.severity}</span>
                </div>

                <div className={styles.resultCard}>
                  <span className={styles.resultLabel}>Location</span>
                  <span className={styles.resultValue}>{analysisResult.location}</span>
                </div>

                {analysisResult.size && (
                  <div className={styles.resultCard}>
                    <span className={styles.resultLabel}>Estimated Area</span>
                    <span className={styles.resultValue}>{analysisResult.size.area.toFixed(1)} mm²</span>
                  </div>
                )}
              </>
            )}
          </div>

          {analysisResult.recommendations && analysisResult.recommendations.length > 0 && (
            <div className={styles.recommendationsCard}>
              <h3 className={styles.recommendationsTitle}>Recommendations</h3>
              <ul className={styles.recommendationsList}>
                {analysisResult.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          <p className={styles.disclaimer}>
            <strong>⚠️ Disclaimer:</strong> This analysis is generated by an AI model and should not
            replace professional medical diagnosis. Please consult with a qualified radiologist
            for definitive interpretation.
          </p>
        </div>
      )}
    </div>
  );
};
