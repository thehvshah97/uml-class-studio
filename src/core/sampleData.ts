import type { DiagramSnapshot } from './types';

export function createSampleDiagram(): DiagramSnapshot {
  return {
    classes: [
      {
        id: 'cls_entity',
        name: 'Entity',
        stereotype: 'abstract',
        x: 200,
        y: 120,
        attributes: [
          { id: 'a1', visibility: '#', name: 'id', type: 'String' },
          { id: 'a2', visibility: '#', name: 'createdAt', type: 'long' },
        ],
        methods: [
          {
            id: 'm1',
            visibility: '+',
            name: 'getId',
            parameters: '',
            returnType: 'String',
          },
        ],
      },
      {
        id: 'cls_payable',
        name: 'Payable',
        stereotype: 'interface',
        x: 520,
        y: 120,
        attributes: [],
        methods: [
          {
            id: 'm2',
            visibility: '+',
            name: 'calculateTotal',
            parameters: '',
            returnType: 'double',
          },
        ],
      },
      {
        id: 'cls_order',
        name: 'Order',
        stereotype: 'class',
        x: 360,
        y: 340,
        attributes: [
          { id: 'a3', visibility: '-', name: 'status', type: 'String' },
        ],
        methods: [
          {
            id: 'm3',
            visibility: '+',
            name: 'checkout',
            parameters: '',
            returnType: 'void',
          },
        ],
      },
      {
        id: 'cls_line_item',
        name: 'OrderItem',
        stereotype: 'class',
        x: 160,
        y: 540,
        attributes: [
          { id: 'a4', visibility: '-', name: 'quantity', type: 'int' },
          { id: 'a5', visibility: '-', name: 'unitPrice', type: 'double' },
        ],
        methods: [
          {
            id: 'm4',
            visibility: '+',
            name: 'subtotal',
            parameters: '',
            returnType: 'double',
          },
        ],
      },
      {
        id: 'cls_customer',
        name: 'Customer',
        stereotype: 'class',
        x: 580,
        y: 540,
        attributes: [
          { id: 'a6', visibility: '-', name: 'name', type: 'String' },
          { id: 'a7', visibility: '-', name: 'email', type: 'String' },
        ],
        methods: [],
      },
    ],
    relationships: [
      {
        id: 'rel_1',
        type: 'inheritance',
        sourceId: 'cls_order',
        targetId: 'cls_entity',
      },
      {
        id: 'rel_2',
        type: 'inheritance',
        sourceId: 'cls_order',
        targetId: 'cls_payable',
      },
      {
        id: 'rel_3',
        type: 'composition',
        sourceId: 'cls_order',
        targetId: 'cls_line_item',
        label: 'items',
        sourceMultiplicity: '1',
        targetMultiplicity: '1..*',
      },
      {
        id: 'rel_4',
        type: 'association',
        sourceId: 'cls_order',
        targetId: 'cls_customer',
        label: 'buyer',
        sourceMultiplicity: '*',
        targetMultiplicity: '1',
      },
    ],
  };
}
