import { subjects } from './studyData';
import { examSummaryCardIds, previousSummaryCardIds } from './examSummaryCards';
import { reviewById } from './lastMinuteReview';
import { studyLesson } from '../lib/practicalStudy';

export const summaryCardKey = ({ subject, material }) => `${subject.id}:${material.id}`;
export const availableSummaryCards = subjects.flatMap(subject => subject.materials
  .filter(material => material.kind === '세부 학습' && material.detail)
  .map(source => {
    const lesson = studyLesson(source);
    const review = reviewById.get(source.id);
    const material = review ? { ...lesson, title: review.title, review: review.items } : lesson;
    return { subject, material };
  }));
export const summaryCardByKey = new Map(availableSummaryCards.map(card => [summaryCardKey(card), card]));
export const availableSummaryOrder = availableSummaryCards.map(summaryCardKey);
export const previousSummaryOrder = subjects.flatMap(subject =>
  previousSummaryCardIds[subject.id].map(id => `${subject.id}:${id}`));
export const defaultSummaryOrder = subjects.flatMap(subject => (examSummaryCardIds[subject.id] ?? [])
  .map(id => `${subject.id}:${id}`).filter(key => summaryCardByKey.has(key)));
