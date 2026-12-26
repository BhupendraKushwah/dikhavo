import { useCallback, useEffect, useRef, useState } from "react";
import Loader from "@/components/common/Loader";

const useInfiniteScroll = ({ fetchFn, limit = 10 }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [items, setItems] = useState([]);
  const [hasMore, setHasMore] = useState(true);

  const sentinelRef = useRef(null);
  const containerRef = useRef(null);
  const loadingRef = useRef(false);
  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const requestIdRef = useRef(0);
  const fetchFnRef = useRef(fetchFn);

  fetchFnRef.current = fetchFn;

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMoreRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    const requestId = requestIdRef.current;
    const currentPage = pageRef.current;

    try {
      const result = await fetchFnRef.current({
        page: currentPage,
        limit,
      });

      // Ignore stale responses after reset.
      if (requestId !== requestIdRef.current) return;

      const newItems = result.items || [];

      setItems((prev) =>
        currentPage === 1 ? newItems : [...prev, ...newItems],
      );

      hasMoreRef.current = Boolean(result.hasMore);
      setHasMore(hasMoreRef.current);
      pageRef.current = currentPage + 1;
    } catch (error) {
      if (requestId === requestIdRef.current) {
        setError(error.message || "Failed to load items");
      }
    } finally {
      if (requestId === requestIdRef.current) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, [limit]);

  const reset = useCallback(() => {
    // Invalidate any previous request.
    requestIdRef.current += 1;

    loadingRef.current = false;
    pageRef.current = 1;
    hasMoreRef.current = true;

    setItems([]);
    setHasMore(true);
    setError(null);
    setLoading(true);

    // Fetch the first page again.
    loadMore();
  }, [loadMore]);

  // Initial fetch and refetch when filters/search change.
  useEffect(() => {
    reset();

    return () => {
      requestIdRef.current += 1;
      loadingRef.current = false;
    };
  }, [fetchFn, reset]);

  // Observe the sentinel.
  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadMore();
        }
      },
      {
        root: containerRef.current,
        rootMargin: "200px 0px",
        threshold: 0,
      },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [loadMore, loading, hasMore]);

  const Sentinel = () => (
    <div ref={sentinelRef} className="w-full">
      {loading && <Loader fullScreen={false} />}
    </div>
  );

  return {
    loading,
    error,
    items,
    setItems,
    hasMore,
    loadMore,
    reset,
    sentinelRef,
    containerRef,
    Sentinel,
  };
};

export default useInfiniteScroll;
