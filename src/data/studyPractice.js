import { lessonById } from './practicalStudy.js';
import { writtenLessons, writtenReplacements } from './writtenLessons.js';

export function curateWritten(questions, previous) {
  const assignments = new Map();
  for (const [lessonId, levels] of Object.entries(writtenLessons)) {
    for (const [difficulty, ids] of Object.entries(levels)) {
      for (const id of ids) assignments.set(id, { lessonId, difficulty });
    }
  }
  const replacements = new Map(writtenReplacements.map(([id, lessonId, difficulty, acceptedAnswers, prompt, explanation]) => {
    const { title } = lessonById.get(lessonId);
    return [id, {
      id: `study-${id}`, replaces: id, lessonId, difficulty, category: title, title,
      prompt, answerText: acceptedAnswers[0], acceptedAnswers, explanation,
      source: '실기 학습 유형 기반 창작', type: '필답형', round: '연습',
    }];
  }));

  const archive = [...previous];
  const current = questions.map(question => {
    const replacement = replacements.get(question.id);
    if (replacement) {
      archive.push(question);
      return { ...replacement, subject: question.subject, number: question.number, year: question.year };
    }
    return { ...question, ...assignments.get(question.id) };
  });
  return { current, archive };
}

