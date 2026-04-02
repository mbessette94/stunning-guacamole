import { IssueParts, RuleEngine, RuleEngineOutput, Submission } from './types';

export class RequiredPreoperativeTestingRule implements RuleEngine {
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
      .filter((lab) => lab.code === 'CBC' && lab.status === 'final')
      .toSorted((a, b) => new Date(b.effective_at).getTime() - new Date(a.effective_at).getTime())[0];

    if (!cbc || !cbc.effective_at) {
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

    const cbcDate = new Date(cbc.effective_at);
    const procedureDateObj = new Date(procedureDate);
    const daysDifference = Math.floor((procedureDateObj.getTime() - cbcDate.getTime()) / (1000 * 3600 * 24));

    if (procedureRisk === 'LOW' || procedureRisk === 'MODERATE') {
      if (daysDifference > 30) {
        return {
          decision: 'NEEDS_FOLLOW_UP',
          issues: [
            {
              ...IssueParts.CBC_OUTSIDE_WINDOW_HIGH_RISK,
              evidence: {
                source: 'labs',
                details: `CBC effective_at ${cbcDate.toISOString()} vs procedure_date ${procedureDateObj.toISOString().split('T')[0]} (${daysDifference} days prior; must be within 14 for HIGH risk)`,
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
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.CBC_OUTSIDE_WINDOW_HIGH_RISK,
            evidence: {
              source: 'labs',
              details: `CBC effective_at ${cbcDate.toISOString()} vs procedure_date ${procedureDateObj.toISOString().split('T')[0]} (${daysDifference} days prior; must be within 14 for HIGH risk)`,
            },
          },
        ],
      };
    }

    const cmp = input.labs
      .filter((lab) => lab.code === 'CMP' && lab.status === 'final')
      .toSorted((a, b) => new Date(b.effective_at).getTime() - new Date(a.effective_at).getTime())[0];

    if (!cmp || !cmp.effective_at) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.CMP_MISSING,
            evidence: {
              source: 'labs',
              details: `No CMP result with valid effective_at found for procedure_risk ${procedureRisk}`,
            },
          },
        ],
      };
    }

    const cmpDate = new Date(cmp.effective_at);
    const cmpDaysDifference = Math.floor((procedureDateObj.getTime() - cmpDate.getTime()) / (1000 * 3600 * 24));

    if (cmpDaysDifference > 14) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.CMP_OUTSIDE_WINDOW_HIGH_RISK,
            evidence: {
              source: 'labs',
              details: `CMP effective_at ${cmpDate.toISOString()} vs procedure_date ${procedureDateObj.toISOString().split('T')[0]} (${cmpDaysDifference} days prior; must be within 14 for HIGH risk)`,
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
