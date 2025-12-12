import React, { useState } from 'react';
import { BillOCRPanel } from '../components';
import type { BillExtraction } from '../types';
import styles from './Bills.module.css';

const DEFAULT_PATIENT_ID = 'demo-patient-1';

// Demo bills for display
const demoBills: BillExtraction[] = [
  {
    id: 'bill-1',
    rawText: 'Sample bill text...',
    vendorName: 'Brain Twin Medical Center',
    vendorContact: 'contact@braintwin.com',
    date: '2024-01-15',
    lineItems: [
      { description: 'EEG Monitoring (24-hour)', quantity: 1, unitPrice: 1500, amount: 1500 },
      { description: 'Neurologist Consultation', quantity: 1, unitPrice: 350, amount: 350 },
      { description: 'MRI Brain Scan', quantity: 1, unitPrice: 2200, amount: 2200 },
    ],
    subtotal: 4050,
    tax: 0,
    total: 4050,
    confidence: 0.95,
  },
  {
    id: 'bill-2',
    rawText: 'Sample bill text...',
    vendorName: 'NeuroHealth Labs',
    vendorContact: 'info@neurohealth.com',
    date: '2024-01-10',
    lineItems: [
      { description: 'Laboratory Tests', quantity: 3, unitPrice: 125, amount: 375 },
      { description: 'Blood Panel Analysis', quantity: 1, unitPrice: 450, amount: 450 },
    ],
    subtotal: 825,
    tax: 0,
    total: 825,
    confidence: 0.92,
  },
];

export const Bills: React.FC = () => {
  const [extractedBills, setExtractedBills] = useState<BillExtraction[]>(demoBills);
  const [selectedBillIndex, setSelectedBillIndex] = useState<number | null>(null);

  const handleBillExtracted = (data: BillExtraction) => {
    setExtractedBills(prev => [data, ...prev]);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const totalBilled = extractedBills.reduce((sum, b) => sum + b.total, 0);


  return (
    <div className={styles.page}>
      {/* Summary Stats */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Bills</span>
          <span className={styles.statValue}>{extractedBills.length}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Billed</span>
          <span className={styles.statValue}>{formatCurrency(totalBilled)}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>This Month</span>
          <span className={styles.statValue}>
            {formatCurrency(extractedBills.filter(b => 
              new Date(b.date || '').getMonth() === new Date().getMonth()
            ).reduce((s, b) => s + b.total, 0))}
          </span>
        </div>
      </div>

      {/* OCR Upload Panel */}
      <div className={styles.ocrSection}>
        <BillOCRPanel 
          patientId={DEFAULT_PATIENT_ID}
          onBillExtracted={handleBillExtracted}
        />
      </div>

      {/* Bill History */}
      <div className={styles.historySection}>
        <h2 className={styles.sectionTitle}>Bill History</h2>
        <div className={styles.billList}>
          {extractedBills.map((bill, index) => (
            <div 
              key={index}
              className={`${styles.billItem} ${selectedBillIndex === index ? styles.selected : ''}`}
              onClick={() => setSelectedBillIndex(selectedBillIndex === index ? null : index)}
            >
              <div className={styles.billHeader}>
                <div className={styles.billInfo}>
                  <span className={styles.billProvider}>{bill.vendorName || 'Unknown Provider'}</span>
                  <span className={styles.billDate}>{bill.date || 'No date'}</span>
                </div>
                <span className={styles.billTotal}>{formatCurrency(bill.total)}</span>
              </div>

              {selectedBillIndex === index && (
                <div className={styles.billDetails}>
                  {bill.vendorContact && (
                    <div className={styles.billMeta}>
                      <span>Contact:</span>
                      <strong>{bill.vendorContact}</strong>
                    </div>
                  )}
                  
                  <table className={styles.lineItemsTable}>
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bill.lineItems.map((item, idx) => (
                        <tr key={idx}>
                          <td>{item.description}</td>
                          <td>{item.quantity}</td>
                          <td>{formatCurrency(item.unitPrice)}</td>
                          <td>{formatCurrency(item.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={3}>Subtotal</td>
                        <td>{formatCurrency(bill.subtotal)}</td>
                      </tr>
                      {bill.tax > 0 && (
                        <tr>
                          <td colSpan={3}>Tax</td>
                          <td>{formatCurrency(bill.tax)}</td>
                        </tr>
                      )}
                      <tr className={styles.totalRow}>
                        <td colSpan={3}><strong>Total</strong></td>
                        <td><strong>{formatCurrency(bill.total)}</strong></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          ))}

          {extractedBills.length === 0 && (
            <div className={styles.noBills}>
              <span>📄</span>
              <p>No bills found. Upload a bill document to get started.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
