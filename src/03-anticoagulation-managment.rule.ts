import { AntiCoagulantService } from './anti-coagulant.service';
import { OpenAiClient } from './open-ai.client';
import { IssueParts, RuleEngine, RuleEngineOutput, Submission } from './types';

export class AnticoagulationManagementRule implements RuleEngine {
  constructor(
    private readonly openAiClient: OpenAiClient,
    private readonly anticoagulantService: AntiCoagulantService,
  ) {}

  async evaluate(input: Submission): Promise<RuleEngineOutput> {
    const anticoagulantIndexes = await this.anticoagulantService.isAnticoagulantActive(input.medications.map((m) => m.name));

    if (anticoagulantIndexes.length === 0) {
      return {
        decision: 'READY',
        issues: [],
      };
    }

    const culpritMed = input.medications.findIndex((med, idx) => med.active === null && anticoagulantIndexes.includes(idx));

    if (culpritMed !== -1) {
      const medication = input.medications[culpritMed];
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.UNKNOWN_ANTICOAG_STATUS,
            evidence: {
              source: `medications[${culpritMed}]`,
              details: `Medication ${medication.name} has active=null; cannot determine if currently taking`,
            },
          },
        ],
      };
    }

    const documentTypes = await this.openAiClient.determineDocumentTypes(input.documents);

    const noMedsDoc = documentTypes.find((doc) => doc.type === 'NO_PLAN_ANTICOAGULATION_MENTIONED');

    if (noMedsDoc) {
      const originalDoc = input.documents.findIndex((doc) => doc.doc_id === noMedsDoc.doc_id);
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.MISSING_ANTICOAG_PLAN,
            evidence: {
              source: `documents[${originalDoc}]`,
              details: `Active anticoagulant medication present (${anticoagulantIndexes.map((i) => `medications[${i}]`).join(', ')}) but no clear perioperative plan document found`,
            },
          },
        ],
      };
    }

    const anticoagPlanDoc = documentTypes.find((doc) => doc.type === 'PERIOPERATIVE_ANTICOAGULATION_MANAGEMENT_PLAN');

    if (!anticoagPlanDoc) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.MISSING_ANTICOAG_PLAN,
            evidence: {
              source: `documents`,
              details: `Active anticoagulant medication present (${anticoagulantIndexes.map((i) => `medications[${i}]`).join(', ')}) but no clear perioperative plan document found`,
            },
          },
        ],
      };
    }

    return {
      decision: 'READY',
      issues: [],
    };
  }
}
