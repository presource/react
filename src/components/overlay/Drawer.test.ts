// Standard story runner: every story exported from the paired .stories file becomes a test case.
import * as stories from './Drawer.stories';
import { storybookTestRunner } from '@presource/test';

describe('Drawer Interaction Test', () => {
    // Runs each story's render + play steps through storybookTestRunner.
    storybookTestRunner(stories);
});
