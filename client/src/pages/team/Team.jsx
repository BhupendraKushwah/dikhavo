import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import CustomInputField from "@/components/common/custom-fields/CustomInputField";
import CustomSelectField from "@/components/common/custom-fields/CustomSelectField";
import ActionMenu from "@/components/common/ActionMenu";
import CommonModal from "@/components/common/CommonModal";
import { QRSpinner } from "@/components/common/Loader";

import useAuth from "@/context/auth/useAuth";
import useDebounce from "@/hooks/useDebounce";
import axios from "@/services/api/axios";
import toasty from "@/utils/toasty.utils";

const LIMIT = 15;

const mobileRegex = /^[6-9]\d{9}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  contact: "",
  email: "",
  role: "STAFF",
  password: "",
};

const ROLE_OPTIONS = [
  { value: "MANAGER", label: "Manager" },
  { value: "STAFF", label: "Staff" },
];
const ROLE_STYLES = {
  OWNER: {
    label: "Owner",
    icon: "ph-crown",
    badge: "bg-[#FCE8DC] text-[#A94B20] dark:bg-[#49291D] dark:text-[#F5A477]",
    selected:
      "border-[#B95725] bg-[#FCE8DC]/60 dark:border-[#F0783E] dark:bg-[#49291D]/40",
    iconColor: "text-[#B95725] dark:text-[#F5A477]",
  },
  MANAGER: {
    label: "Manager",
    icon: "ph-shield-check",
    badge: "bg-[#E2EDFA] text-[#285D91] dark:bg-[#1E3449] dark:text-[#85B9EA]",
    selected:
      "border-[#326DA8] bg-[#E2EDFA]/60 dark:border-[#85B9EA] dark:bg-[#1E3449]/40",
    iconColor: "text-[#326DA8] dark:text-[#85B9EA]",
  },
  STAFF: {
    label: "Staff",
    icon: "ph-user",
    badge: "bg-[#E3F2E8] text-[#286640] dark:bg-[#1D3929] dark:text-[#8BD5A5]",
    selected:
      "border-[#34794D] bg-[#E3F2E8]/60 dark:border-[#8BD5A5] dark:bg-[#1D3929]/40",
    iconColor: "text-[#34794D] dark:text-[#8BD5A5]",
  },
};

const FILTER_ROLE_OPTIONS = [
  { value: "ALL", label: "All Roles" },
  { value: "MANAGER", label: "Manager" },
  { value: "STAFF", label: "Staff" },
];

