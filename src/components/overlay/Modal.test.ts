// Standard story runner: every story exported from the paired .stories file becomes a test case.
import * as stories from './Modal.stories';
import { storybookTestRunner } from '@presource/test';

describe('Modal Interaction Test', () => {
    // Runs each story's render + play steps through storybookTestRunner.
    storybookTestRunner(stories);
});
