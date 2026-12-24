import type { ProductCategory } from "@/lib/types";

export interface CategoryOption {
  id: string;
  label: string;
}

export function orderedCategories(
  categories: ProductCategory[],
): CategoryOption[] {
  const roots = categories.filter((category) => category.parentId === null);
  const rootIds = new Set(roots.map((root) => root.id));
  const childrenByParent = new Map<string, ProductCategory[]>();
  for (const category of categories) {
    if (category.parentId && rootIds.has(category.parentId)) {
      const list = childrenByParent.get(category.parentId) ?? [];
      list.push(category);
      childrenByParent.set(category.parentId, list);
    }
  }
  const ordered: CategoryOption[] = [];
  for (const root of roots) {
    ordered.push({ id: root.id, label: root.name });
    for (const child of childrenByParent.get(root.id) ?? []) {
      ordered.push({ id: child.id, label: `— ${child.name}` });
    }
  }
  return ordered;
}
