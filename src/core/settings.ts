import { DEFAULT_CATEGORIES, LEGACY_CATEGORIES, OTHER_CATEGORY_ID, type CategorySetting } from './config';

// 一條分類規則：專案名稱包含 `text` 就歸到 `category`。
export interface ClassificationRule {
	text: string;
	category: string;
}

// 一個行事曆：顯示名稱，加上密鑰儲存區裡那把鑰匙的 ID。連結本身只存在鑰匙裡，
// 不進外掛資料，外掛資料才不會把等同讀取密碼的私密網址以明文同步出去。
export interface CalendarSetting {
	name: string;
	secretId: string;
	color: string;
}

const DEFAULT_CALENDAR_COLORS = ['#4a7fd4', '#2f9e6e', '#e08a2c', '#8e5bd6', '#1b9aaa', '#d6559e'];

// 位置從 1 起算，包含還沒填連結的列，名稱與預設色才會和設定頁的位置一致。
export function defaultCalendarColor(position: number): string {
	return DEFAULT_CALENDAR_COLORS[(position - 1) % DEFAULT_CALENDAR_COLORS.length] ?? DEFAULT_CALENDAR_COLORS[0]!;
}

export function calendarColor(calendar: CalendarSetting, position: number): string {
	return calendar.color || defaultCalendarColor(position);
}

export function calendarDisplayName(calendar: CalendarSetting, position: number): string {
	return calendar.name.trim() || `行事曆 ${position}`;
}

export const CALENDAR_SECRET_PREFIX = 'project-dashboard-calendar-';
const CALENDAR_SECRET_CHARACTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function generateCalendarSecretId(usedIds: readonly string[], random: () => number = Math.random): string {
	const used = new Set(usedIds);
	let id: string;
	do {
		id = CALENDAR_SECRET_PREFIX;
		for (let i = 0; i < 8; i++) {
			id += CALENDAR_SECRET_CHARACTERS.charAt(Math.floor(random() * CALENDAR_SECRET_CHARACTERS.length));
		}
	} while (used.has(id));
	return id;
}

export function calendarLinkPlaceholder(secretId: string, storedValue: string | null): string {
	if (secretId === '') return 'Paste the calendar link here';
	return storedValue
		? 'Link saved. Paste a new link to change it.'
		: 'This computer has no link yet. Paste it here.';
}

export interface DashboardSettings {
	projectFolder: string;
	categories: CategorySetting[];
	classificationRules: ClassificationRule[];
	excludedProjects: string[];
	// 1（星期一）到 7（星期日）的整數。
	scheduleWeekday: number;
	saturdayCountsAsNextWeek: boolean;
	calendars: CalendarSetting[];
}

export interface PluginData {
	categoryOverrides: Record<string, string>;
	settings: DashboardSettings;
}

export const DEFAULT_PROJECT_FOLDER = 'Projects';
export const DEFAULT_SCHEDULE_WEEKDAY = 5;

