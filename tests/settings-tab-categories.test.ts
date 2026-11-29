import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { App } from 'obsidian';
import { PluginDataStore, SETTINGS_SAVE_DELAY_MS } from '../src/core/plugin-data-store';
import type { PluginData } from '../src/core/settings';
import type ProjectDashboardPlugin from '../src/main';
import { DashboardSettingTab } from '../src/settings-tab';
import { Setting, SettingsText, Vault } from './stubs/obsidian';

const CATEGORIES = [
	{ id: 'work', name: '工作', color: '#4a7fd4' },
	{ id: 'study', name: '學習', color: '#2f9e6e' },
	{ id: 'life', name: '生活', color: '#e08a2c' },
	{ id: 'other', name: '其他', color: '#6b7280' },
];
const RULES = [{ text: '工作', category: 'work' }, { text: '學習', category: 'study' }, { text: '生活', category: 'life' }];
const CATEGORY_DESCRIPTION = 'Each project goes into one category. Give each category a name and a color. Any name works, including Chinese. Projects that match no rule go into the last category. You can rename it, but you can\'t delete it. Deleting a category also deletes its rules.';
const RULE_DESCRIPTION = 'If a project\'s name has the words on the left, it goes into the category on the right. The rules are checked from top to bottom, and the first one that matches wins. A category you pick by hand on the dashboard always beats these rules.';
const cleanups: Array<() => void> = [];
let headings: Set<Setting>;
let options: WeakMap<SettingsText, Array<[string, string]>>;

async function setup(raw: unknown = null) {
	const app = { vault: new Vault(), secretStorage: { getSecret: () => null, listSecrets: () => [], setSecret: vi.fn() } };
	const save = vi.fn(async (_data: PluginData) => {});
	const store = new PluginDataStore({
		load: () => Promise.resolve(raw), save,
		timers: { set: (fn, ms) => Number(setTimeout(fn, ms)), clear: (id) => clearTimeout(id) },
		onSaveError: () => { throw new Error('Unexpected save failure'); },
	});
	await store.init();
	const tab = new DashboardSettingTab(app as unknown as App, {
		store, calendars: { refresh: vi.fn(() => Promise.resolve()) },
	} as unknown as ProjectDashboardPlugin);
	const renderer: { display(): void } = tab;
	renderer.display();
	cleanups.push(() => { tab.hide(); store.dispose(); });
	// 重畫後 instances 仍含舊列，以容器是否仍含該列辨別目前的畫面。
	const current = () => Setting.instances.filter((setting) => tab.containerEl.contains(setting.settingEl as unknown as Node));
	const rows = (cls: string) => current().filter((setting) => setting.settingEl.classes.has(cls));
	const categories = () => rows('pd-category-row');
	const rules = () => rows('pd-rule-row');
	const press = (label: string, row?: Setting) => {
		const buttons = (row ? [row] : current()).flatMap((setting) => [...setting.buttons, ...setting.extraButtons]);
		const button = buttons.find((entry) => entry.label === label);
		expect(button, `button ${label}`).toBeDefined();
		button!.callback();
	};
	return { tab, renderer, store, save, current, categories, rules, press };
}

function type(text: SettingsText, value: string): void {
	text.inputEl.value = value;
	text.inputEl.dispatchEvent(new Event('input'));
}

function expectRuleOptions(rows: Setting[], expected: Array<[string, string]>): void {
	expect(rows.length).toBeGreaterThan(0);
	for (const row of rows) {
		expect(row.texts[0]!.inputEl.placeholder).toBe('Words in the name…');
		expect(options.get(row.texts[1]!)).toEqual(expected);
	}
}

