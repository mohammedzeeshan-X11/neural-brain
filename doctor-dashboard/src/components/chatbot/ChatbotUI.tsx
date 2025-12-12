import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import styles from './ChatbotUI.module.css';
import type { ChatMessage } from '../../types';

interface ChatbotUIProps {
  patientId?: string;
  patientName?: string;
}

// Mock AI responses for demo
const AI_RESPONSES: Record<string, string> = {
  default: `I'm the Brain Twin AI Assistant. I can help you with:

- **EEG Analysis**: Interpreting EEG studies, seizure patterns, and brain activity
- **Patient History**: Reviewing medical records and treatment timelines
- **Tumor Analysis**: Understanding MRI results and segmentation data
- **Treatment Recommendations**: Based on current data and guidelines

How can I assist you today?`,
  seizure: `## Seizure Analysis Summary

Based on the patient's recent EEG data:

1. **Pattern Detection**: The EEG shows intermittent sharp-wave complexes in the temporal region
2. **Risk Assessment**: Current seizure risk is estimated at **42%** (moderate)
3. **Recommendations**:
   - Continue current anticonvulsant medication
   - Schedule follow-up EEG in 2 weeks
   - Monitor for breakthrough seizures

Would you like me to explain any specific aspect in more detail?`,
  medication: `## Current Medication Review

| Medication | Dosage | Frequency | Notes |
|------------|--------|-----------|-------|
| Levetiracetam | 500mg | BID | Anticonvulsant |
| Lamotrigine | 100mg | Daily | Mood stabilizer |
| Acetazolamide | 250mg | PRN | For altitude adjustments |

**Drug Interactions**: No significant interactions detected.

**Side Effects to Monitor**:
- Drowsiness
- Dizziness
- Behavioral changes

Would you like information on any specific medication?`,
  eeg: `## EEG Interpretation Guide

The EEG recording shows the following patterns:

### Frequency Bands
- **Delta (0.5-4 Hz)**: Normal slow wave activity during rest
- **Theta (4-8 Hz)**: Slightly elevated, suggesting drowsiness
- **Alpha (8-13 Hz)**: Strong posterior dominant rhythm at 10 Hz
- **Beta (13-30 Hz)**: Normal frontal activity

### Notable Findings
- No epileptiform discharges observed
- Symmetric activity across hemispheres
- Good reactivity to eye opening/closing

**Conclusion**: Normal EEG for age. No seizure activity detected during recording.`,
};

export const ChatbotUI: React.FC<ChatbotUIProps> = ({
  patientId,
  patientName = 'Unknown Patient',
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I'm the Brain Twin AI Assistant. I'm here to help you with ${patientName}'s case. What would you like to know?`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamedText, setCurrentStreamedText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, currentStreamedText]);

  const getAIResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('seizure') || lowerMessage.includes('risk')) {
      return AI_RESPONSES.seizure;
    }
    if (lowerMessage.includes('medication') || lowerMessage.includes('drug') || lowerMessage.includes('prescription')) {
      return AI_RESPONSES.medication;
    }
    if (lowerMessage.includes('eeg') || lowerMessage.includes('brain wave') || lowerMessage.includes('pattern')) {
      return AI_RESPONSES.eeg;
    }
    
    return AI_RESPONSES.default;
  };

  const simulateStreaming = useCallback(async (text: string) => {
    setIsStreaming(true);
    setCurrentStreamedText('');
    
    const words = text.split(' ');
    let accumulated = '';
    
    for (let i = 0; i < words.length; i++) {
      accumulated += (i === 0 ? '' : ' ') + words[i];
      setCurrentStreamedText(accumulated);
      
      // Variable delay for natural feel
      const delay = Math.random() * 30 + 10;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
    
    // Add final message
    const newMessage: ChatMessage = {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      content: text,
      timestamp: new Date().toISOString(),
    };
    
    setMessages((prev) => [...prev, newMessage]);
    setCurrentStreamedText('');
    setIsStreaming(false);
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');

    // Get response and simulate streaming
    const response = getAIResponse(userMessage.content);
    await simulateStreaming(response);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickPrompts = [
    'Analyze seizure risk',
    'Review medications',
    'Explain EEG patterns',
    'Summarize patient history',
  ];

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.aiIcon}>🤖</span>
          <div>
            <h3>Brain Twin AI Assistant</h3>
            <span className={styles.patientContext}>
              Analyzing: {patientName} {patientId && `(ID: ${patientId})`}
            </span>
          </div>
        </div>
        <div className={styles.headerRight}>
          <span className={`${styles.status} ${isStreaming ? styles.thinking : styles.online}`}>
            {isStreaming ? '🔄 Thinking...' : '🟢 Online'}
          </span>
        </div>
      </div>

      <div className={styles.messages}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`${styles.message} ${msg.role === 'user' ? styles.user : styles.assistant}`}
          >
            <div className={styles.messageContent}>
              {msg.role === 'assistant' ? (
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              ) : (
                <p>{msg.content}</p>
              )}
            </div>
            <span className={styles.timestamp}>{formatTime(msg.timestamp)}</span>
          </div>
        ))}

        {isStreaming && currentStreamedText && (
          <div className={`${styles.message} ${styles.assistant} ${styles.streaming}`}>
            <div className={styles.messageContent}>
              <ReactMarkdown>{currentStreamedText}</ReactMarkdown>
              <span className={styles.cursor}>▌</span>
            </div>
          </div>
        )}

        {isStreaming && !currentStreamedText && (
          <div className={`${styles.message} ${styles.assistant}`}>
            <div className={styles.thinkingIndicator}>
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className={styles.quickPrompts}>
        {quickPrompts.map((prompt, index) => (
          <button
            key={index}
            className={styles.quickPrompt}
            onClick={() => setInput(prompt)}
            disabled={isStreaming}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className={styles.inputArea}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about the patient's condition, EEG results, or treatment options..."
          disabled={isStreaming}
          rows={2}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || isStreaming}
          className={styles.sendBtn}
        >
          {isStreaming ? '⏳' : '➤'}
        </button>
      </div>

      <div className={styles.disclaimer}>
        <span>⚠️</span>
        AI-generated content is for informational purposes only. Always verify with clinical judgment.
      </div>
    </div>
  );
};
