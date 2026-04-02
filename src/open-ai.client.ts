import { OpenAI } from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod.js';
import pLimit from 'p-limit';
import { z } from 'zod';
import { DiskMap } from './test_util/disk-map';
import { Document } from './types';

const DocumentTypeSchema = z.object({
  type: z.enum([
    'H&P',
    'SIGNED_SURGICAL_CONSENT',
    'UNSIGNED_SURGICAL_CONSENT',
    'LAB',
    'CLINIC_NOTE',
    'ANESTHESIA_EVAL',
    'PERIOPERATIVE_ANTICOAGULATION_MANAGEMENT_PLAN',
    'NO_PLAN_ANTICOAGULATION_MENTIONED',
    'UNKNOWN',
  ]),
  doc_id: z.string(),
});

export type DocumentType = z.infer<typeof DocumentTypeSchema>;

export class NeedToRetryError extends Error {}

export class OpenAiClient {
  private readonly diskCache: Promise<DiskMap<string, DocumentType[]> | undefined> = Promise.resolve(undefined);
  private readonly cache: WeakMap<Object, Promise<Object>> = new WeakMap();
  private readonly client: OpenAI;
  private readonly semaphore = pLimit(1);

  constructor(testCacheOnDisk = false) {
    if (testCacheOnDisk) {
      this.diskCache = DiskMap.create('./openai_cache.json');
    }

    this.client = new OpenAI({
      apiKey: process.env.OPEN_AI_KEY,
    });
  }

  async determineDocumentTypes(documents: Document[]): Promise<DocumentType[]> {
    if (this.cache.has(documents)) {
      return (await this.cache.get(documents)!) as Promise<DocumentType[]>;
    }

    const aiPromise = this._determineDocumentTypes(documents);

    this.cache.set(documents, aiPromise);
    return await aiPromise;
  }

  private async _determineDocumentTypes(documents: Document[]): Promise<DocumentType[]> {
    const maybeCache = await this.diskCache;
    try {
      if (maybeCache?.has(JSON.stringify(documents))) {
        return maybeCache.get(JSON.stringify(documents))!;
      }

      const response = await this.clientChatCompletionsCreate({
        model: 'gpt-5.4-nano',
        messages: [
          {
            role: 'system',
            content: `You are a medical record classifier. Categorize the input JSON array into one of these types: 
                  [H&P, SIGNED_SURGICAL_CONSENT, UNSIGNED_SURGICAL_CONSENT, LAB, CLINIC_NOTE, ANESTHESIA_EVAL, PERIOPERATIVE_ANTICOAGULATION_MANAGEMENT_PLAN, NO_PLAN_ANTICOAGULATION_MENTIONED]. 
                  For each record, return ONLY the category name and doc_id in a JSON object: [{"type": "CATEGORY", "doc_id": "DOC_ID"}]
                  Additional details about the categories:
                  - H&P: History and Physical document that includes a comprehensive overview of the patient's medical history, current condition, and physical examination findings. Must have a valid date to be considered an H&P.
                  - PERIOPERATIVE_ANTICOAGULATION_MANAGEMENT_PLAN: A document that outlines the management plan for a patient's anticoagulation therapy in the perioperative period. This may include instructions for holding or continuing anticoagulant medications, bridging strategies, and timing of resumption post-surgery. If a follow up is mentioned, but no clear plan is provided, categorize as NO_PLAN_ANTICOAGULATION_MENTIONED.
                  - NO_PLAN_ANTICOAGULATION_MENTIONED: A document that mentions anticoagulation but does not provide a specific management plan for the perioperative period.
                  - SIGNED_SURGICAL_CONSENT: A surgical consent form that has been clearly signed by the patient, indicating their informed consent for the procedure.
                  - UNSIGNED_SURGICAL_CONSENT: A surgical consent form that is present but does not have a clear signature from the patient, indicating that informed consent may not be properly documented.
                  `,
          },
          {
            role: 'user',
            content: JSON.stringify(documents),
          },
        ],
        response_format: zodResponseFormat(z.object({ records: z.array(DocumentTypeSchema) }), 'document_classification'),
      });

      const documentTypes = JSON.parse(response.choices[0].message.content as any).records as DocumentType[];

      if (!documentTypes) {
        throw new NeedToRetryError('OpenAI response did not contain valid JSON');
      }

      maybeCache?.set(JSON.stringify(documents), documentTypes);
      return documentTypes;
    } catch (error) {
      throw new Error(`Failed to determine document types: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private async clientChatCompletionsCreate(
    ...args: Parameters<OpenAI['chat']['completions']['create']>
  ): Promise<OpenAI.Chat.Completions.ChatCompletion> {
    return this.semaphore(async () => {
      return (await this.client.chat.completions.create(...args)) as OpenAI.Chat.Completions.ChatCompletion;
    });
  }
}
