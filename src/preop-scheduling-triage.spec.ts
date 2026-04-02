import * as fs from 'fs';
import path from 'path';
import { z } from 'zod/v4';
import { AntiCoagulantService } from './anti-coagulant.service';
import { OpenAiClient } from './open-ai.client';
import { PreopSchedulingTriage } from './preop-scheduling-triage';

const TestCaseSchema = z.object({
  case_id: z.string(),
  submission: z.looseObject({}),
  expected_output: z.object({
    decision: z.string(),
    issues: z.array(
      z.object({
        category: z.string(),
        description: z.string(),
        evidence: z.object({
          source: z.string(),
          details: z.string(),
        }),
      }),
    ),
    explanation: z.string(),
  }),
});

describe('PreopSchedulingTriage', () => {
  const openAiClient = new OpenAiClient(true);
  const antiCoagulantService = new AntiCoagulantService();

  const fileLines = fs.readFileSync(path.join(__dirname, '../data/patient_sample_50.jsonl'), 'utf-8');
  const inputs = fileLines
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const parsed = JSON.parse(line);
      const validated = TestCaseSchema.safeParse(parsed);
      if (!validated.success) {
        throw new Error(`Invalid test case format: ${validated.error.message} ${line}`);
      }
      return validated.data;
    });

  test.each(inputs.slice(0, 1))('should evaluate $case_id as $expected_output.decision', async ({ submission, expected_output }) => {
    const preopSchedulingTriage = new PreopSchedulingTriage(openAiClient, antiCoagulantService);
    const result = await preopSchedulingTriage.evaluate(submission);
    expect(result.decision).toBe(expected_output?.decision);
    expect(result.explanation).toBe(expected_output?.explanation);
    expect(result.issues).toEqual(expected_output?.issues);
  });
});
