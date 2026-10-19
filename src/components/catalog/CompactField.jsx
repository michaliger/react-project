import React from 'react';

export const inputClass = 'w-full border border-slate-200 rounded h-8 px-2 text-[11px] focus:border-indigo-400 outline-none';
export const volumeInputClass = 'w-full border border-slate-200 rounded h-7 px-2 text-[11px] font-semibold focus:border-indigo-400 outline-none';
export const readOnlyClass = `${inputClass} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`;

// תווית קטנה מעל שדה. כברירת מחדל התווית עוטפת את השדה (כך שהיא קשורה אליו)
export default function CompactField({ label, children, colSpan = '', widthClass = '', required = false, as: Wrapper = 'label' }) {
  return (
    <Wrapper className={`flex flex-col gap-0.5 ${colSpan} ${widthClass}`}>
      <span className="text-[11px] font-bold text-black mr-1 flex items-center gap-1">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </Wrapper>
  );
}
