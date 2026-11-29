import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES, LEGACY_CATEGORIES, OTHER_CATEGORY_ID } from '../src/core/config';
import { applyCategoryOverride, parseCategoryOrder, parsePinnedCategory } from '../src/core/prefs';
import { classify } from '../src/core/scan';
import {
	addCategory,
	addClassificationRule,
	categoryDisplayName,
	DEFAULT_CLASSIFICATION_RULES,
	defaultCategoryColor,
	defaultSettings,
	generateCategoryId,
	LEGACY_CLASSIFICATION_RULES,
	normalizePluginData,
	normalizeSettings,
	removeCategory,
	replaceCategory,
} from '../src/core/settings';

interface Category {
	id: string;
	name: string;
	color: string;
}

const NEW_CATEGORIES = [
	{ id: 'work', name: '工作', color: '#4a7fd4' },
	{ id: 'study', name: '學習', color: '#2f9e6e' },
	{ id: 'life', name: '生活', color: '#e08a2c' },
	{ id: 'other', name: '其他', color: '#6b7280' },
];
const EARLIER_CATEGORIES = [
	{ id: 'corporate', name: '企業內訓', color: '#3b82f6' },
	{ id: 'online_course', name: '線上課程 / Cohort', color: '#f97316' },
	{ id: 'coaching', name: '1-on-1 教練', color: '#a855f7' },
	{ id: 'publishing', name: '出版', color: '#10b981' },
	{ id: 'sponsorship', name: '業配 / 合作', color: '#ca8a04' },
	{ id: 'life', name: '生活', color: '#ec4899' },
	{ id: 'other', name: '其他', color: '#6b7280' },
];
const NEW_RULES = [
	{ text: '工作', category: 'work' },
	{ text: '學習', category: 'study' },
	{ text: '生活', category: 'life' },
];
const EARLIER_RULES = [
	{ text: '企業內訓', category: 'corporate' },
	{ text: '內訓', category: 'corporate' },
	{ text: '線上課程', category: 'online_course' },
	{ text: '課程', category: 'online_course' },
	{ text: '出版', category: 'publishing' },
	{ text: '教練', category: 'coaching' },
	{ text: '諮詢', category: 'coaching' },
	{ text: '業配', category: 'sponsorship' },
	{ text: '合作', category: 'sponsorship' },
	{ text: '生活', category: 'life' },
];
const IDS = NEW_CATEGORIES.map((category) => category.id);
const PROJECT = 'P-2026 範例專案 A';

