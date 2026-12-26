const SummaryCard = ({ icon, label, value = 0, tone = "accent" }) => {
  const tones = {
    accent: "bg-[#3B302A] text-[#EF8A50]",
    success: "bg-[#26382F] text-[#63C995]",
    warning: "bg-[#3D3427] text-[#EAB56A]",
    muted: "bg-[#37333A] text-[#B5AAB9]",
  };

  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#3B3430] bg-[#292929] px-3 py-3 transition-colors hover:border-[#EF7138]/50 sm:gap-3 sm:px-3.5">
      <div
        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${tones[tone] || tones.accent}`}
      >
        <i className={`ph ${icon} text-xl`} />
      </div>

      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium leading-tight text-[#B7ADA5] sm:text-xs">
          {label}
        </p>

        <p className="mt-1 truncate text-xl leading-none font-bold tracking-tight text-[#F4F1EC] tabular-nums sm:text-2xl">
          {value}
        </p>
      </div>
    </div>
  );
};

export default SummaryCard;
