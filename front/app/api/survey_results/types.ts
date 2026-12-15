import { ImageSizes, Multiloc } from 'typings';

import { ICustomFieldInputType } from 'api/custom_fields/types';

import { Keys } from 'utils/cl-react-query/types';
import { Condition } from 'utils/formLogic/types';
import { END } from 'utils/formLogic/walkSurvey';

import surveyResultsKeys from './keys';

export type SurveyResultsKeys = Keys<typeof surveyResultsKeys>;

export type IParameters = {
  phaseId: string | null;
  filterLogicIds: string[];
  quarter?: number;
  year?: number;
};

export interface Answer {
  answer: string | number | null;
  count: number;
}

export type MultilocAnswer = {
  title_multiloc: Multiloc;
  image?: ImageSizes;
  // The option's id, which logic conditions list, when the survey has logic.
  id?: string;
};

export interface AnswerMultilocs {
  answer: Record<string, MultilocAnswer>;
}

export type GroupedAnswer = Answer & {
  groups: { group: string | null; count: number }[];
};

export type AnswerMultilocsGrouped = AnswerMultilocs & {
  group: Record<string, MultilocAnswer>;
};

type BaseResult = {
  inputType: ICustomFieldInputType;
  question: Multiloc;
  description: Multiloc;
  customFieldId: string;
  required: boolean;
  hidden: boolean;
  // Only respondents whose answers matched its display condition saw it.
  shownForSomeAnswers?: true;
  totalResponseCount: number;
  totalPickCount: number;
  questionResponseCount: number;
  questionNumber: number;
  pageNumber: number | null;
  // Only on pages, when the survey has logic.
  logic?: PageResultLogic;
  numberResponses?: { answer: number }[];

  // Defined for text questions,
  // and for select questions with "other" option
  textResponses?: { answer: string }[];
};

export type RankingsCounts = Record<string, Record<string, number>>;
export type AverageRankings = Record<string, string>;

// Where a jump or a page's next page leads in the results: a page, with its
// number, or the survey end, which has no page in the results.
export type ResultTarget = { numQuestionsSkipped: number } & (
  | { goto: typeof END }
  | { goto: string; nextPageNumber: number }
);

export type ResultJump = ResultTarget & { when: Condition };

// A page's jumps and next page, in the engine's format (as the form builder
// has them), with where each leads.
export type PageResultLogic = {
  jumps: ResultJump[];
  next: ResultTarget | null;
};

// A jump with its filter reference: "<page id>:<index>".
export type QuestionJump = ResultJump & { ref: string };

export interface MatrixLinearScaleAnswer {
  answer: string | number | null;
  count: number;
  percentage: number;
}

export type MatrixLinearScaleResult = {
  // The statement's id, which conditions name; only when the survey has logic.
  id?: string;
  question: Multiloc;
  questionResponseCount: number;
  answers: MatrixLinearScaleAnswer[];
};

type LinearScaleAverage = {
  this_period: number | null;
  last_period: number | null;
};

export type ResultUngrouped = BaseResult & {
  grouped: false;
  answers?: Answer[];
  questionCategory?: string;
  questionCategoryMultiloc?: Multiloc;

  // Rankings
  average_rankings?: AverageRankings;
  rankings_counts?: RankingsCounts;

  // Linear scales
  averages?: LinearScaleAverage;

  // Undefined for text and file upload questions
  multilocs?: AnswerMultilocs;

  // Matrix linear scale question
  linear_scales?: Record<string, MatrixLinearScaleResult>;

  // Defined map questions
  mapConfigId?: string;
  pointResponses?: { answer: GeoJSON.Point }[];
  lineResponses?: { answer: GeoJSON.LineString }[];
  polygonResponses?: { answer: GeoJSON.Polygon }[];
  multipointResponses?: { answer: GeoJSON.MultiPoint }[];

  // Defined for file upload questions
  files?: { name: string; url: string }[];
};

export type ResultGrouped = BaseResult & {
  grouped: true;
  answers: GroupedAnswer[];
  averages?: LinearScaleAverage;
  multilocs: AnswerMultilocsGrouped;
  legend: (string | null)[];
};

export interface SurveyResultAttributes {
  results: ResultUngrouped[];
  totalSubmissions: number;
}

export interface SurveyResultsType {
  data: {
    type: 'survey_results';
    attributes: SurveyResultAttributes;
  };
}

export interface LogicConfig {
  // Jumps are referred to as "<page id>:<index>", a page's next page as
  // "<page id>:next".
  toggleLogicIds: (ref: string) => void;
  filterLogicIds: string[];
  isLoading: boolean;
  // The jumps of the question's page that only use that question, in order.
  questionJumps: (questionId: string) => QuestionJump[];
}
