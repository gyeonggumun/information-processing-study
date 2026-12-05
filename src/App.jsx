import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import StudyPage from './pages/StudyPage';
import ExamsPage from './pages/ExamsPage';
import CodePage from './pages/CodePage';
import WrongAnswersPage from './pages/WrongAnswersPage';
import StatisticsPage from './pages/StatisticsPage';
import LoginPage from './pages/LoginPage';
import LoginHelpPage from './pages/LoginHelpPage';
import ProfileSetupPage from './pages/ProfileSetupPage';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import './styles/global.css';
import './styles/responsive.css';
import './styles/reading.css';
import FavoritesPage from './pages/FavoritesPage';
import AdminPage from './pages/AdminPage';
import ExamSummaryPage from './pages/ExamSummaryPage';
import InquiriesPage from './pages/InquiriesPage';
import PracticeHistoryPage from './pages/PracticeHistoryPage';
import RestoredExamsPage from './pages/RestoredExamsPage';
import RestoredExamPrivatePage from './pages/RestoredExamPrivatePage';
import SimilarExamsPage from './pages/SimilarExamsPage';

function NotFound() {
  return <div className="not-found"><p className="eyebrow">404</p><h1>페이지를 찾을 수 없습니다.</h1><a href="/">홈으로 돌아가기</a></div>;
}

function RestoredExamRoute() {
  return <ProtectedRoute requiredRole="pro" accessDeniedElement={<RestoredExamPrivatePage />}><RestoredExamsPage /></ProtectedRoute>;
}

export default function App() {
  return <AuthProvider><FavoritesProvider><BrowserRouter><Routes><Route element={<Layout />}><Route path="/" element={<HomePage />} /><Route path="/login" element={<LoginPage />} /><Route path="/login-help" element={<LoginHelpPage />} /><Route path="/profile/setup" element={<ProfileSetupPage />} /><Route path="/study" element={<ProtectedRoute><StudyPage /></ProtectedRoute>} /><Route path="/study/:subjectId" element={<ProtectedRoute><StudyPage /></ProtectedRoute>} /><Route path="/favorites" element={<ProtectedRoute><FavoritesPage /></ProtectedRoute>} /><Route path="/restored-exams" element={<RestoredExamRoute />} /><Route path="/similar-exams" element={<SimilarExamsPage />} /><Route path="/exams" element={<ProtectedRoute><ExamsPage /></ProtectedRoute>} /><Route path="/code" element={<ProtectedRoute><CodePage /></ProtectedRoute>} /><Route path="/code/:language" element={<ProtectedRoute><CodePage /></ProtectedRoute>} /><Route path="/wrong-answers" element={<ProtectedRoute><WrongAnswersPage /></ProtectedRoute>} /><Route path="/practice-history" element={<ProtectedRoute><PracticeHistoryPage /></ProtectedRoute>} /><Route path="/statistics" element={<ProtectedRoute><StatisticsPage /></ProtectedRoute>} /><Route path="/exam-summary" element={<ProtectedRoute requiredRole="pro"><ExamSummaryPage /></ProtectedRoute>} /><Route path="/inquiries" element={<ProtectedRoute><InquiriesPage /></ProtectedRoute>} /><Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminPage /></ProtectedRoute>} /><Route path="/admin/inquiries" element={<ProtectedRoute requiredRole="admin"><InquiriesPage admin /></ProtectedRoute>} /><Route path="*" element={<NotFound />} /></Route></Routes></BrowserRouter></FavoritesProvider></AuthProvider>;
}
