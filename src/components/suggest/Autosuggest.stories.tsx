import { Meta } from '@storybook/react';
import React from 'react';
// Autosuggest is imported RELATIVE (not '@presource/react') because src/components/index.ts does not
// re-export ./suggest yet — the suggest barrel is owned by this task and the package barrel is off
// limits ("do not touch barrels"). SampleThemes/Theme still come from the package alias like every
// sibling story.
import { SampleThemes, Theme } from '@presource/react';
import { $user, asStory, configureStoryControls } from '@presource/test';
import { expect, fireEvent } from 'storybook/test';
import { Autosuggest } from './Autosuggest';

// Shared fixture: four fruit options reused by the sync/keyboard/wrap/filter stories.
const FRUIT = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'cherry', label: 'Cherry' },
    { value: 'grape', label: 'Grape' },
];

// --- Play helpers (plain document queries — one story's canvas is the only subtree attached,
// the same channel Input.stories.tsx uses; $dom only covers button/text selectors). ---
const rootEl = () => document.querySelector('[data-state]') as HTMLElement;
const inputEl = () => document.querySelector('[role="combobox"]') as HTMLInputElement;
const optionRows = () => Array.from(document.querySelectorAll('[role="option"]')) as HTMLElement[];
const optionTexts = () => optionRows().map(row => row.textContent);

// Poll-until helper for the async stories: real timers, 10ms steps, generous ceiling (the runner
// allows 30s per story). Throws the failing check as an expect on timeout.
const settleUntil = async (check: () => boolean, timeout = 3000) => {
    for (let waited = 0; waited < timeout; waited += 10) {
        if (check()) return;
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    await expect(check()).toBe(true);
};

// Per-story recorder arrays (onChange argument lists, Escape keys). Each play resets its own.
const kbCalls: any[] = [];
const fsCalls: any[] = [];
const mulCalls: any[] = [];
const stateCalls: any[] = [];
const escKeys: any[] = [];

// onChange recorder: pushes the ARGUMENT LIST so a deep-equal assert pins the exact
// pinned-signature payload — (value, option) single / (values, options) multiple.
const record = (calls: any[]) => (...args: any[]) => calls.push(args);

// Async story 1 fixtures: every load call records its query and parks a deferred so the play
// controls WHEN each response lands (staleness = resolve the older one last).
const asyncCalls: string[] = [];
const asyncDeferreds: Record<string, { resolve: (options: any[]) => void }> = {};
const asyncLoad = (query: string) => {
    asyncCalls.push(query);
    return new Promise<any[]>(resolve => {
        asyncDeferreds[query] = { resolve };
    });
};

// Async story 2 fixtures: first call rejects, later calls resolve — the renderStatus Retry path.
const retryCalls: string[] = [];
let retryAttempts = 0;
const retryLoad = (query: string) => {
    retryCalls.push(query);
    retryAttempts += 1;
    if (retryAttempts === 1) return Promise.reject(new Error('boom'));
    return Promise.resolve([{ value: 'apple', label: 'Apple' }]);
};

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Autosuggest',
    // Setting the component. `outerKeydown` wraps the Autosuggest in a listener-bearing div so the
    // Escape story can observe whether the keydown bubbled past the component (it must not while
    // the list is open, and must when it is closed). Theme resolution is dual (key or object),
    // exactly like Button.stories.tsx / Input.stories.tsx.
    component: React.memo((props: any) => {
        const { theme, outerKeydown, ...rest } = props;
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;
        return (
            <Theme theme={selected ?? {}}>
                <div onKeyDown={outerKeydown}>
                    <Autosuggest {...rest} />
                </div>
            </Theme>
        );
    })
};

// Sample theme options for the control — same `as any` cast and rationale as Button.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render (no play below pins the bare-control contract).
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Sync filter: default 'contains' is case-insensitive on label (and string value). Typing 'AN'
// narrows the four fruit options to Banana and nothing else; the list is open while it matches.
export const SyncFilter = asStory({
    args: { options: FRUIT },
    play: async () => {
        await $user.type(inputEl(), 'AN');
        await expect(rootEl().getAttribute('data-state')).toBe('open');
        await expect(optionTexts()).toEqual(['Banana']);
    }
});

