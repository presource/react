import { Meta } from '@storybook/react';
import React from 'react';
import { asTestStory } from '@presource/test';
import { expect, screen } from 'storybook/test';
// ProgressUnit alias: this file's story export takes the name `Progress` (file-name convention).
import { Progress as ProgressUnit } from './Progress';

// Determinate (default max), determinate (custom max), and indeterminate (value omitted).
const meta: Meta = {
    title: 'Presource/React/Components/Progress',
    component: React.memo(() => (
        <>
            <ProgressUnit aria-label="Files" value={40} />
            <ProgressUnit aria-label="Upload" max={200} value={50} />
            <ProgressUnit aria-label="Unknown" />
        </>
    ))
};

export default meta;

// Storybook
export const Progress = asTestStory(async () => {
    // Determinate: full aria value contract, no data-indeterminate.
    const files = screen.getByRole('progressbar', { name: 'Files' });
    await expect(files.getAttribute('aria-valuemin')).toBe('0');
    await expect(files.getAttribute('aria-valuemax')).toBe('100');
    await expect(files.getAttribute('aria-valuenow')).toBe('40');
    await expect(files.getAttribute('data-indeterminate')).toBe(null);

    // Custom max rides through to aria-valuemax.
    const upload = screen.getByRole('progressbar', { name: 'Upload' });
    await expect(upload.getAttribute('aria-valuemax')).toBe('200');
    await expect(upload.getAttribute('aria-valuenow')).toBe('50');

    // Indeterminate: value omitted => no aria-valuenow, data-indeterminate present (empty attr).
    const unknown = screen.getByRole('progressbar', { name: 'Unknown' });
    await expect(unknown.getAttribute('data-indeterminate')).toBe('');
    await expect(unknown.getAttribute('aria-valuenow')).toBe(null);
    await expect(unknown.getAttribute('aria-valuemax')).toBe('100');

    // Unstyled-by-default: no style attribute.
    await expect(files.getAttribute('style')).toBe(null);
});