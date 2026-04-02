import dayjs from 'dayjs';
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

    const documentTypes = await this.openAiClient.determineDocumentTypes(input.documents);
    const hAndPDoc = documentTypes.filter((doc) => doc.type === 'H&P');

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
    const latestHPDoc = input.documents
      .filter((doc) => hAndPDocIds.includes(doc.doc_id))
      .toSorted((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

    const daysDifference = Math.abs(dayjs(procedureDate).diff(dayjs(latestHPDoc.date), 'day'));

    if (daysDifference > 30) {
      const idx = input.documents.indexOf(latestHPDoc);
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.HP_OUTSIDE_WINDOW,
            evidence: {
              source: `documents[${idx}]`,
              details: `H&P date ${latestHPDoc.date} vs procedure_date ${procedureDate} (${daysDifference} days prior; must be within 30)`,
            },
          },
        ],
      };
    }

    if (documentTypes.some((doc) => doc.type === 'SIGNED_SURGICAL_CONSENT')) {
      return {
        decision: 'READY',
        issues: [],
      };
    }

    const indexOfUnsignedConsent = documentTypes.findIndex((doc) => doc.type === 'UNSIGNED_SURGICAL_CONSENT');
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
            details: 'No Surgical Consent document found',
          },
        },
      ],
    };
  }
}
