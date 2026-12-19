import { Meta } from '@storybook/react';
import React from 'react';
import { asTestStory } from '@presource/test';
import { expect, screen } from 'storybook/test';
// SpinnerUnit alias: this file's story export takes the name `Spinner` (file-name convention).
import { Spinner as SpinnerUnit } from './Spinner';

// Two spinners: label-only (text falls back to the label) and children-override (visible text is
// the children, accessible name stays the aria-label).
const meta: Meta = {
    title: 'Presource/React/Components/Spinner',
    component: React.memo(() => (
        <>
            <SpinnerUnit label="Loading data" />
            <SpinnerUnit label="Saving">Custom text</SpinnerUnit>
        </>
    ))
};

export default meta;

// Storybook
export const Spinner = asTestStory(async () => {
    // role="status" with the label as the accessible name (aria-label), in both variants.
    const first = screen.getByRole('status', { name: 'Loading data' });
    await expect(first.getAttribute('aria-label')).toBe('Loading data');
    await expect(first.textContent).toBe('Loading data');

    // Children win over the label as VISIBLE content; the accessible name is still the label.
    const second = screen.getByRole('status', { name: 'Saving' });
    await expect(second.textContent).toBe('Custom text');

    // Unstyled-by-default: no ring, no style attribute.
    await expect(first.getAttribute('style')).toBe(null);
});