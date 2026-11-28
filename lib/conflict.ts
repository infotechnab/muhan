import { Platform } from 'react-native';

import { BASE_API_URL } from '@/constants/ApiConfig';
import { ReporterError } from '@/lib/reporter';
import type { Reporter } from '@/lib/reporter';
import { Photo } from '@/lib/sighting';

// Conflict reports: damage caused by wild animals to people, livestock,
// crops or property. They go to the dashboard in two calls, the same way the
// conflict app sends them:
//   1. POST /api/v1/conflict/upload/images saves the photos and documents
//      and answers with their paths;
//   2. POST /api/v1/conflict/insert saves the report with those paths.
// Values in the option lists are what the dashboard stores and its staff
// filter by, so they stay in English and keep the conflict app's spelling.

type Option = { readonly value: string; readonly key: string };

const options = <T extends readonly Option[]>(list: T) => list;

export const CONFLICT_ANIMALS = options([
  { value: 'Elephant', key: 'elephant' },
  { value: 'Tiger', key: 'tiger' },
  { value: 'Leopard', key: 'leopard' },
  { value: 'Rhinocerous', key: 'rhino' },
  { value: 'Wild Boar', key: 'wildBoar' },
  { value: 'Monkey', key: 'monkey' },
  { value: 'Bear', key: 'bear' },
  { value: 'Snow Leopard', key: 'snowLeopard' },
  { value: 'Clouded Leopard', key: 'cloudedLeopard' },
  { value: 'Wolf', key: 'wolf' },
  { value: 'Wild Dog', key: 'wildDog' },
  { value: 'Wild Buffalo', key: 'wildBuffalo' },
  { value: 'Mugger Crocodile', key: 'crocodile' },
  { value: 'Python', key: 'python' },
  { value: 'Gaur', key: 'gaur' },
  { value: 'Blue Bull', key: 'blueBull' },
  { value: 'Others', key: 'other' },
]);
/** How many animals show before "More". */
export const COMMON_CONFLICT_ANIMALS = 6;

/** Counts are shown as they are, without translation. */
export const ANIMAL_COUNTS = ['1', '2', '3', '3-5', '5-10', '10-20', '20+'];
export const GROUP_COUNTS = ['0', ...ANIMAL_COUNTS];
export const LIVESTOCK_COUNTS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '10+',
];
export const CROP_AREAS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '10-20',
  '20-30',
  '30-50',
  '50-100',
];
export const DESTROYED_PERCENT = ['0-25%', '25-50%', '50-75%', '75-100%'];

