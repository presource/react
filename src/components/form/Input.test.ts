import * as stories from './Input.stories';
import { storybookTestRunner } from '@presource/test';

// Standard story runner: every story exported from the paired .stories file becomes a test case.
describe('HeadlessInput Interaction Test', () => {
    // Runs each story's render + play steps through storybookTestRunner.
    storybookTestRunner(stories);
});