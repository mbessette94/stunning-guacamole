import { OpenAiClient } from './open-ai.client';
import { IssueParts, RuleEngine, RuleEngineOutput, Submission } from './types';

export class RequiredDocumentationRule implements RuleEngine {
  constructor(private readonly openAiClient: OpenAiClient) {}

  async evaluate(input: Submission): Promise<RuleEngineOutput> {
    const procedureDate = input.procedure.procedure_date;

    if (!procedureDate) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.MISSING_PROC_DATE,
            evidence: {
              source: 'procedure.procedure_date',
              details: 'procedure.procedure_date is null',
            },
          },
        ],
      };
    }

    const documents = await this.openAiClient.determineDocumentTypes(input.documents);
    const hAndPDoc = documents.filter((doc) => doc.type === 'H&P');

    if (!hAndPDoc.length) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.HP_MISSING,
            evidence: {
              source: 'documents',
              details: 'No History and Physical document with valid date found',
            },
          },
        ],
      };
    }

    const hAndPDocIds = hAndPDoc.map((doc) => doc.doc_id);
    const hAndPDocs = input.documents.filter((doc) => hAndPDocIds.includes(doc.doc_id));

    const latestHPDate = hAndPDocs.reduce((latest, doc) => {
      const docDate = new Date(doc.date);
      return docDate > latest ? docDate : latest;
    }, new Date(0));

    const procedureDateObj = new Date(procedureDate);
    const daysDifference = Math.floor((procedureDateObj.getTime() - latestHPDate.getTime()) / (1000 * 3600 * 24));

    if (daysDifference > 30) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.HP_OUTSIDE_WINDOW,
            evidence: {
              source: 'documents',
              details: `H&P date ${latestHPDate.toISOString().split('T')[0]} vs procedure_date ${procedureDate} (${daysDifference} days prior; must be within 30)`,
            },
          },
        ],
      };
    }

    if (input.documents.some((doc) => doc.type === 'SIGNED_SURGICAL_CONSENT')) {
      return {
        decision: 'READY',
        issues: [],
      };
    }

    const indexOfUnsignedConsent = input.documents.findIndex((doc) => doc.type === 'UNSIGNED_SURGICAL_CONSENT');
    if (indexOfUnsignedConsent !== -1) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.CONSENT_UNSIGNED,
            evidence: {
              source: `documents[${indexOfUnsignedConsent}]`,
              details: `Consent document text does not clearly indicate signed consent: ${input.documents[indexOfUnsignedConsent].text}`,
            },
          },
        ],
      };
    }

    return {
      decision: 'NEEDS_FOLLOW_UP',
      issues: [
        {
          ...IssueParts.CONSENT_MISSING,
          evidence: {
            source: 'documents',
            details: 'No Consent document found',
          },
        },
      ],
    };
  }
}
