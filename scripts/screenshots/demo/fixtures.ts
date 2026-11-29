import { LEGACY_CATEGORIES } from '../../../src/core/config';
import { defaultSettings, LEGACY_CLASSIFICATION_RULES, type PluginData } from '../../../src/core/settings';
import type { ScanInput } from '../../../src/core/scan';

export const DEMO_TODAY = '2026-11-20';
export const COURSE_PATH = 'Projects/🚧 P-20260901 範例線上課程製作.md';

function note(filename: string, start: string, end: string, tasks: string[]): ScanInput {
	return {
		filename,
		path: `Projects/${filename}`,
		text: ['---', `開始日期: ${start}`, `預計結束日期: ${end}`, '---', '', '## 任務', ...tasks, ''].join('\n'),
	};
}

export const projects: ScanInput[] = [
	note('🚧 P-20260901 範例線上課程製作.md', '2026-09-01', '2027-02-26', [
		'- [x] 整理學習目標 📅 2026-09-04 ✅ 2026-09-04',
		'- [x] 完成課程大綱 📅 2026-10-09 ✅ 2026-10-09',
		'- [x] 確認示範素材 📅 2026-11-06 ✅ 2026-11-06',
		'- [ ] 修訂練習題 📅 2026-11-13',
		'- [x] 完成試錄 📅 2026-11-17 ✅ 2026-11-17',
		'- [ ] 錄製第一單元 📅 2026-11-20',
		'- [ ] 整理試看回饋 📅 2026-11-27',
		'- [ ] 完成剪輯 📅 2026-12-18',
		'- [ ] 開放試看 📅 2027-01-15',
		'- [ ] 完成上架準備 📅 2027-02-19',
		'- [ ] 補充課後練習',
		'- [ ] 設計學習檢核表',
	]),
	note('🚧 P-20260302 範例企業內訓規劃.md', '2026-03-02', '2027-01-29', [
		'- [x] 確認年度教學需求 📅 2026-03-06 ✅ 2026-03-06',
		'- [x] 試教第一版教材 📅 2026-04-17 ✅ 2026-04-17',
		'- [x] 整理教學回饋 📅 2026-07-10 ✅ 2026-07-10',
		'- [x] 整理課前需求 📅 2026-11-06 ✅ 2026-11-06',
		'- [ ] 寄出課前問卷 📅 2026-11-12',
		'- [ ] 準備操作示範 📅 2026-11-19',
		'- [ ] 完成教學簡報 📅 2026-11-26',
		'- [ ] 進行課程演練 📅 2026-12-11',
		'- [ ] 整理課後回饋 📅 2027-01-22',
		'- [ ] 補充學員講義',
	]),
	note('🚧 P-20260105 範例教練方案.md', '2026-01-05', '2026-12-31', [
		'- [x] 設計訪談題目 📅 2026-01-09 ✅ 2026-01-09',
		'- [x] 訪談第一階段需求 📅 2026-02-06 ✅ 2026-02-06',
		'- [x] 回顧季度行動 📅 2026-03-20 ✅ 2026-03-20',
		'- [x] 調整教練方案 📅 2026-06-12 ✅ 2026-06-12',
		'- [x] 整理追蹤紀錄 📅 2026-08-21 ✅ 2026-08-21',
		'- [x] 完成初次訪談 📅 2026-11-04 ✅ 2026-11-04',
		'- [ ] 整理行動清單 📅 2026-11-11',
		'- [ ] 進行第二次討論 📅 2026-11-18',
		'- [ ] 回顧本月進度 📅 2026-11-25',
		'- [ ] 完成方案復盤 📅 2026-12-23',
	]),
	note('⏳ P-20260515 範例出版企劃.md', '2026-05-15', '2027-02-26', [
		'- [x] 整理章節構想 📅 2026-05-22 ✅ 2026-05-22',
		'- [x] 討論試讀版本 📅 2026-07-17 ✅ 2026-07-17',
		'- [ ] 整理章節回饋 📅 2026-08-21',
		'- [ ] 修訂試讀章節 📅 2026-11-20',
		'- [ ] 完成全書草稿 📅 2027-01-29',
		'- [ ] 整理編輯回饋 📅 2027-02-12',
		'- [ ] 補充插圖構想',
	]),
	note('🚧 P-20261001 範例合作案.md', '2026-10-01', '2026-11-20', [
		'- [x] 討論合作提案 📅 2026-10-09 ✅ 2026-10-09',
		'- [x] 確認合作內容 📅 2026-11-03 ✅ 2026-11-03',
		'- [ ] 完成示範初稿 📅 2026-11-10',
		'- [ ] 討論修訂方向 📅 2026-11-20',
		'- [ ] 補交延伸素材 📅 2026-12-04',
		'- [ ] 整理成果紀錄',
	]),
	note('🚧 P-20260101 範例生活計畫.md', '2026-01-01', '2027-02-28', [
		'- [x] 整理年度方向 📅 2026-01-02 ✅ 2026-01-02',
		'- [x] 安排春季走讀 📅 2026-03-13 ✅ 2026-03-13',
		'- [x] 整理居家空間 📅 2026-06-05 ✅ 2026-06-05',
		'- [x] 回顧夏季閱讀 📅 2026-08-28 ✅ 2026-08-28',
		'- [x] 整理閱讀清單 📅 2026-11-07 ✅ 2026-11-07',
		'- [ ] 安排戶外走讀 📅 2026-11-14',
		'- [ ] 整理生活照片 📅 2026-11-21',
		'- [ ] 回顧本月筆記 📅 2026-11-28',
		'- [ ] 規劃新年旅行 📅 2027-01-08',
		'- [ ] 整理旅途筆記 📅 2027-02-05',
		'- [ ] 挑選下一本書',
	]),
	note('🚧 P-20260601 範例講座.md', '2026-06-01', '2026-12-18', [
		'- [x] 確認講座主題 📅 2026-06-05 ✅ 2026-06-05',
		'- [x] 整理分享大綱 📅 2026-07-24 ✅ 2026-07-24',
		'- [x] 完成講座試講 📅 2026-08-14 ✅ 2026-08-14',
		'- [x] 整理報名資訊 📅 2026-11-05 ✅ 2026-11-05',
		'- [ ] 完成講座簡報 📅 2026-11-19',
		'- [ ] 舉辦線上講座 📅 2026-11-27',
		'- [ ] 寄出延伸閱讀 📅 2026-12-04',
	]),
	note('🚧 P-20260504 範例出版整理.md', '2026-05-04', '2026-11-30', [
		'- [x] 確認篇章順序 📅 2026-05-08 ✅ 2026-05-08',
		'- [x] 整理第一批文稿 📅 2026-06-19 ✅ 2026-06-19',
		'- [x] 完成內容校閱 📅 2026-07-10 ✅ 2026-07-10',
		'- [x] 整理排版樣稿 📅 2026-08-07 ✅ 2026-08-07',
		'- [x] 確認試讀回饋 📅 2026-11-05 ✅ 2026-11-05',
		'- [ ] 完成出版整理 📅 2026-11-26',
		'- [ ] 彙整延伸閱讀',
	]),
	note('🚧 P-20260202 範例工作坊.md', '2026-02-02', '2026-12-18', [
		'- [x] 整理工作坊方向 📅 2026-02-06 ✅ 2026-02-06',
		'- [x] 完成體驗活動 📅 2026-04-10 ✅ 2026-04-10',
		'- [x] 修訂活動流程 📅 2026-07-03 ✅ 2026-07-03',
		'- [x] 試用新版教材 📅 2026-11-06 ✅ 2026-11-06',
		'- [ ] 準備分組練習 📅 2026-11-18',
		'- [ ] 完成活動復盤 📅 2026-11-27',
	]),
	note('⏳ P-20261015 範例線上課程練習班.md', '2026-10-15', '2026-12-31', [
		'- [x] 整理練習題庫 📅 2026-10-16 ✅ 2026-10-16',
		'- [ ] 確認開班時間 📅 2026-11-27',
		'- [ ] 準備課前通知 📅 2026-12-11',
	]),
	note('✅ P-20260301 範例企業內訓.md', '2026-03-01', '2026-11-06', [
		'- [x] 完成教學素材 📅 2026-09-04 ✅ 2026-09-04',
		'- [x] 完成課程教學 📅 2026-09-18 ✅ 2026-09-18',
		'- [x] 寄出課後講義 📅 2026-09-25 ✅ 2026-09-25',
		'- [x] 完成成效回顧 📅 2026-11-06 ✅ 2026-11-06',
	]),
];

