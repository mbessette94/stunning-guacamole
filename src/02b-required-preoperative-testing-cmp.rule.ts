import dayjs from 'dayjs';
import { IssueParts, RuleEngine, RuleEngineOutput, Submission } from './types';

export class RequiredPreoperativeCmpTestingRule implements RuleEngine {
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

    if (procedureRisk === 'LOW' || procedureRisk === 'MODERATE') {
      return {
        decision: 'READY',
        issues: [],
      };
    }

    const cmp = input.labs
      .filter((lab) => lab.code.includes('CMP') && lab.status === 'final')
      .toSorted((a, b) => new Date(b.effective_at).getTime() - new Date(a.effective_at).getTime())[0];

    if (!cmp?.effective_at) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.CMP_MISSING,
            evidence: {
              source: `labs`,
              details: `No CMP result with valid effective_at found for procedure_risk ${procedureRisk}`,
            },
          },
        ],
      };
    }

    const cmpDaysDifference = Math.abs(dayjs(cmp.effective_at).startOf('day').diff(dayjs(procedureDate).startOf('day'), 'day'));

    if (cmpDaysDifference > 14) {
      const index = input.labs.indexOf(cmp);
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.CMP_OUTSIDE_WINDOW_HIGH_RISK,
            evidence: {
              source: `labs[${index}]`,
              details: `CMP effective_at ${cmp.effective_at} vs procedure_date ${procedureDate} (${cmpDaysDifference} days prior; must be within 14)`,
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