export const IDENTIFICATION = options([
  { value: 'Witnessed the animal in person', key: 'seen' },
  { value: 'Recognized through animal feces, footprints', key: 'signs' },
  { value: 'Recognized by its voice', key: 'voice' },
  { value: 'Based on assumption', key: 'guess' },
]);
export const DIRECTIONS = options([
  { value: 'North', key: 'n' },
  { value: 'North East', key: 'ne' },
  { value: 'East', key: 'e' },
  { value: 'South East', key: 'se' },
  { value: 'South', key: 's' },
  { value: 'South West', key: 'sw' },
  { value: 'West', key: 'w' },
  { value: 'North West', key: 'nw' },
]);
export const AREAS = options([
  { value: 'National Park / Conservation Area', key: 'park' },
  { value: 'Community Forest', key: 'communityForest' },
  { value: 'National Forest Area', key: 'nationalForest' },
  { value: 'Settlement Area', key: 'settlement' },
]);
export const RESPONSES = options([
  { value: 'No actions taken', key: 'none' },
  { value: 'Chased by villagers', key: 'chased' },
  { value: 'Killed by villagers', key: 'killed' },
  { value: 'Rescued by park or forest', key: 'rescued' },
]);
export const FORM_LOCATIONS = options([
  { value: 'Incident Spot', key: 'incidentSpot' },
  { value: "Victim's house", key: 'victimHouse' },
]);
export const GENDERS = options([
  { value: 'Male', key: 'male' },
  { value: 'Female', key: 'female' },
  { value: 'Others', key: 'other' },
]);
export const ETHNICITIES = options([
  { value: 'Brahmin/Chhetri/Thakuri', key: 'brahminChhetri' },
  { value: 'Hilly Ethnic Group', key: 'hill' },
  { value: 'Himalayan Ethnic Group', key: 'himalayan' },
  { value: 'Terai Ethnic Group', key: 'terai' },
  { value: 'Dalit', key: 'dalit' },
  { value: 'Madhesi', key: 'madhesi' },
  { value: 'Others', key: 'other' },
]);
export const OCCUPATIONS = options([
  { value: 'Subsistence Agriculture', key: 'subsistenceFarming' },
  { value: 'Commercial Agriculture', key: 'commercialFarming' },
  { value: 'Service', key: 'service' },
  { value: 'Teacher', key: 'teacher' },
  { value: 'Student', key: 'student' },
  { value: 'Others', key: 'other' },
]);
export const EDUCATION = options([
  { value: 'Illiterate', key: 'none' },
  { value: 'Literate', key: 'literate' },
  { value: 'Primary Level', key: 'primary' },
  { value: 'Lower Secondary Level', key: 'lowerSecondary' },
  { value: 'Secondary Level', key: 'secondary' },
  { value: 'Higher Secondary Level', key: 'higherSecondary' },
  { value: "Bacherlor's Degree", key: 'bachelor' },
  { value: "Master's Degree", key: 'master' },
  { value: 'PHD', key: 'phd' },
]);
export const INJURIES = options([
  { value: 'Normal Injury', key: 'minor' },
  { value: 'Serious Injury', key: 'serious' },
  { value: 'Dead', key: 'dead' },
]);
export const HEALTH = options([
  { value: 'Fully Recovered', key: 'recovered' },
  { value: 'Ongoing Treatment', key: 'treatment' },
  { value: 'Physical Disability ', key: 'disability' },
]);
export const LIVESTOCK = options([
  { value: 'Cow/Ox', key: 'cow' },
  { value: 'Buffalo', key: 'buffalo' },
  { value: 'Goat', key: 'goat' },
  { value: 'Hen/Duck', key: 'poultry' },
  { value: 'Pig', key: 'pig' },
  { value: 'Himalayan Goat', key: 'himalayanGoat' },
  { value: 'Sheep', key: 'sheep' },
  { value: 'Yak', key: 'yak' },
  { value: 'Horse', key: 'horse' },
  { value: 'Others', key: 'other' },
]);
export const ATTACK_PLACES = options([
  { value: 'Shed', key: 'shed' },
  { value: 'While Grazing', key: 'grazing' },
  { value: 'Pasture Sheds', key: 'pastureShed' },
]);
export const CARCASS_STATES = options([
  { value: 'Nothing', key: 'nothing' },
  { value: 'Sold', key: 'sold' },
  { value: 'Buried', key: 'buried' },
  { value: 'Consumed by the owner', key: 'eaten' },
]);
export const KEEPING = options([
  { value: 'Open Shed', key: 'openShed' },
  { value: 'Predator Proof Pens', key: 'predatorProof' },
  { value: 'Tied in Open Space', key: 'tiedOutside' },
]);
export const CROPS = options([
  { value: 'Rice', key: 'rice' },
  { value: 'Corn', key: 'corn' },
  { value: 'Wheat', key: 'wheat' },
  { value: 'Foxtail Millet', key: 'millet' },
  { value: 'Barley', key: 'barley' },
  { value: 'Buckwheat', key: 'buckwheat' },
  { value: 'Potato', key: 'potato' },
  { value: 'Fruits', key: 'fruits' },
  { value: 'Vegetables', key: 'vegetables' },
  { value: 'Others', key: 'other' },
]);
export const CROP_LOSS_TYPES = options([
  { value: 'Crops in the farm', key: 'field' },
  { value: 'Stored Crop', key: 'stored' },
]);
export const AREA_UNITS = options([
  { value: 'Kattha', key: 'kattha' },
  { value: 'Dhur', key: 'dhur' },
  { value: 'Biggha', key: 'bigha' },
  { value: 'Ropani', key: 'ropani' },
]);
export const LAND_OWNERSHIP = options([
  { value: 'Land Ownership Certificate', key: 'owned' },
  { value: 'Land on Lease', key: 'lease' },
  { value: 'Mohiyani Land', key: 'tenant' },
]);
export const PROPERTY_TYPES = options([
  { value: 'house', key: 'house' },
  { value: 'shed', key: 'shed' },
  { value: 'others', key: 'other' },
]);
export const CONSTRUCTION = options([
  { value: 'solidly_built', key: 'concrete' },
  { value: 'fragile', key: 'woodMud' },
]);
export const INFORMED_FIRST = options([
  { value: 'Division Forest/National Park ', key: 'parkOrForest' },
  { value: 'User Committee', key: 'userCommittee' },
  { value: 'Police', key: 'police' },
  { value: 'National Trust for Nature Conservation', key: 'ntnc' },
  { value: "Didn't inform anyone", key: 'nobody' },
]);
export const RELIEF = options([
  { value: 'Applied for relief ', key: 'applied' },
  { value: 'Paperwork on progress', key: 'paperwork' },
  { value: 'Relief has been granted', key: 'granted' },
  { value: 'Applied for relief but not granted', key: 'refused' },
  { value: 'Relief process has been halted', key: 'halted' },
]);
export const PROTECTED_AREA_TYPES = options([
  { value: 'PARK Area', key: 'park' },
  { value: 'Forest Area', key: 'forest' },
]);

