import React from 'react';
import { Trash2 } from 'lucide-react';
import ModalShell, { ModalButton } from '../common/ModalShell';

export default function DeleteSeriesModal({ name, onConfirm, onCancel }) {
  return (
    <ModalShell
      title="אזהרת מחיקה"
      icon={<Trash2 size={20} color="#ffffff" />}
      onClose={onCancel}
      width={460}
      closeOnOverlay={false}
      footer={
        <>
          <ModalButton onClick={onCancel}>ביטול</ModalButton>
          <ModalButton variant="danger" onClick={onConfirm}>כן, מחק קובץ</ModalButton>
        </>
      }
    >
      <div style={{ textAlign: 'center', color: '#374151' }}>
        <p style={{ margin: '0 0 8px', fontSize: 15 }}>האם למחוק לחלוטין את הקובץ:</p>
        <p style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 900, color: '#dc2626' }}>{name}</p>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, backgroundColor: '#f1f5f9', borderRadius: 6, padding: 8 }}>
          הפעולה תמחק גם את כל הגליונות והמאמרים שבתוכו, ואי אפשר לבטל אותה.
        </p>
      </div>
    </ModalShell>
  );
}
