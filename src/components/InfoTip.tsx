/** "Nereden geldi?" bilgi ipucu: kaynak, tarih, ilan sayısı. */
export function InfoTip({ children, label = "Bu rakam nereden geldi?" }: { children: React.ReactNode; label?: string }) {
  return (
    <span className="tip">
      <button type="button" aria-label={label}>i</button>
      <span className="tip-body" role="tooltip">{children}</span>
    </span>
  );
}