export const DAMAGE_TYPES = [
  'human',
  'livestock',
  'crops',
  'property',
  'other',
] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

/** Documents the dashboard asks for, per kind of damage. */
export const DOCUMENT_SLOTS = {
  human: [
    'victim_photograph',
    'place_of_incident',
    'hospital_bill',
    'police_report',
    'death_certificate',
    'postmortem_repost',
    'relation_certificate',
  ],
  livestock: [
    'victim_photograph',
    'place_of_incident',
    'technical_evaluation',
    'insurance_policy_no',
  ],
  crops: [
    'victim_photograph',
    'place_of_incident',
    'technical_evaluation',
    'ownership_certificate',
    'insurance_policy_no',
  ],
  property: [
    'victim_photograph',
    'place_of_incident',
    'technical_evaluation',
    'ownership_certificate',
  ],
} as const;
export type DocumentKind = keyof typeof DOCUMENT_SLOTS;
export type DocumentSlot = (typeof DOCUMENT_SLOTS)[DocumentKind][number];

/** Documents that only matter when the person died. */
const DEATH_DOCUMENTS: readonly DocumentSlot[] = [
  'death_certificate',
  'postmortem_repost',
  'relation_certificate',
];

/** The documents asked for on a step, given the answers so far. */
export function documentSlotsFor(
  kind: DocumentKind,
  draft: ConflictDraft,
): readonly DocumentSlot[] {
  const slots = DOCUMENT_SLOTS[kind] as readonly DocumentSlot[];
  if (kind === 'human' && draft.human.injury !== 'Dead')
    return slots.filter((slot) => !DEATH_DOCUMENTS.includes(slot));
  return slots;
}

/** How many documents will be sent with the report. */
export function documentCount(
  draft: ConflictDraft,
  files: ConflictFiles,
): number {
  return documentItems(draft, files).length;
}

/** The upload field the dashboard reads for each kind of document. */
const DOCUMENT_FIELDS: Record<DocumentKind, string> = {
  human: 'humanDocuments',
  livestock: 'liveStockDocuments',
  crops: 'cropDocuments',
  property: 'propertyDocuments',
};

export const MAX_CONFLICT_PHOTOS = 5;
/** The dashboard takes files up to 10 MB; a server's own limit may be lower. */
export const MAX_PDF_BYTES = 5 * 1024 * 1024;
/** Each upload call stays under PHP's default post_max_size (8 MB). */
const MAX_BATCH_BYTES = 6 * 1024 * 1024;

export interface Attachment {
  uri: string;
  name: string;
  type: 'image/jpeg' | 'application/pdf';
  /** Bytes, when known. */
  size: number | null;
  /** For a photo: its size, for the preview. */
  width?: number;
  height?: number;
}

export interface PersonFields {
  firstName: string;
  lastName: string;
  gender: string | null;
}

export interface AddressFields {
  provinceId: number | null;
  districtId: number | null;
  municipalityId: number | null;
  ward: string;
  tole: string;
  house: string;
}

export interface ConflictDraft {
  version: 1;
  reporterId: number;
  eventId: string;

  occurredAt: string | null;
  lat: number | null;
  lng: number | null;
  place: AddressFields;

  animal: string | null;
  otherAnimal: string;
  count: string | null;
  males: string | null;
  females: string | null;
  young: string | null;
  identification: string | null;
  cameFromDirection: string | null;
  cameFromArea: string | null;
  wentToDirection: string | null;
  wentToArea: string | null;
  response: string | null;

  damage: DamageType[];
  human: PersonFields & {
    age: string;
    nationality: 'nepali' | 'foreign' | null;
    country: string;
    address: AddressFields;
    ethnicity: string | null;
    occupation: string | null;
    education: string | null;
    mainEarner: 'yes' | 'no' | null;
    injury: string | null;
    treatmentPlace: string;
    treatmentCost: string;
    treatmentSupport: string;
    health: string | null;
  };
  livestock: PersonFields & {
    harmed: Record<string, string>;
    remaining: Record<string, string>;
    value: string;
    attackedAt: string | null;
    carcassFound: 'found' | 'not_found' | null;
    animalNearCarcass: 'yes' | 'no' | null;
    carcassState: string | null;
    keeping: string | null;
  };
  crops: PersonFields & {
    crops: string[];
    lossType: string | null;
    area: string | null;
    areaUnit: string | null;
    destroyed: string | null;
    value: string;
    ownership: string | null;
  };
  property: PersonFields & {
    type: string | null;
    otherType: string;
    construction: string | null;
    value: string;
  };
  other: PersonFields & {
    description: string;
    age: string;
    address: AddressFields;
    value: string;
  };

