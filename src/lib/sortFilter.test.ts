import { describe, expect, it } from "vitest";
import { filterTasksTreeAware, sortTasksWithinTree } from "./sortFilter";
import { buildTree, flattenVisible } from "./treeUtils";
import { createTask, DEFAULT_FILTER } from "../types/task";
import type { FilterState, Task } from "../types/task";

describe("sortFilter", () => {
  const tasks = [
    createTask({
      id: "p",
      title: "Parent",
      parentId: null,
      order: 0,
      priority: 3,
    }),
    createTask({
      id: "h",
      title: "High child",
      parentId: "p",
      order: 0,
      priority: 9,
    }),
    createTask({
      id: "l",
      title: "Low child",
      parentId: "p",
      order: 1,
      priority: 2,
    }),
  ];

  it("sorts siblings by priority descending", () => {
    const sorted = sortTasksWithinTree(tasks, {
      column: "priority",
      direction: "desc",
    });
    const tree = buildTree(sorted);
    const rows = flattenVisible(tree);
    const childRows = rows.filter((r) => r.depth === 1);
    expect(childRows[0].task.id).toBe("h");
    expect(childRows[1].task.id).toBe("l");
  });

  it("filters by priority min and keeps parent context", () => {
    const filtered = filterTasksTreeAware(tasks, {
      ...DEFAULT_FILTER,
      priorityMin: 5,
    });
    const ids = filtered.map((t) => t.id);
    expect(ids).toContain("p");
    expect(ids).toContain("h");
    expect(ids).not.toContain("l");
  });

  it("hides archived tasks by default", () => {
    const archived = tasks.map((t) =>
      t.id === "l" ? { ...t, archived: true } : t,
    );
    const filtered = filterTasksTreeAware(archived, DEFAULT_FILTER);
    expect(filtered.find((t) => t.id === "l")).toBeUndefined();
  });

  it("filters to tasks due today using dueAfter and dueBefore", () => {
    const today = "2026-09-04";
    const dated = [
      createTask({ id: "a", title: "Due today", dueDate: "2026-09-04", parentId: null, order: 0 }),
      createTask({ id: "b", title: "Due tomorrow", dueDate: "2026-09-05", parentId: null, order: 1 }),
      createTask({ id: "c", title: "No due date", dueDate: null, parentId: null, order: 2 }),
    ];
    const filtered = filterTasksTreeAware(dated, {
      ...DEFAULT_FILTER,
      dueAfter: today,
      dueBefore: today,
    });
    const ids = filtered.map((t) => t.id);
    expect(ids).toContain("a");
    expect(ids).not.toContain("b");
    // Tasks with no due date are excluded when a date filter is active
    expect(ids).not.toContain("c");
  });

  it("filters to tasks due within a 7-day window", () => {
    const dated = [
      createTask({ id: "a", title: "Due today", dueDate: "2026-09-04", parentId: null, order: 0 }),
      createTask({ id: "b", title: "Due in 3 days", dueDate: "2026-09-07", parentId: null, order: 1 }),
      createTask({ id: "c", title: "Due in 6 days", dueDate: "2026-09-10", parentId: null, order: 2 }),
      createTask({ id: "d", title: "Due in 10 days", dueDate: "2026-09-14", parentId: null, order: 3 }),
    ];
    const filtered = filterTasksTreeAware(dated, {
      ...DEFAULT_FILTER,
      dueAfter: "2026-09-04",
      dueBefore: "2026-09-10",
    });
    const ids = filtered.map((t) => t.id);
    expect(ids).toContain("a");
    expect(ids).toContain("b");
    expect(ids).toContain("c");
    expect(ids).not.toContain("d");
  });
});

