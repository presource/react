// Standard story runner: every story exported from the paired .stories file becomes a test case.
import * as stories from './theme.stories';
import { storybookTestRunner } from '@presource/test';

describe('Theme Interaction Test', () => {
    storybookTestRunner(stories);
});
