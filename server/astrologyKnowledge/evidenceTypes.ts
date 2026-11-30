export type Tradition = "firmament" | "western" | "vedic" | "arabic";

export type KnowledgeKind =
  | "calculated-fact"
  | "deterministic-rule"
  | "traditional-doctrine"
  | "source-correspondence"
  | "reference-only"
  | "uncertainty";

export type RuleStatus = "implemented" | "incomplete";

export type EvidenceRelation =
  | "reinforcement"
  | "qualification"
  | "contradiction";

export type AstrologySource = {
  id: string;
  name: string;
  tradition: Tradition;
  authorityType: "calculation" | "tradition" | "reference" | "api";
  url?: string;
  status: "active" | "reference-only" | "disabled";
  capabilities: string[];
};

export type AstrologyRule = {
  id: string;
  tradition: Tradition;
  technique: string;
  subject: string;
  kind: KnowledgeKind;
  sourceId: string;
  status: RuleStatus;
  doctrine?: string;
  statement: string;
};

export type KnowledgePlan = {
  question: string;
  coreLayers: string[];
  genesisPolicy: string;
  domains: string[];
  subjects: string[];
  techniques: string[];
  includeTiming: boolean;
  includeDivisionalCharts: string[];
  reasons: string[];
};

export type SourceTrace = {
  sourceId: string;
  tradition: Tradition;
  technique: string;
  sourceTitle: string;
  sourceUrl?: string;
  provider?: string;
  retrievedAt: string;
  ruleId?: string;
  confidence: "high" | "moderate" | "low" | "reference-only";
  implementationStatus?: RuleStatus;
  calculationSettings?: Record<string, unknown>;
};

export type EvidenceItem = {
  id: string;
  tradition: Tradition;
  category: KnowledgeKind;
  technique: string;
  subject: string;
  statement: string;
  concepts: string[];
  polarity?: "supportive" | "pressured" | "mixed" | "neutral";
  strength?: number;
  ruleId?: string;
  sourceId: string;
  sourceTrace: SourceTrace;
};

export type EvidenceRelationship = {
  id: string;
  relation: EvidenceRelation;
  theme: string;
  evidenceIds: string[];
  traditions: Tradition[];
  explanation: string;
  strength: number;
};
