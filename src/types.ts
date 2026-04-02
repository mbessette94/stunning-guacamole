import { z } from 'zod';

export type Decision = (typeof Decision)[keyof typeof Decision];
export const Decision = {
  Ready: 'READY',
  NeedsFollowUp: 'NEEDS_FOLLOW_UP',
  NotCleared: 'NOT_CLEARED',
} as const;

export type IssueCategory = (typeof IssueCategory)[keyof typeof IssueCategory];
export const IssueCategory = {
  MissingRequiredData: 'MISSING_REQUIRED_DATA',
  AcuteSafetyExclusion: 'ACUTE_SAFETY_EXCLUSION',
  AnticoagulationManagement: 'ANTICOAGULATION_MANAGEMENT',
  MissingRequiredDocument: 'MISSING_REQUIRED_DOCUMENT',
  RequiredDocumentation: 'REQUIRED_DOCUMENTATION',
  RequiredTesting: 'REQUIRED_TESTING',
} as const;

export type IssueParts = (typeof IssueParts)[keyof typeof IssueParts];
export const IssueParts = {
  // ACUTE_SAFETY_EXCLUSION
  BP_EXCLUSION: { category: 'ACUTE_SAFETY_EXCLUSION', description: 'Blood pressure meets exclusion threshold' },
  TEMP_EXCLUSION: { category: 'ACUTE_SAFETY_EXCLUSION', description: 'Temperature exceeds exclusion threshold' },

  // ANTICOAGULATION_MANAGEMENT
  MISSING_ANTICOAG_PLAN: { category: 'ANTICOAGULATION_MANAGEMENT', description: 'Missing perioperative anticoagulation plan' },

  // MISSING_REQUIRED_DATA
  MISSING_BP_DATA: { category: 'MISSING_REQUIRED_DATA', description: 'Missing latest blood pressure' },
  MISSING_TEMP_DATA: { category: 'MISSING_REQUIRED_DATA', description: 'Missing latest temperature' },
  MISSING_PROC_DATE: { category: 'MISSING_REQUIRED_DATA', description: 'Missing procedure date' },
  MISSING_PROC_RISK: { category: 'MISSING_REQUIRED_DATA', description: 'Missing procedure risk' },
  UNKNOWN_ANTICOAG_STATUS: { category: 'MISSING_REQUIRED_DATA', description: 'Unknown anticoagulant active status' },

  // REQUIRED_DOCUMENTATION
  HP_OUTSIDE_WINDOW: { category: 'REQUIRED_DOCUMENTATION', description: 'H&P outside 30-day window' },
  HP_MISSING: { category: 'REQUIRED_DOCUMENTATION', description: 'History and Physical document missing' },
  CONSENT_MISSING: { category: 'REQUIRED_DOCUMENTATION', description: 'Signed surgical consent missing' },
  CONSENT_UNSIGNED: { category: 'REQUIRED_DOCUMENTATION', description: 'Surgical consent not clearly signed' },

  // REQUIRED_TESTING
  CBC_MISSING: { category: 'REQUIRED_TESTING', description: 'CBC missing' },
  CBC_OUTSIDE_WINDOW_HIGH_RISK: { category: 'REQUIRED_TESTING', description: 'CBC outside 14-day window for HIGH risk procedure' },
  CMP_MISSING: { category: 'REQUIRED_TESTING', description: 'CMP missing' },
  CMP_OUTSIDE_WINDOW_HIGH_RISK: { category: 'REQUIRED_TESTING', description: 'CMP outside 14-day window for HIGH risk procedure' },

  // SUCCESS
  ALL_CHECKS_PASSED: {
    category: 'SUCCESS',
    description: 'All required documentation, testing, anticoagulation planning, and safety checks are satisfied.',
  },
} as const;

export type Evidence = z.infer<typeof EvidenceSchema>;

export interface DetectedIssue {
  category: IssueCategory;
  description: IssueParts['description'];
  evidence: Evidence;
}

export type Name = z.infer<typeof NameSchema>;

export type Patient = z.infer<typeof PatientSchema>;

export type Procedure = z.infer<typeof ProcedureSchema>;

export type Vital = z.infer<typeof VitalSchema>;

export type Lab = z.infer<typeof LabSchema>;

export type Medication = z.infer<typeof MedicationSchema>;

export type Condition = z.infer<typeof ConditionSchema>;

export type Document = z.infer<typeof DocumentSchema>;

export type Metadata = z.infer<typeof MetadataSchema>;

export type Submission = z.infer<typeof SubmissionSchema>;

export type ExpectedIssue = z.infer<typeof ExpectedIssueSchema>;

export type ExpectedOutput = z.infer<typeof ExpectedOutputSchema>;

export type Input = z.infer<typeof InputSchema>;

export const EvidenceSchema = z.object({
  source: z.string(),
  details: z.string(),
});

export const NameSchema = z.object({
  given: z.string(),
  family: z.string(),
});

export const PatientSchema = z.object({
  id: z.string(),
  mrn: z.string(),
  name: NameSchema,
  dob: z.string(),
  sex: z.string(),
});

export const ProcedureSchema = z.object({
  case_id: z.string(),
  procedure_type: z.string(),
  procedure_risk: z.string().nullable(),
  procedure_date: z.string().nullable(),
  is_elective: z.boolean(),
  location: z.string(),
});

export const VitalSchema = z.object({
  type: z.string(),
  systolic: z.number().optional(),
  diastolic: z.number().optional(),
  value_f: z
    .number()
    .optional()
    .transform((val) => val?.toFixed(1)),
  date: z.string(),
  source: z.string(),
});

export const LabSchema = z.object({
  id: z.string(),
  code: z.string(),
  display: z.string(),
  effective_at: z.string(),
  status: z.string(),
  source: z.string(),
});

export const MedicationSchema = z.object({
  name: z.string(),
  active: z.union([z.boolean(), z.null()]),
});

export const ConditionSchema = z.object({
  name: z.string(),
  active: z.boolean(),
});

export const DocumentSchema = z.object({
  doc_id: z.string(),
  type: z.string(),
  date: z.string(),
  author: z.string(),
  text: z.string(),
});

export const MetadataSchema = z.object({
  submission_received_at: z.string(),
  source_system: z.string(),
});

export const SubmissionSchema = z.object({
  patient: PatientSchema,
  procedure: ProcedureSchema,
  vitals: z.array(VitalSchema),
  labs: z.array(LabSchema),
  medications: z.array(MedicationSchema),
  conditions: z.array(ConditionSchema),
  documents: z.array(DocumentSchema),
  metadata: MetadataSchema,
});

export const ExpectedIssueSchema = z.object({
  category: z.string(),
  description: z.string(),
  evidence: EvidenceSchema,
});

export const ExpectedOutputSchema = z.object({
  decision: z.enum(Decision),
  issues: z.array(ExpectedIssueSchema),
  explanation: z.string(),
});

export const InputSchema = z.object({
  case_id: z.string(),
  submission: SubmissionSchema,
  expected_output: ExpectedOutputSchema.optional(),
});

export interface Output {
  decision: Decision;
  issues: DetectedIssue[];
  explanation: string;
}

export interface RuleEngineOutput {
  decision: Decision;
  issues: DetectedIssue[];
}

export interface RuleEngine {
  evaluate(input: Submission): Promise<RuleEngineOutput>;
}
