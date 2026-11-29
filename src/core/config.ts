export interface CategoryDef {
	label: string;
	color: string;
}

export interface CategorySetting {
	id: string;
	name: string;
	color: string;
}

export const OTHER_CATEGORY_ID = 'other';

export const LEGACY_CATEGORIES: readonly CategorySetting[] = [
	{ id: 'corporate', name: '企業內訓', color: '#3b82f6' },
	{ id: 'online_course', name: '線上課程 / Cohort', color: '#f97316' },
	{ id: 'coaching', name: '1-on-1 教練', color: '#a855f7' },
	{ id: 'publishing', name: '出版', color: '#10b981' },
	{ id: 'sponsorship', name: '業配 / 合作', color: '#ca8a04' },
	{ id: 'life', name: '生活', color: '#ec4899' },
	{ id: OTHER_CATEGORY_ID, name: '其他', color: '#6b7280' },
];

export const DEFAULT_CATEGORIES: readonly CategorySetting[] = [
	{ id: 'work', name: '工作', color: '#4a7fd4' },
	{ id: 'study', name: '學習', color: '#2f9e6e' },
	{ id: 'life', name: '生活', color: '#e08a2c' },
	{ id: OTHER_CATEGORY_ID, name: '其他', color: '#6b7280' },
];
