import dayjs from 'dayjs';
import { IssueParts, RuleEngine, RuleEngineOutput, Submission } from './types';

export class RequiredPreoperativeCbcTestingRule implements RuleEngine {
  constructor() {}

  async evaluate(input: Submission): Promise<RuleEngineOutput> {
    const procedureRisk = input.procedure.procedure_risk?.toUpperCase();

    if (!procedureRisk || !['HIGH', 'MODERATE', 'LOW'].includes(procedureRisk)) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.MISSING_PROC_RISK,
            evidence: {
              source: 'procedure.procedure_risk',
              details: 'procedure.procedure_risk is null',
            },
          },
        ],
      };
    }

    const cbc = input.labs
      .filter((lab) => lab.code.includes('CBC') && lab.status === 'final')
      .toSorted((a, b) => new Date(b.effective_at).getTime() - new Date(a.effective_at).getTime())[0];

    if (!cbc?.effective_at) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.CBC_MISSING,
            evidence: {
              source: 'labs',
              details: `No CBC result with valid effective_at found for procedure_risk ${procedureRisk}`,
            },
          },
        ],
      };
    }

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

    const daysDifference = Math.abs(dayjs(cbc.effective_at).startOf('day').diff(dayjs(procedureDate).startOf('day'), 'day'));

    if (procedureRisk === 'LOW' || procedureRisk === 'MODERATE') {
      const index = input.labs.indexOf(cbc);
      if (daysDifference > 30) {
        return {
          decision: 'NEEDS_FOLLOW_UP',
          issues: [
            {
              ...IssueParts.CBC_OUTSIDE_WINDOW_HIGH_RISK,
              evidence: {
                source: `labs[${index}]`,
                details: `CBC effective_at ${cbc.effective_at} vs procedure_date ${procedureDate} (${daysDifference} days prior; must be within 14)`,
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

    // Default: HIGH check
    if (daysDifference > 14) {
      const index = input.labs.indexOf(cbc);
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.CBC_OUTSIDE_WINDOW_HIGH_RISK,
            evidence: {
              source: `labs[${index}]`,
              details: `CBC effective_at ${cbc.effective_at} vs procedure_date ${procedureDate} (${daysDifference} days prior; must be within 14)`,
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
