import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import IconButton from '.';

it('renders a named link when given an href', () => {
  render(
    <IconButton
      icon="arrow-left-16"
      aria-label="Back to project"
      href="/admin/projects/1"
    />
  );

  expect(screen.getByRole('link', { name: 'Back to project' })).toHaveAttribute(
    'href',
    '/admin/projects/1'
  );
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

it('opens a link in a new tab when given a target', () => {
  render(
    <IconButton
      icon="eye-16"
      aria-label="View page"
      href="/pages/about"
      target="_blank"
    />
  );

  const link = screen.getByRole('link', { name: 'View page' });
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noreferrer');
});

it('stays a button when a disabled reason replaces the link', () => {
  render(
    <IconButton
      icon="arrow-left-16"
      aria-label="Back to project"
      href="/admin/projects/1"
      disabledReason="Save first."
    />
  );

  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Back to project' })
  ).toHaveAttribute('aria-disabled', 'true');
});

it('is a toggle button when a ghost button is given a selected state', () => {
  render(
    <IconButton icon="thumbs-up-16" aria-label="Good answer" isSelected />
  );

  expect(screen.getByRole('button', { name: 'Good answer' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});
