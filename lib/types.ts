export type SourceRegion = "APAC" | "Americas" | "EMEA";
export type UrgencyLevel = "critical" | "high" | "medium" | "low";
export type EmailClient = "outlook" | "gmail" | "mailto";

export interface DDCase {
  // Core identifiers
  date: string;
  status: string;
  partner: string;
  partnerId: string;
  partnerCrmId: string;
  assessmentId: string;
  assessmentName: string;
  ddLevel: string;

  // Questionnaire progress
  questionnaireStep: string;
  numQuestions: number;
  numResponses: number;
  pctAnswered: number;
  followUps: number;

  // Risk indicators
  redFlags: number;
  actionConditions: string;
  ddRequirements: string;

  // People
  assessmentOwner: string;
  ddssAssignee: string;
  partnerContact: string;

  // Approval
  approval: string;
  approvalCondition: string;
  expDate: string;
  notes: string;

  // Geography
  country: string;
  partnerRegion: string;
  mainRegion: string;

  // Workload
  point: number;
  pointHL: number;

  // Tracking
  reminder1: string;
  reminderFinal: string;
  pendingAction: string;
  comment: string;
  spocComment: string;
  followUpTeamComment: string;
  finalOutcome: string;

  // Cockpit metadata
  sourceRegion: SourceRegion;
  sourceFile: string;
  isManuallyAdded: boolean;
  cockpitNotes: CockpitNote[];
  cockpitTags: string[];
}

export interface CockpitNote {
  text: string;
  timestamp: string;
}

export interface UrgencyResult {
  score: number;
  label: string;
  level: UrgencyLevel;
}

export interface DDRequirementItem {
  label: string;
  status: "completed" | "pending" | "review" | "approved" | "issues" | "not-started";
  emoji: string;
}

export interface OwnerStats {
  name: string;
  totalCases: number;
  activeCases: number;
  totalPoints: number;
  inReview: number;
  redFlags: number;
  newRequests: number;
  capacity: number;
}

export interface EmailDraft {
  subject: string;
  body: string;
  to: string;
  urgencyLevel: string;
  generatedAt: string;
}

export interface CockpitStorage {
  manualPartners: DDCase[];
  caseNotes: Record<string, CockpitNote[]>;
  caseTags: Record<string, string[]>;
  emailDrafts: Record<string, EmailDraft>;
  preferences: {
    defaultOwnerFilter: string;
    defaultRegionFilter: string;
    emailSignature: string;
    preferredEmailClient: EmailClient;
  };
  loadedFiles: { name: string; region: string; caseCount: number; loadedAt: string }[];
}

export interface FilterState {
  region: SourceRegion | "All";
  owner: string;
  search: string;
}

export type ViewId = "queue" | "workload" | "aging" | "pending" | "drafts" | "summary";
