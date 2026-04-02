# Preoperative Scheduling Triage Engine

A TypeScript rule engine that automates surgical readiness assessment by validating patient documentation, medical testing, and safety thresholds using AI-powered document classification.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure OpenAI API** (create `.env`):
   ```
   OPEN_AI_KEY=your-api-key
   OPENAI_RESULT_CACHE=true
   ```

3. **Run tests**
   ```bash
   npm test
   ```

## What It Does

Evaluates patient submissions for surgical scheduling by:
- Validating required medical documentation (H&P, surgical consent)
- Ensuring preoperative testing (CBC, CMP) is current
- Verifying anticoagulation management plans
- Checking safety thresholds (blood pressure, temperature)

Returns: **READY** | **NEEDS_FOLLOW_UP** | **NOT_CLEARED**

## Project Structure

- `src/` - TypeScript implementation
  - `preop-scheduling-triage.ts` - Main rule engine
  - `*.rule.ts` - Individual validation rules
  - `*.service.ts` - Business logic services
  - `*.spec.ts` - Test suite
- `data/` - 50 patient test cases
- `tsconfig.json` - TypeScript configuration
- `package.json` - Dependencies and scripts

## Requirements

- Node.js 24.14.0
- OpenAI API key

## For More Details

See [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) for comprehensive architecture documentation.