// 十條預設分類規則，順序就是比對順序：較長的詞排在包含它的短詞之前，
// 「企業內訓」才不會先被「內訓」吃掉（兩者同分類，但順序規則要看得出來）。
export const LEGACY_CLASSIFICATION_RULES: readonly ClassificationRule[] = [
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

export const DEFAULT_CLASSIFICATION_RULES: readonly ClassificationRule[] = [
	{ text: '工作', category: 'work' },
	{ text: '學習', category: 'study' },
	{ text: '生活', category: 'life' },
];

// 工廠函式而不是常數：每次都給一份新的陣列與新的規則物件，呼叫端改到回傳值時
// 不會連預設值一起改掉（Object.assign 共用參照的問題）。
export function defaultSettings(): DashboardSettings {
	return {
		projectFolder: DEFAULT_PROJECT_FOLDER,
		categories: DEFAULT_CATEGORIES.map((category) => ({ ...category })),
		classificationRules: DEFAULT_CLASSIFICATION_RULES.map((r) => ({ ...r })),
		excludedProjects: [],
		scheduleWeekday: DEFAULT_SCHEDULE_WEEKDAY,
		saturdayCountsAsNextWeek: false,
		calendars: [],
	};
}

function normalizeProjectFolder(raw: unknown): string {
	if (typeof raw !== 'string') return DEFAULT_PROJECT_FOLDER;
	// 前後的 `/` 去掉：使用者從 Obsidian 複製路徑時常會帶著，而 vault 的
	// getAbstractFileByPath 只認不帶斜線的寫法。
	const folder = raw.trim().replace(/^\/+/, '').replace(/\/+$/, '').trim();
	return folder === '' ? DEFAULT_PROJECT_FOLDER : folder;
}

export function categoryDisplayName(category: CategorySetting, position: number): string {
	return category.name.trim() || (category.id === OTHER_CATEGORY_ID ? '其他' : `分類 ${position}`);
}

export function defaultCategoryColor(position: number): string {
	return defaultCalendarColor(position);
}

function normalizeCategoryColor(color: unknown, position: number): string {
	return typeof color === 'string' && color.length === 7 && /^#[0-9a-f]{6}$/i.test(color)
		? color.toLowerCase()
		: defaultCategoryColor(position);
}

function normalizeCategories(raw: unknown): CategorySetting[] {
	if (!Array.isArray(raw)) return LEGACY_CATEGORIES.map((category) => ({ ...category }));
	const categories: CategorySetting[] = [];
	const ids = new Set<string>();
	for (const entry of raw) {
		if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
		const { id, name, color } = entry as { id?: unknown; name?: unknown; color?: unknown };
		if (typeof id !== 'string' || id.trim() === '' || ids.has(id)) continue;
		ids.add(id);
		categories.push({
			id,
			name: typeof name === 'string' ? name.trim() : '',
			color: normalizeCategoryColor(color, categories.length + 1),
		});
	}
	const other = categories.find((category) => category.id === OTHER_CATEGORY_ID)
		?? { id: OTHER_CATEGORY_ID, name: '其他', color: '#6b7280' };
	return [...categories.filter((category) => category.id !== OTHER_CATEGORY_ID), other];
}

export function generateCategoryId(usedIds: readonly string[], random: () => number = Math.random): string {
	const used = new Set(usedIds);
	const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
	let id: string;
	do {
		id = 'category-';
		for (let i = 0; i < 8; i++) {
			id += characters.charAt(Math.floor(random() * characters.length));
		}
	} while (used.has(id));
	return id;
}

export function addCategory(categories: readonly CategorySetting[], random: () => number = Math.random): CategorySetting[] {
	const next = categories.map((category) => ({ ...category }));
	const otherIndex = next.findIndex((category) => category.id === OTHER_CATEGORY_ID);
	const index = otherIndex === -1 ? next.length : otherIndex;
	next.splice(index, 0, {
		id: generateCategoryId(categories.map((category) => category.id), random),
		name: '',
		color: defaultCategoryColor(index + 1),
	});
	return next;
}

export function replaceCategory(
	categories: readonly CategorySetting[],
	index: number,
	patch: Partial<Pick<CategorySetting, 'name' | 'color'>>,
): CategorySetting[] {
	return categories.map((category, i) => ({
		...category,
		...(i === index && patch.name !== undefined ? { name: patch.name } : {}),
		...(i === index && patch.color !== undefined ? { color: patch.color } : {}),
	}));
}

export function removeCategory(
	settings: DashboardSettings,
	id: string,
): Pick<DashboardSettings, 'categories' | 'classificationRules'> {
	return {
		categories: settings.categories
			.filter((category) => id === OTHER_CATEGORY_ID || category.id !== id)
			.map((category) => ({ ...category })),
		classificationRules: settings.classificationRules
			.filter((rule) => id === OTHER_CATEGORY_ID || rule.category !== id)
			.map((rule) => ({ ...rule })),
	};
}

function normalizeClassificationRules(raw: unknown, categoryIds: readonly string[]): ClassificationRule[] {
	const entries = Array.isArray(raw) ? raw : LEGACY_CLASSIFICATION_RULES;
	const rules: ClassificationRule[] = [];
	for (const entry of entries) {
		if (typeof entry !== 'object' || entry === null) continue;
		const { text, category } = entry as { text?: unknown; category?: unknown };
		if (typeof text !== 'string') continue;
		if (typeof category !== 'string' || !categoryIds.includes(category)) continue;
		// 文字空白的規則照樣留著：剛按「新增分類規則」還沒打字的那一列，存檔後
		// 不能消失，否則設定頁的列與存起來的清單會對不上。分類時再跳過它。
		rules.push({ text: text.trim(), category });
	}
	return rules;
}

function normalizeExcludedProjects(raw: unknown): string[] {
	if (!Array.isArray(raw)) return [];
	const result: string[] = [];
	for (const entry of raw) {
		if (typeof entry !== 'string') continue;
		const trimmed = entry.trim();
		// 空白的一行會讓每個專案都「包含」它而整個儀表板清空，所以丟掉。
		if (trimmed !== '') result.push(trimmed);
	}
	return result;
}

function normalizeCalendars(raw: unknown): CalendarSetting[] {
	if (!Array.isArray(raw)) return [];
	const calendars: CalendarSetting[] = [];
	for (const entry of raw) {
		// 只有物件算一列；字串、數字、`null` 之類的項目沒有名稱與鑰匙可用，丟掉。
		if (typeof entry !== 'object' || entry === null) continue;
		const { name, secretId, color } = entry as { name?: unknown; secretId?: unknown; color?: unknown };
		// 名稱或鑰匙空白的一列照樣留著：剛按「Add a calendar」還沒填完的那一列，
		// 存檔後不能消失，否則設定頁的列與存起來的清單會對不上。讀取時再跳過它。
		calendars.push({
			name: typeof name === 'string' ? name.trim() : '',
			secretId: typeof secretId === 'string' ? secretId.trim() : '',
			color: typeof color === 'string' && color.length === 7 && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : '',
		});
	}
	return calendars;
}

function normalizeScheduleWeekday(raw: unknown): number {
	if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1 || raw > 7) return DEFAULT_SCHEDULE_WEEKDAY;
	return raw;
}

