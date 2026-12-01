import type { ChartResult } from "./astronomy";
import type { FrameRelationship } from "./astrologyCore";
import type { Lookahead } from "./horaryLookahead";
import type { HoraryQuestionAnalysis } from "./horaryQuestionAnalyzer";
import type { TraditionalHoraryEvidence } from "./horaryTraditional";
import type { HoraryEvidenceMap } from "../shared/horaryEvidenceMap";

export type HoraryPlaceInput = {
  location: string;
  latitude: number;
  longitude: number;
  timezone: string;
  date: string;
  time: string;
};

export type HoraryInput = HoraryPlaceInput & {
  question: string;
  subject?: "querent" | "other";
  topicHouse?: number;
  subjectHouse?: number;
  natal?: HoraryPlaceInput;
  questionAnalysis?: HoraryQuestionAnalysis;
};

export type HoraryPlacement = {
  name: string;
  longitude: number;
  display: string;
  sign: string;
  house: number;
  retrograde: boolean;
  speed: number;
  godHouse?: number;
  agentHouse?: number;
  frameRelationship?: FrameRelationship;
};

export type HoraryAspect = {
  first: string;
  second: string;
  aspect: "conjunction" | "sextile" | "square" | "trine" | "opposition";
  orb: number;
  phase: "applying" | "separating" | "unclear";
};

export type HoraryHouseCusp = {
  house: number;
  longitude: number;
  sign: string;
  ruler: string;
};

export type HoraryAdditionalTopicHouse = {
  relativeHouse: number;
  actualHouse: number;
  sign: string;
  ruler: string;
  label: string;
};

export type HoraryChart = {
  question: string;
  questionAnalysis: HoraryQuestionAnalysis;
  subject: "querent" | "other";
  subjectHouse: number;
  subjectRuler: string;
  topicHouse: number;
  actualTopicHouse: number;
  topicLabel: string;
  additionalTopicHouses: HoraryAdditionalTopicHouse[];
  askedAt: string;
  location: string;
  timezone: string;
  houseSystem: "Equal House";
  ascendant: { longitude: number; display: string; sign: string };
  querentRuler: string;
  topicRuler: string;
  moon: HoraryPlacement;
  houses: HoraryHouseCusp[];
  placements: HoraryPlacement[];
  relevantAspects: HoraryAspect[];
  otherCloseAspects: HoraryAspect[];
  lookahead: Lookahead;
  questionChart?: ChartResult;
  natalChart?: ChartResult;
  transitChart: ChartResult;
  godChart: ChartResult;
  traditional: TraditionalHoraryEvidence;
  canonEvidenceText: string;
  evidenceText: string;
  judgmentEvidenceText: string;
  evidenceMap?: HoraryEvidenceMap;
  unifiedSynthesisSnapshotId?: string;
};
