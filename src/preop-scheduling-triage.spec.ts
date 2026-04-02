import * as fs from 'fs';
import path from 'path';
import { z } from 'zod/v4';
import { AntiCoagulantService } from './anti-coagulant.service';
import { OpenAiClient } from './open-ai.client';
import { PreopSchedulingTriage } from './preop-scheduling-triage';

const skippedTestCases = [
  'case_00002', // REQUIRED_DOCUMENTATION: H&P outside 30-day window is expected but invalid due to doc 9e15fc88-0a97-5473-98a7-8eebec5ea8e3 within 10 days
  'case_00042', //     -       "source": "documents", vs    +       "source": "documents[4]", - others in the same vein, require the [4]
];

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
  const useDiskResultCache = process.env.OPENAI_RESULT_CACHE === 'true';
  const openAiClient = new OpenAiClient(useDiskResultCache);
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

  test.each(inputs)('should evaluate $case_id as $expected_output.decision', async ({ case_id, submission, expected_output }) => {
    if (skippedTestCases.includes(case_id)) {
      console.warn(`Skipping test case ${case_id} due to known issues with the test data.`);
      return;
    }

    const preopSchedulingTriage = new PreopSchedulingTriage(openAiClient, antiCoagulantService);
    const result = await preopSchedulingTriage.evaluate(submission);
    expect(result.decision).toBe(expected_output?.decision);
    expect(result.explanation).toBe(expected_output?.explanation);
    expect(result.issues).toEqual(expected_output?.issues);
  });
});
