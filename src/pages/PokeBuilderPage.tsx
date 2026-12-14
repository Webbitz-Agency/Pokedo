import { Fragment } from "react";
import type { CSSProperties } from "react";
import { useShell } from "../shell/ShellContext";
import { resolveMediaSrc, formatCurrency } from "../api";
import { buildOptionDisplayGroups, pokeOptionGridWidthCh } from "../lib/helpers";
import { getAllergenDisplayTitle } from "../i18n";
import { OptionSurchargeCrownIcon } from "../components/OptionSurchargeCrownIcon";
import { ModalPortal } from "../components/ModalPortal";
import { renderAdditionalFiltersSection } from "../components/additional-filters";
import { ALLERGEN_OPTIONS } from "../components/allergen-icons";
import type { Order } from "../types";

export function PokeBuilderPage() {
  const shell = useShell();
  const { goToMenuPage, loading, route, t, uiLanguage } = shell.nav;
  const { appSettings } = shell.settings;
  const { additionalFilterTagOptions, menu, publicActiveFilterTags, publicExcludedAllergens, publicFilterCount, setPublicActiveFilterTags, setPublicExcludedAllergens, translateDescription } = shell.publicStore;
  const { addCustomPokeToOrder, getOrderEditPhaseLabel, startAnotherPoke } = shell.cart;
  const { activePhaseIndex, canProceedGroup, confirmPokeExtraPrompt, decrementOption, filteredPokeCurrentOptions, getBuilderGroupLimit, getGroupSelectionCount, getOptionQuantity, goNextPokeStep, incrementOption, isUnlimitedPokeGroup, maxSequentialAccessibleStep, orderTotal, phaseGroupCounts, phaseKeyFromGroupName, phaseToStep, pickBuilder, pokeActionMessage, pokeActionTimerRef, pokeAddedMessage, pokeAllergenAccordionOpen, pokeBuilderItemsPublic, pokeBuilderNote, pokeBuilderSizeTierClass, pokeCurrentGroup, pokeExtraPrompt, pokeFlowStep, pokeLimitMessage, pokeLimitTimerRef, pokeMaxVisitedStep, pokePhases, pokeProgressRef, pokeStepsTotal, pokeSummaryModalOpen, pokeSummaryRowStrongContent, pokeSummaryRows, scrollPokeProgressIntoView, selectedBuilder, selectedBuilderId, setPokeActionMessage, setPokeAllergenAccordionOpen, setPokeBuilderNote, setPokeExtraPrompt, setPokeFlowStep, setPokeLimitMessage, setPokeSummaryModalOpen, showPokeActionMessage } = shell.pokeBuilder;
  const { goToCheckout } = shell.checkout;
  const { isTableOrderMode } = shell.table;
  const { isTotemLoggedIn, setTotemKbCaps, setTotemKbField, totemKbField } = shell.totem;

  return (
    <section className={`poke-builder-page${route === "/totem/crea-la-tua-poke" ? " poke-builder-page--totem" : ""}`}>
      <div className="poke-builder-fish-bg" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lane) => (
          <div
            key={lane}
            className={`poke-builder-fish-lane poke-builder-fish-lane--${lane % 2 === 0 ? "right" : "left"}`}
          >
            <div className="poke-builder-fish-track">
              {Array.from({ length: 14 }).map((_, j) => (
                <img
                  key={j}
                  src={`${import.meta.env.BASE_URL}immagini/decorazioni/pesce.svg`}
                  alt=""
                  className="poke-builder-fish-img"
                />
              ))}
        </div>
      </div>
        ))}
      </div>
      <section className="poke-phase-strip">
        <div className="container">
          <div className="poke-step-progress-row">
          <div className="poke-step-progress" ref={pokeProgressRef}>
            {pokePhases.map((phase, idx) => {
              const isActive = idx === activePhaseIndex;
              const isCompleted = idx < activePhaseIndex;
              const targetStep = phaseToStep[phase.key];
              const isDisabled = phase.key !== "dimensione" && !selectedBuilderId;
              const intermediateCount = Math.max(0, (phaseGroupCounts[phase.key] ?? 0) - 1);
              return (
                <div key={phase.key} className="poke-step-node">
                  <button
                    className={`poke-step-dot ${isActive ? "active" : ""} ${isCompleted ? "completed" : ""}`.trim()}
                    disabled={isDisabled}
                    onClick={() => {
                      if (isDisabled) return;
                      if (targetStep === undefined) {
                        showPokeActionMessage(`La fase ${phase.label} non e disponibile per questa poke`);
                        return;
                      }
                    const maxNavigableStep = Math.min(pokeMaxVisitedStep, maxSequentialAccessibleStep);
                    if (targetStep > maxNavigableStep) {
                      showPokeActionMessage("Puoi aprire solo le fasi gia raggiunte e compilate");
                      return;
                    }
                      setPokeFlowStep(targetStep);
                      scrollPokeProgressIntoView();
                    }}
                  >
                    <span className="dot-number">{idx + 1}</span>
                    <span className="dot-label">{phase.label}</span>
                  </button>
                  {idx < pokePhases.length - 1 && (
                    <div className={`poke-step-connector ${idx < activePhaseIndex ? "active" : ""}`.trim()}>
                      <span className="connector-line" />
                      {intermediateCount > 0 && (
                        <span className="connector-mini-dots">
                          {Array.from({ length: intermediateCount }).map((_, miniIdx) => (
                            <span key={`${phase.key}-mini-${miniIdx}`} className="mini-dot" />
                          ))}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          </div>
          <div className="poke-step-mobile-nav">
            <button
              className="poke-step-mobile-arrow"
              aria-label={t("prevPhase")}
              disabled={pokeFlowStep === 0}
              onClick={() => {
                setPokeFlowStep((step) => Math.max(0, step - 1));
                scrollPokeProgressIntoView();
              }}
            >
              <wa-icon name="chevron-left" variant="solid" aria-hidden="true"></wa-icon>
            </button>
            <div className="poke-step-mobile-current">
              <small>{t("currentPhase")}</small>
              <strong
                className="poke-step-mobile-fraction"
                aria-label={`${pokePhases[activePhaseIndex]?.label ?? t("phase_size")}: ${pokeFlowStep + 1}/${pokeStepsTotal}`}
              >
                {pokeFlowStep + 1}/{pokeStepsTotal}
              </strong>
            </div>
            <button
              className="poke-step-mobile-arrow"
              aria-label={t("nextPhase")}
              disabled={pokeFlowStep >= pokeStepsTotal - 1}
              onClick={goNextPokeStep}
            >
              <wa-icon name="chevron-right" variant="solid" aria-hidden="true"></wa-icon>
            </button>
          </div>
        </div>
      </section>

      {/* ── Allergen side tab ── */}
      <button
        type="button"
        className={`allergen-side-tab${isTotemLoggedIn ? " allergen-side-tab--totem" : ""}`}
        onClick={() => setPokeAllergenAccordionOpen(true)}
        aria-label={t("filterAllergens")}
      >
        <span className="allergen-side-tab-label">{t("filterPoke")}</span>
        {publicFilterCount > 0 && (
          <span className="allergen-side-tab-badge">{publicFilterCount}</span>
        )}
      </button>

      {/* ── Allergen filter modal ── */}
      {pokeAllergenAccordionOpen && (
        <ModalPortal>
        <div
          className="allergen-modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setPokeAllergenAccordionOpen(false); }}
        >
          <div className="allergen-modal" role="dialog" aria-modal="true" aria-label={t("filterAllergens")}>
            <div className="allergen-modal-header">
              <div>
            <p className="section-kicker">{t("allergensTitle")}</p>
            <h3>{t("filterIngredientsByAllergens")}</h3>
                <p className="allergen-modal-sub">
                  {t("selectAllergensToExcludeFromPoke")}
                </p>
                <p className="allergen-modal-disclaimer">{t("allergenFilterDisclaimer")}</p>
              </div>
            <button
              type="button"
                className="allergen-modal-close"
                onClick={() => setPokeAllergenAccordionOpen(false)}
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
                  key={`public-poke-allergen-${allergen.id}`}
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
            "public-poke",
            uiLanguage,
            "ingredientsEntity"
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
                Mostra tutti gli ingredienti
                </button>
              )}
              <button
                className="menu-cta menu-cta-blue"
                onClick={() => setPokeAllergenAccordionOpen(false)}
              >
                Applica filtro
              </button>
            </div>
          </div>
            </div>
        </ModalPortal>
          )}

      {/* ── Order summary side tab (right) — hidden in totem (button is in navbar) ── */}
      {!isTotemLoggedIn && (
        <button
          type="button"
          className="order-summary-side-tab"
          onClick={() => setPokeSummaryModalOpen(true)}
          aria-label={t("orderSummaryPokeTab")}
        >
          <span className="order-summary-side-tab-label">{t("orderSummaryPokeTab")}</span>
          {selectedBuilderId && <span className="order-summary-side-tab-badge">1</span>}
        </button>
      )}

      {/* ── Mobile FABs (bottom-right): filtri + resoconto poké ── */}
      <button
        type="button"
        className="poke-mobile-fab poke-mobile-fab--filter"
        onClick={() => setPokeAllergenAccordionOpen(true)}
        aria-label={t("filterAllergens")}
      >
        <wa-icon name="filter" variant="solid" aria-hidden="true"></wa-icon>
        {publicFilterCount > 0 && (
          <span className="poke-mobile-fab-badge">{publicFilterCount}</span>
        )}
      </button>
      <button
        type="button"
        className={`poke-mobile-fab poke-mobile-fab--summary ${selectedBuilderId ? "is-active" : ""}`.trim()}
        onClick={() => setPokeSummaryModalOpen(true)}
        aria-label={t("orderSummaryPokeTab")}
      >
        <wa-icon name="bowl-rice" variant="solid" aria-hidden="true"></wa-icon>
        {selectedBuilderId && <span className="poke-mobile-fab-badge">1</span>}
      </button>

      {pokeSummaryModalOpen && (
        <ModalPortal>
        <div
          className="allergen-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPokeSummaryModalOpen(false);
          }}
        >
          <div
            className="allergen-modal poke-summary-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t("pokeSummaryTitle")}
          >
            <div className="allergen-modal-header">
              <div>
                <h3>{t("pokeSummaryTitle")}</h3>
          </div>
              <button
                type="button"
                className="allergen-modal-close"
                onClick={() => setPokeSummaryModalOpen(false)}
                aria-label={t("close")}
              >
                <wa-icon name="xmark" variant="solid" aria-hidden="true" />
              </button>
        </div>
            <ul className="poke-summary-modal-ul">
              <li>
                <span className="poke-summary-phase-label">{t("phase_size")}</span>
                <strong className="poke-summary-strong poke-summary-strong--size">
                  {selectedBuilder?.name || t("nonePrefix")}
                  {selectedBuilder ? (
                    <span className="poke-summary-size-price">{formatCurrency(selectedBuilder.price)}</span>
                  ) : null}
                </strong>
              </li>
              {pokeSummaryRows.map((row) => (
                <li key={`poke-summary-modal-${row.label}`}>
                  <span className="poke-summary-phase-label">{row.label}</span>
                  <strong className="poke-summary-strong">{pokeSummaryRowStrongContent(row)}</strong>
                </li>
              ))}
            </ul>
            <p className="order-total poke-summary-modal-total">
              {t("total")}: {formatCurrency(orderTotal)}
            </p>
          </div>
        </div>
        </ModalPortal>
      )}

      <div
        className={`container section-padding poke-builder-layout${pokeAddedMessage ? " poke-builder-layout--poke-added-success" : ""}${!pokeAddedMessage && pokeFlowStep === 0 ? " poke-builder-layout--size-step" : ""}`.trim()}
      >
        {!pokeAddedMessage ? (
          <>
            <section className="poke-builder-main poke-builder-main--flush">
          {pokeFlowStep === 0 && (
            <>
              <h3>{t("phase_size")}</h3>
              <div className="builder-size-cards">
                {pokeBuilderItemsPublic.map((item) => {
                  const sizeImgSrc = resolveMediaSrc(item.image_url);
                  const isSel = selectedBuilderId === item.id;
                  const sizeCardLabel = `${item.name}. ${formatCurrency(item.price)}. ${t("size_pick_cta")}.`;
                  const tierClass = pokeBuilderSizeTierClass.get(item.id) ?? "";
                  return (
                    <div
                    key={item.id}
                      className={`size-card-wrap size-card-wrap--interactive ${tierClass}`.trim()}
                      role="button"
                      tabIndex={0}
                      aria-label={sizeCardLabel}
                      onClick={() => pickBuilder(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          pickBuilder(item.id);
                        }
                      }}
                    >
                      <div className="size-card-move">
                        <article className={`size-card ${isSel ? "selected" : ""}`}>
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
                                <h4 className="size-card-title">{translateDescription(item.name)}</h4>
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
            </>
          )}

          {selectedBuilder && pokeCurrentGroup && (
            <>
              {(() => {
                const isBeverageGroup = pokeCurrentGroup.name.toLowerCase().includes("bevand");
                const mergeExtraWithIncluded = true;
                const includedOptions = filteredPokeCurrentOptions.filter((option) => option.price <= 0);
                const extraOptions = filteredPokeCurrentOptions.filter((option) => option.price > 0);
                const combinedOptions = mergeExtraWithIncluded ? [...includedOptions, ...extraOptions] : includedOptions;
                return (
                  <>
              <div className="poke-phase-intro">
              <h3>
                {phaseKeyFromGroupName(pokeCurrentGroup.name)
                  ? getOrderEditPhaseLabel(selectedBuilder, pokeCurrentGroup.id)
                  : translateDescription(getOrderEditPhaseLabel(selectedBuilder, pokeCurrentGroup.id))}
              </h3>
              {pokeCurrentGroup.description && (
                  <p className="muted poke-phase-description">
                    {translateDescription(pokeCurrentGroup.description)}
                  </p>
              )}
              </div>
              {!isUnlimitedPokeGroup(pokeCurrentGroup.name) && (
                <p className="muted poke-phase-selection">
                {t("selectedMax", {
                  selected: getGroupSelectionCount(pokeCurrentGroup.id),
                  max: pokeCurrentGroup.force_max
                })}
                {pokeCurrentGroup.required ? t("minPart", { min: pokeCurrentGroup.force_min }) : ""}
              </p>
              )}
              {isBeverageGroup && (
                <label className="field-label poke-note-field" style={{ display: "block", margin: "0 0 16px" }}>
                  <span>{t("pokeNoteLabel")}</span>
                  <textarea
                    placeholder={t("pokeNotePlaceholder")}
                    value={pokeBuilderNote}
                    maxLength={200}
                    rows={2}
                    style={{ width: "100%", resize: "vertical" }}
                    readOnly={isTotemLoggedIn}
                    className={isTotemLoggedIn && totemKbField === "poke_note" ? "totem-kb-active-input" : ""}
                    onPointerDown={isTotemLoggedIn ? (e) => {
                      e.preventDefault();
                      setTotemKbField("poke_note");
                      setTotemKbCaps(false);
                    } : undefined}
                    onChange={isTotemLoggedIn ? undefined : (e) => setPokeBuilderNote(e.target.value)}
                  />
                </label>
              )}

              {combinedOptions.length > 0 && (() => {
                const groups = buildOptionDisplayGroups(
                  combinedOptions,
                  isBeverageGroup,
                  appSettings.site.tag_rules ?? []
                );
                const showGroupSeparators = isBeverageGroup
                  ? groups.length > 0
                  : groups.some((group) => group.key !== "untagged");
                const renderChip = (option: typeof combinedOptions[number]) => {
                        const optionQty = getOptionQuantity(pokeCurrentGroup.id, option.id);
                        return (
                          <div
                      key={`chip-${option.id}`}
                            role="button"
                            tabIndex={0}
                      className={`option-chip ${option.price > 0 ? "option-chip--surcharge" : ""} ${optionQty > 0 ? "selected" : ""} ${option.is_out_of_stock ? "disabled" : ""}`}
                            onClick={() => incrementOption(pokeCurrentGroup, option)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") incrementOption(pokeCurrentGroup, option);
                            }}
                          >
                      <span className="option-chip-label">
                        {option.price > 0 ? <OptionSurchargeCrownIcon /> : null}
                        {translateDescription(option.name)}
                      </span>
                      <div className="option-chip-trailing">
                        {optionQty > 0 ? (
                          <span
                            className="chip-qty-pill"
                            role="group"
                            aria-label={t("increaseQty") + " " + optionQty}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                          >
                                <button
                              type="button"
                              className="chip-qty-pill-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    decrementOption(pokeCurrentGroup.id, option.id);
                                  }}
                              aria-label={t("decreaseQty")}
                                >
                              −
                                </button>
                            <span className="chip-qty-pill-num">{optionQty}</span>
                                <button
                              type="button"
                              className="chip-qty-pill-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    incrementOption(pokeCurrentGroup, option);
                                  }}
                              aria-label={t("increaseQty")}
                                >
                                  +
                                </button>
                              </span>
                        ) : (
                          <em className={option.price > 0 ? "chip-price-surcharge" : undefined}>
                            {option.price > 0 ? `+ ${formatCurrency(option.price)}` : ""}
                          </em>
                            )}
                      </div>
                          </div>
                        );
                };
                return (
                  <div className="poke-options-block">
                    {!mergeExtraWithIncluded && <p className="muted"><strong>{t("included")}</strong></p>}
                    <div
                      className="option-grid option-grid--poke-builder"
                      style={
                        {
                          "--poke-chip-w": `${pokeOptionGridWidthCh(combinedOptions)}ch`
                        } as CSSProperties
                      }
                    >
                      {groups.map((group, gIdx) => (
                        <Fragment key={`option-group-${group.key}-${gIdx}`}>
                          {showGroupSeparators && (
                            <div
                              className={`poke-phase-tag-separator ${group.name ? "" : "is-untagged"}`.trim()}
                              style={{ "--tag-color": group.color } as CSSProperties}
                              aria-hidden="true"
                            >
                              {group.name ? (
                                <span
                                  className="poke-phase-tag-separator__pill"
                                  style={{ borderColor: group.color, color: group.color } as CSSProperties}
                                >
                                  {translateDescription(group.name)}
                                </span>
                              ) : (
                                <span className="poke-phase-tag-separator__pill is-empty" aria-hidden="true" />
                              )}
                </div>
              )}
                          {group.options.map((option) => renderChip(option))}
                        </Fragment>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {!mergeExtraWithIncluded && extraOptions.length > 0 && (
                <div className="poke-options-block">
                  <p className="muted"><strong>{t("extra")}</strong></p>
                  <div
                    className="option-grid option-grid--poke-builder"
                    style={
                      { "--poke-chip-w": `${pokeOptionGridWidthCh(extraOptions)}ch` } as CSSProperties
                    }
                  >
                    {extraOptions.map((option) => {
                        const optionQty = getOptionQuantity(pokeCurrentGroup.id, option.id);
                        return (
                          <div
                            key={option.id}
                            role="button"
                            tabIndex={0}
                            className={`option-chip ${option.price > 0 ? "option-chip--surcharge" : ""} ${optionQty > 0 ? "selected" : ""} ${option.is_out_of_stock ? "disabled" : ""}`}
                            onClick={() => incrementOption(pokeCurrentGroup, option)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") incrementOption(pokeCurrentGroup, option);
                            }}
                          >
                            <span className="option-chip-label">
                              <OptionSurchargeCrownIcon />
                              {translateDescription(option.name)}
                            </span>
                            <div className="option-chip-trailing">
                              {optionQty > 0 ? (
                                <span
                                  className="chip-qty-pill"
                                  role="group"
                                  aria-label={t("increaseQty") + " " + optionQty}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                  }}
                                  onKeyDown={(e) => {
                                    e.stopPropagation();
                                  }}
                                >
                                <button
                                    type="button"
                                    className="chip-qty-pill-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    decrementOption(pokeCurrentGroup.id, option.id);
                                  }}
                                    aria-label={t("decreaseQty")}
                                >
                                    −
                                </button>
                                  <span className="chip-qty-pill-num">{optionQty}</span>
                                <button
                                    type="button"
                                    className="chip-qty-pill-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    incrementOption(pokeCurrentGroup, option);
                                  }}
                                    aria-label={t("increaseQty")}
                                >
                                  +
                                </button>
                              </span>
                              ) : (
                                <em className="chip-price-surcharge">+ {formatCurrency(option.price)}</em>
                            )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
                  </>
                );
              })()}
            </>
          )}

          {pokeAddedMessage && <p className="success">{pokeAddedMessage}</p>}
            </section>
          </>
        ) : (
          <section className="poke-added-card">
            <div className="poke-added-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M9.2 16.2 5.5 12.5l-1.4 1.4 5.1 5.1L20 8.2l-1.4-1.4z" />
              </svg>
            </div>
            <h3>{t("addToOrder")}</h3>
            <p>La tua poke e stata aggiunta correttamente. Cosa vuoi fare adesso?</p>
            <div className="poke-added-actions">
              <button
                className="cta poke-added-btn poke-added-btn--primary"
                onClick={goToCheckout}
              >
                {isTableOrderMode ? t("sendOrder") : t("completeOrder")}
              </button>
              <button
                className="poke-added-btn poke-added-btn--ghost"
                onClick={startAnotherPoke}
              >
                {t("createNewPoke")}
              </button>
              <button
                className="poke-added-btn poke-added-btn--neutral"
                onClick={goToMenuPage}
              >
                {t("menu")}
              </button>
            </div>
          </section>
        )}
      </div>

      {/* ─── Notch bar: appare dal basso quando il minimo è raggiunto ─── */}
      {!pokeAddedMessage && (() => {
        const canProceedCurrentStep =
          pokeFlowStep === 0
            ? !!selectedBuilderId
            : pokeCurrentGroup
            ? canProceedGroup(pokeCurrentGroup)
            : true;
        const isLastStep = !(pokeFlowStep < pokeStepsTotal - 1 && pokeCurrentGroup);
        return (
          <div
            className={`poke-notch-bar${canProceedCurrentStep ? " poke-notch-bar--visible" : ""}`}
            aria-hidden="true"
          >
            {pokeFlowStep > 0 && (
              <button
                className="poke-notch-bar__back"
                onClick={() => {
                  setPokeFlowStep((s) => Math.max(0, s - 1));
                  scrollPokeProgressIntoView();
                }}
              >
                <wa-icon name="chevron-left" variant="solid" aria-hidden="true" />
                {t("back")}
              </button>
            )}
            {isLastStep ? (
              <button
                className="cta poke-notch-bar__cta"
                onClick={addCustomPokeToOrder}
              >
                {t("addToOrder")}
              </button>
            ) : (
              <button
                className="cta poke-notch-bar__cta"
                onClick={goNextPokeStep}
              >
                {t("next")}
                <wa-icon name="chevron-right" variant="solid" aria-hidden="true" />
              </button>
            )}
          </div>
        );
      })()}

      {(pokeLimitMessage || pokeActionMessage) && (
        <div className="poke-builder-toast-stack" aria-live="polite">
          {pokeLimitMessage && (
            <div className="poke-builder-toast poke-builder-toast--limit" role="alert">
              <p className="poke-builder-toast-text">{pokeLimitMessage}</p>
              <button
                type="button"
                className="poke-builder-toast-dismiss"
                onClick={() => {
                  if (pokeLimitTimerRef.current) window.clearTimeout(pokeLimitTimerRef.current);
                  pokeLimitTimerRef.current = null;
                  setPokeLimitMessage("");
                }}
                aria-label={t("closeAlert")}
              >
                <wa-icon name="xmark" variant="solid" aria-hidden="true" />
              </button>
            </div>
          )}
          {pokeActionMessage && (
            <div className="poke-builder-toast poke-builder-toast--action" role="status">
              <p className="poke-builder-toast-text">{pokeActionMessage}</p>
              <button
                type="button"
                className="poke-builder-toast-dismiss"
                onClick={() => {
                  if (pokeActionTimerRef.current) window.clearTimeout(pokeActionTimerRef.current);
                  pokeActionTimerRef.current = null;
                  setPokeActionMessage("");
                }}
                aria-label={t("closeAlert")}
              >
                <wa-icon name="xmark" variant="solid" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {pokeExtraPrompt && (
        <ModalPortal>
        <div
          className="poke-extra-prompt-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPokeExtraPrompt(null);
          }}
        >
          <div
            className="poke-extra-prompt-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="poke-extra-prompt-title"
          >
            <h3 id="poke-extra-prompt-title" className="poke-extra-prompt-title">
              {t("pokeExtraPromptTitle", { phase: pokeExtraPrompt.phaseLabel.toLowerCase() })}
            </h3>
            <p className="poke-extra-prompt-sub">
              {t("pokeExtraPromptSub")}
            </p>
            <div className="poke-extra-prompt-actions">
              <button
                type="button"
                className="poke-extra-prompt-btn poke-extra-prompt-btn--no"
                onClick={() => confirmPokeExtraPrompt(false)}
              >
                {t("pokeExtraNo")}
              </button>
              <button
                type="button"
                className="poke-extra-prompt-btn poke-extra-prompt-btn--yes"
                onClick={() => confirmPokeExtraPrompt(true)}
                autoFocus
              >
                {t("pokeExtraYes")}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </section>
  );
}