describe("project filtering", () => {
  const projectTasks = [
    createTask({ id: "parent", title: "Work", category: "General", priority: 1 }),
    createTask({ id: "project", title: "Website launch", isProject: true, parentId: "parent" }),
    createTask({ id: "child", title: "Write copy", parentId: "project" }),
    createTask({ id: "grandchild", title: "Proofread", parentId: "child" }),
    createTask({ id: "nested", title: "Design", isProject: true, parentId: "project", order: 1 }),
    createTask({ id: "nested-child", title: "Create logo", parentId: "nested" }),
    createTask({ id: "sibling", title: "Other project", isProject: true, parentId: "parent", order: 1 }),
    createTask({ id: "unrelated", title: "Buy groceries", parentId: "sibling" }),
  ];

  function filteredIds(
    tasks: Task[],
    filter: Partial<FilterState> = {},
    includeProjectSubtasks = true,
  ) {
    return filterTasksTreeAware(
      tasks,
      {
        ...DEFAULT_FILTER,
        ...filter,
      },
      includeProjectSubtasks,
    ).map((task) => task.id);
  }

  it.each(["title", "notes"] as const)("includes all descendants when a project's %s matches", (field) => {
    const tasks = projectTasks.map((task) => task.id === "project"
      ? { ...task, title: "Launch", [field]: "Website launch" }
      : task);

    expect(filteredIds(tasks, { titleContains: "WEBSITE" })).toEqual([
      "parent", "project", "child", "grandchild", "nested", "nested-child",
    ]);
  });

  it("keeps ancestors without including siblings when only a child matches", () => {
    expect(filteredIds(projectTasks, { titleContains: "proofread" })).toEqual([
      "parent", "project", "child", "grandchild",
    ]);
  });

  it("does not include descendants when a matching parent is not a project", () => {
    const tasks = projectTasks.map((task) => task.id === "project"
      ? { ...task, isProject: false }
      : task);

    expect(filteredIds(tasks, { titleContains: "WEBSITE" })).toEqual(["parent", "project"]);
  });

  it("does not include a nested project's siblings when only that project matches", () => {
    expect(filteredIds(projectTasks, { titleContains: "design" })).toEqual([
      "parent", "project", "nested", "nested-child",
    ]);
  });

  const filterCases: [string, Partial<FilterState>, Partial<Task>, Partial<Task>][] = [
    ["title/notes search", { titleContains: "website" }, { title: "Website" }, { title: "Write copy" }],
    ["minimum priority", { priorityMin: 7 }, { priority: 8 }, { priority: 2 }],
    ["maximum priority", { priorityMax: 3 }, { priority: 2 }, { priority: 9 }],
    ["category", { category: "work" }, { category: "Work" }, { category: "Home" }],
    ["done", { done: "done" }, { done: true }, { done: false }],
    ["not done", { done: "not_done" }, { done: false }, { done: true }],
    ["due after", { dueAfter: "2026-11-01" }, { dueDate: "2026-11-15" }, { dueDate: "2026-10-01" }],
    ["due before", { dueBefore: "2026-11-30" }, { dueDate: "2026-11-15" }, { dueDate: "2026-12-01" }],
    ["missing due date", { dueBefore: "2026-11-30" }, { dueDate: "2026-11-15" }, { dueDate: null }],
    ["created after", { createdAfter: "2026-11-01" }, { createdAt: "2026-11-15T00:00:00Z" }, { createdAt: "2026-10-01T00:00:00Z" }],
    ["created before", { createdBefore: "2026-11-30" }, { createdAt: "2026-11-15T00:00:00Z" }, { createdAt: "2026-12-01T00:00:00Z" }],
  ];

  it.each(filterCases)(
    "includes non-matching descendants for %s when includeProjectSubtasks is enabled",
    (_name, filter, projectFields, childFields) => {
      const base = {
        priority: 5,
        category: "",
        done: false,
        dueDate: null,
        createdAt: "2026-11-10T00:00:00Z",
      };
      const tasks = [
        createTask({ ...base, id: "project", title: "Project", isProject: true, ...projectFields }),
        createTask({ ...base, id: "child", title: "Child", parentId: "project", ...childFields }),
        createTask({ ...base, id: "grandchild", title: "Grandchild", parentId: "child", ...childFields }),
        createTask({ ...base, id: "outside", title: "Outside", ...childFields }),
      ];

      expect(filteredIds(tasks, filter, true)).toEqual(["project", "child", "grandchild"]);
      expect(filteredIds(tasks, filter, false)).toEqual(["project"]);
    },
  );

  it("includes descendants when a project matches combined filters", () => {
    const tasks = [
      createTask({ id: "project", title: "Website", category: "Work", priority: 8, isProject: true }),
      createTask({ id: "child", title: "Write copy", category: "Personal", priority: 2, parentId: "project" }),
      createTask({ id: "grandchild", title: "Proofread", category: "", priority: null, parentId: "child" }),
    ];

    const filter: Partial<FilterState> = {
      titleContains: "website",
      category: "work",
      priorityMin: 7,
    };

    expect(filteredIds(tasks, filter, true)).toEqual(["project", "child", "grandchild"]);
    expect(filteredIds(tasks, filter, false)).toEqual(["project"]);
  });

  it("does not include non-matching descendants when a project fails one of multiple active filters", () => {
    const tasks = [
      createTask({ id: "project", title: "Website", priority: 2, isProject: true }),
      createTask({ id: "non-matching-child", title: "Write copy", priority: 8, parentId: "project" }),
      createTask({ id: "matching-child", title: "Website logo", priority: 8, parentId: "project", order: 1 }),
    ];

    expect(filteredIds(tasks, { titleContains: "website", priorityMin: 5 })).toEqual([
      "project", "matching-child",
    ]);
  });

  it("includes archived descendants only when Show archived is enabled", () => {
    const tasks = projectTasks.map((task) => task.id === "grandchild"
      ? { ...task, archived: true }
      : task);

    expect(filteredIds(tasks, { titleContains: "WEBSITE" })).not.toContain("grandchild");
    expect(filteredIds(tasks, { titleContains: "WEBSITE", showArchived: true })).toContain("grandchild");
  });

  it("respects Projects filtering while keeping nested projects under a matching project", () => {
    const tasks = projectTasks.map((task) => task.id === "project"
      ? { ...task, priority: 9 }
      : task);

    expect(filteredIds(tasks, { priorityMin: 9, projectFilter: "projects" })).toEqual([
      "project", "nested",
    ]);
  });

  it("respects Non-Projects filtering and reconnects matching non-project descendants to visible ancestors", () => {
    const tasks = projectTasks.map((task) =>
      task.id === "nested-child" ? { ...task, title: "Website logo" } : task,
    );
    const filtered = filterTasksTreeAware(tasks, {
      ...DEFAULT_FILTER,
      titleContains: "website",
      projectFilter: "non-projects",
    });

    expect(filtered.map(({ id, parentId }) => ({ id, parentId }))).toEqual([
      { id: "parent", parentId: null },
      { id: "nested-child", parentId: "parent" },
    ]);
    expect(tasks.find((task) => task.id === "nested-child")?.parentId).toBe("nested");
  });

  it("includes matching projects and their subtasks for projects-and-subtasks while excluding standalone non-projects", () => {
    const tasks = [
      ...projectTasks.map((task) =>
        task.id === "project" ? { ...task, category: "Research" } : task,
      ),
      createTask({ id: "standalone", title: "Standalone note", category: "Research" }),
    ];

    const filtered = filterTasksTreeAware(
      tasks,
      {
        ...DEFAULT_FILTER,
        category: "resea",
        projectFilter: "projects-and-subtasks",
      },
      false,
    );

    expect(filtered.map(({ id, parentId }) => ({ id, parentId }))).toEqual([
      { id: "project", parentId: null },
      { id: "child", parentId: "project" },
      { id: "grandchild", parentId: "child" },
      { id: "nested", parentId: "project" },
      { id: "nested-child", parentId: "nested" },
    ]);
  });

  it("excludes archived subtasks and non-matching siblings under projects-and-subtasks", () => {
    const tasks = projectTasks.map((task) => {
      if (task.id === "nested") return { ...task, category: "Research" };
      if (task.id === "nested-child") return { ...task, archived: true };
      return task;
    });

    expect(
      filteredIds(tasks, { category: "resea", projectFilter: "projects-and-subtasks" }),
    ).toEqual(["project", "nested"]);
  });
});
