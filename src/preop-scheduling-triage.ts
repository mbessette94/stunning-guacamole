import { RequiredDocumentationRule } from './01-required-documentation.rule';
import { RequiredPreoperativeCbcTestingRule } from './02a-required-preoperative-testing-cbc.rule';
import { RequiredPreoperativeCmpTestingRule } from './02b-required-preoperative-testing-cmp.rule';
import { AnticoagulationManagementRule } from './03-anticoagulation-managment.rule';
import { BloodPressureRule } from './04a-blood-pressure.rule';
import { TemperatureRule } from './04b-temperature.rule';
import { AntiCoagulantService } from './anti-coagulant.service';
import { OpenAiClient } from './open-ai.client';
import { IssueParts, Output, RuleEngine, SubmissionSchema } from './types';

export class PreopSchedulingTriage {
  private readonly rules: RuleEngine[];

  constructor(
    private readonly openAiClient: OpenAiClient,
    private readonly anticoagulantService: AntiCoagulantService,
  ) {
    this.rules = [
      new RequiredDocumentationRule(this.openAiClient),
      new RequiredPreoperativeCbcTestingRule(),
      new RequiredPreoperativeCmpTestingRule(),
      new AnticoagulationManagementRule(this.openAiClient, this.anticoagulantService),
      new BloodPressureRule(),
      new TemperatureRule(),
    ];
  }

  async evaluate(submission: Object): Promise<Output> {
    const parsedSubmission = SubmissionSchema.parse(submission);

    const results = await Promise.all(this.rules.map((rule) => rule.evaluate(parsedSubmission)));

    const isNotCleared = results.some((result) => result.decision === 'NOT_CLEARED');
    const isNeedsFollowUp = results.some((result) => result.decision === 'NEEDS_FOLLOW_UP');

    if (isNotCleared || isNeedsFollowUp) {
      const issues = [
        ...new Map(results.flatMap((r) => r.issues).map((issue) => [`${issue.category}: ${issue.description}`, issue])).values(),
      ];
      return {
        decision: isNotCleared ? 'NOT_CLEARED' : 'NEEDS_FOLLOW_UP',
        issues,
        explanation: issues.map((issue) => `${issue.category}: ${issue.description}`).join(' | '),
      };
    }

    return {
      decision: 'READY',
      issues: [],
      explanation: IssueParts.ALL_CHECKS_PASSED.description,
    };
  }
}
