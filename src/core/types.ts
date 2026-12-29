export type ClassStereotype = 'class' | 'abstract' | 'interface';

export type Visibility = '+' | '-' | '#' | '~';

export type RelationshipType =
  | 'association'
  | 'inheritance'
  | 'composition'
  | 'aggregation';

export type EditorTool = 'select' | 'add-class' | RelationshipType;

export type CodeLanguage = 'java' | 'typescript';

export type ThemeMode = 'light' | 'dark';

export interface ClassAttribute {
  id: string;
  name: string;
  type: string;
  visibility: Visibility;
}

export interface ClassMethod {
  id: string;
  name: string;
  returnType: string;
  parameters: string;
  visibility: Visibility;
}

export interface UmlClass {
  id: string;
  name: string;
  stereotype: ClassStereotype;
  x: number;
  y: number;
  attributes: ClassAttribute[];
  methods: ClassMethod[];
}

export interface UmlRelationship {
  id: string;
  type: RelationshipType;
  sourceId: string;
  targetId: string;
  label?: string;
  sourceMultiplicity?: string;
  targetMultiplicity?: string;
}

export interface DiagramSnapshot {
  classes: UmlClass[];
  relationships: UmlRelationship[];
}

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

export interface SelectionState {
  kind: 'class' | 'relationship';
  id: string;
}

export interface DiagramState {
  classes: UmlClass[];
  relationships: UmlRelationship[];
  selection: SelectionState | null;
  tool: EditorTool;
  pendingSourceId: string | null;
  statusMessage: string;
  viewport: ViewportState;
  snapToGrid: boolean;
  codeLanguage: CodeLanguage;
  theme: ThemeMode;
  canUndo: boolean;
  canRedo: boolean;
}

export const RELATIONSHIP_LABELS: Record<RelationshipType, string> = {
  association: 'Association',
  inheritance: 'Inheritance',
  composition: 'Composition',
  aggregation: 'Aggregation',
};

export const RELATIONSHIP_DESCRIPTIONS: Record<RelationshipType, string> = {
  association: 'Uses or references another class (open arrow)',
  inheritance: 'Extends or implements a parent type (hollow triangle)',
  composition: 'Strong whole-part ownership (filled diamond)',
  aggregation: 'Weak whole-part reference (hollow diamond)',
};