export function demoPluginData(): PluginData {
	return {
		categoryOverrides: {},
		settings: {
			...defaultSettings(),
			categories: LEGACY_CATEGORIES.map((category) => ({ ...category })),
			classificationRules: LEGACY_CLASSIFICATION_RULES.map((rule) => ({ ...rule })),
			scheduleWeekday: 5,
			saturdayCountsAsNextWeek: false,
			calendars: [
				{ name: '工作', secretId: 'project-dashboard-calendar-demo0001', color: '' },
				{ name: '家庭', secretId: 'project-dashboard-calendar-demo0002', color: '#2f9e6e' },
			],
		},
	};
}

export const calendarSecrets: Readonly<Record<string, string>> = {
	'project-dashboard-calendar-demo0001': 'https://calendar.example.com/work.ics',
	'project-dashboard-calendar-demo0002': 'https://calendar.example.com/family.ics',
};

function ical(events: string[]): string {
	return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Project Dashboard//Screenshot Demo//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
export const calendarResponses: Readonly<Record<string, string>> = {
	'https://calendar.example.com/work.ics': ical([
		'BEGIN:VEVENT',
		'UID:demo-weekly-class',
		'DTSTAMP:20261101T020000Z',
		'DTSTART:20261104T020000Z',
		'DTEND:20261104T040000Z',
		'RRULE:FREQ=WEEKLY;COUNT=4',
		'SUMMARY:範例共學課',
		'END:VEVENT',
		'BEGIN:VEVENT',
		'UID:demo-study-camp',
		'DTSTAMP:20261101T020000Z',
		'DTSTART;VALUE=DATE:20261112',
		'DTEND;VALUE=DATE:20261115',
		'SUMMARY:範例研習營',
		'END:VEVENT',
	]),
	'https://calendar.example.com/family.ics': ical([
		'BEGIN:VEVENT',
		'UID:demo-day-off',
		'DTSTAMP:20261101T020000Z',
		'DTSTART;VALUE=DATE:20261106',
		'DTEND;VALUE=DATE:20261107',
		'SUMMARY:休假',
		'END:VEVENT',
		'BEGIN:VEVENT',
		'UID:demo-saturday-market',
		'DTSTAMP:20261101T020000Z',
		'DTSTART:20261121T020000Z',
		'DTEND:20261121T040000Z',
		'SUMMARY:週六市集',
		'END:VEVENT',
	]),
};