// 'startsWith' narrows to label prefixes: 'ba' keeps Banana, 'gr' keeps Grape.
export const StartsWithFilter = asStory({
    args: { options: FRUIT, filter: 'startsWith' },
    play: async () => {
        await $user.type(inputEl(), 'ba');
        await expect(optionTexts()).toEqual(['Banana']);
        // user.clear (not fireEvent.change): user.type caches the selection position, so a raw
        // value reset would leave 'ba' behind and append to it ('bagr').
        await $user.clear(inputEl());
        await $user.type(inputEl(), 'gr');
        await expect(optionTexts()).toEqual(['Grape']);
    }
});

// Keyboard: ArrowDown steps, Enter commits the active option with the pinned (value, option)
// payload, the field echoes the label, and the list closes. Clamp: End parks on the last row and
// further ArrowDown stays there (default clamp, no wrap).
export const KeyboardCommit = asStory({
    args: { options: FRUIT, onChange: record(kbCalls) },
    play: async () => {
        kbCalls.length = 0;
        await $user.click(inputEl());
        await expect(rootEl().getAttribute('data-state')).toBe('open');
        await $user.keyboard('[ArrowDown]');
        await expect(optionRows()[0].getAttribute('data-active')).toBe('true');
        await $user.keyboard('[ArrowDown]');
        await expect(optionRows()[1].getAttribute('data-active')).toBe('true');
        await $user.keyboard('[Enter]');
        await expect(kbCalls).toEqual([['banana', { value: 'banana', label: 'Banana' }]]);
        await expect(inputEl().value).toBe('Banana');
        await expect(rootEl().getAttribute('data-state')).toBe('closed');

        // Clamp phase: clear the field (all options), End parks last, ArrowDown cannot pass the end.
        await $user.clear(inputEl());
        await $user.keyboard('[End]');
        await expect(optionRows()[3].getAttribute('data-active')).toBe('true');
        await $user.keyboard('[ArrowDown]');
        await expect(optionRows()[3].getAttribute('data-active')).toBe('true');
    }
});

// wrapNavigation: five ArrowDowns over four options cycle past the end back to the first row.
export const WrapNavigation = asStory({
    args: { options: FRUIT, wrapNavigation: true },
    play: async () => {
        await $user.click(inputEl());
        for (let step = 0; step < 5; step++) await $user.keyboard('[ArrowDown]');
        await expect(optionRows()[0].getAttribute('data-active')).toBe('true');
    }
});

// freeSolo: with no active option, Enter commits the typed query as { value, label } = query;
// with an active option, the OPTION wins over the query.
export const FreeSoloCommit = asStory({
    args: { options: FRUIT, freeSolo: true, onChange: record(fsCalls) },
    play: async () => {
        fsCalls.length = 0;
        await $user.type(inputEl(), 'mango');
        await $user.keyboard('[Enter]');
        await expect(fsCalls[0]).toEqual(['mango', { value: 'mango', label: 'mango' }]);
        await expect(rootEl().getAttribute('data-state')).toBe('closed');

        // Option beats query: 'ban' opens Banana; ArrowDown + Enter commits the OPTION, not text.
        await $user.clear(inputEl());
        await $user.type(inputEl(), 'ban');
        await expect(optionTexts()).toEqual(['Banana']);
        await $user.keyboard('[ArrowDown]');
        await $user.keyboard('[Enter]');
        await expect(fsCalls[1]).toEqual(['banana', { value: 'banana', label: 'Banana' }]);
    }
});

// Escape: while the list is open the keydown is stopPropagation'd (a wrapping dialog survives —
// list closes first, dialog second); while closed it bubbles untouched.
export const EscapeOnlyWhenOpen = asStory({
    args: {
        options: FRUIT,
        outerKeydown: (event: any) => escKeys.push(event.key),
    },
    play: async () => {
        escKeys.length = 0;
        await $user.click(inputEl());
        await expect(rootEl().getAttribute('data-state')).toBe('open');
        await $user.keyboard('[Escape]');
        await expect(rootEl().getAttribute('data-state')).toBe('closed');
        // stopPropagation while open => the wrapper never saw the key.
        await expect(escKeys).toEqual([]);
        await $user.keyboard('[Escape]');
        // Closed => the same keystroke bubbles to the wrapper.
        await expect(escKeys).toEqual(['Escape']);
    }
});

