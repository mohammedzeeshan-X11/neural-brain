import React from 'react';
import { useLocation } from 'react-router-dom';
import styles from './TopBar.module.css';

interface TopBarProps {
  userEmail: string;
  onLogout: () => void;
}

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/eeg-analysis': 'EEG Analysis',
  '/eeg-detailed': 'Detailed EEG',
  '/tumor-analysis': 'Tumor Analysis',
  '/bills': 'Bill Organizer',
  '/patient-history': 'Patient History',
  '/chatbot': 'AI Chat',
};

export const TopBar: React.FC<TopBarProps> = ({ userEmail, onLogout }) => {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'NeuroPulse';

  return (
    <header className={styles.topBar}>
      <div className={styles.left}>
        <h1 className={styles.title}>{title}</h1>
      </div>
      <div className={styles.right}>
        <div className={styles.userInfo}>
          <span className={styles.avatar}>👨‍⚕️</span>
          <span className={styles.email}>{userEmail}</span>
        </div>
        <button className={styles.logoutBtn} onClick={onLogout}>
          Logout
        </button>
      </div>
    </header>
  );
};
