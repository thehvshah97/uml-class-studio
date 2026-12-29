import type { CodeLanguage, UmlClass, UmlRelationship, Visibility } from '../types';
import {
  AggregationHandler,
  AssociationHandler,
  CompositionHandler,
  InheritanceHandler,
} from './handlers';
import {
  createBaseModel,
  type ClassCodeModel,
  type CodeGenContext,
} from './types';

function javaVisibility(visibility: Visibility): string {
  switch (visibility) {
    case '+':
      return 'public ';
    case '-':
      return 'private ';
    case '#':
      return 'protected ';
    case '~':
      return '';
  }
}

function tsVisibility(visibility: Visibility): string {
  switch (visibility) {
    case '+':
      return 'public ';
    case '-':
      return 'private ';
    case '#':
      return 'protected ';
    case '~':
      return '';
  }
}

function toTsType(javaLike: string): string {
  const listMatch = javaLike.match(/^List<(.+)>$/);
  if (listMatch) {
    return `${toTsType(listMatch[1].trim())}[]`;
  }
  const map: Record<string, string> = {
    int: 'number',
    long: 'number',
    double: 'number',
    float: 'number',
    short: 'number',
    byte: 'number',
    Integer: 'number',
    Long: 'number',
    Double: 'number',
    Float: 'number',
    String: 'string',
    boolean: 'boolean',
    Boolean: 'boolean',
    Object: 'unknown',
    void: 'void',
  };
  return map[javaLike] ?? javaLike;
}

function toTsParameters(params: string): string {
  if (!params.trim()) return '';
  return params
    .split(',')
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return '';
      if (trimmed.includes(':')) return trimmed;
      const tokens = trimmed.split(/\s+/);
      if (tokens.length >= 2) {
        const name = tokens.pop() as string;
        const type = tokens.join(' ');
        return `${name}: ${toTsType(type)}`;
      }
      return trimmed;
    })
    .filter(Boolean)
    .join(', ');
}

function buildChain(): InheritanceHandler {
  const inheritance = new InheritanceHandler();
  const composition = new CompositionHandler();
  const aggregation = new AggregationHandler();
  const association = new AssociationHandler();

  inheritance
    .setNext(composition)
    .setNext(aggregation)
    .setNext(association);

  return inheritance;
}

function renderJavaClass(model: ClassCodeModel): string {
  const lines: string[] = [];
  const keyword =
    model.stereotype === 'interface'
      ? 'interface'
      : model.stereotype === 'abstract'
        ? 'abstract class'
        : 'class';

  let header = `public ${keyword} ${model.name}`;
  if (model.extendsTypes.length > 0) {
    if (model.stereotype === 'interface') {
      header += ` extends ${model.extendsTypes.join(', ')}`;
    } else {
      header += ` extends ${model.extendsTypes[0]}`;
      if (model.extendsTypes.length > 1) {
        lines.push(
          `// Note: Java supports single class inheritance (additional: ${model.extendsTypes.slice(1).join(', ')})`,
        );
      }
    }
  }
  if (model.implementsTypes.length > 0 && model.stereotype !== 'interface') {
    header += ` implements ${model.implementsTypes.join(', ')}`;
  }

  lines.push(`${header} {`);

  const hasBody =
    model.fields.length > 0 || model.methods.length > 0;

  if (model.stereotype !== 'interface') {
    for (const field of model.fields) {
      const vis = javaVisibility(field.visibility);
      const finalMod = field.isFinal ? 'final ' : '';
      const comment = field.relationTag ? ` // ${field.relationTag}` : '';
      lines.push(`    ${vis}${finalMod}${field.type} ${field.name};${comment}`);
    }

    const ctorFields = model.fields.filter((f) => f.initInConstructor);
    if (ctorFields.length > 0) {
      if (model.fields.length > 0) lines.push('');
      const params = ctorFields.map((f) => `${f.type} ${f.name}`).join(', ');
      lines.push(`    public ${model.name}(${params}) {`);
      for (const field of ctorFields) {
        if (field.type.startsWith('List<')) {
          lines.push(
            `        this.${field.name} = ${field.name} != null ? ${field.name} : new ArrayList<>();`,
          );
        } else {
          lines.push(`        this.${field.name} = ${field.name};`);
        }
      }
      lines.push('    }');
    }
  }

  if (model.methods.length > 0) {
    if (lines.length > 1 && lines[lines.length - 1] !== '') lines.push('');
    for (const method of model.methods) {
      if (model.stereotype === 'interface') {
        lines.push(
          `    ${method.returnType} ${method.name}(${method.parameters});`,
        );
      } else {
        const vis = javaVisibility(method.visibility);
        const body =
          method.returnType === 'void'
            ? ''
            : '\n        throw new UnsupportedOperationException("Not implemented");\n    ';
        lines.push(
          `    ${vis}${method.returnType} ${method.name}(${method.parameters}) {${body}}`,
        );
      }
    }
  } else if (!hasBody) {
    lines.push('    // Add fields or methods in the inspector');
  }

  lines.push('}');
  return lines.join('\n');
}

