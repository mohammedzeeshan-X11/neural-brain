import React from 'react';
import { NavLink } from 'react-router-dom';
import styles from './Sidebar.module.css';

interface NavItem {
  label: string;
  icon: string;
  path: string;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: '📊', path: '/' },
  { label: 'EEG Analysis', icon: '🧠', path: '/eeg-analysis' },
  { label: 'Detailed EEG', icon: '📈', path: '/eeg-detailed' },
  { label: 'Tumor Analysis', icon: '🔬', path: '/tumor-analysis' },
  { label: 'Bills', icon: '💳', path: '/bills' },
  { label: 'Patient History', icon: '📋', path: '/patient-history' },
  { label: 'Chatbot', icon: '💬', path: '/chatbot' },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>🧠</span>
        <span className={styles.logoText}>NeuroPulse</span>
      </div>
      <nav className={styles.nav}>
        {navItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.path}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
          >
            <span className={styles.navIcon}>{item.icon}</span>
            <span className={styles.navLabel}>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className={styles.footer}>
        <div className={styles.version}>v0.1.0</div>
      </div>
    </aside>
  );
};
