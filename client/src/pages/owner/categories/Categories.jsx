import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import axios from "@/services/api/axios";
import Loader from "@/components/common/Loader";
import CustomSelectField from "@/components/common/custom-fields/CustomSelectField";
import ActionMenu from "@/components/common/ActionMenu";
import useDebounce from "@/hooks/useDebounce";
import toasty from "@/utils/toasty.utils";

import CategoryForm from "./CategoryForm";
import DeleteCategoryModal from "./DeleteCategoryModal";

const LIMIT = 20;

const STATUS_OPTIONS = [
  { value: true, label: "Active" },
  { value: false, label: "Inactive" },
];

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });

  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reordering, setReordering] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [deleteCategory, setDeleteCategory] = useState(null);

  const [isOpen, setIsOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [refresh, setRefresh] = useState(0);

  const totalPages = Math.ceil(total / LIMIT);

  // Filter form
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

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusValue]);

  // Fetch categories
  useEffect(() => {
    const controller = new AbortController();

    const fetchCategories = async () => {
      try {
        setLoading(true);

        const { data } = await axios.get("/shop/categories", {
          params: {
            page,
            limit: LIMIT,
            search: debouncedSearch.trim(),
            isActive: statusValue,
          },
          signal: controller.signal,
        });

        if (!data.success) {
          throw new Error(data.message);
        }

        setCategories(data.categories || []);
        setStats(
          data.stats || {
            total: 0,
            active: 0,
            inactive: 0,
          },
        );
        setTotal(data.total || 0);
      } catch (error) {
        if (error.code !== "ERR_CANCELED") {
          toasty.error(
            error.response?.data?.message || "Unable to fetch categories.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setInitialLoading(false);
        }
      }
    };

    fetchCategories();

    return () => controller.abort();
  }, [page, debouncedSearch, statusValue, refresh]);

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

  // Create / Update category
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
        throw new Error(data.message);
      }

      toasty.success(data.message || "Categories saved successfully.");

      setIsOpen(false);
      setSelectedCategory(null);
      refreshCategories();
    } catch (error) {
      toasty.error(
        error.response?.data?.message || "Unable to save categories.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Toggle category status
  const toggleStatus = async (category) => {
    try {
      const { data } = await axios.patch(
        `/shop/categories/${category._id}/status`,
        {
          isActive: !category.isActive,
        },
      );

      if (!data.success) {
        throw new Error(data.message);
      }

      toasty.success(data.message || "Category status updated.");

      refreshCategories();
    } catch (error) {
      toasty.error(error.response?.data?.message || "Unable to update status.");
    }
  };

  // Delete category
  const handleDelete = async () => {
    if (!deleteCategory) return;

    try {
      setDeleting(true);

      const { data } = await axios.delete(
        `/shop/categories/${deleteCategory._id}`,
      );

      if (!data.success) {
        throw new Error(data.message);
      }

      toasty.success(data.message || "Category deleted successfully.");

      setDeleteCategory(null);

      if (categories.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        refreshCategories();
      }
    } catch (error) {
      toasty.error(
        error.response?.data?.message || "Unable to delete category.",
      );
    } finally {
      setDeleting(false);
    }
  };

  // Reordering is allowed only when all categories are visible
  const canReorder =
    !debouncedSearch.trim() && statusValue === undefined && total <= LIMIT;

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

    setCategories(updated);

    try {
      setReordering(true);

      const { data } = await axios.patch("/shop/categories/reorder", {
        categoryIds: updated.map((item) => item._id),
      });

      if (!data.success) {
        throw new Error(data.message);
      }

      if (data.categories) {
        setCategories(data.categories);
      }

      toasty.success(data.message || "Category order updated.");
    } catch (error) {
      setCategories(previous);

      toasty.error(
        error.response?.data?.message || "Unable to reorder categories.",
      );
    } finally {
      setReordering(false);
    }
  };

  // Initial loading
  if (initialLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader size={40} label="Loading categories..." />
      </div>
    );
  }

  const hasFilters = Boolean(search.trim() || statusValue !== undefined);

  return (
    <div className="flex h-full min-h-0 flex-col gap-6 overflow-hidden text-text-primary">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories</h1>

          <p className="mt-1 text-sm text-text-muted">
            Organize your products into categories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary/90"
        >
          <i className="ph ph-plus text-lg" />
          Add category
        </button>
      </header>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <SummaryCard
          icon="ph-folders"
          label="Total categories"
          value={stats.total}
        />

        <SummaryCard
          icon="ph-check-circle"
          label="Active"
          value={stats.active}
        />

        <SummaryCard
          icon="ph-eye-slash"
          label="Hidden"
          value={stats.inactive}
        />
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-2 rounded-2xl bg-surface px-3 py-2.5 sm:flex-row">
        <div className="relative w-full">
          <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search categories..."
            className="h-11 w-full rounded-xl border border-field bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary"
          />
        </div>

        <div className="min-w-36">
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
      </div>

      {/* Category List */}
      <section className="overflow-hidden rounded-2xl border border-rose-border bg-surface">
        {/* List Header */}
        <div className="flex items-center justify-between border-b border-rose-border px-5 py-4">
          <div>
            <h2 className="text-sm font-bold">Your categories</h2>

            <p className="mt-1 text-xs text-text-muted">
              Manage visibility and display order.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {loading && (
              <span className="size-3 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
            )}

            <span className="text-xs font-medium text-text-muted">
              {total} items
            </span>
          </div>
        </div>

        <div className="max-h-105 overflow-y-auto overscroll-contain">
          {/* Empty State */}
          {categories.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-16 text-center">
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

              {!search && !statusFilter && (
                <button
                  type="button"
                  onClick={() => openModal()}
                  className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Create category
                </button>
              )}
            </div>
          ) : (
            /* Category Rows */
            <div className="divide-y divide-rose-border">
              {categories.map((category, index) => (
                <div
                  key={category._id}
                  className="flex flex-wrap items-center gap-3 px-4 py-4 transition hover:bg-background/60 sm:px-5"
                >
                  {/* Order Controls */}
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={!canReorder || index === 0 || reordering}
                      onClick={() => moveCategory(index, -1)}
                      className="flex size-6 items-center justify-center text-text-muted hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                      aria-label="Move category up"
                      title={
                        canReorder
                          ? "Move up"
                          : "Clear filters to reorder categories"
                      }
                    >
                      <i className="ph ph-caret-up" />
                    </button>

                    <button
                      type="button"
                      disabled={
                        !canReorder ||
                        index === categories.length - 1 ||
                        reordering
                      }
                      onClick={() => moveCategory(index, 1)}
                      className="flex size-6 items-center justify-center text-text-muted hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                      aria-label="Move category down"
                    >
                      <i className="ph ph-caret-down" />
                    </button>
                  </div>

                  {/* Category Icon */}
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-light text-primary">
                    <i className="ph ph-folder text-xl" />
                  </div>

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold">
                        {category.name}
                      </h3>

                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          category.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {category.isActive ? "Active" : "Hidden"}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-xs text-text-muted">
                      {category.description || "No description"}
                    </p>

                    <div className="mt-1 flex items-center gap-1 text-xs text-text-muted">
                      <i className="ph ph-package" />
                      <span>
                        {category.itemCount ?? 0}{" "}
                        {(category.itemCount ?? 0) === 1 ? "item" : "items"}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <ActionMenu
                    iconOnly
                    label="Actions"
                    name={category.name}
                    actions={[
                      {
                        key: "status",
                        label: category.isActive
                          ? "Hide category"
                          : "Show category",
                        icon: category.isActive
                          ? "ph ph-eye-slash"
                          : "ph ph-eye",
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
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-border bg-surface px-4 py-3">
          <p className="text-xs text-text-muted">
            Showing {(page - 1) * LIMIT + 1}-{Math.min(page * LIMIT, total)} of{" "}
            {total} categories
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 1 || loading}
              onClick={() => setPage((prev) => prev - 1)}
              className="flex size-9 items-center justify-center rounded-lg border border-rose-border transition hover:bg-rose-light disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <i className="ph ph-caret-left" />
            </button>

            <span className="min-w-16 text-center text-sm font-semibold">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => prev + 1)}
              className="flex size-9 items-center justify-center rounded-lg border border-rose-border transition hover:bg-rose-light disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <i className="ph ph-caret-right" />
            </button>
          </div>
        </div>
      )}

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

// Summary Card
const SummaryCard = ({ icon, label, value = 0 }) => (
  <div className="rounded-2xl border border-rose-border bg-surface p-4">
    <div className="flex size-9 items-center justify-center rounded-xl bg-rose-light text-primary">
      <i className={`ph ${icon} text-xl`} />
    </div>

    <p className="mt-3 text-xl font-bold">{value}</p>

    <p className="mt-1 text-xs text-text-muted">{label}</p>
  </div>
);

export default Categories;
