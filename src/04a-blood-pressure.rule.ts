import { IssueParts, RuleEngine, RuleEngineOutput, Submission } from './types';

const MAX_SYSTOLIC_BP = 180;
const MAX_DIASTOLIC_BP = 110;

export class BloodPressureRule implements RuleEngine {
  constructor() {}

  async evaluate(input: Submission): Promise<RuleEngineOutput> {
    const latestBloodPressure = input.vitals
      .filter((vital) => vital.type === 'blood_pressure')
      .toSorted((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

    if (!latestBloodPressure?.systolic || !latestBloodPressure.diastolic) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.MISSING_BP_DATA,
            evidence: {
              source: 'vitals',
              details: 'No blood_pressure vital with valid date found',
            },
          },
        ],
      };
    }

    if (latestBloodPressure.systolic >= MAX_SYSTOLIC_BP || latestBloodPressure.diastolic >= MAX_DIASTOLIC_BP) {
      const index = input.vitals.indexOf(latestBloodPressure);
      return {
        decision: 'NOT_CLEARED',
        issues: [
          {
            ...IssueParts.BP_EXCLUSION,
            evidence: {
              source: `vitals[${index}]`,
              details: `latest BP systolic=${latestBloodPressure.systolic}, diastolic=${latestBloodPressure.diastolic}; threshold systolic>=${MAX_SYSTOLIC_BP} or diastolic>=${MAX_DIASTOLIC_BP}`,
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
