import React, { useEffect } from 'react';
import { X } from 'lucide-react';

// מעטפת משותפת לכל החלונות הקופצים: פס עליון חום, גוף שנגלל, כפתורים בתחתית.
// העיצוב כתוב ב-style כדי שקובץ ה-CSS הכללי לא ידרוס אותו.

const COLORS = { primary: '#755303', secondary: '#e2e8f0', danger: '#dc2626' };

export function ModalButton({ variant = 'secondary', style, ...props }) {
  const isLight = variant === 'secondary';
  return (
    <button
      type="button"
      {...props}
      style={{
        backgroundColor: COLORS[variant],
        color: isLight ? '#1e293b' : '#ffffff',
        border: 'none',
        borderRadius: 8,
        padding: '8px 24px',
        fontWeight: 700,
        cursor: 'pointer',
        ...style
      }}
    />
  );
}

export default function ModalShell({ title, icon, onClose, children, footer, width = 760, closeOnOverlay = true }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      dir="rtl"
      onClick={closeOnOverlay ? onClose : undefined}
      style={{
        position: 'fixed', inset: 0, zIndex: 99999, padding: 16,
        backgroundColor: 'rgba(0,0,0,0.55)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: `min(${width}px, 100%)`, maxHeight: '90vh',
          display: 'flex', flexDirection: 'column',
          backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)'
        }}
      >
        <div
          style={{
            backgroundColor: COLORS.primary, color: '#ffffff', flexShrink: 0,
            padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between'
          }}
        >
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 8 }}>
            {icon}
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגירה"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 6, display: 'flex', borderRadius: 999 }}
          >
            <X size={20} color="#ffffff" />
          </button>
        </div>

        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: 20, backgroundColor: '#f8fafc' }}>
          {children}
        </div>

        {footer && (
          <div style={{ flexShrink: 0, padding: '12px 20px', borderTop: '1px solid #e2e8f0', backgroundColor: '#ffffff', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
