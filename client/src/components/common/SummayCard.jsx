const SummaryCard = ({ icon, label, value = 0 }) => (
  <div className="rounded-2xl border border-rose-border bg-surface p-4">
    <div className="flex size-9 items-center justify-center rounded-xl bg-rose-light text-primary">
      <i className={`ph ${icon} text-xl`} />
    </div>

    <p className="mt-3 text-xl font-bold">{value}</p>

    <p className="mt-1 text-xs text-text-muted">{label}</p>
  </div>
);
export default SummaryCard;
