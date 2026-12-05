import { lazy } from 'react';
import ProtectedRoute from '../components/ProtectedRoute';
import RestoredExamPrivatePage from './RestoredExamPrivatePage';

const RestoredExamsPage = lazy(() => import('./RestoredExamsPage'));

export default function SimilarExamsPage() {
  return <ProtectedRoute requiredRole="pro" accessDeniedElement={<RestoredExamPrivatePage similar />}><RestoredExamsPage similar /></ProtectedRoute>;
}
