export type Layer = "ui" | "usecase" | "domain" | "adapter" | "infra" | "shared" | "unknown";

export type ResponsibilityTag =
  | "ui"
  | "routing"
  | "state"
  | "transport"
  | "persistence"
  | "validation"
  | "mapping"
  | "notification"
  | "style"
  | "infra"
  | "test";

export type RiskLevel = "low" | "medium" | "high";

export type FileNode = {
  path: string;
  layer: Layer;
  loc: number;
  outgoingImports: number;
  incomingDependents: number;
  tags: ResponsibilityTag[];
};

export type DependencyEdge = {
  from: string;
  to: string;
  kind: "static-import" | "dynamic-import" | "unknown";
};

export type FindingKind = "responsibility-concentration" | "boundary-violation";

export type EvidenceStrength = "direct-import" | "function-call" | "name-heuristic";

export type Finding = {
  kind: FindingKind;
  severity: "info" | "warn" | "error";
  file: string;
  message: string;
  evidence: string[];
  suggestedFirstStep: string;
  relatedFile?: string;
  rule?: string;
  confidence: "high" | "medium" | "low";
  evidenceStrength: EvidenceStrength;
  falsePositiveRisk: "low" | "medium" | "high";
  whyNow: string[];
};

export type LayerRule = {
  layer: Layer;
  paths: string[];
  canImport: Layer[];
};

export type BoundaryRules = {
  layers: LayerRule[];
};

export type ScanModel = {
  targetRoot: string;
  files: FileNode[];
  edges: DependencyEdge[];
};

export type LayerDependencyMatrix = Record<Layer, Record<Layer, number>>;

export type BoundaryGuardStrength = "permissive" | "moderate" | "strict" | "unknown";

export type ExecutiveDiagnosis = {
  overallStatus: "needs_attention" | "healthy" | "unknown";
  classificationConfidence: string;
  boundaryGuardStrength: BoundaryGuardStrength;
  mainRisk: string;
  firstSafeAction: string;
};

export type BoundaryModelReview = {
  plausible: boolean;
  tooPermissiveReason?: string;
  missingGuardrails: string[];
  humanDecisionsNeeded: string[];
};

export type SuspiciousDependency = {
  from: Layer;
  to: Layer;
  risk: "suspicious" | "risky" | "expected";
  count: number;
};

export type RefactorCandidate = {
  file: string;
  loc: number;
  tags: ResponsibilityTag[];
  riskReason: string;
  safeFirstMove: string;
  doNotChangeYet: string[];
  suggestedVerification: string;
};

export type BoundaryScopeReport = {
  generatedAt: string;
  targetRoot: string;
  files: FileNode[];
  findings: Finding[];
  summary: {
    fileCount: number;
    edgeCount: number;
    responsibilityFindings: number;
    boundaryViolations: number;
  };
  diagnosis?: ExecutiveDiagnosis;
  boundaryModelReview?: BoundaryModelReview;
  layerDependencyMatrix?: LayerDependencyMatrix;
  suspiciousDependencies?: SuspiciousDependency[];
  refactorCandidates?: RefactorCandidate[];
};
