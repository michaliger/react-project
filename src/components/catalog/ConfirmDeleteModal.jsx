import React from 'react';
import { Trash2 } from 'lucide-react';
import ModalShell, { ModalButton } from '../common/ModalShell';

// אישור מחיקה של גליון או מאמר
export default function ConfirmDeleteModal({ kind, title, onConfirm, onCancel }) {
  return (
    <ModalShell
      title="אישור מחיקה"
      icon={<Trash2 size={20} color="#ffffff" />}
      onClose={onCancel}
      width={420}
      closeOnOverlay={false}
      footer={
        <>
          <ModalButton onClick={onCancel}>ביטול</ModalButton>
          <ModalButton variant="danger" onClick={onConfirm}>מחק</ModalButton>
        </>
      }
    >
      <p style={{ margin: 0, textAlign: 'center', color: '#374151', fontSize: 14 }}>
        האם למחוק את {kind === 'volume' ? 'הגליון' : 'המאמר'}:
        <br />
        <strong style={{ color: '#dc2626', overflowWrap: 'anywhere' }}>{title}</strong> ?
      </p>
    </ModalShell>
  );
}
