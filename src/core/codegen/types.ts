import type {
  ClassAttribute,
  ClassMethod,
  ClassStereotype,
  UmlClass,
  UmlRelationship,
} from '../types';

export interface GeneratedField {
  visibility: '+' | '-' | '#' | '~';
  name: string;
  type: string;
  isFinal: boolean;
  initInConstructor: boolean;
  relationTag?: 'composition' | 'aggregation' | 'association';
}

export interface GeneratedMethod {
  visibility: '+' | '-' | '#' | '~';
  name: string;
  parameters: string;
  returnType: string;
  comment?: string;
}

export interface ClassCodeModel {
  id: string;
  name: string;
  stereotype: ClassStereotype;
  extendsTypes: string[];
  implementsTypes: string[];
  fields: GeneratedField[];
  methods: GeneratedMethod[];
}

export interface CodeGenContext {
  classById: Map<string, UmlClass>;
  models: Map<string, ClassCodeModel>;
}

export interface CodeGenHandler {
  setNext(handler: CodeGenHandler): CodeGenHandler;
  handle(relationship: UmlRelationship, context: CodeGenContext): void;
}

export abstract class BaseCodeGenHandler implements CodeGenHandler {
  private nextHandler: CodeGenHandler | null = null;

  setNext(handler: CodeGenHandler): CodeGenHandler {
    this.nextHandler = handler;
    return handler;
  }

  handle(relationship: UmlRelationship, context: CodeGenContext): void {
    if (this.canHandle(relationship)) {
      this.apply(relationship, context);
    } else if (this.nextHandler) {
      this.nextHandler.handle(relationship, context);
    }
  }

  protected abstract canHandle(relationship: UmlRelationship): boolean;
  protected abstract apply(
    relationship: UmlRelationship,
    context: CodeGenContext,
  ): void;
}

export function sanitizeIdentifier(raw: string, fallback = 'Unnamed'): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_$]/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

export function toFieldName(raw: string): string {
  const id = sanitizeIdentifier(raw, 'item');
  return id.charAt(0).toLowerCase() + id.slice(1);
}

export function isCollectionMultiplicity(multiplicity?: string): boolean {
  if (!multiplicity) return false;
  return /[*nN]/.test(multiplicity);
}

export function makeUniqueFieldName(
  model: ClassCodeModel,
  baseName: string,
): string {
  const existing = new Set(model.fields.map((f) => f.name));
  if (!existing.has(baseName)) return baseName;
  let counter = 2;
  while (existing.has(`${baseName}${counter}`)) {
    counter += 1;
  }
  return `${baseName}${counter}`;
}

export function createBaseModel(cls: UmlClass): ClassCodeModel {
  const fields: GeneratedField[] = cls.attributes.map((attr: ClassAttribute) => ({
    visibility: attr.visibility,
    name: sanitizeIdentifier(attr.name, 'field'),
    type: attr.type.trim() || 'Object',
    isFinal: false,
    initInConstructor: false,
  }));

  const methods: GeneratedMethod[] = cls.methods.map((method: ClassMethod) => ({
    visibility: method.visibility,
    name: sanitizeIdentifier(method.name, 'method'),
    parameters: method.parameters.trim(),
    returnType: method.returnType.trim() || 'void',
  }));

  return {
    id: cls.id,
    name: sanitizeIdentifier(cls.name, 'Class'),
    stereotype: cls.stereotype,
    extendsTypes: [],
    implementsTypes: [],
    fields,
    methods,
  };
}
