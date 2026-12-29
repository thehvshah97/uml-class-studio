import type { UmlRelationship } from '../types';
import {
  BaseCodeGenHandler,
  isCollectionMultiplicity,
  makeUniqueFieldName,
  toFieldName,
  type CodeGenContext,
} from './types';

export class InheritanceHandler extends BaseCodeGenHandler {
  protected canHandle(relationship: UmlRelationship): boolean {
    return relationship.type === 'inheritance';
  }

  protected apply(
    relationship: UmlRelationship,
    context: CodeGenContext,
  ): void {
    const sourceModel = context.models.get(relationship.sourceId);
    const targetModel = context.models.get(relationship.targetId);
    if (!sourceModel || !targetModel) return;
    if (relationship.sourceId === relationship.targetId) return;

    const targetName = targetModel.name;
    if (
      sourceModel.stereotype !== 'interface' &&
      targetModel.stereotype === 'interface'
    ) {
      if (!sourceModel.implementsTypes.includes(targetName)) {
        sourceModel.implementsTypes.push(targetName);
      }
    } else if (!sourceModel.extendsTypes.includes(targetName)) {
      sourceModel.extendsTypes.push(targetName);
    }
  }
}

export class CompositionHandler extends BaseCodeGenHandler {
  protected canHandle(relationship: UmlRelationship): boolean {
    return relationship.type === 'composition';
  }

  protected apply(
    relationship: UmlRelationship,
    context: CodeGenContext,
  ): void {
    const sourceModel = context.models.get(relationship.sourceId);
    const targetModel = context.models.get(relationship.targetId);
    if (!sourceModel || !targetModel) return;

    const isCollection = isCollectionMultiplicity(
      relationship.targetMultiplicity,
    );
    const rawName = relationship.label
      ? toFieldName(relationship.label)
      : isCollection
        ? `${toFieldName(targetModel.name)}List`
        : toFieldName(targetModel.name);
    const fieldName = makeUniqueFieldName(sourceModel, rawName);

    sourceModel.fields.push({
      visibility: '-',
      name: fieldName,
      type: isCollection ? `List<${targetModel.name}>` : targetModel.name,
      isFinal: true,
      initInConstructor: true,
      relationTag: 'composition',
    });
  }
}

export class AggregationHandler extends BaseCodeGenHandler {
  protected canHandle(relationship: UmlRelationship): boolean {
    return relationship.type === 'aggregation';
  }

  protected apply(
    relationship: UmlRelationship,
    context: CodeGenContext,
  ): void {
    const sourceModel = context.models.get(relationship.sourceId);
    const targetModel = context.models.get(relationship.targetId);
    if (!sourceModel || !targetModel) return;

    const isCollection = isCollectionMultiplicity(
      relationship.targetMultiplicity,
    );
    const rawName = relationship.label
      ? toFieldName(relationship.label)
      : isCollection
        ? `${toFieldName(targetModel.name)}Items`
        : toFieldName(targetModel.name);
    const fieldName = makeUniqueFieldName(sourceModel, rawName);

    sourceModel.fields.push({
      visibility: '-',
      name: fieldName,
      type: isCollection ? `List<${targetModel.name}>` : targetModel.name,
      isFinal: false,
      initInConstructor: false,
      relationTag: 'aggregation',
    });
  }
}

export class AssociationHandler extends BaseCodeGenHandler {
  protected canHandle(relationship: UmlRelationship): boolean {
    return relationship.type === 'association';
  }

  protected apply(
    relationship: UmlRelationship,
    context: CodeGenContext,
  ): void {
    const sourceModel = context.models.get(relationship.sourceId);
    const targetModel = context.models.get(relationship.targetId);
    if (!sourceModel || !targetModel) return;

    const isCollection = isCollectionMultiplicity(
      relationship.targetMultiplicity,
    );
    const rawName = relationship.label
      ? toFieldName(relationship.label)
      : isCollection
        ? `${toFieldName(targetModel.name)}Refs`
        : toFieldName(targetModel.name);
    const fieldName = makeUniqueFieldName(sourceModel, rawName);

    sourceModel.fields.push({
      visibility: '-',
      name: fieldName,
      type: isCollection ? `List<${targetModel.name}>` : targetModel.name,
      isFinal: false,
      initInConstructor: false,
      relationTag: 'association',
    });
  }
}