// Multiple: clicking toggles selection, the list stays open, and onChange publishes the FULL next
// values array plus the resolved option objects (pinned multiple signature).
export const MultipleSelection = asStory({
    args: {
        options: [
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
            { value: 'c', label: 'Gamma' },
        ],
        multiple: true,
        onChange: record(mulCalls),
    },
    play: async () => {
        mulCalls.length = 0;
        await $user.click(inputEl());
        await $user.click(optionRows()[0]);
        await expect(mulCalls[0]).toEqual([['a'], [{ value: 'a', label: 'Alpha' }]]);
        await expect(optionRows()[0].getAttribute('data-selected')).toBe('true');
        await $user.click(optionRows()[1]);
        await expect(mulCalls[1]).toEqual([['a', 'b'], [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]]);
        // The list stays open for further toggling.
        await expect(rootEl().getAttribute('data-state')).toBe('open');
        await expect(optionRows()[1].getAttribute('data-selected')).toBe('true');
        // Toggling Alpha off removes it, Beta survives.
        await $user.click(optionRows()[0]);
        await expect(mulCalls[2]).toEqual([['b'], [{ value: 'b', label: 'Beta' }]]);
    }
});

// Grouped rendering: groupBy interleaves data-group header rows (role="presentation"); option
// order is preserved.
export const GroupedRender = asStory({
    args: {
        options: [
            { value: 'apple', label: 'Apple', group: 'Fruit' },
            { value: 'banana', label: 'Banana', group: 'Fruit' },
            { value: 'carrot', label: 'Carrot', group: 'Veg' },
            { value: 'daikon', label: 'Daikon', group: 'Veg' },
        ],
        groupBy: (option: any) => option.group,
    },
    play: async () => {
        await $user.click(inputEl());
        // Header rows are the presentation rows carrying data-group (option rows carry it too).
        const headers = Array.from(document.querySelectorAll('[role="presentation"][data-group]')).map(el => el.textContent);
        await expect(headers).toEqual(['Fruit', 'Veg']);
        await expect(optionTexts()).toEqual(['Apple', 'Banana', 'Carrot', 'Daikon']);
    }
});

// data-* contract in one pass: open state, truncation note (maxVisible clips), disabled flag,
// active stepping that skips the disabled row, commit publishing data-selected on reopen.
export const StateAttributes = asStory({
    args: {
        options: [
            { value: 'apple', label: 'Apple' },
            { value: 'banana', label: 'Banana', disabled: true },
            { value: 'cherry', label: 'Cherry' },
            { value: 'grape', label: 'Grape' },
        ],
        maxVisible: 2,
        onChange: record(stateCalls),
    },
    play: async () => {
        stateCalls.length = 0;
        await $user.click(inputEl());
        await expect(rootEl().getAttribute('data-state')).toBe('open');
        // Two visible rows of four options => clipped remainder note.
        await expect(optionTexts()).toEqual(['Apple', 'Banana']);
        await expect((document.querySelector('[data-truncated]') as HTMLElement).textContent).toBe('+2 more');
        await expect(optionRows()[1].getAttribute('data-disabled')).toBe('true');
        // ArrowDown lands on the first enabled row (Apple); the next step skips the disabled
        // Banana and clamps at the visible edge (only Apple can be active).
        await $user.keyboard('[ArrowDown]');
        await expect(optionRows()[0].getAttribute('data-active')).toBe('true');
        await $user.keyboard('[Enter]');
        await expect(stateCalls).toEqual([['apple', { value: 'apple', label: 'Apple' }]]);
        // Reopen on the committed label: the selected row publishes data-selected.
        await $user.clear(inputEl());
        await expect(optionRows()[0].getAttribute('data-selected')).toBe('true');
    }
});

