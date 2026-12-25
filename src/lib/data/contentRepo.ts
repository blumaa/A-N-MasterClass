// Content library part of the data port (G35-G37). No authorization here: see repo.ts.
import type {
  ContentType,
  ContentUse,
  Lesson,
  LessonStep,
  Part,
  ProgramLesson,
  Resource,
  Step,
} from './contentTypes';

type ResourceContent = Pick<
  Resource,
  'title' | 'text' | 'url' | 'vimeoId' | 'aspect' | 'filePath' | 'fileSize' | 'altText' | 'tags' | 'inLibrary'
>;
export type NewResource = Pick<Resource, 'spaceId' | 'kind' | 'title'> & Partial<ResourceContent>;
export type ResourcePatch = Partial<ResourceContent>;
export type NewStep = Pick<Step, 'spaceId' | 'title'>;
export type StepPatch = Partial<Pick<Step, 'title' | 'description' | 'status'>>;
export type NewLesson = NewStep;
export type LessonPatch = StepPatch;
export type ProgramLessonPatch = Partial<
  Pick<ProgramLesson, 'unlockAfterStepId' | 'unlockQuizPartId' | 'releaseAfterDays' | 'releaseAt'>
>;
export type PartPatch = Partial<Pick<Part, 'title' | 'passPercent'>>;

export interface ContentRepo {
  // library
  /** Newest first. */
  resources(spaceId: string): Promise<Resource[]>;
  resource(id: string): Promise<Resource | null>;
  /** By title. */
  spaceSteps(spaceId: string): Promise<Step[]>;
  step(id: string): Promise<Step | null>;
  /** By title. */
  spaceLessons(spaceId: string): Promise<Lesson[]>;
  lesson(id: string): Promise<Lesson | null>;
  /** Where every library item of the space is used. */
  contentUses(spaceId: string): Promise<ContentUse[]>;

  createResource(input: NewResource): Promise<Resource>;
  updateResource(id: string, patch: ResourcePatch): Promise<Resource>;
  /** New steps and lessons start as draft. */
  createStep(input: NewStep): Promise<Step>;
  updateStep(id: string, patch: StepPatch): Promise<Step>;
  createLesson(input: NewLesson): Promise<Lesson>;
  updateLesson(id: string, patch: LessonPatch): Promise<Lesson>;
  /** Deletes for good. ConstraintError(CONTENT_IN_USE) while something holds it. */
  deleteContent(type: ContentType, id: string): Promise<void>;
  /** "Copy of X", unused; a step or lesson copy starts as draft. Returns the new id. */
  copyContent(type: ContentType, id: string): Promise<string>;

  // placements (ordered by position)
  programLessons(programId: string): Promise<ProgramLesson[]>;
  programLesson(id: string): Promise<ProgramLesson | null>;
  lessonSteps(lessonIds: readonly string[]): Promise<LessonStep[]>;
  lessonStep(id: string): Promise<LessonStep | null>;
  parts(stepId: string): Promise<Part[]>;
  part(id: string): Promise<Part | null>;
  /** Programs that hold the step in any lesson. */
  programsWithStep(stepId: string): Promise<string[]>;

  /** Each adds at the end. ConstraintError when already there (lesson, step) or from another space. */
  addLesson(programId: string, lessonId: string): Promise<ProgramLesson>;
  updateProgramLesson(id: string, patch: ProgramLessonPatch): Promise<ProgramLesson>;
  addStep(lessonId: string, stepId: string): Promise<LessonStep>;
  addResource(stepId: string, resourceId: string): Promise<Part>;
  addQuiz(stepId: string): Promise<Part>;
  updatePart(id: string, patch: PartPatch): Promise<Part>;
  /** Taking out never deletes the lesson, step or resource. A quiz goes with its part. */
  removeLesson(programLessonId: string): Promise<void>;
  removeStep(lessonStepId: string): Promise<void>;
  removePart(id: string): Promise<void>;

  // progress, per program
  completedStepIds(profileId: string, programId: string): Promise<Set<string>>;
  setStepComplete(profileId: string, programId: string, stepId: string, done: boolean): Promise<void>;
}
