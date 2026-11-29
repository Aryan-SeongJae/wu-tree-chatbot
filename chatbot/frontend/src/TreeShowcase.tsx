import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipForward,
  Trees,
} from "lucide-react";
import { imageUrl } from "./api";
import { translate } from "./i18n";
import { useMediaQuery } from "./useMediaQuery";
import type { CatalogCard, Language } from "./types";

export const firstTree = 18;
const dwellMs = 6000;
const fadeMs = 800;

function photographedTrees(catalog: CatalogCard[]) {
  const featured = [firstTree, 21];
  const ordered = [
    ...featured.flatMap((no) => catalog.filter((c) => c.entry_no === no)),
    ...catalog.filter((c) => !featured.includes(c.entry_no)),
  ];
  return ordered.flatMap((card) =>
    card.items.flatMap((item) => {
      const photos = card.images.filter(
        (picture) => picture.kind === "photo" && picture.url,
      );
      const photo =
        photos.find((picture) => picture.item_no === item.item_no) ??
        (card.items.length === 1 ? photos[0] : undefined);
      return photo ? [{ card, item, photo }] : [];
    }),
  );
}

type Props = {
  catalog: CatalogCard[];
  lang: Language;
  expanded: boolean;
  obscured: boolean;
  onToggle: () => void;
  onRead: (card: CatalogCard, itemNo: number) => void;
};

export default function TreeShowcase({
  catalog,
  lang,
  expanded,
  obscured,
  onToggle,
  onRead,
}: Props) {
  const t = (text: string) => translate(lang, text);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [paused, setPaused] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [failed, setFailed] = useState<string[]>([]);
  const [activeId, setActiveId] = useState("");
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set());
  const [fadingTo, setFadingTo] = useState("");
  const slides = useMemo(
    () =>
      photographedTrees(catalog).filter(
        (s) => !failed.includes(s.photo.image_id),
      ),
    [catalog, failed],
  );
  const index = Math.max(
    0,
    slides.findIndex((s) => s.photo.image_id === activeId),
  );
  const current = slides[index];
  const next =
    slides.length > 1 ? slides[(index + 1) % slides.length] : undefined;
  const nextId = next?.photo.image_id;
  const ready = !!nextId && loaded.has(nextId);
  const fading = !!nextId && fadingTo === nextId;
  const stopped = paused ?? reduced;
  const playing =
    ready &&
    expanded &&
    !stopped &&
    !hidden &&
    !obscured &&
    !hovered &&
    !focused &&
    !fading;

  useEffect(() => {
    const change = () => setHidden(document.hidden);
    const retry = () => setFailed([]);
    document.addEventListener("visibilitychange", change);
    window.addEventListener("online", retry);
    return () => {
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("online", retry);
    };
  }, []);
  useEffect(() => {
    if (!playing || !nextId) return;
    const id = window.setTimeout(() => setFadingTo(nextId), dwellMs);
    return () => window.clearTimeout(id);
  }, [playing, nextId]);
  useEffect(() => {
    if (!fading || !nextId) return;
    const id = window.setTimeout(
      () => {
        setActiveId(nextId);
        setFadingTo("");
      },
      reduced ? 0 : fadeMs,
    );
    return () => window.clearTimeout(id);
  }, [fading, nextId, reduced]);

  const toggleLabel = t(expanded ? "收起古树照片" : "展开古树照片");
  return (
    <aside
      className={`tree-showcase${expanded ? "" : " is-folded"}`}
      aria-label={t("古树影集")}
      inert={obscured}
      style={
        {
          "--photo-dwell": `${dwellMs}ms`,
          "--photo-fade": `${fadeMs}ms`,
        } as CSSProperties
      }
    >
      <div className="showcase-heading">
        {expanded && <span>{t("古树影集")}</span>}
        <button
          type="button"
          className="icon-button"
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={expanded}
          onClick={onToggle}
        >
          {expanded ? (
            <ChevronLeft size={17} />
          ) : (
            <>
              <Trees size={17} />
              <ChevronRight size={12} />
            </>
          )}
        </button>
      </div>
      {expanded && current && (
        <div
          className="showcase-body"
          onPointerEnter={(e) => setHovered(e.pointerType === "mouse")}
          onPointerLeave={() => setHovered(false)}
          onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
          }}
        >
          <button
            type="button"
            className="showcase-story"
            onClick={() => onRead(current.card, current.item.item_no)}
          >
            <span
              className={`showcase-frame${fading ? " is-changing" : ""}`}
              aria-hidden="true"
            >
              {[current, ...(next ? [next] : [])].map((slide) => (
                <img
                  key={slide.photo.image_id}
                  className={slide === current ? "current-photo" : "next-photo"}
                  src={imageUrl(slide.photo.url)}
                  alt=""
                  onLoad={() =>
                    setLoaded((ids) =>
                      ids.has(slide.photo.image_id)
                        ? ids
                        : new Set(ids).add(slide.photo.image_id),
                    )
                  }
                  onError={() => {
                    if (!navigator.onLine) return;
                    setFailed((ids) =>
                      ids.includes(slide.photo.image_id)
                        ? ids
                        : [...ids, slide.photo.image_id],
                    );
                  }}
                />
              ))}
            </span>
            <span className="showcase-caption">
              <span>{current.item.location}</span>
              <strong>
                {current.item.species.join(lang === "en" ? ", " : "、")}
              </strong>
              <span className="showcase-read">
                {t("读树的故事")} <ArrowUpRight size={15} />
              </span>
            </span>
          </button>
          {next && (
            <div className="showcase-controls">
              <button
                type="button"
                className="icon-button"
                aria-label={t(stopped ? "继续自动换树" : "暂停自动换树")}
                title={t(stopped ? "继续自动换树" : "暂停自动换树")}
                onClick={() => setPaused(!stopped)}
              >
                {stopped ? <Play size={15} /> : <Pause size={15} />}
              </button>
              <span className="showcase-track" aria-hidden="true">
                {playing && <i key={nextId} />}
              </span>
              <button
                type="button"
                className="icon-button"
                disabled={!ready || fading}
                aria-label={t("下一棵树")}
                title={t("下一棵树")}
                onClick={() => {
                  if (nextId) setFadingTo(nextId);
                }}
              >
                <SkipForward size={15} />
              </button>
            </div>
          )}
          {current.photo.credit && (
            <p className="showcase-credit">{current.photo.credit}</p>
          )}
        </div>
      )}
    </aside>
  );
}
