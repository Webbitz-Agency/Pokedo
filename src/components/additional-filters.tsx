import type { AdditionalFilterTagOption } from "../types";
import { translateText } from "../i18n";
import type { UiLanguage } from "../i18n";

export function renderAdditionalFiltersInAllergenGrid(
  tags: AdditionalFilterTagOption[],
  selectedTagIds: string[],
  onToggle: (tagId: string) => void,
  keyPrefix: string
) {
  return tags.map((tag) => {
    const selected = selectedTagIds.includes(tag.id);
    return (
      <button
        key={`${keyPrefix}-tag-${tag.id}`}
        type="button"
        className={`public-allergen-option public-allergen-option--tag ${selected ? "selected" : ""}`.trim()}
        onClick={() => onToggle(tag.id)}
        aria-pressed={selected}
      >
        <span className="public-allergen-tag-mark" style={{ backgroundColor: tag.color }} aria-hidden="true">
          {tag.name.trim().slice(0, 3)}
        </span>
        <small>{tag.name}</small>
      </button>
    );
  });
}

export function renderAdditionalFiltersSection(
  tags: AdditionalFilterTagOption[],
  selectedTagIds: string[],
  onToggle: (tagId: string) => void,
  keyPrefix: string,
  language: UiLanguage,
  entityLabelKey: "dishesEntity" | "ingredientsEntity"
) {
  if (tags.length === 0) return null;
  return (
    <section className="allergen-modal-additional-filters" aria-label={translateText(language, "additionalFiltersAria")}>
      <p className="section-kicker">{translateText(language, "additionalFiltersKicker")}</p>
      <p className="allergen-modal-additional-lead">
        {translateText(language, "additionalFiltersLead", {
          entity: translateText(language, entityLabelKey)
        })}
      </p>
      <div className="public-allergen-grid public-allergen-grid--tags">
        {renderAdditionalFiltersInAllergenGrid(tags, selectedTagIds, onToggle, keyPrefix)}
      </div>
    </section>
  );
}