describe('custom categories in the settings tab', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		Setting.instances = [];
		headings = new Set();
		options = new WeakMap();
		// 替身不保存 heading 與選項；只觀察既有公開呼叫，不改共用替身。
		vi.spyOn(Setting.prototype, 'setHeading').mockImplementation(function (this: Setting) {
			headings.add(this);
			return this;
		});
		vi.spyOn(SettingsText.prototype, 'addOption').mockImplementation(function (this: SettingsText, value, label) {
			const entries = options.get(this) ?? [];
			entries.push([value, label]);
			options.set(this, entries);
			return this;
		});
	});

	afterEach(() => {
		for (const cleanup of cleanups.splice(0)) cleanup();
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it('shows the five settings sections in the specified order', async () => {
		const { current } = await setup();
		expect(current().filter((setting) => headings.has(setting)).map((setting) => setting.name)).toEqual(['Project notes', 'Categories', 'Category rules', 'Dates', 'Calendars']);
	});

	it('shows the full Categories and Category rules descriptions', async () => {
		const { current } = await setup();
		expect(current().find((setting) => setting.name === 'Categories')?.descEl.textContent).toBe(CATEGORY_DESCRIPTION);
		expect(current().find((setting) => setting.name === 'Category rules')?.descEl.textContent).toBe(RULE_DESCRIPTION);
	});

	it('renders one name and color row per stored category including an empty name', async () => {
		const categories = CATEGORIES.map((category) => ({ ...category }));
		categories[1]!.name = '';
		const c = await setup({ settings: { categories, classificationRules: RULES } });
		expect(c.categories()).toHaveLength(4);
		expect(c.categories().map((row) => row.texts[0]!.getValue())).toEqual(['工作', '', '生活', '其他']);
		expect(c.categories().map((row) => row.colors[0]!.getValue())).toEqual(categories.map((category) => category.color));
		for (const row of c.categories()) {
			expect(row.texts).toHaveLength(1);
			expect(row.texts[0]!.inputEl.placeholder).toBe('Category name');
			expect(row.colors).toHaveLength(1);
			expect(row.colors[0]!.inputEl.attributes.get('data-tooltip')).toBe('Color');
		}
	});

	it('Other has no Delete button', async () => {
		const c = await setup();
		expect(c.categories()).toHaveLength(4);
		for (const [index, row] of c.categories().entries()) {
			const labels = [...row.buttons, ...row.extraButtons].map((button) => button.label);
			if (index === 3) {
				expect(labels).not.toContain('Delete');
				expect(row.texts).toHaveLength(1);
				expect(row.colors).toHaveLength(1);
			} else expect(labels).toContain('Delete');
		}
	});

	it.each(['name', 'color'] as const)('saves a category %s through the normal delay without redrawing', async (field) => {
		const c = await setup();
		expect(c.categories()).toHaveLength(4);
		const display = vi.spyOn(c.tab, 'display');
		const row = c.categories()[3]!;
		type(field === 'name' ? row.texts[0]! : row.colors[0]!, field === 'name' ? '未分類' : '#8E5BD6');
		await vi.advanceTimersByTimeAsync(SETTINGS_SAVE_DELAY_MS - 1);
		expect(c.save).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(1);
		expect(c.save).toHaveBeenCalledOnce();
		expect(c.save.mock.calls[0]![0].settings.categories[3]![field]).toBe(field === 'name' ? '未分類' : '#8e5bd6');
		expect(c.store.data.settings.categories[3]![field]).toBe(field === 'name' ? '未分類' : '#8e5bd6');
		expect(display).not.toHaveBeenCalled();
		expect(c.categories()[3]).toBe(row);
	});

	it('Adding a category from the settings tab', async () => {
		const c = await setup();
		const display = vi.spyOn(c.tab, 'display');
		c.press('Add a category');
		expect(display).toHaveBeenCalledOnce();
		expect(c.categories()).toHaveLength(5);
		type(c.categories()[3]!.texts[0]!, '副業');
		await vi.advanceTimersByTimeAsync(SETTINGS_SAVE_DELAY_MS);
		expect(c.save).toHaveBeenCalledOnce();
		const savedCategories = c.save.mock.calls[0]![0].settings.categories;
		expect(savedCategories.map((category: typeof CATEGORIES[number]) => category.name)).toEqual(['工作', '學習', '生活', '副業', '其他']);
		expect(savedCategories[3]!.id).toMatch(/^category-[a-z0-9]{8}$/);
		expect(savedCategories[3]!.color).toBe('#8e5bd6');
		c.renderer.display();
		expect(c.categories().map((row) => row.texts[0]!.getValue())).toEqual(['工作', '學習', '生活', '副業', '其他']);
		expectRuleOptions(c.rules(), savedCategories.map((category: typeof CATEGORIES[number]) => [category.id, category.name]));
	});

	it('keeps a newly added unnamed category after saving and reloading', async () => {
		const c = await setup();
		c.press('Add a category');
		await vi.advanceTimersByTimeAsync(SETTINGS_SAVE_DELAY_MS);
		expect(c.save).toHaveBeenCalledOnce();
		const saved = c.save.mock.calls[0]![0];
		const reloaded = await setup(saved);
		expect(reloaded.store.data.settings.categories).toEqual(saved.settings.categories);
		expect(reloaded.categories().map((row) => row.texts[0]!.getValue())).toEqual(['工作', '學習', '生活', '', '其他']);
		expectRuleOptions(reloaded.rules(), [...CATEGORIES.slice(0, 3).map((category): [string, string] => [category.id, category.name]), [saved.settings.categories[3]!.id, '分類 4'], ['other', '其他']]);
	});

	it('Deleting a category deletes its rules: settings tab saves both changes together', async () => {
		const c = await setup({ settings: { categories: CATEGORIES, classificationRules: [{ text: '工作', category: 'work' }, { text: '學習', category: 'study' }, { text: '讀書', category: 'study' }] } });
		expect(c.categories()).toHaveLength(4);
		expect(c.rules()).toHaveLength(3);
		const display = vi.spyOn(c.tab, 'display');
		c.press('Delete', c.categories()[1]);
		expect(display).toHaveBeenCalledOnce();
		expect(c.categories().map((row) => row.texts[0]!.getValue())).toEqual(['工作', '生活', '其他']);
		expect(c.rules().map((row) => row.texts[0]!.getValue())).toEqual(['工作']);
		await vi.advanceTimersByTimeAsync(SETTINGS_SAVE_DELAY_MS);
		expect(c.save).toHaveBeenCalledOnce();
		expect(c.save.mock.calls[0]![0].settings).toMatchObject({
			categories: [CATEGORIES[0], CATEGORIES[2], CATEGORIES[3]],
			classificationRules: [{ text: '工作', category: 'work' }],
		});
	});

	it('lists category display names in stored order with IDs as the rule option values', async () => {
		const categories = CATEGORIES.map((category) => ({ ...category }));
		categories[1]!.name = '';
		const c = await setup({ settings: { categories, classificationRules: RULES } });
		expect(c.rules()).toHaveLength(3);
		expectRuleOptions(c.rules(), [['work', '工作'], ['study', '分類 2'], ['life', '生活'], ['other', '其他']]);
		expect(c.rules().map((row) => row.texts[1]!.getValue())).toEqual(['work', 'study', 'life']);
	});
});
