// Command fields that name a step or a lesson for its update command.
export type BuiltType = 'steps' | 'lessons';

export const itemFields = (type: BuiltType, id: string): Record<string, string> =>
  type === 'steps' ? { op: 'updateStep', stepId: id } : { op: 'updateLesson', lessonId: id };