  formLocation: string | null;
  protectedAreaType: string | null;
  protectedAreaId: number | null;
  protectedSubAreaId: number | null;
  communityForest: string;
  informedFirst: string | null;
  relief: string | null;
  prevention: string;
  notes: string;
  informer: { firstName: string; lastName: string; phone: string };
}

/** Photos and documents: kept apart from the draft, which is saved as text. */
export interface ConflictFiles {
  photos: Photo[];
  documents: Partial<
    Record<DocumentKind, Partial<Record<DocumentSlot, Attachment>>>
  >;
}

export const emptyAddress = (): AddressFields => ({
  provinceId: null,
  districtId: null,
  municipalityId: null,
  ward: '',
  tole: '',
  house: '',
});
const emptyPerson = (): PersonFields => ({
  firstName: '',
  lastName: '',
  gender: null,
});

/**
 * A report number staff can read out: the reporter's id and the time,
 * e.g. 0012-261128-1530. The conflict app numbers its reports 0012-0003.
 */
export function newEventId(reporterId: number, now = new Date()): string {
  const pad = (n: number, size = 2) => String(n).padStart(size, '0');
  return (
    `${pad(reporterId, 4)}-` +
    `${pad(now.getFullYear() % 100)}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  );
}

export function emptyDraft(reporter: Reporter): ConflictDraft {
  return {
    version: 1,
    reporterId: reporter.id,
    eventId: newEventId(reporter.id),
    occurredAt: null,
    lat: null,
    lng: null,
    place: emptyAddress(),
    animal: null,
    otherAnimal: '',
    count: null,
    males: null,
    females: null,
    young: null,
    identification: null,
    cameFromDirection: null,
    cameFromArea: null,
    wentToDirection: null,
    wentToArea: null,
    response: null,
    damage: [],
    human: {
      ...emptyPerson(),
      age: '',
      nationality: 'nepali',
      country: '',
      address: emptyAddress(),
      ethnicity: null,
      occupation: null,
      education: null,
      mainEarner: null,
      injury: null,
      treatmentPlace: '',
      treatmentCost: '',
      treatmentSupport: '',
      health: null,
    },
    livestock: {
      ...emptyPerson(),
      harmed: {},
      remaining: {},
      value: '',
      attackedAt: null,
      carcassFound: null,
      animalNearCarcass: null,
      carcassState: null,
      keeping: null,
    },
    crops: {
      ...emptyPerson(),
      crops: [],
      lossType: null,
      area: null,
      areaUnit: null,
      destroyed: null,
      value: '',
      ownership: null,
    },
    property: {
      ...emptyPerson(),
      type: null,
      otherType: '',
      construction: null,
      value: '',
    },
    other: {
      ...emptyPerson(),
      description: '',
      age: '',
      address: emptyAddress(),
      value: '',
    },
    formLocation: null,
    protectedAreaType: null,
    protectedAreaId: null,
    protectedSubAreaId: null,
    communityForest: '',
    informedFirst: null,
    relief: null,
    prevention: '',
    notes: '',
    informer: {
      firstName: reporter.firstName,
      lastName: reporter.lastName,
      phone: reporter.phone,
    },
  };
}

// ---------------------------------------------------------------- checks

export type StepId =
  | 'when'
  | 'animal'
  | 'damage'
  | DamageType
  | 'more'
  | 'review';

/** The steps of the form, with one details step per kind of damage. */
export function stepsFor(draft: ConflictDraft): StepId[] {
  return [
    'when',
    'animal',
    'damage',
    ...DAMAGE_TYPES.filter((d) => draft.damage.includes(d)),
    'more',
    'review',
  ];
}

/** What is wrong with a field: shown under it. */
export type Problem =
  | 'choose'
  | 'fill'
  | 'number'
  | 'age'
  | 'phone'
  | 'ward'
  | 'location'
  | 'future';

export type Problems = Record<string, Problem>;

const filled = (value: string | null | undefined) =>
  !!value && value.trim().length > 0;
const amount = (value: string) => /^\d{1,9}(\.\d{1,2})?$/.test(value.trim());
const PHONE = /^9\d{9}$/;

export function checkAddress(
  problems: Problems,
  prefix: string,
  address: AddressFields,
) {
  if (address.provinceId === null) problems[`${prefix}.provinceId`] = 'choose';
  if (address.districtId === null) problems[`${prefix}.districtId`] = 'choose';
  if (address.municipalityId === null)
    problems[`${prefix}.municipalityId`] = 'choose';
  const ward = Number(address.ward);
  if (!/^\d{1,2}$/.test(address.ward.trim()) || ward < 1 || ward > 35)
    problems[`${prefix}.ward`] = 'ward';
}

function checkPerson(
  problems: Problems,
  prefix: string,
  person: PersonFields,
  gender = true,
) {
  if (!filled(person.firstName)) problems[`${prefix}.firstName`] = 'fill';
  if (!filled(person.lastName)) problems[`${prefix}.lastName`] = 'fill';
  if (gender && !person.gender) problems[`${prefix}.gender`] = 'choose';
}

function checkAmount(
  problems: Problems,
  key: string,
  value: string,
  required = true,
) {
  if (!filled(value)) {
    if (required) problems[key] = 'fill';
  } else if (!amount(value)) problems[key] = 'number';
}

function checkAge(problems: Problems, key: string, value: string) {
  const age = Number(value);
  if (!/^\d{1,3}$/.test(value.trim()) || age > 120) problems[key] = 'age';
}

/** The fields that still need an answer on one step. */
export function checkStep(
  step: StepId,
  draft: ConflictDraft,
  now = new Date(),
): Problems {
  const problems: Problems = {};
  switch (step) {
    case 'when':
      if (!draft.occurredAt) problems.occurredAt = 'choose';
      // A few minutes ahead is a phone with its clock slightly off.
      else if (
        new Date(draft.occurredAt).getTime() >
        now.getTime() + 10 * 60 * 1000
      )
        problems.occurredAt = 'future';
      if (draft.lat === null || draft.lng === null)
        problems.location = 'location';
      checkAddress(problems, 'place', draft.place);
      break;
    case 'animal':
      if (!draft.animal) problems.animal = 'choose';
      if (!draft.count) problems.count = 'choose';
      if (!draft.identification) problems.identification = 'choose';
      break;
    case 'damage':
      if (draft.damage.length === 0) problems.damage = 'choose';
      break;
    case 'human': {
      const h = draft.human;
      checkPerson(problems, 'human', h);
      checkAge(problems, 'human.age', h.age);
      if (!h.nationality) problems['human.nationality'] = 'choose';
      if (h.nationality === 'foreign' && !filled(h.country))
        problems['human.country'] = 'fill';
      if (h.nationality === 'nepali') {
        checkAddress(problems, 'human.address', h.address);
        if (!h.ethnicity) problems['human.ethnicity'] = 'choose';
      }
      if (!h.injury) problems['human.injury'] = 'choose';
      if (h.injury !== 'Dead') {
        checkAmount(problems, 'human.treatmentCost', h.treatmentCost, false);
        checkAmount(
          problems,
          'human.treatmentSupport',
          h.treatmentSupport,
          false,
        );
      }
      break;
    }
    case 'livestock': {
      const l = draft.livestock;
      checkPerson(problems, 'livestock', l, false);
      if (Object.keys(l.harmed).length === 0)
        problems['livestock.harmed'] = 'choose';
      for (const [animal, count] of Object.entries(l.harmed)) {
        if (!count) problems[`livestock.harmed.${animal}`] = 'choose';
      }
      checkAmount(problems, 'livestock.value', l.value);
      if (!l.attackedAt) problems['livestock.attackedAt'] = 'choose';
      break;
    }
    case 'crops': {
      const c = draft.crops;
      checkPerson(problems, 'crops', c, false);
      if (c.crops.length === 0) problems['crops.crops'] = 'choose';
      if (!c.lossType) problems['crops.lossType'] = 'choose';
      if (!c.area) problems['crops.area'] = 'choose';
      if (!c.areaUnit) problems['crops.areaUnit'] = 'choose';
      if (!c.destroyed) problems['crops.destroyed'] = 'choose';
      checkAmount(problems, 'crops.value', c.value);
      break;
    }
    case 'property': {
      const p = draft.property;
      checkPerson(problems, 'property', p, false);
      if (!p.type) problems['property.type'] = 'choose';
      if (p.type === 'others' && !filled(p.otherType))
        problems['property.otherType'] = 'fill';
      if (!p.construction) problems['property.construction'] = 'choose';
      checkAmount(problems, 'property.value', p.value);
      break;
    }
    case 'other': {
      const o = draft.other;
      if (!filled(o.description)) problems['other.description'] = 'fill';
      checkPerson(problems, 'other', o, false);
      checkAge(problems, 'other.age', o.age);
      checkAddress(problems, 'other.address', o.address);
      checkAmount(problems, 'other.value', o.value);
      break;
    }
    case 'more':
      if (!draft.formLocation) problems.formLocation = 'choose';
      if (!filled(draft.informer.firstName))
        problems['informer.firstName'] = 'fill';
      if (!filled(draft.informer.lastName))
        problems['informer.lastName'] = 'fill';
      if (!PHONE.test(draft.informer.phone.replace(/\D/g, '')))
        problems['informer.phone'] = 'phone';
      break;
    case 'review':
      break;
  }
  return problems;
}

/** The first step that still has problems, or null when all are done. */
export function firstIncompleteStep(draft: ConflictDraft): StepId | null {
  for (const step of stepsFor(draft)) {
    if (Object.keys(checkStep(step, draft)).length > 0) return step;
  }
  return null;
}

// ------------------------------------------------------------- sending

/** What the dashboard stores for a list of livestock and how many. */
export function livestockText(counts: Record<string, string>): string {
  return LIVESTOCK.filter((a) => counts[a.value])
    .map((a) => `${a.value}-${counts[a.value]}`)
    .join(', ');
}

const text = (value: string, max = 255) => value.trim().slice(0, max);
const id = (value: number | null) => (value === null ? '' : String(value));
const choice = (value: string | null) => value ?? '';

function addressFields(address: AddressFields) {
  return {
    province: id(address.provinceId),
    district: id(address.districtId),
    vdc: id(address.municipalityId),
    ward: text(address.ward, 10),
    tole: text(address.tole, 100),
    house: text(address.house, 50),
  };
}

/** The report in the shape that /conflict/insert reads. */
export function reportPayload(
  draft: ConflictDraft,
  imageResponse: Record<string, unknown>,
  filledAt = new Date(),
) {
  const place = addressFields(draft.place);
  const has = (type: DamageType) => draft.damage.includes(type);
  const animal =
    draft.animal === 'Others'
      ? text(draft.otherAnimal, 100) || 'Others'
      : choice(draft.animal);

  const payload: Record<string, unknown> = {
    events: {
      event_id: draft.eventId,
      occured_date: draft.occurredAt,
      form_filled_date: filledAt.toISOString(),
      form_location: choice(draft.formLocation),
      lat: draft.lat?.toFixed(6) ?? '',
      long: draft.lng?.toFixed(6) ?? '',
      event_province: place.province,
      event_district: place.district,
      event_vdc: place.vdc,
      event_ward: place.ward,
      event_tole: place.tole,
      event_house: place.house,
      reserve_area_type: choice(draft.protectedAreaType),
      reserve_sub_area_1: id(draft.protectedAreaId),
      reserve_sub_area_2: id(draft.protectedSubAreaId),
      community_forest: text(draft.communityForest),
      informer_first_name: text(draft.informer.firstName, 100),
      informer_last_name: text(draft.informer.lastName, 100),
      informer_number: draft.informer.phone.replace(/\D/g, '').slice(-10),
    },
    wildlife: {
      damage_causing_animal: animal,
      total_count: choice(draft.count),
      male_count: choice(draft.males),
      female_count: choice(draft.females),
      child_count: choice(draft.young),
      recognize_method: choice(draft.identification),
      comming_dir: choice(draft.cameFromDirection),
      comming_place: choice(draft.cameFromArea),
      going_dir: choice(draft.wentToDirection),
      going_place: choice(draft.wentToArea),
      damage_causing_animal_response: choice(draft.response),
    },
    humanLoss: has('human'),
    animalLoss: has('livestock'),
    cropLoss: has('crops'),
    propertyLoss: has('property'),
    otherLoss: has('other'),
    additional: {
      additional_reported_to: choice(draft.informedFirst),
      additional_avoid: text(draft.prevention),
      additional_not_in_form: text(draft.notes),
      additional_relief_process: choice(draft.relief),
    },
    imageResponse,
  };

  if (has('human')) {
    const h = draft.human;
    const address =
      h.nationality === 'nepali'
        ? addressFields(h.address)
        : addressFields(emptyAddress());
    const dead = h.injury === 'Dead';
    payload.human = {
      victim_first_name: text(h.firstName, 100),
      victim_last_name: text(h.lastName, 100),
      victim_nationality:
        h.nationality === 'foreign' ? text(h.country, 100) : '',
      victim_nationality_type: choice(h.nationality),
      victim_address_province: address.province,
      victim_address_district: address.district,
      victim_address_vdc: address.vdc,
      victim_address_ward: address.ward,
      victim_address_tole: address.tole,
      victim_address_house_no: address.house,
      victim_age: h.age.trim(),
      victim_gender: choice(h.gender),
      victim_ethnicity: choice(h.ethnicity),
      victim_occupation: choice(h.occupation),
      victim_qualification: choice(h.education),
      main_earner: choice(h.mainEarner),
      injury_serverness: choice(h.injury),
      treatment_place: dead ? '' : text(h.treatmentPlace),
      treatment_expenses: dead ? '' : h.treatmentCost.trim(),
      treatment_support: dead ? '' : h.treatmentSupport.trim(),
      current_health: dead ? '' : choice(h.health),
    };
  }
  if (has('livestock')) {
    const l = draft.livestock;
    const found = l.carcassFound === 'found';
    payload.animal = {
      livestock_owner_first_name: text(l.firstName, 100),
      livestock_owner_last_name: text(l.lastName, 100),
      livestock_owner_gender: choice(l.gender),
      harmed_animals: livestockText(l.harmed),
      harmed_estimated_price: l.value.trim(),
      attacked_time: choice(l.attackedAt),
      carcass_found: choice(l.carcassFound),
      harming_animal_found: found ? choice(l.animalNearCarcass) : '',
      carcass_state: found ? choice(l.carcassState) : '',
      domestic_animal_keeping_state: choice(l.keeping),
      remaining_animals: livestockText(l.remaining),
    };
  }
  if (has('crops')) {
    const c = draft.crops;
    payload.crops = {
      harmed_crops_owner_first_name: text(c.firstName, 100),
      harmed_crops_owner_last_name: text(c.lastName, 100),
      harmed_crops_owner_gender: choice(c.gender),
      harmed_crops: CROPS.filter((crop) => c.crops.includes(crop.value))
        .map((crop) => crop.value)
        .join(', '),
      harmed_crops_loss_type: choice(c.lossType),
      harmed_crops_area_quantity: choice(c.area),
      harmed_crops_area_unit: choice(c.areaUnit),
      harmed_crops_estimated_percentage: choice(c.destroyed),
      harmed_crops_estimated_price: c.value.trim(),
      harmed_crops_land_ownership: choice(c.ownership),
    };
  }
  if (has('property')) {
    const p = draft.property;
    const other = p.type === 'others' ? text(p.otherType, 100) : '';
    payload.property = {
      property_loss_owner_first_name: text(p.firstName, 100),
      property_loss_owner_last_name: text(p.lastName, 100),
      property_loss_owner_gender: choice(p.gender),
      // The dashboard keeps only the type, so "Other" is sent as its name.
      property_loss_type: other || choice(p.type),
      property_loss_type_others: other,
      property_loss_construct: choice(p.construction),
      property_loss_estimated_price: p.value.trim(),
    };
  }
  if (has('other')) {
    const o = draft.other;
    const address = addressFields(o.address);
    payload.others = {
      damage_information: text(o.description),
      damage_victim_first_name: text(o.firstName, 100),
      damage_victim_last_name: text(o.lastName, 100),
      damage_victim_age: o.age.trim(),
      damage_victim_gender: choice(o.gender),
      damage_victim_province: address.province,
      damage_victim_district: address.district,
      damage_victim_vdc: address.vdc,
      damage_victim_ward: address.ward,
      damage_victim_tole: address.tole,
      damage_victim_house: address.house,
      damage_estimated_price: o.value.trim(),
    };
  }
  return payload;
}

interface UploadItem {
  field: string;
  file: Attachment;
}

/** The files to upload, in the fields the dashboard reads. */
function uploadItems(draft: ConflictDraft, files: ConflictFiles): UploadItem[] {
  const items: UploadItem[] = files.photos
    .slice(0, MAX_CONFLICT_PHOTOS)
    .map((photo, index) => ({
      field: `conflict_images[${index}]`,
      file: {
        uri: photo.uri,
        name: `photo_${index + 1}.jpg`,
        type: 'image/jpeg',
        size: null,
      },
    }));
  return [...items, ...documentItems(draft, files)];
}

/** Documents for the kinds of damage chosen, leaving out ones not asked for. */
function documentItems(
  draft: ConflictDraft,
  files: ConflictFiles,
): UploadItem[] {
  const items: UploadItem[] = [];
  for (const kind of Object.keys(DOCUMENT_FIELDS) as DocumentKind[]) {
    const damage: DamageType = kind;
    if (!draft.damage.includes(damage)) continue;
    const slots = files.documents[kind] ?? {};
    for (const slot of documentSlotsFor(kind, draft)) {
      const file = slots[slot];
      if (file)
        items.push({ field: `${DOCUMENT_FIELDS[kind]}[${slot}]`, file });
    }
  }
  return items;
}

/** Splits the files into calls small enough for the server to accept. */
function batches(items: UploadItem[]): UploadItem[][] {
  const result: UploadItem[][] = [];
  let current: UploadItem[] = [];
  let bytes = 0;
  for (const item of items) {
    // A photo's size isn't known before reading it; they are about 0.5 MB.
    const size = item.file.size ?? 600 * 1024;
    if (current.length > 0 && bytes + size > MAX_BATCH_BYTES) {
      result.push(current);
      current = [];
      bytes = 0;
    }
    current.push(item);
    bytes += size;
  }
  if (current.length) result.push(current);
  return result;
}

async function appendFile(form: FormData, item: UploadItem) {
  const extension = item.file.type === 'application/pdf' ? 'pdf' : 'jpg';
  const name = `${item.field.replace(/\W+/g, '_').replace(/_+$/, '')}.${extension}`;
  if (Platform.OS === 'web') {
    const blob = await (await fetch(item.file.uri)).blob();
    form.append(item.field, blob, name);
  } else {
    // React Native's FormData takes a file as {uri, name, type}.
    form.append(item.field, {
      uri: item.file.uri,
      name,
      type: item.file.type,
    } as unknown as Blob);
  }
}

async function request(path: string, init: RequestInit): Promise<any> {
  let response: Response;
  try {
    response = await fetch(`${BASE_API_URL}/${path}`, init);
  } catch (error) {
    throw new ReporterError('network', String(error));
  }
  let body: any = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON.
  }
  if (response.ok) return body;

  const message = typeof body?.message === 'string' ? body.message : '';
  if (response.status === 401) throw new ReporterError('unauthorized', message);
  if (response.status === 403) throw new ReporterError('suspended', message);
  if (response.status === 413) throw new ReporterError('too_large', message);
  if (response.status === 422) throw new ReporterError('invalid', message);
  if (response.status === 429) throw new ReporterError('too_many', message);
  throw new ReporterError('unknown', message);
}

/** Saves the files, then the report. Answers with the report's number. */
/**
 * What the server answered for each batch already uploaded, so that a retry
 * after a failed send only uploads what is left. Keyed by the batch's
 * fields and files, so a changed file is uploaded again.
 */
export type UploadCache = Map<string, Record<string, unknown>>;

const batchKey = (group: UploadItem[]) =>
  JSON.stringify(group.map((item) => [item.field, item.file.uri]));

/**
 * The same cache after the files were copied somewhere else (to keep a
 * report on the phone): `uris` maps each old address to its new one.
 */
export function moveUploadCache(
  cache: UploadCache,
  uris: ReadonlyMap<string, string>,
): UploadCache {
  const moved: UploadCache = new Map();
  for (const [key, saved] of cache) {
    let parts: [string, string][];
    try {
      parts = JSON.parse(key);
    } catch {
      continue;
    }
    moved.set(
      JSON.stringify(
        parts.map(([field, uri]) => [field, uris.get(uri) ?? uri]),
      ),
      saved,
    );
  }
  return moved;
}

/**
 * Only the files that will be sent: the photos that fit, and documents for
 * the kinds of damage chosen. Used to keep no more than needed on the phone.
 */
export function filesToSend(
  draft: ConflictDraft,
  files: ConflictFiles,
): ConflictFiles {
  const documents: ConflictFiles['documents'] = {};
  for (const kind of Object.keys(DOCUMENT_FIELDS) as DocumentKind[]) {
    const damage: DamageType = kind;
    if (!draft.damage.includes(damage)) continue;
    const slots = files.documents[kind] ?? {};
    const kept: Partial<Record<DocumentSlot, Attachment>> = {};
    for (const slot of documentSlotsFor(kind, draft)) {
      if (slots[slot]) kept[slot] = slots[slot];
    }
    if (Object.keys(kept).length) documents[kind] = kept;
  }
  return { photos: files.photos.slice(0, MAX_CONFLICT_PHOTOS), documents };
}

export async function sendConflictReport(
  draft: ConflictDraft,
  files: ConflictFiles,
  headers: Record<string, string>,
  onProgress?: (done: number, total: number) => void,
  cache: UploadCache = new Map(),
): Promise<string> {
  const groups = batches(uploadItems(draft, files));
  const total = groups.length + 1;
  const imageResponse: Record<string, any> = {};

  for (const [index, group] of groups.entries()) {
    onProgress?.(index, total);
    const key = batchKey(group);
    let saved = cache.get(key);
    if (!saved) {
      const form = new FormData();
      for (const item of group) await appendFile(form, item);
      // No Content-Type: fetch adds the multipart boundary itself.
      saved = ((await request('conflict/upload/images', {
        method: 'POST',
        headers: { ...headers, Accept: 'application/json' },
        body: form,
      })) ?? {}) as Record<string, unknown>;
      cache.set(key, saved);
    }
    for (const [field, paths] of Object.entries(saved ?? {})) {
      if (!paths || typeof paths !== 'object') continue;
      if (field === 'conflict_images') {
        // A list, or an object keyed by index when it doesn't start at 0.
        imageResponse.conflict_images = [
          ...(imageResponse.conflict_images ?? []),
          ...Object.values(paths as Record<string, string>),
        ];
      } else {
        imageResponse[field] = { ...(imageResponse[field] ?? {}), ...paths };
      }
    }
  }

  onProgress?.(groups.length, total);
  await request('conflict/insert', {
    method: 'POST',
    headers: {
      ...headers,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      // The same for every try of this report, so that if an answer is lost
      // and the report is sent again, the server saves it only once.
      'Idempotency-Key': draft.eventId,
    },
    body: JSON.stringify(reportPayload(draft, imageResponse)),
  });
  onProgress?.(total, total);
  return draft.eventId;
}
