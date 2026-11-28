/* Modal built on the native <dialog>: focus is trapped, Escape closes, the page behind is inert.
   Bottom sheet on phones, centred card from 640px. `size="lg"` is a wider card (payment pages);
   `bare` drops the title bar and padding for content that brings its own (it keeps the close button). */
import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";

import { cn } from "@/utils/cn";

export default function Modal({ open, onClose, title, description, size = "md", bare = false, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close"
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full transition-colors",
        bare ? "absolute top-3 right-3 z-20 bg-gd-navy-950/55 text-white backdrop-blur-md hover:bg-gd-navy-950/80" : "-mt-1 -mr-2 text-muted hover:bg-surface-muted hover:text-foreground",
      )}
    >
      <X aria-hidden="true" size={22} strokeWidth={1.75} />
    </button>
  );

  return (
    <dialog
      ref={ref}
      className={cn("gd-dialog", size === "lg" && "gd-dialog--lg", bare && "gd-dialog--bare")}
      aria-labelledby={bare ? undefined : titleId}
      aria-label={bare ? title : undefined}
      aria-describedby={description && !bare ? descId : undefined}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {bare ? (
        <div className="relative flex h-full min-h-0 flex-col">
          {close}
          {open && children}
        </div>
      ) : (
        <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-h3">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-2 text-muted">
                  {description}
                </p>
              )}
            </div>
            {close}
          </div>
          <div className="mt-6">{open && children}</div>
        </div>
      )}
    </dialog>
  );
}