// Async load with debounce + staleness (real timers, short debounce): the initial open fires
// load(''), typing arms load('a') then load('ap'); resolving the NEWEST first then the OLDER must
// leave the newest result on screen — the stale response is discarded. data-loading tracks the
// in-flight request.
export const AsyncLoadStale = asStory({
    args: { load: asyncLoad, debounceMs: 30 },
    play: async () => {
        asyncCalls.length = 0;
        for (const key of Object.keys(asyncDeferreds)) delete asyncDeferreds[key];
        await $user.click(inputEl());
        await settleUntil(() => asyncCalls.length === 1);
        await expect(asyncCalls).toEqual(['']);
        // In flight => loading flag on the root, nothing rendered yet.
        await expect(rootEl().getAttribute('data-loading')).toBe('true');
        asyncDeferreds[''].resolve([{ value: 'apple', label: 'Apple' }, { value: 'banana', label: 'Banana' }]);
        await settleUntil(() => optionTexts().join(',') === 'Apple,Banana');
        await expect(rootEl().getAttribute('data-loading')).toBe(null);

        // Two superseded queries in flight; newest ('ap') resolves FIRST, older ('a') LAST.
        await $user.type(inputEl(), 'a');
        await settleUntil(() => asyncCalls.length === 2);
        await $user.type(inputEl(), 'p');
        await settleUntil(() => asyncCalls.length === 3);
        await expect(asyncCalls).toEqual(['', 'a', 'ap']);
        asyncDeferreds['ap'].resolve([{ value: 'apple', label: 'Apple' }]);
        await settleUntil(() => optionTexts().join(',') === 'Apple');
        asyncDeferreds['a'].resolve([{ value: 'banana', label: 'Banana' }]);
        // Settling window: the stale Banana must NEVER appear.
        await new Promise(resolve => setTimeout(resolve, 120));
        await expect(optionTexts()).toEqual(['Apple']);
    }
});

// Async error + Retry via the renderStatus slot: the first load rejects (data-error on the root,
// Retry button in the status row); Retry refetches and the option list recovers.
export const AsyncErrorRetry = asStory({
    args: {
        load: retryLoad,
        debounceMs: 30,
        renderStatus: ({ loading, error, retry }: any) =>
            error ? <button onClick={retry}>Retry</button> : loading ? 'Loading…' : null,
    },
    play: async () => {
        retryCalls.length = 0;
        retryAttempts = 0;
        await $user.click(inputEl());
        await settleUntil(() => retryCalls.length === 1);
        await settleUntil(() => rootEl().getAttribute('data-error') === 'true');
        const retryButton = document.querySelector('button') as HTMLButtonElement;
        await expect(retryButton.textContent).toBe('Retry');
        fireEvent.click(retryButton);
        await settleUntil(() => retryCalls.length === 2);
        await settleUntil(() => optionTexts().join(',') === 'Apple');
        await expect(rootEl().getAttribute('data-error')).toBe(null);
        await expect(rootEl().getAttribute('data-loading')).toBe(null);
    }
});

// renderEmpty slot: a forced-open list with no options renders the empty row.
export const RenderEmpty = asStory({
    args: {
        options: [],
        open: true,
        onOpenChange: () => undefined,
        renderEmpty: () => 'Nothing here',
    },
    play: async () => {
        await expect((document.querySelector('[data-empty]') as HTMLElement).textContent).toBe('Nothing here');
    }
});

// renderOption slot: rows render the consumer's node instead of the bare label.
export const RenderOptionSlot = asStory({
    args: {
        options: FRUIT,
        renderOption: (option: any) => <b>{option.label}</b>,
    },
    play: async () => {
        await $user.type(inputEl(), 'ba');
        const row = optionRows()[0];
        await expect((row.querySelector('b') as HTMLElement).textContent).toBe('Banana');
    }
});

// Primitive derivation + consumer style wins: the base primitives theme the input via controlStyle
// (the consumer's `style` rides on top — fontSize overrides the derivation's), the popup takes
// listStyle and the rows optionStyle. The borderSize override (0.25) widens every composed border
// (R5: composed from borderColor + borderSize at render time).
export const ThemeMerge = asStory({
    args: {
        theme: {
            padding: 1,
            borderColor: '#d1d5db',
            borderSize: 0.25,
        },
        style: { fontSize: '30px', color: 'red' },
        options: FRUIT,
    },
    play: async () => {
        await $user.click(inputEl());
        const input = inputEl();
        // Theme-derived key lands (controlStyle: half-base padding on both axes — happy-dom's
        // cssstyle collapses the equal pair to the single value); the overlapping key takes the
        // consumer's value.
        await expect(input.style.padding).toBe('0.5rem');
        await expect(input.style.fontSize).toBe('30px');
        await expect(input.style.color).toBe('red');
        // Popup and rows take their own derivations (the borderSize override widens the popup's
        // composed border; the row cell is the compact step — quarter-base block, half-base inline).
        const list = document.querySelector('[role="listbox"]') as HTMLElement;
        await expect(list.style.borderWidth).toBe('0.25rem');
        await expect(optionRows()[0].style.padding).toBe('0.25rem 0.5rem');
    }
});
