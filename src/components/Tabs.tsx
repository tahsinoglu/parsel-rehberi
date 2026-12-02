"use client";
import { useState } from "react";

/** Basit sekmeler; içerik değişiminde yumuşak geçiş. */
export function Tabs({ tabs }: { tabs: { key: string; label: React.ReactNode; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.key);
  const cur = tabs.find((t) => t.key === active) ?? tabs[0];
  return (
    <div>
      <div className="seg no-scrollbar max-w-full overflow-x-auto" role="tablist">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={t.key === active} onClick={() => setActive(t.key)}>
            {t.label}
          </button>
        ))}
      </div>
      <div key={cur.key} role="tabpanel" className="mt-6 anim-up">
        {cur.content}
      </div>
    </div>
  );
}
