import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceLeaf } from 'obsidian';
import { CalendarStore } from '../src/calendar-store';
import { PluginDataStore, SETTINGS_SAVE_DELAY_MS } from '../src/core/plugin-data-store';
import { defaultSettings } from '../src/core/settings';
import type ProjectDashboardPlugin from '../src/main';
import { VaultSource } from '../src/vault-source';
import { ProjectDashboardView } from '../src/view';
import { Platform, SettingsElement, TFile, TFolder, Vault } from './stubs/obsidian';

function find(el: SettingsElement, predicate: (el: SettingsElement) => boolean): SettingsElement[] {
	return [...(predicate(el) ? [el] : []), ...el.children.flatMap((child) => find(child, predicate))];
}
function byClass(el: SettingsElement, cls: string): SettingsElement[] {
	return find(el, (child) => child.classes.has(cls));
}
function textOf(el: SettingsElement): string {
	return el.textContent + el.children.map(textOf).join('');
}
function required<T>(value: T | null | undefined, description: string): T {
	expect(value, description).toBeDefined();
	expect(value, description).not.toBeNull();
	return value!;
}

// node 沒有版面與事件冒泡；只補這份驗收所需的 DOM，不改共用替身。
function matches(el: SettingsElement, selector: string): boolean {
	return selector.split(',').some((part) => {
		const s = part.trim();
		const tag = /^[a-z]+/i.exec(s)?.[0];
		if (tag && el.tagName.toLowerCase() !== tag.toLowerCase()) return false;
		const id = /#([\w-]+)/.exec(s)?.[1];
		if (id && el.attributes.get('id') !== id) return false;
		for (const cls of s.matchAll(/\.([\w-]+)/g)) if (!el.classes.has(cls[1]!)) return false;
		for (const attr of s.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) {
			const name = attr[1]!;
			const value = name.startsWith('data-') ? el.dataset[name.slice(5)] : el.attributes.get(name);
			if (value === undefined || (attr[2] !== undefined && value !== attr[2])) return false;
		}
		return true;
	});
}

class Element extends SettingsElement {
	children: Element[] = [];
	parentElement: Element | null = null;
	scrollTop = 0;
	scrollLeft = 0;
	clientWidth = 1200;
	offsetWidth = 300;
	offsetHeight = 200;
	rect = { left: 0, top: 0, right: 1200, bottom: 900 };
	constructor(readonly ownerDocument: TestDocument) { super(); }
	get classList() {
		return {
			contains: (name: string) => this.classes.has(name),
			add: (name: string) => { this.classes.add(name); },
			remove: (name: string) => { this.classes.delete(name); },
		};
	}
	get isConnected(): boolean { return this.ownerDocument.body.contains(this); }
	createEl(tag: string, options: { cls?: string; text?: string; attr?: Record<string, string | number> } = {}): Element {
		const child = new Element(this.ownerDocument);
		child.tagName = tag;
		child.parentElement = this;
		for (const cls of options.cls?.split(' ') ?? []) child.addClass(cls);
		for (const [name, value] of Object.entries(options.attr ?? {})) child.setAttribute(name, String(value));
		child.textContent = options.text ?? '';
		this.children.push(child);
		return child;
	}
	createDiv(options: { cls?: string; text?: string; attr?: Record<string, string | number> } = {}): Element {
		return this.createEl('div', options);
	}
	createSpan(options: { cls?: string; text?: string; attr?: Record<string, string | number> } = {}): Element {
		return this.createEl('span', options);
	}
	getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
	querySelectorAll(selector: string): SettingsElement[] {
		return this.children.flatMap((child) => find(child, (entry) => matches(entry, selector)));
	}
	querySelector(selector: string): SettingsElement | null { return this.querySelectorAll(selector)[0] ?? null; }
	closest(selector: string): Element | null {
		return matches(this, selector) ? this : this.parentElement?.closest(selector) ?? null;
	}
	empty(): void {
		for (const child of this.children) child.parentElement = null;
		this.children = [];
		this.textContent = '';
	}
	remove(): void {
		if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((child) => child !== this);
		this.parentElement = null;
	}
	appendChild(child: Element): Element {
		child.remove();
		child.parentElement = this;
		this.children.push(child);
		return child;
	}
	getBoundingClientRect() { return { ...this.rect, width: this.rect.right - this.rect.left, height: this.rect.bottom - this.rect.top }; }
	focus(): void { this.ownerDocument.activeElement = this; }
	onWindowMigrated(): () => void { return () => {}; }
}

