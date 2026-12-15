import React from 'react';

// Enter in a settings input would otherwise submit the builder's form.
const preventEnter = (event: React.KeyboardEvent) => {
  if (event.key === 'Enter') event.preventDefault();
};

export default preventEnter;