describe('custom category data and migration', () => {
	it.each([
		{ label: 'null', raw: null, categories: NEW_CATEGORIES, rules: NEW_RULES },
		{ label: 'undefined', raw: undefined, categories: NEW_CATEGORIES, rules: NEW_RULES },
		{ label: 'empty object', raw: {}, categories: EARLIER_CATEGORIES, rules: EARLIER_RULES },
		{ label: 'only manual overrides', raw: { categoryOverrides: { [PROJECT]: 'publishing' } }, categories: EARLIER_CATEGORIES, rules: EARLIER_RULES },
		{ label: 'settings without categories', raw: { settings: { classificationRules: [{ text: '內訓', category: 'corporate' }] } }, categories: EARLIER_CATEGORIES, rules: [{ text: '內訓', category: 'corporate' }] },
	])('normalizes the migration input: $label', ({ raw, categories, rules }) => {
		const data = normalizePluginData(raw);
		expect(data.settings.categories).toEqual(categories);
		expect(data.settings.classificationRules).toEqual(rules);
		expect(data.categoryOverrides).toEqual(raw && 'categoryOverrides' in raw ? raw.categoryOverrides : {});
	});

	it('exports the exact new and earlier category and rule defaults', () => {
		expect(OTHER_CATEGORY_ID).toBe('other');
		expect(DEFAULT_CATEGORIES).toEqual(NEW_CATEGORIES);
		expect(LEGACY_CATEGORIES).toEqual(EARLIER_CATEGORIES);
		expect(DEFAULT_CLASSIFICATION_RULES).toEqual(NEW_RULES);
		expect(LEGACY_CLASSIFICATION_RULES).toEqual(EARLIER_RULES);
	});

	it('defaultSettings returns independent arrays and objects on every call', () => {
		const first = defaultSettings();
		const second = defaultSettings();
		expect(first.categories).not.toBe(second.categories);
		expect(first.classificationRules).not.toBe(second.classificationRules);
		expect(first.excludedProjects).not.toBe(second.excludedProjects);
		expect(first.calendars).not.toBe(second.calendars);
		for (let index = 0; index < first.categories.length; index++) {
			expect(first.categories[index]).not.toBe(second.categories[index]);
			expect(first.categories[index]).not.toBe(DEFAULT_CATEGORIES[index]);
		}
		for (let index = 0; index < first.classificationRules.length; index++) {
			expect(first.classificationRules[index]).not.toBe(second.classificationRules[index]);
			expect(first.classificationRules[index]).not.toBe(DEFAULT_CLASSIFICATION_RULES[index]);
		}
		for (const category of first.categories) {
			category.name = '改名';
			category.color = '#123456';
		}
		first.categories.push({ id: 'extra', name: '', color: '#123456' });
		first.classificationRules[0]!.text = '改字';
		first.classificationRules.push({ text: '', category: 'other' });
		expect(second.categories).toEqual(NEW_CATEGORIES);
		expect(second.classificationRules).toEqual(NEW_RULES);
		expect(defaultSettings()).toEqual(second);
		expect(DEFAULT_CATEGORIES).toEqual(NEW_CATEGORIES);
		expect(LEGACY_CATEGORIES).toEqual(EARLIER_CATEGORIES);
		expect(DEFAULT_CLASSIFICATION_RULES).toEqual(NEW_RULES);
	});

	it('A first install starts with four categories', () => {
		const { settings, categoryOverrides } = normalizePluginData(null);
		expect(settings.categories).toEqual(NEW_CATEGORIES);
		expect(classify('P-2026 學習計畫', categoryOverrides, settings.classificationRules, settings.categories.map((category: Category) => category.id))).toBe('study');
	});

	it('An earlier user sees no change', () => {
		const { settings, categoryOverrides } = normalizePluginData({ settings: { classificationRules: [{ text: '內訓', category: 'corporate' }] } });
		expect(settings.categories).toEqual(EARLIER_CATEGORIES);
		expect(classify('P-2026 範例內訓', categoryOverrides, settings.classificationRules, settings.categories.map((category: Category) => category.id))).toBe('corporate');
		expect(LEGACY_CATEGORIES.find((category: Category) => category.id === 'corporate')?.color).toBe('#3b82f6');
	});

	it('Data with only manual overrides counts as earlier data', () => {
		const { settings, categoryOverrides } = normalizePluginData({ categoryOverrides: { [PROJECT]: 'publishing' } });
		expect(settings.categories).toEqual(EARLIER_CATEGORIES);
		expect(classify(PROJECT, categoryOverrides, settings.classificationRules, settings.categories.map((category: Category) => category.id))).toBe('publishing');
	});
});

