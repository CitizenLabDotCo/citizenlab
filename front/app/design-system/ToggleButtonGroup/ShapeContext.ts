import { createContext } from 'react';

// The group's shape, which its buttons follow.
const ShapeContext = createContext<'pill' | 'square'>('pill');

export default ShapeContext;
