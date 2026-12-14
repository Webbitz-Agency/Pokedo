import { useShell } from "../shell/ShellContext";
import { resolveMediaSrc, formatCurrency } from "../api";
import { getItemAdditionalFilterTags, getItemChoiceAdditionalFilterTags, extractAllergenCodesFromName } from "../lib/helpers";
import { translateText, getAllergenDisplayTitle } from "../i18n";
import { ModalPortal } from "../components/ModalPortal";
import { renderAdditionalFiltersSection } from "../components/additional-filters";
import { ALLERGEN_OPTIONS } from "../components/allergen-icons";

export function MenuPage() {
  const shell = useShell();
  const { goToPokePage, loading, route, t, uiLanguage } = shell.nav;
  const { appSettings } = shell.settings;
  const { additionalFilterTagOptions, filteredMenuCategories, getMenuItemQuantity, menu, menuAllergenAccordionOpen, publicActiveFilterTags, publicExcludedAllergens, publicFilterCount, setInfoModalItem, setMenuAllergenAccordionOpen, setPublicActiveFilterTags, setPublicExcludedAllergens, translateDescription } = shell.publicStore;
  const { addDishToOrder, updateDishQty } = shell.cart;
  const { getBuilderGroupLimit, pokeBuilderItemsPublic, pokeBuilderSizeTierClass } = shell.pokeBuilder;

  return (
    <section className={`menu-page${route === "/totem" ? " menu-page--totem" : ""}`}>
      <div className="menu-fish-bg" aria-hidden="true">
        {Array.from({ length: 200 }).map((_, lane) => (
          <div
            key={`menu-fish-lane-${lane}`}
            className={`menu-fish-lane ${lane % 2 === 0 ? "menu-fish-lane--right" : "menu-fish-lane--left"}`.trim()}
          >
            <div className="menu-fish-track">
              {Array.from({ length: 14 }).map((__, fishIdx) => (
                <img
                  key={`menu-fish-${lane}-${fishIdx}`}
                  src={`${import.meta.env.BASE_URL}immagini/decorazioni/pesce.svg`}
                  alt=""
                  className="menu-fish-img"
                  aria-hidden="true"
                />
              ))}
        </div>
      </div>
        ))}
      </div>
      <section id="compose-poke-section" className="menu-compose-strip section-padding">
        <div className="menu-size-pattern" aria-hidden="true">
          <img
            className="menu-size-pattern__img menu-size-pattern__img--left"
            src={`${import.meta.env.BASE_URL}immagini/decorazioni/hero.svg`}
            alt=""
          />
          <img
            className="menu-size-pattern__img menu-size-pattern__img--right"
            src={`${import.meta.env.BASE_URL}immagini/decorazioni/hero.svg`}
            alt=""
          />
        </div>
        <div className="container">
          <div className="section-title centered">
            <p className="section-kicker">{t("createPoke")}</p>
            <h3>{t("phase_size")}</h3>
          </div>
          <div className="builder-size-cards">
            {pokeBuilderItemsPublic.map((item) => {
              const sizeImgSrc = resolveMediaSrc(item.image_url);
              const sizeCardLabel = `${item.name}. ${formatCurrency(item.price)}. ${t("size_pick_cta")}.`;
              const tierClass = pokeBuilderSizeTierClass.get(item.id) ?? "";
              return (
                <div
                  key={item.id}
                  className={`size-card-wrap size-card-wrap--interactive ${tierClass}`.trim()}
                  role="button"
                  tabIndex={0}
                  aria-label={sizeCardLabel}
                  onClick={() => goToPokePage(item.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      goToPokePage(item.id);
                    }
                  }}
                >
                  <div className="size-card-move">
                    <article className="size-card">
                      <div className="size-card-surface">
                        <div className="size-card-photo-wrap">
                          {sizeImgSrc ? (
                            <img src={sizeImgSrc} alt="" className="size-card-photo-img" loading="lazy" decoding="async" />
                          ) : (
                            <div className="size-card-photo-placeholder" aria-hidden />
                          )}
                        </div>
                        <div className="size-card-content">
                          <div className="size-card-head">
                            <h4 className="size-card-title">{item.name}</h4>
                          </div>
                          <p className="size-card-ingredients-text">
                            {getBuilderGroupLimit(item, "base")} {t("phase_base")} - {item.included_proteins} {t("phase_proteins")} -{" "}
                            {getBuilderGroupLimit(item, "green")} {t("phase_green")} - {getBuilderGroupLimit(item, "sals")}{" "}
                            {t("phase_sauces")} - {getBuilderGroupLimit(item, "crunch")} {t("phase_crunchy")}
                          </p>
                          <p className="size-card-price">{formatCurrency(item.price)}</p>
                          <span className="menu-cta size-pick-btn" aria-hidden="true">
                            {t("size_pick_cta")}
                          </span>
                        </div>
                      </div>
                    </article>
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </section>

      <div className="container section-padding menu-categories-block">
        {filteredMenuCategories.map((category) => (
          <section key={category.id} id={`menu-category-${category.id}`} className="menu-category-section">
            <header className="section-title centered menu-category-title">
              <p className="section-kicker">{t("menu")}</p>
              <h3>{category.name}</h3>
              {category.description && <p>{translateDescription(category.description)}</p>}
            </header>
            <div className="menu-dishes-grid">
              {category.items.map((item) => {
                    const parsed = extractAllergenCodesFromName(item.name);
                    const baseDescription = translateDescription(item.description) || t("descriptionAvailableInStore");
                    const finalDescription = parsed.allergens
                      ? `${baseDescription} Allergeni: ${parsed.allergens}.`
                      : baseDescription;
                /* Se il titolo è lungo (probabile 2 righe da desktop), limitiamo la descrizione a 1 riga */
                const isLongTitle = parsed.cleanName.trim().length > 28;
                const itemAdditionalFilterTags = getItemAdditionalFilterTags(
                  item.tag_ids,
                  appSettings.site.tag_rules ?? []
                );
                const itemChoiceAdditionalFilterTags = getItemChoiceAdditionalFilterTags(
                  item,
                  appSettings.site.tag_rules ?? []
                );
                    return (
                  <article
                    key={item.id}
                    className={`menu-dish-item ${isLongTitle ? "menu-dish-item--title-long" : ""}`.trim()}
                  >
                  <button
                    className="menu-dish-thumb menu-open-trigger"
                    onClick={() => setInfoModalItem(item)}
                    aria-label={`Apri info ${item.name}`}
                  >
                    {item.image_url ? (
                        <img src={resolveMediaSrc(item.image_url)} alt={item.name} className="menu-dish-thumb-img" loading="lazy" decoding="async" />
                    ) : (
                      <span className="menu-dish-thumb-fallback">IMG</span>
                    )}
                  </button>
                  <div className="menu-dish-content">
                    {(itemAdditionalFilterTags.length > 0 || itemChoiceAdditionalFilterTags.length > 0) && (() => {
                      // Unifica tag diretti e da variante, deduplicando per id
                      const allItemTags = [...itemAdditionalFilterTags, ...itemChoiceAdditionalFilterTags];
                      const seenTagIds = new Set<string>();
                      const uniqueItemTags = allItemTags.filter(tag => {
                        if (seenTagIds.has(tag.id)) return false;
                        seenTagIds.add(tag.id);
                        return true;
                      });
                      // Se vegano è presente, non mostrare vegetariano (vegano implica vegetariano)
                      const hasVegano = uniqueItemTags.some(t => t.name.toLowerCase().includes("vegan"));
                      const displayTags = hasVegano
                        ? uniqueItemTags.filter(t => !t.name.toLowerCase().includes("vegetar"))
                        : uniqueItemTags;
                      if (displayTags.length === 0) return null;
                      return (
                        <div className="menu-dish-filter-labels" aria-hidden="true">
                          {displayTags.map((tag) => (
                            <span
                              key={`menu-dish-filter-label-also-${item.id}-${tag.id}`}
                              className="menu-dish-filter-label menu-dish-filter-label--also"
                              style={{ backgroundColor: tag.color }}
                            >
                              {translateText(uiLanguage, "alsoFilterTag", { tag: tag.name.trim() })}
                            </span>
                          ))}
                        </div>
                      );
                    })()}
                    <div className="menu-dish-title-row">
                      <h5 className="menu-open-trigger" onClick={() => setInfoModalItem(item)}>
                        {parsed.cleanName}
                      </h5>
                    </div>
                    <p className="menu-open-trigger" onClick={() => setInfoModalItem(item)}>
                      {finalDescription}
                    </p>
                  </div>
                  <div className="menu-dish-actions">
                    <strong className="menu-dish-price">{formatCurrency(item.price)}</strong>
                    {getMenuItemQuantity(item.id) === 0 ? (
                      <button className="dish-add-btn" onClick={() => addDishToOrder(item)}>
                        {t("add")}
                      </button>
                    ) : (
                      <div className="dish-qty-controls">
                        <button className="qty-text-action" onClick={() => updateDishQty(item, -1)} aria-label={t("decreaseQty")}>
                          -
                        </button>
                        <span>{getMenuItemQuantity(item.id)}</span>
                        <button className="qty-text-action" onClick={() => updateDishQty(item, 1)} aria-label={t("increaseQty")}>
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </article>
                );
              })}
            </div>
          </section>
        ))}
        {filteredMenuCategories.length === 0 && <p className="state">{t("noDishesWithSelectedFilters")}</p>}
      </div>

      {/* ── Allergen side tab (desktop, left) ── */}
      <button
        type="button"
        className="allergen-side-tab allergen-side-tab--menu"
        onClick={() => setMenuAllergenAccordionOpen(true)}
        aria-label={t("filterAllergens")}
      >
        <span className="allergen-side-tab-label">{t("filterMenu")}</span>
        {publicFilterCount > 0 && (
          <span className="allergen-side-tab-badge">{publicFilterCount}</span>
        )}
      </button>

      {/* ── Allergen filter modal (menu) ── */}
      {menuAllergenAccordionOpen && (
        <ModalPortal>
        <div
          className="allergen-modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setMenuAllergenAccordionOpen(false); }}
        >
          <div className="allergen-modal" role="dialog" aria-modal="true" aria-label={t("filterAllergens")}>
            <div className="allergen-modal-header">
              <div>
                <p className="section-kicker">{t("allergensTitle")}</p>
                <h3>{t("filterDishesByAllergens")}</h3>
                <p className="allergen-modal-sub">
                  {t("selectAllergensToExcludeFromMenu")}
                </p>
                <p className="allergen-modal-disclaimer">{t("allergenFilterDisclaimer")}</p>
      </div>
              <button
                type="button"
                className="allergen-modal-close"
                onClick={() => setMenuAllergenAccordionOpen(false)}
                aria-label={t("close")}
              >
                <wa-icon name="xmark" variant="solid" aria-hidden="true" />
              </button>
            </div>
            <div className="public-allergen-grid">
              {ALLERGEN_OPTIONS.map((allergen) => {
                const selected = publicExcludedAllergens.includes(allergen.id);
                return (
                  <button
                    key={`public-menu-allergen-${allergen.id}`}
                    type="button"
                    className={`public-allergen-option ${selected ? "selected" : ""}`.trim()}
                    onClick={() =>
                      setPublicExcludedAllergens((old) =>
                        old.includes(allergen.id)
                          ? old.filter((code) => code !== allergen.id)
                          : [...old, allergen.id].sort((a, b) => a - b)
                      )
                    }
                  >
                    {allergen.icon_url ? (
                      <img src={allergen.icon_url} alt={getAllergenDisplayTitle(allergen.id, uiLanguage)} />
                    ) : (
                      <span className="allergen-fallback">{allergen.id}</span>
                    )}
                    <small>{allergen.id}. {getAllergenDisplayTitle(allergen.id, uiLanguage)}</small>
                  </button>
                );
              })}
            </div>
            {renderAdditionalFiltersSection(
              additionalFilterTagOptions,
              publicActiveFilterTags,
              (tagId) =>
                setPublicActiveFilterTags((old) =>
                  old.includes(tagId) ? old.filter((entry) => entry !== tagId) : [...old, tagId]
                ),
              "public-menu",
              uiLanguage,
              "dishesEntity"
            )}
            <div className="allergen-modal-footer">
              {publicFilterCount > 0 && (
                <button
                  className="plain-link"
                  onClick={() => {
                    setPublicExcludedAllergens([]);
                    setPublicActiveFilterTags([]);
                  }}
                >
                  {t("showAllDishes")}
                </button>
              )}
              <button
                className="menu-cta menu-cta-blue"
                onClick={() => setMenuAllergenAccordionOpen(false)}
              >
                {t("applyFilter")}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* ── Mobile FAB (bottom-right): filtra allergeni ── */}
      <button
        type="button"
        className="poke-mobile-fab poke-mobile-fab--filter poke-mobile-fab--menu"
        onClick={() => setMenuAllergenAccordionOpen(true)}
        aria-label={t("filterMenu")}
      >
        <wa-icon name="filter" variant="solid" aria-hidden="true"></wa-icon>
        {publicFilterCount > 0 && (
          <span className="poke-mobile-fab-badge">{publicFilterCount}</span>
        )}
      </button>
    </section>
  );
}
