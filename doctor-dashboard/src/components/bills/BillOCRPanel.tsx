import React, { useState, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import styles from './BillOCRPanel.module.css';
import { extractBillData, saveBillToPatient } from '../../api/billsApi';
import type { BillExtraction, BillLineItem } from '../../types';

interface BillOCRPanelProps {
  patientId?: string;
  onBillExtracted?: (data: BillExtraction) => void;
}

export const BillOCRPanel: React.FC<BillOCRPanelProps> = ({
  patientId,
  onBillExtracted,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [extractedData, setExtractedData] = useState<BillExtraction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const processFile = useCallback(async (file: File) => {
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setExtractedData(null);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      const result = await extractBillData(file);
      
      clearInterval(progressInterval);
      setProgress(100);
      setExtractedData(result);
      onBillExtracted?.(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process bill');
    } finally {
      setIsProcessing(false);
    }
  }, [onBillExtracted]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      processFile(file);
    } else {
      setError('Please upload an image or PDF file');
    }
  }, [processFile]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleSave = async () => {
    if (!patientId || !extractedData) return;
    
    try {
      await saveBillToPatient(patientId, extractedData);
      alert('Bill saved to patient record!');
    } catch (err) {
      setError('Failed to save bill');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const generateMarkdownSummary = () => {
    if (!extractedData) return '';

    return `
## Bill Summary

**Provider:** ${extractedData.vendorName || 'Unknown'}  
**Contact:** ${extractedData.vendorContact || 'Not specified'}  
**Date:** ${extractedData.date || 'Not specified'}  
**Bill ID:** ${extractedData.id || 'N/A'}

### Line Items

| Description | Quantity | Unit Price | Total |
|-------------|----------|------------|-------|
${extractedData.lineItems.map((item: BillLineItem) => 
  `| ${item.description} | ${item.quantity} | ${formatCurrency(item.unitPrice)} | ${formatCurrency(item.amount)} |`
).join('\n')}

---

**Subtotal:** ${formatCurrency(extractedData.subtotal)}  
**Tax:** ${formatCurrency(extractedData.tax)}  
**Total Due:** ${formatCurrency(extractedData.total)}

### Raw OCR Text

\`\`\`
${extractedData.rawText?.slice(0, 500) || 'No raw text available'}${(extractedData.rawText?.length || 0) > 500 ? '...' : ''}
\`\`\`
    `.trim();
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3>📄 Bill OCR Scanner</h3>
        <span className={styles.poweredBy}>Powered by Tesseract.js</span>
      </div>

      <div
        className={`${styles.dropZone} ${isDragging ? styles.dragging : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          onChange={handleFileSelect}
          className={styles.fileInput}
        />
        
        {isProcessing ? (
          <div className={styles.processing}>
            <div className={styles.spinner} />
            <p>Processing bill... {progress}%</p>
            <div className={styles.progressBar}>
              <div 
                className={styles.progressFill} 
                style={{ width: `${progress}%` }} 
              />
            </div>
          </div>
        ) : previewUrl ? (
          <div className={styles.preview}>
            <img src={previewUrl} alt="Bill preview" />
            <p>Click or drop to scan another bill</p>
          </div>
        ) : (
          <div className={styles.uploadPrompt}>
            <span className={styles.uploadIcon}>📤</span>
            <p>Drag & drop a bill image here</p>
            <span className={styles.orText}>or click to browse</span>
            <span className={styles.fileTypes}>Supports: JPG, PNG, PDF</span>
          </div>
        )}
      </div>

      {error && (
        <div className={styles.error}>
          <span>⚠️</span>
          {error}
        </div>
      )}

      {extractedData && (
        <div className={styles.results}>
          <div className={styles.resultHeader}>
            <h4>Extracted Data</h4>
            <div className={styles.actions}>
              {patientId && (
                <button onClick={handleSave} className={styles.saveBtn}>
                  💾 Save to Patient
                </button>
              )}
              <button 
                onClick={() => navigator.clipboard.writeText(generateMarkdownSummary())}
                className={styles.copyBtn}
              >
                📋 Copy
              </button>
            </div>
          </div>

          <div className={styles.quickStats}>
            <div className={styles.stat}>
              <span>Provider</span>
              <strong>{extractedData.vendorName || 'Unknown'}</strong>
            </div>
            <div className={styles.stat}>
              <span>Date</span>
              <strong>{extractedData.date || 'N/A'}</strong>
            </div>
            <div className={styles.stat}>
              <span>Total</span>
              <strong className={styles.totalAmount}>
                {formatCurrency(extractedData.total)}
              </strong>
            </div>
          </div>

          <div className={styles.lineItems}>
            <h5>Line Items ({extractedData.lineItems.length})</h5>
            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {extractedData.lineItems.map((item: BillLineItem, index: number) => (
                  <tr key={index}>
                    <td>{item.description}</td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td>{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={styles.markdownPreview}>
            <h5>Markdown Summary</h5>
            <div className={styles.markdownContent}>
              <ReactMarkdown>{generateMarkdownSummary()}</ReactMarkdown>
            </div>
          </div>

          <div className={styles.rawText}>
            <h5>Raw OCR Text</h5>
            <pre>{extractedData.rawText}</pre>
          </div>
        </div>
      )}
    </div>
  );
};
