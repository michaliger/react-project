import React, { Suspense, lazy } from 'react';

// ספריית התלת-ממד נטענת בנפרד, כדי שהעמוד יופיע מיד
const Book3D = lazy(() => import('./Book3D'));

export default function LazyBook(props) {
  return (
    <Suspense fallback={<div style={{ width: props.width, height: props.height }} />}>
      <Book3D {...props} />
    </Suspense>
  );
}
