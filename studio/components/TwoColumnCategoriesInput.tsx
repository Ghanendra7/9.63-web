import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Checkbox, Flex, Grid, Spinner, Stack, Text } from "@sanity/ui";
import { set, unset, useClient, type ArrayOfPrimitivesInputProps } from "sanity";
import { DEFAULT_JOURNAL_CATEGORY_ITEMS } from "../schemaTypes/journalCategories";

interface CategoryOption {
  title: string;
  highlight?: boolean;
}

const CATEGORIES_QUERY = `*[_type == "journalCategories" && _id == "journalCategories"][0]{
  categories[]{
    title,
    highlight
  }
}`;

function normalizeCategory(cat: string): string {
  return cat === "Press & Feature" ? "Press & Features" : cat;
}

function cleanOptions(raw: unknown): CategoryOption[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: CategoryOption[] = [];

  for (const item of raw) {
    const title =
      typeof item === "string"
        ? item.trim()
        : typeof item === "object" && item !== null && "title" in item
          ? String((item as { title?: unknown }).title ?? "").trim()
          : "";
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      title,
      highlight:
        typeof item === "object" && item !== null && "highlight" in item
          ? Boolean((item as { highlight?: unknown }).highlight)
          : false,
    });
  }

  return result;
}

export function TwoColumnCategoriesInput(props: ArrayOfPrimitivesInputProps<string>) {
  const { value = [], onChange, readOnly } = props;
  const client = useClient({ apiVersion: "2024-03-01" });
  const [options, setOptions] = useState<CategoryOption[]>(DEFAULT_JOURNAL_CATEGORY_ITEMS);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    try {
      const doc = await client.fetch<{ categories?: unknown } | null>(CATEGORIES_QUERY);
      if (doc && Array.isArray(doc.categories)) {
        setOptions(cleanOptions(doc.categories));
      } else {
        setOptions(DEFAULT_JOURNAL_CATEGORY_ITEMS);
      }
    } catch (error) {
      console.warn("Failed to load journal categories:", error);
    } finally {
      setIsLoading(false);
    }
  }, [client]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!active) return;
      await fetchCategories();
    };

    load();

    let subscription: { unsubscribe: () => void } | undefined;
    try {
      subscription = client
        .listen(
          '*[_type == "journalCategories" && _id == "journalCategories"]',
          {},
          { includeResult: false, visibility: "query" }
        )
        .subscribe(() => {
          if (active) {
            fetchCategories();
          }
        });
    } catch (error) {
      console.warn("Failed to subscribe to journal categories:", error);
    }

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [client, fetchCategories]);

  const optionTitleSet = useMemo(
    () => new Set(options.map((opt) => opt.title)),
    [options]
  );

  const removedSelected = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of value) {
      const normalized = normalizeCategory(item);
      if (!optionTitleSet.has(normalized) && !seen.has(item)) {
        seen.add(item);
        list.push(item);
      }
    }
    return list;
  }, [value, optionTitleSet]);

  const isCategoryChecked = useCallback(
    (category: string) =>
      value.some((item) => normalizeCategory(item) === category),
    [value]
  );

  const handleToggle = useCallback(
    (category: string) => {
      if (readOnly) return;
      const exists = value.some((item) => normalizeCategory(item) === category);
      const next = exists
        ? value.filter((item) => normalizeCategory(item) !== category)
        : [...value, category];

      onChange(next.length > 0 ? set(next) : unset());
    },
    [value, onChange, readOnly]
  );

  const handleRemoveOrphan = useCallback(
    (category: string) => {
      if (readOnly) return;
      const next = value.filter((item) => item !== category);
      onChange(next.length > 0 ? set(next) : unset());
    },
    [value, onChange, readOnly]
  );

  if (isLoading && options.length === 0) {
    return (
      <Flex align="center" gap={2} paddingY={2}>
        <Spinner muted />
        <Text size={1} muted>
          Loading categories...
        </Text>
      </Flex>
    );
  }

  return (
    <Stack space={4}>
      {options.length > 0 ? (
        <Grid columns={2} gap={3}>
          {options.map((option) => {
            const checked = isCategoryChecked(option.title);
            return (
              <Flex
                key={option.title}
                as="label"
                align="center"
                gap={2}
                style={{ cursor: readOnly ? "default" : "pointer" }}
              >
                <Checkbox
                  checked={checked}
                  disabled={readOnly}
                  onChange={() => handleToggle(option.title)}
                />
                <Text
                  size={1}
                  style={option.highlight ? { color: "#dc2626" } : undefined}
                >
                  {option.title}
                </Text>
              </Flex>
            );
          })}
        </Grid>
      ) : (
        <Text size={1} muted>
          No categories defined yet. Add categories under Journals → Categories.
        </Text>
      )}

      {removedSelected.length > 0 && (
        <Stack space={2}>
          <Text size={0} muted>
            Removed categories
          </Text>
          <Grid columns={2} gap={3}>
            {removedSelected.map((category) => (
              <Flex
                key={category}
                as="label"
                align="center"
                gap={2}
                style={{ cursor: readOnly ? "default" : "pointer" }}
              >
                <Checkbox
                  checked
                  disabled={readOnly}
                  onChange={() => handleRemoveOrphan(category)}
                />
                <Text size={1} muted>
                  {category}
                </Text>
              </Flex>
            ))}
          </Grid>
        </Stack>
      )}
    </Stack>
  );
}