function renderTypeScriptClass(model: ClassCodeModel): string {
  const lines: string[] = [];
  const keyword =
    model.stereotype === 'interface'
      ? 'interface'
      : model.stereotype === 'abstract'
        ? 'abstract class'
        : 'class';

  let header = `export ${keyword} ${model.name}`;
  if (model.extendsTypes.length > 0) {
    header +=
      model.stereotype === 'interface'
        ? ` extends ${model.extendsTypes.join(', ')}`
        : ` extends ${model.extendsTypes[0]}`;
  }
  if (model.implementsTypes.length > 0 && model.stereotype !== 'interface') {
    header += ` implements ${model.implementsTypes.join(', ')}`;
  }

  lines.push(`${header} {`);

  if (model.stereotype !== 'interface') {
    for (const field of model.fields) {
      const vis = tsVisibility(field.visibility);
      const readonlyMod = field.isFinal ? 'readonly ' : '';
      const comment = field.relationTag ? ` // ${field.relationTag}` : '';
      lines.push(
        `  ${vis}${readonlyMod}${field.name}: ${toTsType(field.type)};${comment}`,
      );
    }

    const ctorFields = model.fields.filter((f) => f.initInConstructor);
    if (ctorFields.length > 0) {
      if (model.fields.length > 0) lines.push('');
      const params = ctorFields
        .map((f) => `${f.name}: ${toTsType(f.type)}`)
        .join(', ');
      lines.push(`  constructor(${params}) {`);
      if (model.extendsTypes.length > 0) {
        lines.push('    super();');
      }
      for (const field of ctorFields) {
        lines.push(`    this.${field.name} = ${field.name};`);
      }
      lines.push('  }');
    }
  } else {
    for (const field of model.fields) {
      lines.push(`  ${field.name}: ${toTsType(field.type)};`);
    }
  }

  if (model.methods.length > 0) {
    if (lines.length > 1 && lines[lines.length - 1] !== '') lines.push('');
    for (const method of model.methods) {
      const tsParams = toTsParameters(method.parameters);
      const tsReturn = toTsType(method.returnType);
      if (model.stereotype === 'interface') {
        lines.push(`  ${method.name}(${tsParams}): ${tsReturn};`);
      } else {
        const vis = tsVisibility(method.visibility);
        const body =
          tsReturn === 'void'
            ? ''
            : "\n    throw new Error('Not implemented');\n  ";
        lines.push(
          `  ${vis}${method.name}(${tsParams}): ${tsReturn} {${body}}`,
        );
      }
    }
  }

  lines.push('}');
  return lines.join('\n');
}

export function generateCode(
  classes: UmlClass[],
  relationships: UmlRelationship[],
  language: CodeLanguage,
): string {
  if (classes.length === 0) {
    return language === 'java'
      ? '// Add a class on the canvas to generate Java code.'
      : '// Add a class on the canvas to generate TypeScript code.';
  }

  const context: CodeGenContext = {
    classById: new Map(classes.map((c) => [c.id, c])),
    models: new Map(classes.map((c) => [c.id, createBaseModel(c)])),
  };

  const chain = buildChain();
  for (const relationship of relationships) {
    chain.handle(relationship, context);
  }

  const models = classes
    .map((c) => context.models.get(c.id))
    .filter((m): m is ClassCodeModel => Boolean(m));

  if (language === 'java') {
    const needsListImport = models.some((m) =>
      m.fields.some((f) => f.type.startsWith('List<')),
    );
    const needsArrayListImport = models.some((m) =>
      m.fields.some((f) => f.initInConstructor && f.type.startsWith('List<')),
    );
    const imports: string[] = [];
    if (needsArrayListImport) imports.push('import java.util.ArrayList;');
    if (needsListImport) imports.push('import java.util.List;');

    const body = models.map(renderJavaClass).join('\n\n');
    return imports.length > 0 ? `${imports.join('\n')}\n\n${body}` : body;
  }

  return models.map(renderTypeScriptClass).join('\n\n');
}
