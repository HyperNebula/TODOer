import type {
  ColumnId,
  FilterState,
  SortDirection,
  SortState,
  Task,
  TreeNode,
} from "../types/task";
import { buildTree } from "./treeUtils";

function compareValues(
  a: string | number | boolean | null,
  b: string | number | boolean | null,
  direction: SortDirection,
): number {
  const mul = direction === "asc" ? 1 : -1;
  if (a === b) return 0;
  if (a === null || a === "") return 1 * mul;
  if (b === null || b === "") return -1 * mul;
  if (typeof a === "number" && typeof b === "number") return (a - b) * mul;
  if (typeof a === "boolean" && typeof b === "boolean") {
    return (Number(a) - Number(b)) * mul;
  }
  return String(a).localeCompare(String(b)) * mul;
}

function getSortValue(task: Task, column: ColumnId): string | number | boolean | null {
  switch (column) {
    case "done":
      return task.done;
    case "title":
      return task.title.toLowerCase();
    case "createdAt":
      return task.createdAt;
    case "dueDate":
      return task.dueDate;
    case "priority":
      return task.priority;
    case "percentDone":
      return task.percentDone;
    case "timeEstimateMinutes":
      return task.timeEstimateMinutes;
    case "fileLink":
      return task.fileLink;
    case "category":
      return task.category.toLowerCase();
    case "notes":
      return task.notes.toLowerCase();
    case "isProject":
      return task.isProject || false;
    default:
      return null;
  }
}

export function sortTasksWithinTree(
  tasks: Task[],
  sort: SortState | null,
): Task[] {
  if (!sort) return tasks;
  const sortState = sort;

  const tree = buildTree(tasks);
  const orderMap = new Map<string, number>();
  let counter = 0;

  function assignOrder(nodes: TreeNode[]) {
    const sorted = [...nodes].sort((a, b) =>
      compareValues(
        getSortValue(a.task, sortState.column),
        getSortValue(b.task, sortState.column),
        sortState.direction,
      ),
    );
    for (const node of sorted) {
      orderMap.set(node.task.id, counter++);
      assignOrder(node.children);
    }
  }

  assignOrder(tree);

  return tasks.map((t) => ({
    ...t,
    order: orderMap.get(t.id) ?? t.order,
  }));
}

/**
 * Sort tasks as flat peers (ignoring tree hierarchy).
 * Used when flat view is active so that sorting operates
 * on all tasks equally rather than within sibling groups.
 */
export function sortTasksFlat(
  tasks: Task[],
  sort: SortState | null,
): Task[] {
  if (!sort) return tasks;
  return [...tasks].sort((a, b) =>
    compareValues(
      getSortValue(a, sort.column),
      getSortValue(b, sort.column),
      sort.direction,
    ),
  );
}

function taskMatchesText(task: Task, term: string): boolean {
  return !term || task.title.toLowerCase().includes(term) ||
    (task.notes?.toLowerCase().includes(term) ?? false);
}

function taskMatchesNonTextFilters(task: Task, filter: FilterState): boolean {
  if (!filter.showArchived && task.archived) return false;

  if (filter.priorityMin !== null && (task.priority === null || task.priority < filter.priorityMin)) {
    return false;
  }
  if (filter.priorityMax !== null && (task.priority === null || task.priority > filter.priorityMax)) {
    return false;
  }
  if (
    filter.category &&
    !task.category.toLowerCase().includes(filter.category.toLowerCase())
  ) {
    return false;
  }
  if (filter.done === "done" && !task.done) return false;
  if (filter.done === "not_done" && task.done) return false;
  if ((filter.dueBefore || filter.dueAfter) && !task.dueDate) {
    return false;
  }
  if (filter.dueBefore && task.dueDate && task.dueDate > filter.dueBefore) {
    return false;
  }
  if (filter.dueAfter && task.dueDate && task.dueDate < filter.dueAfter) {
    return false;
  }
  if (filter.createdBefore && task.createdAt > filter.createdBefore) {
    return false;
  }
  if (filter.createdAfter && task.createdAt < filter.createdAfter) {
    return false;
  }

  if (
    (filter.projectFilter === "projects" || filter.projectFilter === "projects-and-subtasks") &&
    !task.isProject
  ) {
    return false;
  }
  if (filter.projectFilter === "non-projects" && task.isProject) return false;

  return true;
}

export function filterTasksTreeAware(
  tasks: Task[],
  filter: FilterState,
  includeProjectSubtasks = true,
): Task[] {
  const hasActiveFilter =
    filter.priorityMin !== null ||
    filter.priorityMax !== null ||
    filter.category !== "" ||
    filter.done !== "all" ||
    filter.titleContains !== "" ||
    filter.dueBefore !== null ||
    filter.dueAfter !== null ||
    filter.createdBefore !== null ||
    filter.createdAfter !== null ||
    filter.projectFilter !== "all" ||
    filter.showArchived;

  if (!hasActiveFilter) {
    return tasks.filter((t) => !t.archived || filter.showArchived);
  }

  const tree = buildTree(tasks);
  const visibleIds = new Set<string>();
  const searchTerm = filter.titleContains.toLowerCase();
  const includeDescendants =
    includeProjectSubtasks || filter.projectFilter === "projects-and-subtasks";

  function nodeMatches(node: TreeNode, matchingProjectAncestor = false): boolean {
    const archivedExcluded = !filter.showArchived && node.task.archived;
    const excludedByProjectFilter =
      (filter.projectFilter === "projects" && !node.task.isProject) ||
      (filter.projectFilter === "projects-and-subtasks" &&
        !matchingProjectAncestor &&
        !node.task.isProject) ||
      (filter.projectFilter === "non-projects" && node.task.isProject);

    const ownMatch =
      taskMatchesText(node.task, searchTerm) &&
      taskMatchesNonTextFilters(node.task, filter);
    const selfMatch = ownMatch || (matchingProjectAncestor && !archivedExcluded);

    // Only a project's own match includes its subtree. Being retained as
    // context for a matching child must not pull in unrelated siblings.
    const descendantsMatch =
      matchingProjectAncestor ||
      (includeDescendants && !!node.task.isProject && ownMatch);

    let childMatch = false;
    for (const child of node.children) {
      if (nodeMatches(child, descendantsMatch)) {
        childMatch = true;
      }
    }

    const hasVisibleContent = selfMatch || childMatch;

    if (hasVisibleContent && !archivedExcluded && !excludedByProjectFilter) {
      visibleIds.add(node.task.id);
    }

    return hasVisibleContent;
  }

  for (const root of tree) {
    nodeMatches(root);
  }

  const taskMap = new Map(tasks.map(t => [t.id, t]));

  return tasks
    .filter((t) => visibleIds.has(t.id))
    .map((t) => {
      let pid = t.parentId;
      while (pid && !visibleIds.has(pid)) {
        const pTask = taskMap.get(pid);
        pid = pTask ? pTask.parentId : null;
      }
      if (pid !== t.parentId) {
        return { ...t, parentId: pid };
      }
      return t;
    });
}


