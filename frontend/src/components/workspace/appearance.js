import { ROLES } from '../../utils/constants';

export const workspaceAppearance = {
  [ROLES.ADMIN]: {
    image: 'map-canopy.jpg',
    ink: '#112c20',
    shell: '#132d21',
    canvas: '#f4f6ef',
    sidebar: '#eaf0e4',
    rule: '#d5dfd0',
    active: '#dce9d4',
    activeBorder: '#b7ccaf',
    emblem: '#dbe9cc',
  },
  [ROLES.CONTRIBUTOR]: {
    image: 'contributor-planting.jpg',
    ink: '#242f1b',
    shell: '#26331d',
    canvas: '#f7f5ea',
    sidebar: '#f0eedf',
    rule: '#e1ddc7',
    active: '#e7ead3',
    activeBorder: '#c5cca5',
    emblem: '#e5ecc2',
  },
  [ROLES.CARETAKER]: {
    image: 'caretaker-inspection.jpg',
    ink: '#122f2c',
    shell: '#173733',
    canvas: '#f0f5f1',
    sidebar: '#e6efea',
    rule: '#d1e1d7',
    active: '#dceee4',
    activeBorder: '#b7d4c5',
    emblem: '#d3ece0',
  },
};