// 每個欄位各自檢查：一個欄位壞掉只換成該欄位的預設值，其他設定照舊。
export function normalizeSettings(raw: unknown): DashboardSettings {
	const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
	const categories = normalizeCategories(source.categories);
	return {
		projectFolder: normalizeProjectFolder(source.projectFolder),
		categories,
		classificationRules: normalizeClassificationRules(source.classificationRules, categories.map((category) => category.id)),
		excludedProjects: normalizeExcludedProjects(source.excludedProjects),
		scheduleWeekday: normalizeScheduleWeekday(source.scheduleWeekday),
		saturdayCountsAsNextWeek: typeof source.saturdayCountsAsNextWeek === 'boolean'
			? source.saturdayCountsAsNextWeek
			: false,
		calendars: normalizeCalendars(source.calendars),
	};
}

// 設定頁的分類規則清單操作：都回傳新陣列與新規則物件，呼叫端把結果交給
// updateSettings 就好，不必自己注意有沒有改到原本那一份。

export function addClassificationRule(rules: readonly ClassificationRule[]): ClassificationRule[] {
	// 新增的那一列文字空白、分類 other；normalize 會留著它，分類時跳過。
	return [...rules.map((r) => ({ ...r })), { text: '', category: 'other' }];
}

export function removeClassificationRule(rules: readonly ClassificationRule[], index: number): ClassificationRule[] {
	const next = rules.map((r) => ({ ...r }));
	if (index < 0 || index >= next.length) return next;
	next.splice(index, 1);
	return next;
}

export function replaceClassificationRule(
	rules: readonly ClassificationRule[],
	index: number,
	patch: Partial<ClassificationRule>,
): ClassificationRule[] {
	return rules.map((rule, i) => (i === index ? { ...rule, ...patch } : { ...rule }));
}

// delta 是 −1（上移）或 +1（下移）。移出範圍就原樣回傳：首列的上移與末列的下移
// 在設定頁是停用的，這裡再擋一次，順序才不會因為誤用而亂掉。
export function moveClassificationRule(
	rules: readonly ClassificationRule[],
	index: number,
	delta: number,
): ClassificationRule[] {
	const next = rules.map((r) => ({ ...r }));
	const target = index + delta;
	if (index < 0 || index >= next.length || target < 0 || target >= next.length) return next;
	const [moved] = next.splice(index, 1);
	next.splice(target, 0, moved!);
	return next;
}

// 設定頁的行事曆清單操作：和分類規則的輔助函式同一套做法，都回傳新陣列與新物件。

export function addCalendar(calendars: readonly CalendarSetting[]): CalendarSetting[] {
	// 新增的那一列名稱與鑰匙都空白；normalize 會留著它，讀取時跳過。
	return [...calendars.map((c) => ({ ...c })), { name: '', secretId: '', color: '' }];
}

export function removeCalendar(calendars: readonly CalendarSetting[], index: number): CalendarSetting[] {
	const next = calendars.map((c) => ({ ...c }));
	if (index < 0 || index >= next.length) return next;
	next.splice(index, 1);
	return next;
}

export function replaceCalendar(
	calendars: readonly CalendarSetting[],
	index: number,
	patch: Partial<CalendarSetting>,
): CalendarSetting[] {
	return calendars.map((calendar, i) => (i === index ? { ...calendar, ...patch } : { ...calendar }));
}

// 星期幾下拉選單的選項值是 `"1"` 到 `"7"`，存進設定前轉成整數：文字 `"6"` 會被
// 檢查規則當成無效而退回星期五。
export function weekdayFromOption(value: string): number {
	const parsed = Number(value);
	if (!Number.isInteger(parsed) || parsed < 1 || parsed > 7) return DEFAULT_SCHEDULE_WEEKDAY;
	return parsed;
}

function isPlainStringRecord(value: unknown): value is Record<string, string> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
	return Object.values(value).every((v) => typeof v === 'string');
}

export function normalizePluginData(raw: unknown): PluginData {
	// 只有完全沒有資料才算新安裝，曾存過手動分類的使用者也要沿用舊分類。
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
		return { categoryOverrides: {}, settings: defaultSettings() };
	}
	const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
	const overrides = source.categoryOverrides;
	return {
		// 不是「每個值都是字串的物件」就整份丟掉；分類鍵不存在的項目由 classify 忽略。
		categoryOverrides: isPlainStringRecord(overrides) ? { ...overrides } : {},
		settings: normalizeSettings(source.settings),
	};
}
