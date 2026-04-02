import { AntiCoagulantService } from './anti-coagulant.service';
import { OpenAiClient } from './open-ai.client';
import { PreopSchedulingTriage } from './preop-scheduling-triage';

const caseExample = {
  case_id: 'case_00014',
  submission: {
    patient: {
      id: '28196ec2-05a0-5ee9-a3eb-fbf524a2972c',
      mrn: 'MRN-3000014',
      name: { given: 'Elena', family: 'Simmons' },
      dob: '1950-01-01',
      sex: 'F',
    },
    procedure: {
      case_id: 'case_00014',
      procedure_type: 'Elective total hip arthroplasty',
      procedure_risk: null,
      procedure_date: '2026-03-15',
      is_elective: true,
      location: 'Cadence Surgical Center - Main OR',
    },
    vitals: [
      { type: 'blood_pressure', systolic: 123, diastolic: 76, date: '2026-03-03T09:05:00Z', source: 'Primary care visit' },
      { type: 'blood_pressure', systolic: 128, diastolic: 80, date: '2026-03-10T10:12:00Z', source: 'Cardiology clinic' },
      { type: 'temperature', value_f: 99.2, date: '2026-03-10T10:15:00Z', source: 'Primary care visit' },
    ],
    labs: [
      {
        id: 'f5f2bcce-84de-505f-8000-f3b949a46889',
        code: 'CBC',
        display: 'Complete Blood Count (CBC)',
        effective_at: '2026-03-07T10:10:00Z',
        status: 'final',
        source: 'External LabCorp',
      },
      {
        id: '37cd81e0-8beb-5367-bb03-a47017e568c5',
        code: 'CBC',
        display: 'Complete Blood Count',
        effective_at: '2026-02-17T10:25:00Z',
        status: 'final',
        source: 'External LabCorp',
      },
      {
        id: '488a4043-24ef-5d37-9dcc-786e46e5590b',
        code: 'HBA1C',
        display: 'Hemoglobin A1c',
        effective_at: '2026-02-23T07:40:00Z',
        status: 'final',
        source: 'Internal Hospital Lab',
      },
    ],
    medications: [{ name: 'lisinopril', active: true }],
    conditions: [],
    documents: [
      {
        doc_id: 'ffc2467a-deac-595e-bf6e-8a615016b9f4',
        type: 'Consult H&P (scanned)',
        date: '2026-03-05',
        author: 'Nicole Shah, FNP-C',
        text: 'Pre-op H and P documented with interval history and exam. Procedure date target: 2026-03-15.',
      },
      {
        doc_id: '6fed8663-8ff1-5d5a-a2bf-fda87b3ee5db',
        type: 'Preop H+P (H&P)',
        date: '2026-02-11',
        author: 'Brian Rivera, PMHNP-BC',
        text: 'Prior pre-op H&P retained for longitudinal chart context.',
      },
      {
        doc_id: '6f829b7f-09e4-5df4-897f-b17f13310315',
        type: 'Surgery Consent (scanned)',
        date: '2026-03-09',
        author: 'Michael Z. Brown, DO',
        text: 'Consent obtained and signed; documentation completed.',
      },
      {
        doc_id: '0778e173-59f7-582d-b41e-f4846de5fe20',
        type: 'Clinic Follow-up Note',
        date: '2026-03-11',
        author: 'Brittany Moore, DNP, AGPCNP-BC',
        text: 'Routine clinic follow-up note with no additional surgical clearance decisions.',
      },
    ],
    metadata: { submission_received_at: '2026-03-15T14:22:10Z', source_system: 'Cadence Intake API v2' },
  },
  expected_output: {
    decision: 'NEEDS_FOLLOW_UP',
    issues: [
      {
        category: 'MISSING_REQUIRED_DATA',
        description: 'Missing procedure risk',
        evidence: { source: 'procedure.procedure_risk', details: 'procedure.procedure_risk is null' },
      },
    ],
    explanation: 'MISSING_REQUIRED_DATA: Missing procedure risk',
  },
};

import 'dotenv/config';

async function main() {
  const engine = new PreopSchedulingTriage(new OpenAiClient(), new AntiCoagulantService());
  const result = await engine.evaluate(caseExample.submission);
  console.log('Evaluation result:', JSON.stringify(result, null, 2));
}

main();
