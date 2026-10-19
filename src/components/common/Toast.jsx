import React from 'react';
import { Info } from 'lucide-react';

const COLORS = { info: '#2563eb', warning: '#d97706', error: '#dc2626', success: '#755303' };

// הודעה קצרה בראש המסך. הצבעים ב-style כדי שה-CSS הכללי לא ידרוס אותם
export default function Toast({ message, type = 'info' }) {
  if (!message) return null;
  return (
    <div
      role="status"
      style={{
        position: 'fixed', top: 56, left: '50%', transform: 'translateX(-50%)', zIndex: 50,
        backgroundColor: COLORS[type] || COLORS.info, color: '#ffffff',
        padding: '10px 20px', borderRadius: 999, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)',
        fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, maxWidth: '90vw'
      }}
    >
      <Info size={16} color="#ffffff" />
      {message}
    </div>
  );
}