describe('category normalization and display', () => {
	it('A list without other gets it back', () => {
		expect(normalizeSettings({ categories: [{ id: 'work', name: '工作', color: '#4A7FD4' }] }).categories).toEqual([NEW_CATEGORIES[0], NEW_CATEGORIES[3]]);
	});

	it('Other is moved to the end', () => {
		expect(normalizeSettings({ categories: [NEW_CATEGORIES[3], NEW_CATEGORIES[0], NEW_CATEGORIES[1]] }).categories).toEqual([NEW_CATEGORIES[0], NEW_CATEGORIES[1], NEW_CATEGORIES[3]]);
	});

	it('drops non-objects, invalid IDs and later duplicate IDs while cleaning names', () => {
		const settings = normalizeSettings({ categories: [
			null, 3, 'work', {}, { id: '' }, { id: 3 },
			{ id: 'work', name: ' 工作 ', color: '#4A7FD4' },
			{ id: 'work', name: '重複', color: '#123456' },
			{ id: 'study', name: 3, color: '#2f9e6e' },
		] });
		expect(settings.categories).toEqual([NEW_CATEGORIES[0], { ...NEW_CATEGORIES[1], name: '' }, NEW_CATEGORIES[3]]);
	});

	it('replaces invalid colors with the defaults for the retained positions', () => {
		const colors: unknown[] = ['red', '#12345', '#gggggg', 3];
		const settings = normalizeSettings({ categories: colors.map((color, index) => ({ id: `example-${index}`, name: '', color })) });
		expect(settings.categories.map((category: Category) => category.color)).toEqual(['#4a7fd4', '#2f9e6e', '#e08a2c', '#8e5bd6', '#6b7280']);
	});

	it('drops rules whose category is absent from the cleaned list', () => {
		const settings = normalizeSettings({ categories: NEW_CATEGORIES, classificationRules: [...NEW_RULES, { text: '出版', category: 'publishing' }] });
		expect(settings.classificationRules).toEqual(NEW_RULES);
	});

	it('keeps the earlier defaults when categories are not an array', () => {
		for (const categories of [undefined, null, 'work', {}]) {
			expect(normalizeSettings({ categories }).categories).toEqual(EARLIER_CATEGORIES);
		}
		expect(normalizeSettings({}).classificationRules).toEqual(EARLIER_RULES);
	});

	it('An unnamed category gets a numbered name', () => {
		const categories = [NEW_CATEGORIES[0]!, { ...NEW_CATEGORIES[1]!, name: '' }, { ...NEW_CATEGORIES[3]!, name: '' }];
		expect(categories.map((category, index) => categoryDisplayName(category, index + 1))).toEqual(['工作', '分類 2', '其他']);
		expect(categoryDisplayName({ id: 'extra', name: '   ', color: '#123456' }, 1)).toBe('分類 1');
		expect(categoryDisplayName({ id: 'other', name: '   ', color: '#123456' }, 4)).toBe('其他');
	});

	it('uses the six default colors in a cycle starting at position one', () => {
		expect([1, 2, 3, 4, 5, 6, 7].map((position) => defaultCategoryColor(position))).toEqual(['#4a7fd4', '#2f9e6e', '#e08a2c', '#8e5bd6', '#1b9aaa', '#d6559e', '#4a7fd4']);
	});
});

describe('category list operations', () => {
	it('generates eight lowercase letters and digits and retries a used ID', () => {
		const occupied = generateCategoryId([], () => 0);
		expect(occupied).toMatch(/^category-[a-z0-9]{8}$/);
		let calls = 0;
		// 前八次重現同一個代號，接下來換值；不綁定字元表的排列方式。
		const next = generateCategoryId([occupied], () => calls++ < 8 ? 0 : 0.5);
		expect(next).toMatch(/^category-[a-z0-9]{8}$/);
		expect(next).not.toBe(occupied);
		expect(calls).toBeGreaterThan(8);
	});

	it('An added category gets the next default color', () => {
		const original = NEW_CATEGORIES.map((category) => ({ ...category }));
		const added = addCategory(original, () => 0.5);
		expect(added).toHaveLength(5);
		expect(added.slice(0, 3)).toEqual(NEW_CATEGORIES.slice(0, 3));
		expect(added[3]?.id).toMatch(/^category-[a-z0-9]{8}$/);
		expect(added[3]).toMatchObject({ name: '', color: '#8e5bd6' });
		expect(added[4]).toEqual(NEW_CATEGORIES[3]);
		expect(original).toEqual(NEW_CATEGORIES);
		expect(added).not.toBe(original);
		for (let index = 0; index < original.length; index++) {
			expect(added[index === original.length - 1 ? index + 1 : index]).not.toBe(original[index]);
		}
	});

	it('replaces only name or color and never changes the ID or input list', () => {
		const original = NEW_CATEGORIES.map((category) => ({ ...category }));
		const patch = { id: 'different', name: '客戶工作' };
		const renamed = replaceCategory(original, 0, patch);
		expect(renamed).toEqual([{ ...NEW_CATEGORIES[0], name: '客戶工作' }, ...NEW_CATEGORIES.slice(1)]);
		const recolored = replaceCategory(original, 0, { color: '#123456' });
		expect(recolored).toEqual([{ ...NEW_CATEGORIES[0], color: '#123456' }, ...NEW_CATEGORIES.slice(1)]);
		expect(original).toEqual(NEW_CATEGORIES);
		expect(renamed).not.toBe(original);
		for (let index = 0; index < original.length; index++) expect(renamed[index]).not.toBe(original[index]);
	});

	it('Deleting a category deletes its rules', () => {
		const settings = { ...defaultSettings(), classificationRules: [{ text: '工作', category: 'work' }, { text: '學習', category: 'study' }, { text: '讀書', category: 'study' }] };
		const before = structuredClone(settings);
		const removed = removeCategory(settings, 'study');
		expect(removed.categories).toEqual([NEW_CATEGORIES[0], NEW_CATEGORIES[2], NEW_CATEGORIES[3]]);
		expect(removed.classificationRules).toEqual([{ text: '工作', category: 'work' }]);
		expect(classify('P-2026 讀書會', {}, removed.classificationRules, removed.categories.map((category: Category) => category.id))).toBe('other');
		expect(settings).toEqual(before);
		expect(removed.categories).not.toBe(settings.categories);
		expect(removed.classificationRules).not.toBe(settings.classificationRules);
		expect(removed.categories[0]).not.toBe(settings.categories[0]);
		expect(removed.classificationRules[0]).not.toBe(settings.classificationRules[0]);
	});

	it('refuses to delete other and leaves categories and rules unchanged', () => {
		const settings = defaultSettings();
		const before = structuredClone(settings);
		const removed = removeCategory(settings, 'other');
		expect(removed).toMatchObject({ categories: before.categories, classificationRules: before.classificationRules });
		expect(settings).toEqual(before);
	});

	it('Renaming keeps the rules', () => {
		const id = 'category-a1b2c3d4';
		const rules = [{ text: '顧問', category: id }];
		const categories = replaceCategory([{ id, name: '工作', color: '#4a7fd4' }, NEW_CATEGORIES[3]!], 0, { name: '客戶工作' });
		const settings = normalizeSettings({ categories, classificationRules: rules });
		expect(settings.classificationRules).toEqual(rules);
		expect(classify('P-2026 顧問案', {}, settings.classificationRules, settings.categories.map((category: Category) => category.id))).toBe(id);
		const renamed = settings.categories[0];
		if (!renamed) throw new Error('Missing renamed category');
		expect(categoryDisplayName(renamed, 1)).toBe('客戶工作');
	});

	it('adds classification rules with other as the category', () => {
		expect(addClassificationRule(NEW_RULES)).toEqual([...NEW_RULES, { text: '', category: 'other' }]);
	});
});

