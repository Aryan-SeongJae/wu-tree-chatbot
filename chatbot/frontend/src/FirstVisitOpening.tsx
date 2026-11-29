import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import artwork from "./assets/ink-juniper.webp";
import { preferredLanguage, translate } from "./i18n";

const seenKey = "tree-chat-opening-seen";

function firstVisit() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  try {
    return !localStorage.getItem(seenKey);
  } catch {
    return false;
  }
}

export default function FirstVisitOpening() {
  const [show, setShow] = useState(firstVisit);
  const [painted, setPainted] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!show || !node) return;
    node.showModal();
    try {
      localStorage.setItem(seenKey, "1");
    } catch {
      // This visit can still finish if persistent storage is unavailable.
    }
    return () => node.close();
  }, [show]);

  useEffect(() => {
    if (!show) return;
    // Always give way to the site, even if the image stalls or animations are disabled.
    const timeout = window.setTimeout(
      () => setShow(false),
      painted ? 2700 : 1600,
    );
    return () => window.clearTimeout(timeout);
  }, [show, painted]);

  if (!show) return null;
  const lang = preferredLanguage();
  return (
    <dialog
      ref={dialog}
      className={`opening${painted ? " is-painted" : ""}`}
      aria-labelledby="opening-title"
      onCancel={() => setShow(false)}
      onAnimationEnd={(event) => {
        if (
          event.target === event.currentTarget &&
          event.animationName === "opening-leave"
        )
          setShow(false);
      }}
    >
      <img
        className="opening-art"
        src={artwork}
        alt=""
        fetchPriority="high"
        onLoad={() => setPainted(true)}
        onError={() => setShow(false)}
      />
      <div className="opening-signature">
        <span id="opening-title">{translate(lang, "树语")}</span>
        <span className="opening-seal" aria-hidden="true">
          吴中
        </span>
      </div>
      <button
        type="button"
        className="opening-skip"
        onClick={() => setShow(false)}
      >
        {translate(lang, "跳过开场")} <ArrowRight size={15} />
      </button>
    </dialog>
  );
}