const FILTER_STATUS_OPTIONS = [
  { value: "ALL", label: "All Status" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

const Team = () => {
  const { user } = useAuth();

  const isOwner = user?.role === "OWNER";
  const isManager = user?.role === "MANAGER";

  const [members, setMembers] = useState([]);
  const [teamStats, setTeamStats] = useState({
    totalMembers: 0,
    activeMembers: 0,
    inActiveMembers: 0,
    managers: 0,
    staff: 0,
  });

  const [pagination, setPagination] = useState({
    page: 1,
    loadingMore: true,
    hasMore: true,
    loadMoreError: false,
    loading: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [search, setSearch] = useState("");

  // Cancels the previous API request when a new request starts.
  const requestControllerRef = useRef(null);

  // Identifies the latest API request to ignore stale responses.
  const requestIdRef = useRef(0);

  // Prevents multiple next-page requests from running together.
  const loadMoreLockRef = useRef(false);

  const loadMoreRef = useRef(false);

  const debouncedSearch = useDebounce(search, 300);

  // Member form
  const {
    handleSubmit,
    control,
    register,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    mode: "onTouched",
    defaultValues: INITIAL_FORM,
  });

  // Filters form
  const {
    control: filterControl,
    watch: watchFilters,
    reset: resetFilter,
  } = useForm({
    defaultValues: {
      role: FILTER_ROLE_OPTIONS[0],
      status: FILTER_STATUS_OPTIONS[0],
    },
  });

  const selectedRole = watch("role");

  const roleFilter = watchFilters("role");
  const statusFilter = watchFilters("status");

  // React Select returns an option object.
  const roleFilterValue = roleFilter?.value || "ALL";
  const statusFilterValue = statusFilter?.value || "ALL";

  // Role options based on logged-in user's role.
  const availableRoleOptions = useMemo(() => {
    if (isOwner) return ROLE_OPTIONS;

    return ROLE_OPTIONS.filter((option) => option.value === "STAFF");
  }, [isOwner]);

  // Fetch members from backend.
  const fetchMembers = useCallback(
    async (pageToLoad = 1, append = false) => {
      if (append && loadMoreLockRef.current) return;
      requestControllerRef.current?.abort();

      const controller = new AbortController();
      requestControllerRef.current = controller;

      const requestId = ++requestIdRef.current;

      if (append) {
        loadMoreLockRef.current = true;
        setPagination((prev) => ({
          ...prev,
          loadingMore: true,
          loadMoreError: false,
        }));
      } else {
        loadMoreLockRef.current = false;
        setPagination((prev) => ({
          ...prev,
          page: 1,
          loadingMore: false,
          hasMore: true,
          loadMoreError: false,
          loading: true,
        }));
        setMembers([]);
      }
      try {
        const { data } = await axios.get("/team/members", {
          params: {
            limit: LIMIT,
            page: pageToLoad,
            search: debouncedSearch.trim(),
            role: roleFilterValue,
            status: statusFilterValue,
          },
          signal: controller.signal,
        });

        if (requestId !== requestIdRef.current) return;

        if (!data.success) {
          throw new Error(data.message || "Unable to fetch team members.");
        }
        const fetchedMembers = data.data.teams || [];
        const stats = data.data.stats || {};

        setMembers((currentMembers) => {
          if (!append) return fetchedMembers;

          // Avoid adding duplicate members.
          const existingIds = new Set(
            currentMembers.map((member) => String(member._id)),
          );

          const newMembers = fetchedMembers.filter(
            (member) => !existingIds.has(String(member._id)),
          );

          return [...currentMembers, ...newMembers];
        });

        setTeamStats({
          totalMembers: stats.totalMembers || 0,
          activeMembers: stats.activeMembers || 0,
          inActiveMembers:
            (stats.totalMembers || 0) - (stats.activeMembers || 0),
          managers: stats.managers || 0,
          staff: stats.staff || 0,
        });
        setPagination((prev) => ({
          ...prev,
          hasMore: fetchedMembers.length === LIMIT,
          page: pageToLoad,
        }));
      } catch (error) {
        if (
          error.code === "ERR_CANCELED" ||
          requestId !== requestIdRef.current
        ) {
          return;
        }

        if (append) {
          // Keep existing members and allow the user to retry.
          setPagination((prev) => ({
            ...prev,
            loadMoreError: true,
          }));
        } else {
          toasty.error(
            error.response?.data?.message ||
              error.message ||
              "Unable to load team members.",
          );
        }
      } finally {
        if (requestId === requestIdRef.current) {
          if (append) {
            setPagination((prev) => ({
              ...prev,
              loadingMore: false,
            }));
            loadMoreLockRef.current = false;
          } else {
            setPagination((prev) => ({
              ...prev,
              loading: false,
            }));
          }

          requestControllerRef.current = null;
        }
      }
    },
    [debouncedSearch, roleFilterValue, statusFilterValue],
  );

  useEffect(() => {
    fetchMembers(1, false);
  }, [fetchMembers]);

  useEffect(() => {
    return () => {
      requestControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const sentinel = loadMoreRef.current;

    // No need to observe when there are no more members.
    if (!sentinel || !pagination.hasMore) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          entry.isIntersecting &&
          !pagination.loading &&
          !pagination.loadingMore &&
          !pagination.loadMoreError
        ) {
          fetchMembers(pagination.page + 1, true);
        }
      },
      {
        root: null,
        rootMargin: "200px",
        threshold: 0,
      },
    );

    observer.observe(sentinel);

    // Clean up observer when dependencies change or component unmounts.
    return () => observer.disconnect();
  }, [
    fetchMembers,
    pagination.page,
    pagination.loading,
    pagination.loadingMore,
    pagination.hasMore,
    pagination.loadMoreError,
  ]);

  // Add member modal.
  const openAddModal = () => {
    setEditingMember(null);
    reset(INITIAL_FORM);
    setIsModalOpen(true);
  };

  // Edit member modal.
  const openEditModal = (member) => {
    if (isManager && member.role !== "STAFF") return;

    setEditingMember(member);

    reset({
      firstName: member.firstName || "",
      lastName: member.lastName || "",
      contact: member.contact || "",
      email: member.email || "",
      role: member.role || "STAFF",
      password: "",
    });

    setIsModalOpen(true);
  };

  // Close member modal.
  const closeModal = () => {
    if (submitting) return;

    setIsModalOpen(false);
    setEditingMember(null);
    reset(INITIAL_FORM);
  };

  // Create or update member.
  const onSubmit = async (values) => {
    try {
      setSubmitting(true);

      const payload = {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        contact: values.contact.trim(),
        email: values.email.trim().toLowerCase() || undefined,
        role: values.role,
      };

      let data;

      if (editingMember) {
        ({ data } = await axios.patch(
          `/team/members/${editingMember._id}`,
          payload,
        ));
      } else {
        ({ data } = await axios.post("/team/members", {
          ...payload,
          password: values.password,
        }));
      }

      if (!data.success) {
        throw new Error(data.message || "Unable to save team member.");
      }

      toasty.success(
        data.message ||
          (editingMember
            ? "Team member updated successfully."
            : "Team member created successfully."),
      );

      setIsModalOpen(false);
      setEditingMember(null);
      reset(INITIAL_FORM);

      await fetchMembers();
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Something went wrong.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Activate or deactivate member.
  const toggleMemberStatus = async (member) => {
    if (isManager && member.role !== "STAFF") return;

    try {
      const { data } = await axios.patch(`/team/members/${member._id}/status`, {
        isActive: !member.isActive,
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to update member status.");
      }

      toasty.success(
        data.message ||
          `${member.firstName} has been ${
            member.isActive ? "deactivated" : "activated"
          }.`,
      );

      await fetchMembers();
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to update member status.",
      );
    }
  };

  // Remove member.
  const deleteMember = async (member) => {
    if (!isOwner) return;

    const confirmed = window.confirm(
      `Are you sure you want to remove ${member.firstName} ${member.lastName}?`,
    );

    if (!confirmed) return;

    try {
      const { data } = await axios.delete(`/team/members/${member._id}`);

      if (!data.success) {
        throw new Error(data.message || "Unable to remove team member.");
      }

      toasty.success(data.message || "Team member removed successfully.");

      await fetchMembers();
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to remove team member.",
      );
    }
  };

  // Build actions according to permissions.
  const getMemberActions = (member) => {
    const canManage = isOwner || (isManager && member.role === "STAFF");

    const actions = [
      {
        key: "edit",
        label: "Edit Member",
        icon: <i className="ph ph-pencil-simple text-lg" />,
        shortcut: "E",
        shortcutKey: "e",
        onSelect: () => openEditModal(member),
      },
      {
        key: "status",
        label: member.isActive ? "Deactivate" : "Activate",
        icon: (
          <i
            className={`ph ${
              member.isActive ? "ph-user-minus" : "ph-user-check"
            } text-lg`}
          />
        ),
        shortcut: "S",
        shortcutKey: "s",
        onSelect: () => toggleMemberStatus(member),
      },
      {
        key: "remove",
        label: "Remove Member",
        icon: <i className="ph ph-trash text-lg" />,
        shortcut: "Del",
        shortcutKey: "Delete",
        danger: true,
        onSelect: () => deleteMember(member),
      },
    ];

    return actions.filter((action) => {
      if (action.key === "remove") return isOwner;
      return canManage;
    });
  };

  // Member initials.
  const getInitials = (member) => {
    return `${member.firstName?.[0] || ""}${
      member.lastName?.[0] || ""
    }`.toUpperCase();
  };

  // Format joined date.
  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(parsedDate);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    roleFilterValue !== "ALL" ||
    statusFilterValue !== "ALL";

  return (
    <div className="bg-background text-text-primary">
      <div className="mx-auto w-full max-w-8xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Team</h1>
            <p className="mt-1 text-sm text-text-muted">
              Manage your team members and their access.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary/90"
          >
            <i className="ph ph-user-plus text-lg" />
            Add Member
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            title="Total Members"
            value={teamStats.totalMembers}
            icon="ph ph-users-three"
          />

          <StatCard
            title="Active Members"
            value={teamStats.activeMembers}
            icon="ph ph-user-check"
          />

          <StatCard
            title="Managers"
            value={teamStats.managers}
            icon="ph ph-shield-check"
          />

          <StatCard title="Staff" value={teamStats.staff} icon="ph ph-user" />
        </div>

        {/* Members Section */}
        <div className="overflow-visible rounded-2xl border border-rose-border bg-surface">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 rounded-t-2xl border-b border-rose-border p-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold">All Members</h2>
              <p className="mt-1 text-xs text-text-muted">
                {teamStats.totalMembers} members in your team
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {/* Search */}
              <div className="relative">
                <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search members..."
                  className="h-11 w-full rounded-xl border border-field bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary sm:w-56"
                />
              </div>

              {/* Role Filter */}
              <div className="min-w-36">
                <CustomSelectField
                  name="role"
                  control={filterControl}
                  options={FILTER_ROLE_OPTIONS}
                  isMulti={false}
                  isClearable={false}
                  isSearchable={false}
                  placeholder="All Roles"
                />
              </div>

              {/* Status Filter */}
              <div className="min-w-36">
                <CustomSelectField
                  name="status"
                  control={filterControl}
                  options={FILTER_STATUS_OPTIONS}
                  isMulti={false}
                  isClearable={false}
                  isSearchable={false}
                  placeholder="All Status"
                />
              </div>
            </div>
          </div>

          {/* Members List */}
          {pagination.loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <QRSpinner size={28} tone="light" label="Loading team..." />
            </div>
          ) : members.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
              <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-rose-light text-primary">
                <i className="ph ph-users-three text-3xl" />
              </div>

              <h3 className="font-semibold">
                {hasActiveFilters ? "No members found" : "Build your team"}
              </h3>

              <p className="mt-1 max-w-sm text-sm text-text-muted">
                {hasActiveFilters
                  ? "Try changing your search or filters."
                  : "Add your first team member and manage your shop together."}
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    resetFilter({
                      role: FILTER_ROLE_OPTIONS[0],
                      status: FILTER_STATUS_OPTIONS[0],
                    });
                  }}
                  className="mt-4 rounded-xl border border-rose-border px-4 py-2.5 text-sm font-semibold"
                >
                  Clear search
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-primary"
                >
                  <i className="ph ph-plus text-lg" />
                  Add First Member
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 p-3 sm:p-4">
              {members.map((member) => {
                const actions = getMemberActions(member);

                return (
                  <div
                    key={member._id}
                    className="rounded-xl border border-rose-border bg-background p-3 transition-colors hover:border-field sm:p-4"
                  >
                    <div className="flex items-start gap-3">
                      {/* Avatar */}
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-rose-light text-sm font-bold text-primary">
                        {getInitials(member)}
                      </div>

                      {/* Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold">
                            {member.firstName} {member.lastName}
                          </p>

                          <RoleBadge role={member.role} />
                        </div>

                        <a
                          href={`tel:${member.contact}`}
                          className="mt-1 block text-xs text-text-muted hover:text-primary"
                        >
                          <i className="ph ph-phone mr-1" />
                          {member.contact}
                        </a>

                        {member.email && (
                          <p className="mt-1 break-all text-xs text-text-muted">
                            <i className="ph ph-envelope mr-1" />
                            {member.email}
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      {actions.length > 0 ? (
                        <div className="shrink-0">
                          <ActionMenu
                            actions={actions}
                            name={`${member.firstName} ${member.lastName}`}
                          />
                        </div>
                      ) : (
                        <span className="shrink-0 text-xs text-text-muted">
                          View only
                        </span>
                      )}
                    </div>

                    {/* Status and Joined Date */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-rose-border pt-3">
                      <StatusBadge isActive={member.isActive} />

                      <span className="text-xs text-text-muted">
                        <i className="ph ph-calendar-blank mr-1" />
                        Joined {formatDate(member.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
              {/* Infinite scroll trigger */}
              <div
                ref={loadMoreRef}
                className="flex min-h-2 items-center justify-center"
                aria-hidden="true"
              />

              {/* Loading next page */}
              {pagination.loadingMore && (
                <div className="flex items-center justify-center gap-2 py-4">
                  <QRSpinner size={20} tone="light" />
                  <span className="text-xs text-text-muted">
                    Loading more members...
                  </span>
                </div>
              )}

              {/* Retry when next page fails */}
              {pagination.loadMoreError && (
                <div className="flex flex-col items-center gap-2 py-4">
                  <p className="text-xs text-text-muted">
                    Couldn't load more members.
                  </p>

                  <button
                    type="button"
                    onClick={() => fetchMembers(pagination.page + 1, true)}
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              {/* End of list */}
              {!pagination.hasMore && members.length > 0 && (
                <p className="py-4 text-center text-xs text-text-muted">
                  You've reached the end of the list.
                </p>
              )}
            </div>
          )}

          {/* Footer */}
          {!pagination.loading && members.length > 0 && (
            <div className="border-t border-rose-border px-4 py-3 text-xs text-text-muted">
              Showing {members.length} of {teamStats.totalMembers} members
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Member Modal */}
      {isModalOpen && (
        <CommonModal
          isOpen={isModalOpen}
          onClose={closeModal}
          size="md"
          centered
          loading={submitting}
          title={editingMember ? "Edit Member" : "Add Team Member"}
          description={
            editingMember
              ? "Update team member details."
              : "Create an account for your team member."
          }
          showFooter
          cancelText="Cancel"
          submitText={editingMember ? "Save Changes" : "Create Member"}
          onSubmit={() =>
            document.getElementById("team-member-form")?.requestSubmit()
          }
          submitLoading={submitting}
          submitDisabled={submitting}
        >
          <form
            id="team-member-form"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomInputField
                control={control}
                name="firstName"
                label="First Name"
                rules={{
                  required: "First name is required.",
                  validate: (value) =>
                    !!value.trim() || "First name is required.",
                }}
                placeholder="Enter first name"
              />

              <CustomInputField
                control={control}
                name="lastName"
                label="Last Name"
                rules={{
                  required: "Last name is required.",
                  validate: (value) =>
                    !!value.trim() || "Last name is required.",
                }}
                placeholder="Enter last name"
              />
            </div>

            <CustomInputField
              control={control}
              name="contact"
              label="Mobile Number"
              rules={{
                required: "Mobile number is required.",
                validate: (value) =>
                  mobileRegex.test(value.trim()) ||
                  "Enter a valid 10-digit mobile number.",
              }}
              placeholder="98765 43210"
              type="tel"
            />

            <CustomInputField
              control={control}
              name="email"
              label="Email Address"
              rules={{
                validate: (value) =>
                  !value ||
                  emailRegex.test(value.trim()) ||
                  "Enter a valid email address.",
              }}
              placeholder="name@example.com"
              type="email"
            />

            {/* Role */}
            <div className="space-y-2">
              <label className="block text-sm font-medium">Member Role</label>

              <input
                type="hidden"
                {...register("role", {
                  required: "Please select a role.",
                })}
              />

              <div
                className={`grid gap-3 ${
                  availableRoleOptions.length === 1
                    ? "grid-cols-1"
                    : "grid-cols-2"
                }`}
              >
                {availableRoleOptions.map((role) => {
                  const style = ROLE_STYLES[role.value];
                  const isSelected = selectedRole === role.value;

                  return (
                    <button
                      key={role.value}
                      type="button"
                      onClick={() =>
                        setValue("role", role.value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      className={`rounded-xl border p-3 text-left transition-all ${
                        isSelected
                          ? style.selected
                          : "border-rose-border bg-surface hover:border-field"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <i
                          className={`ph ${style.icon} text-xl ${
                            isSelected ? style.iconColor : "text-text-muted"
                          }`}
                        />

                        {isSelected && (
                          <i
                            className={`ph-fill ph-check-circle ${style.iconColor}`}
                          />
                        )}
                      </div>

                      <p className="mt-2 text-sm font-bold">{role.label}</p>

                      <p className="mt-0.5 text-xs text-text-muted">
                        {role.value === "MANAGER"
                          ? "Manage shop operations"
                          : "Handle daily tasks"}
                      </p>
                    </button>
                  );
                })}
              </div>

              {errors.role && (
                <p className="text-xs text-red-500">{errors.role.message}</p>
              )}
            </div>

            {/* Password */}
            {!editingMember && (
              <>
                <CustomInputField
                  control={control}
                  name="password"
                  label="Temporary Password"
                  type="password"
                  rules={{
                    required: "Password is required.",
                    minLength: {
                      value: 8,
                      message: "Password must contain at least 8 characters.",
                    },
                  }}
                  placeholder="Enter temporary password"
                  autoComplete="new-password"
                />

                <div className="flex items-start gap-2 rounded-xl bg-rose-light p-3">
                  <i className="ph ph-info mt-0.5 text-lg text-primary" />

                  <p className="text-xs leading-relaxed text-text-muted">
                    The member can log in using their mobile number and
                    temporary password. They should change their password after
                    the first login.
                  </p>
                </div>
              </>
            )}
          </form>
        </CommonModal>
      )}
    </div>
  );
};

/* Stat Card */
const StatCard = ({ title, value, icon }) => (
  <div className="rounded-2xl border border-rose-border bg-surface p-4 sm:p-5">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-medium text-text-muted sm:text-sm">{title}</p>

      <div className="flex size-9 items-center justify-center rounded-xl bg-rose-light text-primary">
        <i className={`${icon} text-xl`} />
      </div>
    </div>

    <p className="mt-3 text-2xl font-bold tracking-tight">{value}</p>
  </div>
);

/* Role Badge */
const RoleBadge = ({ role }) => {
  const style = ROLE_STYLES[role] || ROLE_STYLES.STAFF;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.badge}`}
    >
      <i className={`ph ${style.icon} text-sm`} />
      {style.label}
    </span>
  );
};

/* Status Badge */
const StatusBadge = ({ isActive }) => (
  <span
    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
      isActive ? "text-green-700" : "text-red-600"
    }`}
  >
    <span
      className={`size-2 rounded-full ${
        isActive ? "bg-green-600" : "bg-red-500"
      }`}
    />

    {isActive ? "Active" : "Inactive"}
  </span>
);

export default Team;
