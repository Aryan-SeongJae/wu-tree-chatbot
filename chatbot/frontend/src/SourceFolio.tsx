import { ArrowRight, MapPin } from "lucide-react";
import { translate } from "./i18n";
import type { Language, Source } from "./types";

export default function SourceFolio({
  source,
  lang,
  onRelated,
}: {
  source: Source;
  lang: Language;
  onRelated: () => void;
}) {
  const t = (text: string) => translate(lang, text);
  return (
    <article className="source-detail">
      <div className="folio-spine" lang="zh-CN" aria-hidden="true">
        <span>树碑立传</span>
        <i />
      </div>
      <div className="source-kicker">{source.type_label}</div>
      <h2>{source.title}</h2>
      <p className="source-location">
        <MapPin size={13} />
        {source.location}
      </p>
      <p className="original-text" lang={source.text_zh ? "en" : "zh-CN"}>
        {source.text}
      </p>
      {source.text_zh && (
        <details className="original-translation">
          <summary>{t("查看中文原文")}</summary>
          <p className="original-text" lang="zh-CN">
            {source.text_zh}
          </p>
        </details>
      )}
      <div className="page-label">{source.citation}</div>
      <div className="source-footer">
        {source.text_zh
          ? t(
              source.translation_status === "human_approved"
                ? "译文已由人工签审"
                : source.translation_status === "ai_reviewed"
                  ? "AI 已逐段审校 · 未经人工签审"
                  : "机器翻译 · 尚未审校",
            )
          : t("原文照录 · 页码为书内印刷页码")}
      </div>
      <button className="text-button" onClick={onRelated}>
        {t("查看相关古树")} <ArrowRight size={14} />
      </button>
    </article>
  );
}
