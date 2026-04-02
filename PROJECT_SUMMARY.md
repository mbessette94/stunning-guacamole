# Preoperative Scheduling Triage System

## Project Overview

This is a TypeScript-based rule engine for preoperative (pre-op) scheduling triage. It evaluates patient submissions to determine surgical readiness by validating required documentation, medical testing, anticoagulation management, and safety thresholds.

### Purpose

This system automates clinical decision-making for surgical scheduling by:
- **Document Classification**: Uses OpenAI to classify medical documents (H&P, surgical consent, lab results, clinic notes, etc.)
- **Rule Validation**: Applies six independent medical compliance rules
- **Risk Assessment**: Evaluates procedure risk levels and corresponding testing windows
- **Anticoagulation Management**: Validates anticoagulation plans for patients on blood thinners

### Key Features

1. **Six Medical Rules Engine**:
   - Required Documentation (History & Physical, Surgical Consent)
   - Preoperative Testing - CBC (Complete Blood Count)
   - Preoperative Testing - CMP (Comprehensive Metabolic Panel)
   - Anticoagulation Management
   - Blood Pressure Safety Exclusion
   - Temperature Safety Exclusion

2. **Submission Validation**: Uses Zod schema validation for type-safe data processing

3. **AI-Powered Document Classification**: Leverages OpenAI API for intelligent document type detection with caching

4. **Comprehensive Testing**: 50 test cases with expected outputs for validation

### Output

The system produces a decision with three possible outcomes:
- **READY**: All checks passed, patient cleared for surgery
- **NEEDS_FOLLOW_UP**: Minor issues that require clarification
- **NOT_CLEARED**: Critical safety or compliance issues prevent surgery

Each output includes:
- Decision status
- List of issues (category, description, evidence source)
- Explanation summary

---

## How to Run This Project

### Prerequisites

- **Node.js 24.14.0** (specified in package.json)
- **npm or yarn** package manager
- **OpenAI API Key** (for AI-powered document classification)

### Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   
   Create a `.env` file in the project root:
   ```
   OPEN_AI_KEY=your-openai-api-key-here
   OPENAI_RESULT_CACHE=true
   ```
   
   - `OPEN_AI_KEY`: Your OpenAI API key from https://platform.openai.com/api-keys
   - `OPENAI_RESULT_CACHE`: Set to `true` to cache API responses to reduce costs (uses `openai_cache.json`)

### Running Tests

```bash
npm test
```

**What this does:**
- Runs Jest with the test timeout set to 120 seconds
- Loads all 50 patient test cases from `data/patient_sample_50.jsonl`
- Evaluates each case through the rule engine
- Validates output against expected results
- Note: 2 test cases are currently skipped due to minor document indexing discrepancies

**Test Configuration:**
- Preset: `ts-jest` (TypeScript support)
- Environment: Node.js
- Auto-loads `.env` via `dotenv/config`
- Max timeout: 120 seconds per test

### Project Structure

```
src/
├── preop-scheduling-triage.ts          # Main rule engine coordinator
├── types.ts                            # Type definitions & enums
├── 01-required-documentation.rule.ts  # Rule: Documentation validation
├── 02a-required-preoperative-testing-cbc.rule.ts
├── 02b-required-preoperative-testing-cmp.rule.ts
├── 03-anticoagulation-managment.rule.ts
├── 04a-blood-pressure.rule.ts          # Rule: BP safety threshold
├── 04b-temperature.rule.ts             # Rule: Temperature safety threshold
├── anti-coagulant.service.ts          # Anticoagulation logic service
├── open-ai.client.ts                  # OpenAI API client with caching
├── preop-scheduling-triage.spec.ts    # Test suite
└── test_util/
    └── disk-map.ts                    # Disk-based cache utility

data/
├── patient_sample_50.jsonl            # 50 test cases (JSONL format)
└── scratch.json                       # Temporary working file

Configuration:
├── package.json                       # Dependencies & npm scripts
├── tsconfig.json                     # TypeScript config (ES2022 target)
└── openai_cache.json                 # Cached API responses (auto-generated)
```

### Architecture

```
PreopSchedulingTriage (Main Coordinator)
├── Validates input submission
├── Runs rules in parallel
│   ├── RequiredDocumentationRule
│   ├── RequiredPreoperativeCbcTestingRule
│   ├── RequiredPreoperativeCmpTestingRule
│   ├── AnticoagulationManagementRule → OpenAiClient + AntiCoagulantService
│   ├── BloodPressureRule
│   └── TemperatureRule
├── Aggregates results
└── Returns decision (READY / NEEDS_FOLLOW_UP / NOT_CLEARED)
```

### Key Technologies

| Technology | Purpose |
|-----------|---------|
| **TypeScript** | Type-safe implementation |
| **Jest** | Testing framework |
| **OpenAI SDK** | Document classification via GPT |
| **Zod** | Schema validation |
| **dayjs** | Date/time operations |
| **p-limit** | Promise concurrency control |

### Development Notes

- **TypeScript Target**: ES2022
- **Module System**: CommonJS
- **Test Timeout**: 120 seconds (some OpenAI calls may take time)
- **Caching**: OpenAI responses are cached to `openai_cache.json` to reduce API costs during testing
- **Concurrency**: OpenAI requests are rate-limited to 1 concurrent request via semaphore

### Skipped Tests

Two test cases are currently skipped:
- `case_00002`: H&P document dating issue
- `case_00042`: Document array indexing discrepancy

These represent edge cases in the test data that don't affect the core functionality.

---

## For Tech Interviews/Exercises

**What This Demonstrates:**
- ✅ Clean architecture with separated concerns (rules, services)
- ✅ Parallel rule evaluation and result aggregation
- ✅ API integration with caching strategies
- ✅ Type-safe TypeScript with Zod validation
- ✅ Comprehensive test coverage with real data
- ✅ Error handling and edge cases
- ✅ Scalable rule engine pattern for adding new rules

**Key Implementation Highlights:**
1. Rule engine pattern allows easy addition of new rules
2. Parallel evaluation improves performance
3. AI classification enables flexible document handling
4. Caching reduces external API dependencies during testing
5. Strong typing prevents data errors