class TestDocument extends EventTarget {
	readonly body = new Element(this);
	readonly defaultView = Object.assign(new EventTarget(), { innerWidth: 1200, innerHeight: 900 });
	activeElement: SettingsElement | null = null;
}

const CATEGORIES = [
	{ id: 'work', name: '工作', color: '#4a7fd4' },
	{ id: 'study', name: '學習', color: '#2f9e6e' },
	{ id: 'life', name: '生活', color: '#e08a2c' },
	{ id: 'other', name: '其他', color: '#6b7280' },
];
const RULES = [{ text: '工作', category: 'work' }, { text: '學習', category: 'study' }, { text: '生活', category: 'life' }];
const cleanups: Array<() => Promise<void>> = [];

// 只注入 ItemView 在 Obsidian 執行時提供的環境，不呼叫 view 的私有方法。
interface ViewEnvironment {
	app: unknown;
	leaf: unknown;
	contentEl: Element;
	containerEl: Element;
	registerDomEvent(target: EventTarget, name: string, callback: EventListener): void;
	register(dispose: () => void): void;
}

async function setup(options: { pinned?: string; unnamed?: boolean } = {}) {
	const categories = CATEGORIES.map((category) => ({ ...category }));
	if (options.unnamed) categories[1]!.name = '';
	const store = new PluginDataStore({
		load: () => Promise.resolve({ settings: { ...defaultSettings(), categories, classificationRules: RULES } }),
		save: async () => {},
		timers: { set: (fn, ms) => Number(setTimeout(fn, ms)), clear: (id) => clearTimeout(id) },
		onSaveError: () => { throw new Error('Unexpected save failure'); },
	});
	await store.init();
	const vault = new Vault();
	const folder = new TFolder('Projects');
	vault.setAbstractFile(folder);
	const files = ['P-2026 生活範例專案 A', 'P-2026 工作範例專案 B'].map((name) => {
		const file = new TFile(`Projects/${name}.md`);
		vault.setAbstractFile(file);
		folder.children.push(file);
		vault.setFileContent(file.path, '---\n開始日期: 2026-01-01\n預計結束日期: 2026-12-31\n---\n- [ ] 範例任務 📅 2026-11-20');
		return file;
	});
	const source = new VaultSource(vault, () => store.data.categoryOverrides, () => store.data.settings);
	const calendars = new CalendarStore({
		request: async () => ({ status: 200, text: 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR' }),
		getSecret: () => null, now: () => new Date(), calendars: () => store.data.settings.calendars,
	});
	const doc = new TestDocument();
	const root = doc.body.createDiv();
	const local = new Map<string, string>([['dashboard.helpFirstSeen', 'true']]);
	if (options.pinned) local.set('dashboard.pinnedCategory', JSON.stringify(options.pinned));
	const saveLocalStorage = vi.fn((key: string, value: string) => { local.set(key, value); });
	const disposers: Array<() => void> = [];
	const leaf = { openFile: vi.fn(async () => {}) };
	const view = new ProjectDashboardView(leaf as unknown as WorkspaceLeaf, source, { store, calendars } as unknown as ProjectDashboardPlugin);
	const environment = view as unknown as ViewEnvironment;
	Object.assign(environment, {
		app: {
			vault, scope: {}, loadLocalStorage: (key: string) => local.get(key) ?? null, saveLocalStorage,
			workspace: { createLeafBySplit: vi.fn(), iterateAllLeaves: vi.fn() },
		},
		leaf, contentEl: root, containerEl: root,
		registerDomEvent: (target: EventTarget, name: string, callback: EventListener) => {
			target.addEventListener(name, callback);
			disposers.push(() => target.removeEventListener(name, callback));
		},
		register: (dispose: () => void) => { disposers.push(dispose); },
	});
	cleanups.push(async () => {
		await view.onClose();
		for (const dispose of disposers) dispose();
		calendars.dispose();
		store.dispose();
	});
	await view.onOpen();
	await vi.advanceTimersByTimeAsync(0);
	const legend = () => byClass(root, 'legend-item');
	const row = (index: number) => required(find(root, (el) => el.tagName === 'tr'
		&& byClass(el, 'name').some((name) => name.dataset.path === files[index]!.path))[0], `project row ${index}`);
	return { store, root, legend, row, local, saveLocalStorage };
}

describe('custom categories on the open desktop dashboard', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 10, 20, 12));
		Platform.isPhone = false;
		Platform.isTablet = false;
		vi.stubGlobal('window', {
			setTimeout: (fn: () => void, ms: number) => Number(setTimeout(fn, ms)),
			clearTimeout: (id: number) => clearTimeout(id),
		});
	});

	afterEach(async () => {
		for (const cleanup of cleanups.splice(0)) await cleanup();
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('shows legend names and colors in category list order when no order is saved', async () => {
		const c = await setup();
		expect(c.legend().map(textOf)).toEqual(['工作', '學習', '生活', '其他']);
		expect(c.legend().map((item) => item.dataset.category)).toEqual(['work', 'study', 'life', 'other']);
		expect(c.legend().map((item) => required(byClass(item, 'legend-swatch')[0], 'legend swatch').cssProps['--pd-cat-color'])).toEqual(CATEGORIES.map((category) => category.color));
		expect(c.row(0).cssProps['--pd-cat-color']).toBe('#e08a2c');
		expect(c.row(1).cssProps['--pd-cat-color']).toBe('#4a7fd4');
	});

	it('An unnamed category gets a numbered name: dashboard legend', async () => {
		const c = await setup({ unnamed: true });
		expect(c.legend().map(textOf)).toEqual(['工作', '分類 2', '生活', '其他']);
	});

	it('The row control lists the user\'s categories', async () => {
		const c = await setup();
		const edit = required(find(c.root, (el) => el.attributes.get('id') === 'edit-categories')[0], 'edit checkbox');
		expect(edit.parentElement?.textContent).toBe('編輯分類與狀態');
		edit.checked = true;
		edit.dispatchEvent(new Event('change'));
		expect(c.root.classes.has('editing-categories')).toBe(true);
		for (const index of [0, 1]) {
			const select = required(byClass(c.row(index), 'cat-select')[0], 'category select');
			expect(select.children.map((option) => [option.value, option.textContent])).toEqual([
				['__auto__', '自動（清除覆寫）'], ['work', '工作'], ['study', '學習'], ['life', '生活'], ['other', '其他'],
			]);
		}
	});

	it('A new name shows up on the open dashboard', async () => {
		const c = await setup();
		const color = c.row(0).cssProps['--pd-cat-color'];
		const settings = c.store.data.settings;
		c.store.updateSettings({ ...settings, categories: settings.categories.map((category: typeof CATEGORIES[number]) => category.id === 'life' ? { ...category, name: '家庭' } : category) });
		await vi.advanceTimersByTimeAsync(SETTINGS_SAVE_DELAY_MS);
		await vi.advanceTimersByTimeAsync(1000);
		expect(c.legend().map(textOf)).toEqual(['工作', '學習', '家庭', '其他']);
		expect(color).toBe('#e08a2c');
		expect(c.row(0).cssProps['--pd-cat-color']).toBe(color);
		expect(c.local.has('dashboard.categoryOrder')).toBe(false);
		expect(c.saveLocalStorage.mock.calls.filter(([key]) => key === 'dashboard.categoryOrder')).toEqual([]);
	});

	it('leaves no category pinned after deleting the pinned category', async () => {
		const c = await setup({ pinned: 'life' });
		expect(c.legend().filter((item) => item.classes.has('active')).map((item) => item.dataset.category)).toEqual(['life']);
		const settings = c.store.data.settings;
		c.store.updateSettings({
			...settings,
			categories: settings.categories.filter((category: typeof CATEGORIES[number]) => category.id !== 'life'),
			classificationRules: settings.classificationRules.filter((rule) => rule.category !== 'life'),
		});
		await vi.advanceTimersByTimeAsync(SETTINGS_SAVE_DELAY_MS + 1000);
		expect(c.legend().map(textOf)).toEqual(['工作', '學習', '其他']);
		expect(c.legend().filter((item) => item.classes.has('active'))).toEqual([]);
		expect(c.local.get('dashboard.pinnedCategory')).toBe('"life"');
		expect(c.saveLocalStorage.mock.calls.filter(([key]) => key === 'dashboard.categoryOrder')).toEqual([]);
	});
});
