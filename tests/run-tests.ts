import assert from 'node:assert/strict';
import { buildAutoSchedule, getTaskRisk, parseMeetingNotesToTasks } from '../utils/aiPlanning';
import { applyTaskFilters, applyTaskSorting } from '../store/taskSelectors';
import { ITask } from '../types/task';

const makeTask = (overrides: Partial<ITask>): ITask => ({
  id: overrides.id ?? 'task-1',
  title: overrides.title ?? 'Task',
  isCompleted: overrides.isCompleted ?? false,
  createdAt: overrides.createdAt ?? new Date(2026, 4, 1, 9, 0, 0).getTime(),
  completedAt: overrides.completedAt ?? null,
  category: overrides.category ?? 'work',
  priority: overrides.priority ?? 'medium',
  estimatedMinutes: overrides.estimatedMinutes ?? 30,
  dueAt: overrides.dueAt ?? null,
  source: overrides.source ?? 'manual',
  focusMinutes: overrides.focusMinutes ?? 0,
  subtasks: overrides.subtasks ?? [],
  reminderAt: overrides.reminderAt ?? null,
  reminderNotificationId: overrides.reminderNotificationId ?? null,
  notes: overrides.notes ?? '',
  isPinned: overrides.isPinned ?? false,
  recurrence: overrides.recurrence ?? 'none',
});

const tests: Array<{ name: string; run: () => void }> = [
  {
    name: 'applyTaskFilters should filter by status, category and search',
    run: () => {
      const tasks: ITask[] = [
        makeTask({ id: '1', title: 'Plan sprint', category: 'work', isCompleted: false }),
        makeTask({ id: '2', title: 'Buy milk', category: 'shopping', isCompleted: true }),
        makeTask({ id: '3', title: 'Sprint retrospective', category: 'work', isCompleted: false }),
      ];

      const filtered = applyTaskFilters(tasks, 'active', 'sprint', 'work');
      assert.equal(filtered.length, 2);
      assert.ok(filtered.every((task) => task.category === 'work'));
      assert.ok(filtered.every((task) => !task.isCompleted));
    },
  },
  {
    name: 'applyTaskSorting should prioritize high before medium and low',
    run: () => {
      const tasks: ITask[] = [
        makeTask({ id: '1', priority: 'low' }),
        makeTask({ id: '2', priority: 'high' }),
        makeTask({ id: '3', priority: 'medium' }),
      ];

      const sorted = applyTaskSorting(tasks, 'priority');
      assert.deepEqual(
        sorted.map((task) => task.id),
        ['2', '3', '1']
      );
    },
  },
  {
    name: 'parseMeetingNotesToTasks should extract actionable lines',
    run: () => {
      const now = new Date(2026, 4, 6, 10, 0, 0);
      const notes = [
        '- Musteri sunumunu 2026-05-07 16:00 hazirla 120 dk acil',
        '- alisveris listesi hazirla yarin 30 dk',
      ].join('\n');

      const drafts = parseMeetingNotesToTasks(notes, now);
      assert.equal(drafts.length, 2);
      assert.equal(drafts[0].priority, 'high');
      assert.equal(drafts[0].estimatedMinutes, 120);
      assert.ok(typeof drafts[0].dueAt === 'number');
      assert.equal(drafts[1].category, 'shopping');
    },
  },
  {
    name: 'getTaskRisk should score overdue high priority tasks above low priority tasks',
    run: () => {
      const now = new Date(2026, 4, 6, 12, 0, 0).getTime();
      const overdueHigh = makeTask({
        id: 'high',
        priority: 'high',
        dueAt: now - 60 * 60 * 1000,
      });
      const lowNoDue = makeTask({
        id: 'low',
        priority: 'low',
        dueAt: null,
      });

      const highRisk = getTaskRisk(overdueHigh, now);
      const lowRisk = getTaskRisk(lowNoDue, now);
      assert.ok(highRisk.score > lowRisk.score);
    },
  },
  {
    name: 'buildAutoSchedule should create schedule blocks in risk order',
    run: () => {
      const now = new Date(2026, 4, 6, 10, 0, 0);
      const nowTs = now.getTime();
      const urgentTask = makeTask({
        id: 'urgent',
        title: 'Urgent',
        priority: 'high',
        dueAt: nowTs + 2 * 60 * 60 * 1000,
        estimatedMinutes: 60,
      });
      const laterTask = makeTask({
        id: 'later',
        title: 'Later',
        priority: 'low',
        dueAt: null,
        estimatedMinutes: 30,
      });

      const plan = buildAutoSchedule([laterTask, urgentTask], now);
      assert.ok(plan.length >= 2);
      assert.equal(plan[0].taskId, 'urgent');
      assert.ok(plan[0].startAt >= new Date(2026, 4, 6, 9, 0, 0).getTime());
      assert.ok(plan[0].endAt <= new Date(2026, 4, 6, 22, 0, 0).getTime());
    },
  },
];

let failures = 0;
for (const test of tests) {
  try {
    test.run();
    console.log(`[PASS] ${test.name}`);
  } catch (error) {
    failures += 1;
    console.error(`[FAIL] ${test.name}`);
    console.error(error);
  }
}

if (failures > 0) {
  console.error(`\n${failures} test(s) failed.`);
  process.exit(1);
}

console.log(`\n${tests.length} test(s) passed.`);
