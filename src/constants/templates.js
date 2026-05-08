// FILE: src/constants/templates.js - v1.5 (No Customers)

export const WORKSPACE_TYPES = [
  { id: 'food', label: 'Food Business', emoji: '🍖', description: 'Street food, restaurants, catering' },
  { id: 'student', label: 'Student', emoji: '📚', description: 'Assignments, study sessions, supplies' },
  { id: 'tailor', label: 'Tailor / Fashion', emoji: '🧵', description: 'Garments, materials, client orders' },
  { id: 'freelancer', label: 'Freelancer', emoji: '💻', description: 'Projects, deliverables, invoices' },
  { id: 'household', label: 'Household', emoji: '🏠', description: 'Chores, pantry, family needs' },
];

export const TEMPLATES = {
  food: {
    name: 'Food Business',
    emoji: '🍖',
    features: {
      profitTracking: true,
      expiryDates: true,
      costPrice: true,
    },
    orderProducts: [],
    prepItems: [],
    stockItems: [],
  },
  
  tailor: {
    name: 'Tailor / Fashion',
    emoji: '🧵',
    features: {
      profitTracking: true,
      expiryDates: false,
      costPrice: true,
    },
    orderProducts: [],
    prepItems: [],
    stockItems: [],
  },
  
  freelancer: {
    name: 'Freelancer',
    emoji: '💻',
    features: {
      profitTracking: true,
      expiryDates: false,
      costPrice: true,
    },
    orderProducts: [],
    prepItems: [],
    stockItems: [],
  },
  
  student: {
    name: 'Student',
    emoji: '📚',
    features: {
      profitTracking: false,
      expiryDates: false,
      costPrice: false,
    },
    orderProducts: [],
    prepItems: [],
    stockItems: [],
  },
  
  household: {
    name: 'Household',
    emoji: '🏠',
    features: {
      profitTracking: false,
      expiryDates: true,
      costPrice: true,
    },
    orderProducts: [],
    prepItems: [],
    stockItems: [],
  },
};

// Helper function to get template features
export function getTemplateFeatures(type) {
  return TEMPLATES[type]?.features || TEMPLATES.food.features;
}