const FOOD_TYPES = {
  veg: {
    border: "border-available",
    fill: "bg-available",
    label: "Vegetarian",
  },
  "non-veg": {
    border: "border-unavailable",
    fill: "bg-unavailable",
    label: "Non-vegetarian",
  },
  egg: {
    border: "border-accent",
    fill: "bg-accent",
    label: "Contains egg",
  },
};

const FoodIndicator = ({ type, className = "" }) => {
  const food = FOOD_TYPES[type];

  if (!food) return null;

  return (
    <span
      title={food.label}
      aria-label={food.label}
      className={`inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border ${food.border} ${className}`}
    >
      <span className={`size-1.5 rounded-full ${food.fill}`} />
    </span>
  );
};

export default FoodIndicator;
