import { IssueParts, RuleEngine, RuleEngineOutput, Submission } from './types';

const MAX_TEMP_F = 100.4;

export class TemperatureRule implements RuleEngine {
  constructor() {}

  async evaluate(input: Submission): Promise<RuleEngineOutput> {
    const latestTemp = input.vitals
      .filter((vital) => vital.type === 'temperature')
      .toSorted((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

    if (!latestTemp?.value_f) {
      return {
        decision: 'NEEDS_FOLLOW_UP',
        issues: [
          {
            ...IssueParts.MISSING_TEMP_DATA,
            evidence: {
              source: 'vitals',
              details: 'No temperature vital with valid date found',
            },
          },
        ],
      };
    }

    if (latestTemp.value_f >= MAX_TEMP_F) {
      return {
        decision: 'NOT_CLEARED',
        issues: [
          {
            ...IssueParts.TEMP_EXCLUSION,
            evidence: {
              source: 'vitals',
              details: `latest temperature value_f=${latestTemp.value_f}; threshold is ${MAX_TEMP_F}`,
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