describe('classification and device preferences use the current category IDs', () => {
	it('A manual pick of a deleted category is ignored', () => {
		const overrides = { [PROJECT]: 'study' };
		const ids = ['work', 'life', 'other'];
		expect(classify(PROJECT, overrides, [], ids)).toBe('other');
		expect(classify(PROJECT, overrides, [{ text: '範例', category: 'work' }], ids)).toBe('work');
		expect(overrides).toEqual({ [PROJECT]: 'study' });
	});

	it('honors a manual pick of a category in the current list', () => {
		expect(classify(PROJECT, { [PROJECT]: 'work' }, [{ text: '範例', category: 'life' }], IDS)).toBe('work');
	});

	it.each([null, '', 'broken JSON', '42', '{}'])('uses category list order when no valid order is stored: %j', (raw) => {
		expect(parseCategoryOrder(raw, IDS)).toEqual(IDS);
	});

	it('keeps valid stored IDs and appends missing IDs in list order', () => {
		expect(parseCategoryOrder('["life","deleted","work"]', IDS)).toEqual(['life', 'work', 'study', 'other']);
	});

	it('appends a newly added category after the saved legend order', () => {
		const raw = '["life","work","study","other"]';
		expect(parseCategoryOrder(raw, ['work', 'study', 'life', 'category-a1b2c3d4', 'other'])).toEqual(['life', 'work', 'study', 'other', 'category-a1b2c3d4']);
	});

	it('clears a pin whose category is no longer in the list', () => {
		expect(parsePinnedCategory('"study"', ['work', 'life', 'other'])).toBeNull();
		expect(parsePinnedCategory('"work"', IDS)).toBe('work');
	});

	it('Unknown category is rejected against the current category list', () => {
		const original = { [PROJECT]: 'life' };
		const rejected = applyCategoryOverride(original, PROJECT, 'corporate', IDS);
		expect(rejected).toEqual({ ok: false, overrides: original });
		expect(rejected.overrides).toBe(original);
		expect(original).toEqual({ [PROJECT]: 'life' });
		expect(applyCategoryOverride(original, PROJECT, 'work', IDS)).toEqual({ ok: true, overrides: { [PROJECT]: 'work' } });
	});
});
