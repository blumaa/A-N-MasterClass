// Content model (G35-G37). A space owns its content library: resources (atoms), steps, lessons.
// program > program_lessons > lesson > lesson_steps > step > parts > resource. Placements hold order;
// the content itself is reused, so an edit shows everywhere. Mirror 20261225000000_content_library.sql, 20261225010000_member_library.sql.
import type { Doc } from '@/lib/doc/doc';
import type { PublishStatus } from '@/lib/programs/access';

/** The six atoms. SQL: resources_kind. */
export const RESOURCE_KINDS = ['text', 'video', 'picture', 'document', 'audio', 'link'] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

/** Kinds that hold an uploaded file (bucket `resources`). */
export const FILE_KINDS = ['picture', 'document', 'audio'] as const satisfies readonly ResourceKind[];
export type FileKind = (typeof FILE_KINDS)[number];
export const isFileKind = (kind: ResourceKind): kind is FileKind => (FILE_KINDS as readonly string[]).includes(kind);

/** Same limits as the SQL checks on resources. */
export const RESOURCE_TITLE_MAX = 200;
export const RESOURCE_URL_MAX = 2000;
export const RESOURCE_TAGS_MAX = 20;
export const ALT_TEXT_MAX = 500;
export const WEB_URL = /^https?:\/\//;

export type Resource = {
  id: string;
  spaceId: string;
  kind: ResourceKind;
  /** Library name. */
  title: string;
  /** Text kind: rich text. */
  text: Doc | null;
  /** Link kind: web address. */
  url: string | null;
  /** Video kind: Vimeo ref "<id>" or "<id>/<hash>" (unlisted). See src/lib/video/vimeo.ts. */
  vimeoId: string | null;
  aspect: number | null;
  /** File kinds: object path, bucket `resources`. */
  filePath: string | null;
  /** Bytes as the browser reported at upload. */
  fileSize: number | null;
  /** Picture kind: description for screen readers. */
  altText: string | null;
  tags: string[];
  /** Shown in the space's member library (G39). */
  inLibrary: boolean;
  createdAt: Date;
};

export type Step = {
  id: string;
  spaceId: string;
  title: string;
  description: string | null;
  status: PublishStatus;
};

export type Lesson = Step;

/** A lesson's place in one program, with that program's locks and release rules. */
export type ProgramLesson = {
  id: string;
  programId: string;
  position: number;
  unlockAfterStepId: string | null;
  /** Locked until the member passes this quiz (G26). */
  unlockQuizPartId: string | null;
  releaseAfterDays: number | null;
  releaseAt: Date | null;
  lesson: Lesson;
};

/** A step's place in one lesson. */
export type LessonStep = { id: string; lessonId: string; position: number; step: Step };

/** One content block of a step: a library resource, or a quiz (resource null) that belongs to the step. */
export type Part = {
  id: string;
  stepId: string;
  position: number;
  /** Optional heading. */
  title: string | null;
  /** Quiz pass mark in percent, 1..100. Null: any attempt passes. */
  passPercent: number | null;
  resource: Resource | null;
};

export const isQuiz = (part: Pick<Part, 'resource'>): boolean => part.resource === null;

/** One place a library item is used: resource in step, step in lesson, lesson in program. */
export const CONTENT_TYPES = ['resources', 'steps', 'lessons'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];
export type ContentUse = { type: ContentType; itemId: string; holderId: string; holderTitle: string };

/** Progress counts per program: the same step in two programs is done twice. */
export type StepProgress = { profileId: string; programId: string; stepId: string; completedAt: Date };
