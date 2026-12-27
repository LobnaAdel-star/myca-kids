import type { QuizQuestion, SavedAnswer } from '@/lib/api';

export type AnswerMap = Record<string, string | string[]>;

export function payloadFor(questions: QuizQuestion[], answers: AnswerMap): SavedAnswer[] {
  return questions.map((question) => ({
    questionId: question.id,
    answer:
      answers[question.id] ??
      (question.type === 'single_choice' || question.type === 'plain_text' ? '' : []),
  }));
}

/**
 * The API stores every answer as a list, so a saved single answer has to become the string
 * the radio group expects before it can seed the form again.
 */
export function answersFromSaved(questions: QuizQuestion[], saved: SavedAnswer[]): AnswerMap {
  const types = new Map(questions.map((question) => [question.id, question.type]));
  const answers: AnswerMap = {};

  for (const { questionId, answer } of saved) {
    const list = Array.isArray(answer) ? answer : [answer];
    const type = types.get(questionId);

    if (type === undefined) continue;

    answers[questionId] =
      type === 'multiple_choice' || type === 'fill_in_the_blank' ? list : (list[0] ?? '');
  }

  return answers;
}
