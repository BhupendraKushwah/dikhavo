import { lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  LOW_STOCK_THRESHOLD,
  SHOP_TYPE_META,
  formatPrice,
  formatRupee,
  getStartingPrice,
} from "@/utils/item.utils";

import axios from "@/services/api/axios";
import useDebounce from "@/hooks/useDebounce";
import Loader from "@/components/common/Loader";
import toasty from "@/utils/toasty.utils";
import useAuth from "@/context/auth/useAuth";
import CommonModal from "@/components/common/CommonModal";
import FoodIndicator from "./components/FoodIndicator";
import Switch from "./components/SwitchRow";
import ActionMenu from "@/components/common/ActionMenu";
import SummaryCard from "@/components/common/SummayCard";

const SafeImage = lazy(() => import("./components/SafeImage"));
const ItemModal = lazy(() => import("./ItemModal"));
const ViewItemModal = lazy(() => import("./components/ViewItem"));

const getItemPriceDisplay = (item) => {
  if (item.priceType === "on_request") return "On request";
  const start = getStartingPrice(item);
  if (item.variants?.length && start !== null) {
    return `From ${formatRupee(start)}`;
  }
  if (item.priceType === "starting_from" && start !== null) {
    return `From ${formatRupee(start)}`;
  }
  return formatPrice(item);
};

const getStockLabel = (item) => {
  if (!item.isAvailable) return "Hidden";
  if (item.stock?.track) {
    const qty = Number(item.stock.quantity || 0);
    if (qty === 0) return "Out of stock";
    if (qty <= LOW_STOCK_THRESHOLD) return `${qty} left`;
    return `${qty} in stock`;
  }
  if (item.priceType === "on_request") return "Made to order";
  if (item.variants?.length) {
    return `${item.variants.length} variant${item.variants.length === 1 ? "" : "s"}`;
  }
  return "Available";
};

const LIMIT = 20;

