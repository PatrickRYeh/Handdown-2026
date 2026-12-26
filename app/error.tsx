'use client';

import { ErrorView } from '@/components/error-view';

// Catches anything thrown below the root layout that a nearer boundary didn't.
export default function AppError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorView {...props} />;
}
