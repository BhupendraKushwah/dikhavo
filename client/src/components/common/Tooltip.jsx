import {
  useRef,
  useState,
  useEffect,
  useId,
  useCallback,
  useLayoutEffect,
  cloneElement,
} from "react";

// Trigger aur tooltip ke beech minimum distance.
const TOOLTIP_GAP = 10;

// Browser ke left aur right edges se minimum distance.
const VIEWPORT_PADDING = 8;

// Arrow ko tooltip ke edges se chipakne se bachata hai.
const ARROW_PADDING = 12;

const Tooltip = ({ content, children, delay = 300 }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState("above");
  const [tooltipPosition, setTooltipPosition] = useState({
    top: 0,
    left: 0,
    arrowLeft: 50,
  });

  // Button aur tooltip ko uniquely connect karne ke liye ID.
  const tooltipId = useId();

  // Original button aur tooltip ke actual DOM elements access karne ke liye.
  const targetRef = useRef(null);
  const tooltipRef = useRef(null);

  // Delayed tooltip timer ko track karta hai, taaki zaroorat par cancel kar sakein.
  const showTimeoutRef = useRef(null);

  // Escape press hone par tooltip ko dobara open hone se rokta hai.
  const isDismissedRef = useRef(false);

  // Scroll events ke dauran scheduled animation frame ko track karta hai.
  const animationFrameRef = useRef(null);

  // Delay ke baad tooltip show karta hai.
  const showTooltip = () => {
    // Escape se dismiss hua hai toh tooltip open nahi karna.
    if (isDismissedRef.current) return;

    // Previous pending timer cancel karta hai.
    clearTimeout(showTimeoutRef.current);

    // Given delay complete hone ke baad tooltip show karta hai.
    showTimeoutRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delay);
  };

  // Pending timer cancel karke tooltip hide karta hai.
  const hideTooltip = () => {
    clearTimeout(showTimeoutRef.current);
    setIsVisible(false);
  };

  // Keyboard se button par focus aane par tooltip show karta hai.
  const handleFocus = (event) => {
    isDismissedRef.current = false;

    // Child button ka existing onFocus handler bhi execute karta hai.
    children.props.onFocus?.(event);

    showTooltip();
  };

  // Button se focus hatne par tooltip hide karta hai.
  const handleBlur = (event) => {
    // Child button ka existing onBlur handler preserve karta hai.
    children.props.onBlur?.(event);

    hideTooltip();
  };

  // Escape key press hone par tooltip dismiss karta hai.
  const handleKeyDown = (event) => {
    // Child button ka existing keyboard handler preserve karta hai.
    children.props.onKeyDown?.(event);

    if (event.key === "Escape") {
      isDismissedRef.current = true;
      hideTooltip();
    }
  };

  // Mouse target element se bahar jaane par tooltip hide karta hai.
  const handleMouseLeave = () => {
    isDismissedRef.current = false;
    hideTooltip();
  };

  // Existing child element ko clone karke usmein refs aur event handlers add karta hai.
  // Original element replace nahi hota, usmein additional props attach hote hain.
  const targetElement = cloneElement(children, {
    ref: targetRef,
    onFocus: handleFocus,
    onBlur: handleBlur,
    onKeyDown: handleKeyDown,

    // Screen reader ko tooltip ka description reference deta hai.
    "aria-describedby": isVisible ? tooltipId : undefined,
  });

  // Trigger aur tooltip ki actual DOM position calculate karta hai.
  const updateTooltipPosition = useCallback(() => {
    // DOM elements available nahi hain toh calculation skip karo.
    if (!targetRef.current || !tooltipRef.current) return;

    // Button aur tooltip ki current viewport-relative dimensions aur positions.
    const targetRect = targetRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();

    // Button ke above aur below available space calculate karta hai.
    const spaceAbove = targetRect.top;
    const spaceBelow = window.innerHeight - targetRect.bottom;

    // Check karta hai ki tooltip ke liye sufficient space available hai ya nahi.
    const hasSpaceAbove = spaceAbove >= tooltipRect.height + TOOLTIP_GAP;

    const hasSpaceBelow = spaceBelow >= tooltipRect.height + TOOLTIP_GAP;

    // Dono sides mein sufficient space na ho toh larger space prefer karta hai.
    const preferredPosition = spaceAbove >= spaceBelow ? "above" : "below";

    // Decide karta hai ki tooltip above show karna hai ya below.
    const shouldShowAbove =
      hasSpaceAbove || (!hasSpaceBelow && preferredPosition === "above");

    // Selected vertical position calculate karta hai.
    const top = shouldShowAbove
      ? targetRect.top - tooltipRect.height - TOOLTIP_GAP
      : targetRect.bottom + TOOLTIP_GAP;

    // Tooltip ko target element ke horizontal center mein rakhne ki preferred position.
    const preferredLeft =
      targetRect.left + (targetRect.width - tooltipRect.width) / 2;

    // Target element ka exact horizontal center.
    const targetCenter = targetRect.left + targetRect.width / 2;

    // Tooltip ko viewport ke andar rakhne ke liye minimum aur maximum boundaries.
    const minLeft = VIEWPORT_PADDING;
    const maxLeft = window.innerWidth - tooltipRect.width - VIEWPORT_PADDING;

    // Preferred position ko allowed viewport boundaries ke andar clamp karta hai.
    const finalLeft = Math.max(minLeft, Math.min(preferredLeft, maxLeft));

    // Target center se tooltip ke left edge tak arrow ki position calculate karta hai.
    const calculatedArrowLeft = targetCenter - finalLeft;

    // Arrow ko tooltip ke edges se safe distance par rakhta hai.
    const minArrowLeft = ARROW_PADDING;
    const maxArrowLeft = tooltipRect.width - ARROW_PADDING;

    // Arrow ki position ko tooltip ke andar clamp karta hai.
    const finalArrowLeft = Math.max(
      minArrowLeft,
      Math.min(calculatedArrowLeft, maxArrowLeft),
    );

    // Final vertical placement aur coordinates update karta hai.
    setPosition(shouldShowAbove ? "above" : "below");

    setTooltipPosition({
      top,
      left: finalLeft,
      arrowLeft: finalArrowLeft,
    });
  }, []);

  // Scroll aur resize par position update karta hai.
  const handleViewportChange = useCallback(() => {
    // Agar frame already scheduled hai toh duplicate frame schedule mat karo.
    if (animationFrameRef.current) return;

    // Browser ke next animation frame mein position recalculate karta hai.
    animationFrameRef.current = requestAnimationFrame(() => {
      updateTooltipPosition();

      // Frame complete hone ke baad reference reset karta hai.
      animationFrameRef.current = null;
    });
  }, [updateTooltipPosition]);

  // Tooltip DOM mein mount hone ke baad aur browser paint se pehle position calculate karta hai.
  useLayoutEffect(() => {
    if (!isVisible) return;

    updateTooltipPosition();
  }, [isVisible, updateTooltipPosition]);

  // Component unmount hone par pending timer clean karta hai.
  useEffect(() => {
    return () => {
      clearTimeout(showTimeoutRef.current);
    };
  }, []);

  // Tooltip visible hone par scroll aur resize listeners attach karta hai.
  useEffect(() => {
    if (!isVisible) return;

    // Capture phase use karke nested scroll containers ke scroll bhi detect karta hai.
    window.addEventListener("scroll", handleViewportChange, true);

    // Browser resize hone par tooltip ki position recalculate karta hai.
    window.addEventListener("resize", handleViewportChange);

    // Tooltip hide hone ya component unmount hone par listeners aur pending frame clean karta hai.
    return () => {
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [isVisible, handleViewportChange]);

  return (
    <div onMouseEnter={showTooltip} onMouseLeave={handleMouseLeave}>
      {targetElement}

      {isVisible && (
        <span
          ref={tooltipRef}
          id={tooltipId}
          role="tooltip"
          className={`tooltip tooltip-${position}`}
          style={{
            top: tooltipPosition.top,
            left: tooltipPosition.left,
            "--arrow-left": `${tooltipPosition.arrowLeft}px`,
          }}
        >
          {content}
        </span>
      )}
    </div>
  );
};

export default Tooltip;