const Items = () => {
  const { shop } = useAuth();

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    live: 0,
    hidden: 0,
    lowStock: 0,
  });

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [modalMode, setModalMode] = useState("create");
  const [editingItemId, setEditingItemId] = useState(null);
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    loading: false,
    deleteItem: null,
  });

  const newItemBtnRef = useRef(null);
  const debouncedSearch = useDebounce(searchQuery, 300);

  const isFoodShop = SHOP_TYPE_META[shop.shopType]?.isFood;

  const editingItem = useMemo(
    () => items.find((i) => i._id === editingItemId) ?? null,
    [items, editingItemId],
  );

  const openCreateModal = () => {
    setModalMode("create");
    setEditingItemId(null);
    setModalOpen(true);
  };

  const openEditModal = (id) => {
    setModalMode("edit");
    setEditingItemId(id);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingItemId(null);
  };

  const handleSaveItem = (payload, { keepOpen }) => {
    if (modalMode === "edit" && editingItemId) {
      fetchItems();
      closeModal();
      return;
    }

    setItems((prev) => [payload, ...prev]);

    if (!keepOpen) {
      fetchItems();
      closeModal();
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      setDeleteModal((prev) => ({
        ...prev,
        loading: true,
      }));
      const { data } = await axios.delete(`/shop/item/${id}`);

      if (!data.success) return;

      setItems((prev) => prev.filter((item) => item._id !== id));
      setDeleteModal({
        isOpen: false,
        loading: false,
        deleteItem: null,
      });
      toasty.success(data?.message);
    } catch (error) {
      console.error(error);
      toasty.error(error.response?.data?.message || "Unable to delete Items.");
      setDeleteModal((prev) => ({
        ...prev,
        loading: false,
      }));
    }
  };

  const toggleAvailability = async (item) => {
    const next = !item.isAvailable;

    setItems((prev) =>
      prev.map((entry) =>
        entry._id === item._id ? { ...entry, isAvailable: next } : entry,
      ),
    );

    try {
      const { data } = await axios.patch(
        `/shop/item/${item._id}/availability`,
        { isAvailable: next },
      );

      if (!data.success) {
        throw new Error(data.message || "Unable to update item availability.");
      }

      toasty.success(data.message);
    } catch (error) {
      setItems((prev) =>
        prev.map((entry) =>
          entry._id === item._id
            ? { ...entry, isAvailable: item.isAvailable }
            : entry,
        ),
      );

      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to update item availability.",
      );
    }
  };
  const fetchItems = useCallback(
    async (signal) => {
      try {
        setLoading(true);

        const { data } = await axios.get("/shop/items/summary", {
          params: {
            page,
            limit: LIMIT,
            search: debouncedSearch.trim(),
            category: activeCategory,
          },
          signal,
        });
        if (!data.success) {
          throw new Error(data.message);
        }

        const summary = data.data;
        setCategories(summary.categories || []);
        setItems(summary.items || []);
        setStats({
          total: summary.stats?.total || 0,
          live: summary.stats?.live || 0,
          hidden: summary.stats?.hidden || 0,
          lowStock: summary.stats?.lowStock || 0,
          completion: summary.stats?.completion || 0,
        });
        setTotal(summary.total || 0);
      } catch (error) {
        if (error.code !== "ERR_CANCELED") {
          toasty.error(
            error.response?.data?.message || "Unable to fetch items.",
          );
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setInitialLoading(false);
        }
      }
    },
    [activeCategory, debouncedSearch, page],
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, activeCategory]);

  useEffect(() => {
    const controller = new AbortController();

    fetchItems(controller.signal);

    return () => controller.abort();
  }, [page, debouncedSearch, activeCategory]);

  if (initialLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader size={40} label="Loading Items..." />
      </div>
    );
  }

  return (
    <div>
      <div className="flex h-full min-h-0 flex-col gap-6 overflow-hidden text-text-primary">
        {/* Heading + Search + Primary Action */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Items</h1>
            <p className="mt-0.5 text-sm text-text-muted tabular-nums">
              {stats.total} total · {stats.lowStock} low stock · {stats.hidden}{" "}
              hidden
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <i
                className="ph ph-magnifying-glass pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-base leading-none text-text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items or tags..."
                aria-label="Search items"
                className="min-h-11 w-full rounded-xl border border-field bg-surface pr-3 pl-9 text-base text-text-primary placeholder:text-text-muted/75 focus:border-focus focus:outline-none sm:min-h-10 sm:text-sm"
              />
            </div>

            <button
              ref={newItemBtnRef}
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary/90"
            >
              <i
                className="ph ph-plus text-base leading-none"
                aria-hidden="true"
              />
              <span>New item</span>
            </button>
          </div>
        </header>

        {/* Summary Strip */}
        <section
          aria-label="Catalog summary"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {[
            {
              label: "Total items",
              value: stats.total,
              icon: "ph-folders",
              iconClass: "bg-available/10 text-available",
            },
            {
              label: "Live items",
              value: stats.live,
              icon: "ph-package",
              iconClass: "bg-available/10 text-available",
            },
            {
              label: "Low stock",
              value: stats.lowStock,
              icon: "ph-warning-circle",
              iconClass: "bg-accent/10 text-accent",
            },
            {
              label: "Hidden",
              value: stats.hidden,
              icon: "ph-eye-slash",
              iconClass: "bg-background text-text-muted",
            },
          ].map((metric) => (
            <SummaryCard
              key={metric.label}
              icon={metric.icon}
              iconClass={metric.iconClass}
              label={metric.label}
              value={metric.value}
            />
          ))}
        </section>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter items by category"
          className="no-scrollbar -mx-4 flex items-center gap-1 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0"
        >
          {[{ _id: "all", name: "All" }, ...categories].map((cat) => {
            const active = activeCategory === cat._id;
            return (
              <button
                key={cat._id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat._id)}
                className={`min-h-10 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-medium transition sm:min-h-9 sm:px-3 ${
                  active
                    ? "bg-primary text-text-white"
                    : "text-text-muted hover:bg-rose-light hover:text-text-primary"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Items List */}
        <div className="overflow-hidden rounded-2xl border border-rose-border bg-surface">
          {/* Mobile tap list */}
          <ul
            aria-label="Items list"
            className="divide-y divide-rose-border md:hidden"
          >
            {items.map((item) => {
              const id = item._id;
              const stockLabel = getStockLabel(item);
              const isLowStock =
                item.isAvailable &&
                item.stock?.track &&
                Number(item.stock.quantity || 0) <= LOW_STOCK_THRESHOLD;

              return (
                <li
                  key={id}
                  tabIndex={0}
                  className="flex min-h-18 cursor-pointer items-center gap-2 px-3 py-3 transition-colors active:bg-rose-light/60 focus-visible:bg-rose-light/60 focus-visible:outline-none"
                >
                  <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-rose-border bg-rose-light">
                    <SafeImage
                      src={item.images?.[0]?.url}
                      alt={item.name}
                      fallback={
                        <i
                          className="ph ph-image text-xl leading-none text-text-muted"
                          aria-hidden="true"
                        />
                      }
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div
                      className="flex items-center gap-1.5"
                      onClick={() => setViewItem(item)}
                    >
                      {isFoodShop && <FoodIndicator type={item.foodType} />}
                      <p className="truncate text-sm font-semibold text-text-primary cursor-pointer">
                        {item.name}
                      </p>
                      {item.isFeatured && (
                        <i
                          className="ph-fill ph-star shrink-0 text-xs leading-none text-accent"
                          aria-label="Featured item"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-text-muted tabular-nums">
                      <span>{item.categoryName}</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          isLowStock ? "font-semibold text-unavailable" : ""
                        }
                      >
                        {stockLabel}
                      </span>
                    </p>
                    <p
                      className={`mt-0.5 text-sm font-semibold tabular-nums ${
                        item.priceType === "on_request"
                          ? "text-link"
                          : "text-text-primary"
                      }`}
                    >
                      {getItemPriceDisplay(item)}
                    </p>
                  </div>

                  <div onClick={(e) => e.stopPropagation()}>
                    <div onClick={(e) => e.stopPropagation()}>
                      <ActionMenu
                        iconOnly
                        label="Item actions"
                        name={item.name}
                        actions={[
                          {
                            key: "edit",
                            label: "Edit item",
                            icon: "ph ph-pencil-simple",
                            onSelect: () => openEditModal(id),
                          },
                          {
                            key: "status",
                            label: item.isAvailable ? "Hide item" : "Show item",
                            icon: item.isAvailable
                              ? "ph ph-eye-slash"
                              : "ph ph-eye",
                            onSelect: () => toggleAvailability(item),
                          },
                          {
                            key: "delete",
                            label: "Delete item",
                            icon: "ph ph-trash",
                            danger: true,
                            onSelect: () =>
                              setDeleteModal({
                                deleteItem: item,
                                isOpen: true,
                                loading: false,
                              }),
                          },
                        ]}
                      />
                    </div>
                  </div>
                </li>
              );
            })}

            {!items.length && (
              <li className="px-4 py-12 text-center">
                <i
                  className="ph ph-package text-3xl leading-none text-text-muted"
                  aria-hidden="true"
                />
                <p className="mt-2.5 text-sm font-semibold text-text-primary">
                  No items match
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  Try clearing filters or add a new item.
                </p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-text-white transition hover:brightness-110"
                >
                  <i
                    className="ph ph-plus text-sm leading-none"
                    aria-hidden="true"
                  />
                  <span>Add item</span>
                </button>
              </li>
            )}
          </ul>

          {/* Desktop / Tablet data table */}
          <div className="hidden overflow-x-auto md:block min-h-150">
            <table className="w-full min-w-175 border-collapse text-left">
              <thead>
                <tr className="border-b border-rose-border text-xs font-medium text-text-muted">
                  <th className="px-3 py-3 font-medium">Item</th>
                  <th className="w-36 px-3 py-3 font-medium">Category</th>
                  <th className="w-36 px-3 py-3 font-medium">Status</th>
                  <th className="w-32 px-3 py-3 text-right font-medium">
                    Price
                  </th>
                  <th className="w-20 px-4 py-3 text-right font-medium">
                    Live
                  </th>
                  <th className="w-20 px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => {
                  const id = item._id;
                  const stockLabel = getStockLabel(item);
                  const isLowStock =
                    item.isAvailable &&
                    item.stock?.track &&
                    Number(item.stock.quantity || 0) <= LOW_STOCK_THRESHOLD;

                  return (
                    <tr
                      key={id}
                      tabIndex={0}
                      className="group border-b border-rose-border"
                    >
                      <td
                        className="px-3 py-2.5"
                        onClick={() => setViewItem(item)}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-rose-border bg-rose-light">
                            <SafeImage
                              src={item.images?.[0]?.url}
                              alt={item.name}
                              fallback={
                                <i
                                  className="ph ph-image text-lg leading-none text-text-muted"
                                  aria-hidden="true"
                                />
                              }
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {isFoodShop && (
                                <FoodIndicator type={item.foodType} />
                              )}
                              <p className="truncate text-sm font-semibold text-text-primary transition-colors group-hover:text-link cursor-pointer">
                                {item.name}
                              </p>
                              {item.isFeatured && (
                                <i
                                  className="ph-fill ph-star shrink-0 text-xs leading-none text-accent"
                                  aria-label="Featured item"
                                />
                              )}
                            </div>

                            <p className="mt-0.5 line-clamp-2 text-xs text-text-muted">
                              {item.variants?.length
                                ? `${item.variants.length} variant${item.variants.length === 1 ? "" : "s"}`
                                : item.description || "No description"}
                              {item.tags?.length
                                ? ` · ${item.tags.slice(0, 2).join(", ")}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-xs text-text-muted">
                        {item.categoryName}
                      </td>

                      <td className="px-3 py-2.5">
                        <span
                          className={`text-xs tabular-nums ${
                            !item.isAvailable
                              ? "text-text-muted"
                              : isLowStock
                                ? "font-semibold text-unavailable"
                                : "text-text-muted"
                          }`}
                        >
                          {stockLabel}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            item.priceType === "on_request"
                              ? "text-link"
                              : "text-text-primary"
                          }`}
                        >
                          {getItemPriceDisplay(item)}
                        </span>
                      </td>

                      <td
                        className="px-4 py-2.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex justify-end">
                          <Switch
                            checked={item.isAvailable}
                            ariaLabel={`${item.isAvailable ? "Hide" : "Show"} ${item.name}`}
                            onChange={() => toggleAvailability(item)}
                            compact
                          />
                        </div>
                      </td>
                      <td>
                        <ActionMenu
                          iconOnly
                          label="Actions"
                          name={item.name}
                          actions={[
                            {
                              key: "edit",
                              label: "Edit item",
                              icon: "ph ph-pencil-simple",
                              onSelect: () => openEditModal(id),
                            },
                            {
                              key: "delete",
                              label: "Delete item",
                              icon: "ph ph-trash",
                              danger: true,
                              onSelect: () =>
                                setDeleteModal({
                                  deleteItem: item,
                                  isOpen: true,
                                  loading: false,
                                }),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })}

                {!items.length && (
                  <tr>
                    <td colSpan={6} className="px-4 py-14 text-center">
                      <i
                        className="ph ph-package text-3xl leading-none text-text-muted"
                        aria-hidden="true"
                      />
                      <p className="mt-2.5 text-sm font-semibold text-text-primary">
                        No items match
                      </p>
                      <p className="mt-1 text-xs text-text-muted">
                        Try clearing filters or add a new item.
                      </p>
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-text-white transition hover:brightness-110"
                      >
                        <i
                          className="ph ph-plus text-sm leading-none"
                          aria-hidden="true"
                        />
                        <span>Add item</span>
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-border bg-rose-light/35 px-4 py-2.5 text-xs text-text-muted">
            <span className="hidden sm:inline">
              Click any row to edit · Press Ctrl/Cmd + Enter inside modal to
              save
            </span>
            <span className="sm:hidden">Tap any item to view</span>
            <span className="font-medium tabular-nums">
              {items.length} of {total}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-rose-border px-4 py-3">
          <span className="text-xs text-text-muted tabular-nums">
            Page {page} of {Math.max(1, Math.ceil(total / LIMIT))}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 1 || loading}
              onClick={() => setPage((prev) => prev - 1)}
              className="rounded-lg border border-field px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= Math.ceil(total / LIMIT) || loading}
              onClick={() => setPage((prev) => prev + 1)}
              className="rounded-lg border border-field px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>

        {/* Mobile thumb-zone primary CTA */}
        <button
          type="button"
          onClick={openCreateModal}
          aria-label="Add new item"
          className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-text-white shadow-lg transition hover:brightness-95 active:scale-[0.97] sm:hidden"
        >
          <i className="ph ph-plus text-lg leading-none" aria-hidden="true" />
          <span>New item</span>
        </button>

        <ViewItemModal
          isOpen={Boolean(viewItem)}
          item={viewItem}
          categories={categories}
          onClose={() => setViewItem(null)}
          onEdit={(item) => {
            setViewItem(null);
            openEditModal(item._id);
          }}
          onDelete={(id) => handleDeleteItem(id)}
        />

        {/* Reusable Create & Edit Item Modal */}
        <ItemModal
          isOpen={modalOpen}
          mode={modalMode}
          item={editingItem}
          categories={categories}
          shopType={shop.shopType}
          triggerRef={modalMode === "create" ? newItemBtnRef : undefined}
          onClose={closeModal}
          onSave={handleSaveItem}
          onDelete={() => handleDeleteItem(deleteModal.deleteItem?._id)}
          deleteLoading={deleteModal.loading}
        />
        <CommonModal
          isOpen={deleteModal.isOpen}
          onClose={() =>
            setDeleteModal({
              isOpen: false,
              loading: false,
              deleteItem: null,
            })
          }
          size="sm"
          centered
          loading={deleteModal.loading}
          title="Delete item?"
          description="This action cannot be undone."
          showFooter
          cancelText="Cancel"
          submitText="Delete item"
          onSubmit={() => handleDeleteItem(deleteModal.deleteItem?._id)}
          submitLoading={deleteModal.loading}
          submitDisabled={deleteModal.loading}
        >
          <div className="space-y-3">
            <p className="text-sm text-text-muted">
              Are you sure you want to delete{" "}
              <strong className="text-text-primary">
                {deleteModal?.deleteItem?.name}
              </strong>
              ?
            </p>
          </div>
        </CommonModal>
      </div>
    </div>
  );
};

export default Items;
