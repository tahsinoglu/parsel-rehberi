/** El çizimi turuncu alt çizgi ile serif vurgu (Lezzet Günleri / Matvuu imzası). */
export function Accent({ children, draw = true }: { children: React.ReactNode; draw?: boolean }) {
  return (
    <span className="serif-accent underline-draw">
      {children}
      {draw && (
        <svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2 8 Q 75 2 150 7 T 298 5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
