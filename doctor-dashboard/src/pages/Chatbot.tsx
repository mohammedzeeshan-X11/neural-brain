import React from 'react';
import { ChatbotUI } from '../components/chatbot';
import styles from './Chatbot.module.css';

export const Chatbot: React.FC = () => {
  return (
    <div className={styles.page}>
      <div className={styles.chatSection}>
        <ChatbotUI patientId="demo-patient-1" />
      </div>

      {/* Sidebar Info */}
      <div className={styles.infoSidebar}>
        <div className={styles.infoCard}>
          <h4 className={styles.infoTitle}>Current Patient</h4>
          <div className={styles.patientCard}>
            <div className={styles.patientAvatar}>JS</div>
            <div>
              <span className={styles.patientName}>John Smith</span>
              <span className={styles.patientId}>ID: demo-patient-1</span>
            </div>
          </div>
        </div>

        <div className={styles.infoCard}>
          <h4 className={styles.infoTitle}>AI Capabilities</h4>
          <ul className={styles.capabilitiesList}>
            <li>🧠 Real-time EEG pattern analysis</li>
            <li>⚠️ Seizure risk assessment</li>
            <li>💊 Medication recommendations</li>
            <li>🔬 MRI interpretation assistance</li>
            <li>📋 Patient history summary</li>
            <li>📝 Clinical documentation</li>
          </ul>
        </div>

        <div className={styles.infoCard}>
          <h4 className={styles.infoTitle}>Suggested Topics</h4>
          <div className={styles.topicTags}>
            <span className={styles.topicTag}>Seizure Risk</span>
            <span className={styles.topicTag}>EEG Analysis</span>
            <span className={styles.topicTag}>Medications</span>
            <span className={styles.topicTag}>MRI Results</span>
            <span className={styles.topicTag}>Treatment Plan</span>
            <span className={styles.topicTag}>Side Effects</span>
          </div>
        </div>

        <div className={styles.infoCard}>
          <h4 className={styles.infoTitle}>Recent Alerts</h4>
          <div className={styles.alertsList}>
            <div className={styles.alertItem}>
              <span className={styles.alertDot} style={{ background: '#f85149' }}></span>
              <div className={styles.alertContent}>
                <span className={styles.alertText}>High seizure risk detected</span>
                <span className={styles.alertTime}>2 hours ago</span>
              </div>
            </div>
            <div className={styles.alertItem}>
              <span className={styles.alertDot} style={{ background: '#f0883e' }}></span>
              <div className={styles.alertContent}>
                <span className={styles.alertText}>Abnormal EEG pattern</span>
                <span className={styles.alertTime}>Yesterday</span>
              </div>
            </div>
            <div className={styles.alertItem}>
              <span className={styles.alertDot} style={{ background: '#3fb950' }}></span>
              <div className={styles.alertContent}>
                <span className={styles.alertText}>MRI scan completed</span>
                <span className={styles.alertTime}>3 days ago</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
