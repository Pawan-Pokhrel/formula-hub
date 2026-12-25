'use client';

import dynamic from 'next/dynamic';

/** Next.js ships the 404 page with every page, so what it needs comes only when it is shown. */
export default dynamic(() => import('./OffTrack'));
