import React from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import styles from './Layout.module.css';

interface AuthLayoutProps {
  userEmail: string;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ userEmail, onLogout, children }) => {
  return (
    <div className={styles.layout}>
      <Sidebar />
      <div className={styles.main}>
        <TopBar userEmail={userEmail} onLogout={onLogout} />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
};
