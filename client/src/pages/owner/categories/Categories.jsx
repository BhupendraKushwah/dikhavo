import { useCallback, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import axios from "@/services/api/axios";
import Loader from "@/components/common/Loader";
import CustomSelectField from "@/components/common/custom-fields/CustomSelectField";
import ActionMenu from "@/components/common/ActionMenu";
import SummaryCard from "@/components/common/SummayCard";
import useDebounce from "@/hooks/useDebounce";
import useInfiniteScroll from "@/hooks/useInfiniteScroll";
import toasty from "@/utils/toasty.utils";

import CategoryForm from "./CategoryForm";
import DeleteCategoryModal from "./DeleteCategoryModal";

const LIMIT = 20;

const STATUS_OPTIONS = [
  { value: true, label: "Active" },
  { value: false, label: "Inactive" },
];

const INITIAL_STATS = {
  total: 0,
  active: 0,
  inactive: 0,
};

const Categories = () => {
  const [stats, setStats] = useState(INITIAL_STATS);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reordering, setReordering] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [deleteCategory, setDeleteCategory] = useState(null);
  const [isOpen, setIsOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [refresh, setRefresh] = useState(0);

  const { control: filterControl } = useForm({
    defaultValues: {
      status: null,
    },
  });

  const statusFilter = useWatch({
    control: filterControl,
    name: "status",
  });

  const statusValue = statusFilter?.value ?? undefined;
  const debouncedSearch = useDebounce(search, 300);

  const hasFilters = Boolean(
    debouncedSearch.trim() || statusValue !== undefined,
  );

  // Fetch categories for infinite scroll.
  const fetchItems = useCallback(
    async ({ page, limit }) => {
      const { data } = await axios.get("/shop/categories", {
        params: {
          page,
          limit,
          search: debouncedSearch.trim(),
          isActive: statusValue,
        },
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to fetch categories.");
      }

      const categories = data.categories || [];
      const total = Number(data.total ?? 0);

      setStats(data.stats || INITIAL_STATS);

      return {
        items: categories,
        hasMore: page * limit < total,
      };
    },
    [debouncedSearch, statusValue, refresh],
  );

  const {
    items: categories,
    loading,
    error,
    containerRef,
    setItems,
    loadMore,
    Sentinel,
  } = useInfiniteScroll({
    fetchFn: fetchItems,
    limit: LIMIT,
  });

  const refreshCategories = () => {
    setRefresh((prev) => prev + 1);
  };

  const openModal = (category = null) => {
    setSelectedCategory(category);
    setIsOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setIsOpen(false);
    setSelectedCategory(null);
  };

  // Create / Update category.
  const onSubmit = async (values, category) => {
    try {
      setSaving(true);

      let data;

      if (category) {
        const response = await axios.patch(`/shop/categories/${category._id}`, {
          name: values.name.trim(),
          description: values.description?.trim() || "",
        });

        data = response.data;
      } else {
        const newCategories = values.categories
          .map((item) => ({
            name: item.name.trim(),
            description: item.description?.trim() || "",
          }))
          .filter((item) => item.name);

        if (!newCategories.length) {
          toasty.error("Add at least one category.");
          return;
        }

        const response = await axios.post("/shop/categories", {
          categories: newCategories,
        });

        data = response.data;
      }

      if (!data.success) {
        throw new Error(data.message || "Unable to save categories.");
      }

      toasty.success(data.message || "Categories saved successfully.");

      setIsOpen(false);
      setSelectedCategory(null);
      refreshCategories();
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to save categories.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Toggle category status.
  const toggleStatus = async (category) => {
    try {
      const { data } = await axios.patch(
        `/shop/categories/${category._id}/status`,
        {
          isActive: !category.isActive,
        },
      );

      if (!data.success) {
        throw new Error(data.message || "Unable to update status.");
      }

      toasty.success(data.message || "Category status updated.");
      refreshCategories();
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to update status.",
      );
    }
  };

  // Delete category.
  const handleDelete = async () => {
    if (!deleteCategory) return;

    try {
      setDeleting(true);

      const { data } = await axios.delete(
        `/shop/categories/${deleteCategory._id}`,
      );

      if (!data.success) {
        throw new Error(data.message || "Unable to delete category.");
      }

      toasty.success(data.message || "Category deleted successfully.");

      setDeleteCategory(null);
      refreshCategories();
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to delete category.",
      );
    } finally {
      setDeleting(false);
    }
  };

  // Reordering is allowed only when all categories fit in one batch.
  const canReorder =
    !debouncedSearch.trim() &&
    statusValue === undefined &&
    stats.total <= LIMIT &&
    categories.length === stats.total;

  const moveCategory = async (index, direction) => {
    const nextIndex = index + direction;

    if (
      !canReorder ||
      nextIndex < 0 ||
      nextIndex >= categories.length ||
      reordering
    ) {
      return;
    }

    const previous = [...categories];
    const updated = [...categories];

    [updated[index], updated[nextIndex]] = [updated[nextIndex], updated[index]];

    setItems(updated);

    try {
      setReordering(true);

      const { data } = await axios.patch("/shop/categories/reorder", {
        categoryIds: updated.map((item) => item._id),
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to reorder categories.");
      }

      if (data.categories) {
        setItems(data.categories);
      }

      toasty.success(data.message || "Category order updated.");
    } catch (error) {
      setItems(previous);

      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to reorder categories.",
      );
    } finally {
      setReordering(false);
    }
  };

  const renderOrderControls = (index) => (
    <div className="flex shrink-0 flex-col">
      <button
        type="button"
        disabled={!canReorder || index === 0 || reordering}
        onClick={() => moveCategory(index, -1)}
        className="flex size-5 items-center justify-center text-text-muted transition hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
        aria-label="Move category up"
        title={canReorder ? "Move up" : "Clear filters to reorder categories"}
      >
        <i className="ph ph-caret-up text-sm" />
      </button>

      <button
        type="button"
        disabled={!canReorder || index === categories.length - 1 || reordering}
        onClick={() => moveCategory(index, 1)}
        className="flex size-5 items-center justify-center text-text-muted transition hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
        aria-label="Move category down"
      >
        <i className="ph ph-caret-down text-sm" />
      </button>
    </div>
  );

  const renderStatus = (isActive) => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        isActive
          ? "bg-available/10 text-available"
          : "bg-background text-text-muted"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          isActive ? "bg-available" : "bg-text-muted"
        }`}
      />
      {isActive ? "Active" : "Hidden"}
    </span>
  );

  const renderActions = (category) => (
    <ActionMenu
      iconOnly
      label="Actions"
      name={category.name}
      actions={[
        {
          key: "status",
          label: category.isActive ? "Hide category" : "Show category",
          icon: category.isActive ? "ph ph-eye-slash" : "ph ph-eye",
          onSelect: () => toggleStatus(category),
        },
        {
          key: "edit",
          label: "Edit category",
          icon: "ph ph-pencil-simple",
          onSelect: () => openModal(category),
        },
        {
          key: "delete",
          label: "Delete category",
          icon: "ph ph-trash",
          danger: true,
          onSelect: () => setDeleteCategory(category),
        },
      ]}
    />
  );

  if (loading && categories.length === 0 && !error) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center">
        <Loader size={40} label="Loading categories..." />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden text-text-primary sm:gap-5">
      {/* Page Header */}
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Categories
          </h1>

          <p className="mt-1 text-xs text-text-muted sm:text-sm">
            Organize your products into categories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-3.5 text-sm font-semibold text-white transition hover:bg-primary/90 sm:h-11 sm:px-4"
        >
          <i className="ph ph-plus text-lg" />
          <span className="hidden sm:inline">Add category</span>
          <span className="sm:hidden">Add</span>
        </button>
      </header>

      {/* Summary */}
      <section
        aria-label="Category summary"
        className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3"
      >
        <SummaryCard
          icon="ph-folders"
          tone="accent"
          label="Total categories"
          value={stats.total}
        />

        <SummaryCard
          icon="ph-check-circle"
          tone="success"
          label="Active categories"
          value={stats.active}
        />

        <SummaryCard
          icon="ph-eye-slash"
          tone="muted"
          label="Hidden categories"
          value={stats.inactive}
        />
      </section>

      {/* Search and Filter */}
      <section className="flex shrink-0 flex-col gap-2 rounded-2xl border border-rose-border bg-surface p-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-lg text-text-muted" />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search categories..."
            className="h-10 w-full rounded-xl border border-field bg-background pl-9 pr-3 text-sm outline-none transition placeholder:text-text-muted focus:border-primary"
          />
        </div>

        <div className="w-full sm:w-44 sm:shrink-0">
          <CustomSelectField
            name="status"
            control={filterControl}
            options={STATUS_OPTIONS}
            isMulti={false}
            isClearable
            isSearchable={false}
            placeholder="All Status"
          />
        </div>
      </section>

      {/* Category List Panel */}
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-rose-border bg-surface">
        {/* Desktop Table Header */}
        {categories.length > 0 && (
          <div className="hidden shrink-0 grid-cols-[minmax(0,1fr)_100px_110px_48px] items-center gap-3 border-b border-rose-border bg-background/60 px-5 py-2.5 md:grid">
            <span className="text-[10px] font-bold tracking-wider text-text-muted uppercase">
              Category
            </span>
            <span className="text-[10px] font-bold tracking-wider text-text-muted uppercase">
              Items
            </span>
            <span className="text-[10px] font-bold tracking-wider text-text-muted uppercase">
              Status
            </span>
            <span className="text-right text-[10px] font-bold tracking-wider text-text-muted uppercase">
              Actions
            </span>
          </div>
        )}

        {/* Scrollable List Body */}
        <div
          ref={containerRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          {categories.length === 0 && !loading && !error ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-rose-light text-primary">
                <i className="ph ph-folders text-3xl" />
              </div>

              <h3 className="text-base font-bold">
                {hasFilters ? "No matching categories" : "No categories yet"}
              </h3>

              <p className="mt-1 max-w-xs text-sm text-text-muted">
                {hasFilters
                  ? "Try changing your search or status filter."
                  : "Create your first category to start organizing products."}
              </p>

              {!hasFilters && (
                <button
                  type="button"
                  onClick={() => openModal()}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary/90"
                >
                  <i className="ph ph-plus" />
                  Create category
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-rose-border">
              {categories.map((category, index) => (
                <div
                  key={category._id}
                  className="group px-3 py-3 transition-colors hover:bg-background/50 sm:px-5 sm:py-3.5"
                >
                  {/* Desktop Row */}
                  <div className="hidden grid-cols-[minmax(0,1fr)_100px_110px_48px] items-center gap-3 md:grid border-rose-border text-xs font-medium text-text-muted">
                    <div className="flex min-w-0 items-center gap-3">
                      {renderOrderControls(index)}

                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-light text-primary transition-colors group-hover:bg-primary/10">
                        <i className="ph ph-folder text-xl" />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold">
                          {category.name}
                        </h3>

                        <p className="mt-0.5 truncate text-xs text-text-muted">
                          {category.description || "No description"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-text-muted">
                      <i className="ph ph-package text-base" />
                      <span className="font-medium tabular-nums text-text-primary">
                        {category.itemCount ?? 0}
                      </span>
                      <span className="text-xs">items</span>
                    </div>

                    <div>{renderStatus(category.isActive)}</div>

                    <div className="flex justify-end">
                      {renderActions(category)}
                    </div>
                  </div>

                  {/* Mobile / Tablet Row */}
                  <div className="flex items-center gap-2.5 md:hidden">
                    {renderOrderControls(index)}

                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-light text-primary">
                      <i className="ph ph-folder text-xl" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold">
                        {category.name}
                      </h3>

                      <p className="mt-0.5 truncate text-xs text-text-muted">
                        {category.description || "No description"}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {renderStatus(category.isActive)}

                        <span className="flex items-center gap-1 text-[11px] text-text-muted">
                          <i className="ph ph-package" />
                          {category.itemCount ?? 0} items
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">{renderActions(category)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error State / Retry */}
          {error && (
            <div className="flex flex-col items-center gap-2 px-4 py-5 text-center">
              <p className="text-sm text-text-muted">{error}</p>

              <button
                type="button"
                onClick={loadMore}
                disabled={loading}
                className="text-sm font-semibold text-primary hover:underline disabled:opacity-50"
              >
                Try again
              </button>
            </div>
          )}

          {/* Infinite Scroll Sentinel */}
          {!error && <Sentinel />}
        </div>
      </section>

      {/* Modals */}
      <CategoryForm
        isOpen={isOpen}
        onClose={closeModal}
        category={selectedCategory}
        saving={saving}
        onSubmit={onSubmit}
      />

      <DeleteCategoryModal
        category={deleteCategory}
        deleting={deleting}
        onClose={() => {
          if (!deleting) setDeleteCategory(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default Categories;
