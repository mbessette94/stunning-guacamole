/**
 * This class represents a service or db call to get a formal and standardized
 * library of known anticoagulants, their typical dosing, and their typical hold times prior to procedures.
 * AI is not appropriate for this task as we need a consistent and auditable source of truth for anticoagulant management,
 * and the data is well-structured and does not require interpretation.
 */
export class AntiCoagulantService {
  private database = [
    'apixaban',
    'eliquis',
    'rivaroxaban',
    'xarelto',
    'dabigatran',
    'pradaxa',
    'edoxaban',
    'savaysa',
    'lixiana',
    'warfarin',
    'coumadin',
    'jantoven',
    'betrixaban',
    'bevyxxa',
    'phenindione',
    'dindevan',
    'enoxaparin',
    'lovenox',
    'heparin',
    'dalteparin',
    'fragmin',
    'fondaparinux',
    'arixtra',
    'tinzaparin',
    'innohep',
    'argatroban',
    'bivalirudin',
    'angiomax',
    'desirudin',
    'iprivask',
    'aspirin',
    'ecotrin',
    'bayer',
    'clopidogrel',
    'plavix',
    'ticagrelor',
    'brilinta',
    'prasugrel',
    'effient',
    'dipyridamole',
    'persantine',
    'cilostazol',
    'pletal',
  ];

  async isAnticoagulantActive(medicationNames: string[]): Promise<number[]> {
    // In a real implementation, this would query a database or external service to determine if the medication is an active anticoagulant.
    // For this example, we will simply return the indexes of medications that match our hardcoded list.
    const knownNames = new Set(this.database.map((name) => name.toLowerCase()));
    return medicationNames
      .map((medicationName, index) => (knownNames.has(medicationName.toLowerCase()) ? index : -1))
      .filter((index) => index !== -1);
  }
}
