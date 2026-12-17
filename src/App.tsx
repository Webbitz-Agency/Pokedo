import { type CSSProperties, Fragment } from "react";
import "@fortawesome/fontawesome-free/css/all.min.css";
import {
  adminApi,
  formatCurrency,
  getAdminRolePersisted,
  getAdminTenantIdPersisted,
  getAdminToken,
  publicApi,
  resolveMediaSrc,
  setAdminRolePersisted,
  setAdminTenantIdPersisted,
  setAdminToken,
  setPublicToken
} from "./api";
import { isPokeManagerMarketingPortal } from "./portal";
import type { UiLanguage } from "./i18n";
import { ShellProvider } from "./shell/ShellContext";
import { useShellState } from "./shell/useShellState";
import { CheckoutPage } from "./pages/CheckoutPage";
import { TableAllergenModal } from "./pages/TableAllergenModal";
import { TablePokeBar } from "./pages/TablePokeBar";
import { TablePokeSummarySheet } from "./pages/TablePokeSummarySheet";
import { TableAccessRevokedScreen } from "./pages/TableAccessRevokedScreen";
import { TableGuestModal } from "./pages/TableGuestModal";
import { TableOrderSuccessModal } from "./pages/TableOrderSuccessModal";
import { TotemOrderSuccess } from "./pages/TotemOrderSuccess";
import { TotemKeyboard } from "./pages/TotemKeyboard";
import { TotemCategorySidebar } from "./pages/TotemCategorySidebar";
import { TotemLoginScreen } from "./pages/TotemLoginScreen";
import { TotemCheckoutPage } from "./pages/TotemCheckoutPage";
import { HomePage } from "./pages/HomePage";
import { MenuPage } from "./pages/MenuPage";
import { PokeBuilderPage } from "./pages/PokeBuilderPage";
import { getAllergenDisplayTitle } from "./i18n";
import type { BeverageOption } from "./types";
import { TABLE_COURSES, PRIVACY_POLICY_URL, COOKIE_POLICY_URL } from "./constants";
import { clampCourse, pokeOptionGridWidthCh, isBeverageGroupName, goTo, buildOptionDisplayGroups } from "./lib/helpers";
import { OptionSurchargeCrownIcon } from "./components/OptionSurchargeCrownIcon";
import { ALLERGEN_OPTIONS } from "./components/allergen-icons";
import { categoryHomeIcon } from "./components/CategoryScrollCarouselSection";
// CTA 3D hover: decommentare quando riattivi ./Poke3DHoverButton.tsx
// import Poke3DHoverButton from "./components/Poke3DHoverButton";

// Policy legali (Iubenda). Incollare qui gli URL quando disponibili.
// Finché sono vuoti, i link nel footer non vengono mostrati (nessun link morto).

/** Riconosce la fase "Bevande" del poke builder (stesse keyword usate dal backend). */

/** Per account tenant: ogni URL sotto /amministrazione (eccetto area provider) include ?tenant=<id> per chiarezza e bookmark. */

/**
 * Filtra le scelte di una variante mantenendo solo quelle che hanno almeno uno
 * dei tag attivi. Il tag sul prodotto BASE non bypassa questo filtro: ogni scelta
 * deve avere esplicitamente il tag per restare visibile.
 */

/**
 * Combina filtro allergeni (esclusione) + filtro tag aggiuntivi (inclusione).
 * Il tag BASE del prodotto non bypassa il filtro sulle scelte: anche se il
 * prodotto è taggato vegano, ogni scelta deve avere il tag per restare visibile.
 */

/** Nasconde il piatto solo se l'allergene è sul prodotto base o non resta nessuna scelta ordinabile. */

/** Restituisce il force_min effettivo di una variante. */

/**
 * I badge aggiuntivi (es. "ANCHE VEGANO!") vengono mostrati SOLO se il tag è
 * presente sul prodotto BASE. Le scelte delle varianti non contribuiscono al badge:
 * evita che prodotti come il sashimi mostrino badge fuorvianti perché hanno
 * ingredienti importati con tag vegano.
 */

/**
 * Il tag BASE del prodotto è DECISIONALE per i filtri aggiuntivi.
 * Se il prodotto base non ha il tag, non appare mai nel filtro
 * anche se alcune varianti/scelte ce l'hanno.
 */

// Tutta la logica (stati, effetti, handler) della vecchia App(): un unico custom hook
// chiamato per primo da App(), così ordine e identità dei hook restano identici.

export default function App() {
  const shell = useShellState();
  const { error, goToMenuPage, goToPokePage, languageMenuOpen, loading, loadingLabel, mobileMenuOpen, route, routeOverlayLoading, setLanguageMenuOpen, setMobileMenuOpen, setUiLanguage, t, uiLanguage } = shell.nav;
  const { appSettings, businessAddress, businessPhone, isDefaultTenantLogo, publicBrandLabel, resolvedLogoUrl, settingsNotice, settingsNoticeVisible } = shell.settings;
  const { aboutStripRef, additionalFilterTagOptions, confirmMenuItemVariantSelection, countSelectedForVariant, dishAllergenMap, featuredFoodCategories, filteredMenuCategories, galleryImages, galleryLightboxSrc, getBeverageOptions, getMenuItemQuantity, getMenuItemVariantModalPricePreview, getMenuItemVariants, getVariantLimits, heroTrailProgress, home, homeHeroSlide, infoModalAllergens, infoModalItem, infoModalParsed, menu, menuAllergenAccordionOpen, menuItemVariantModal, publicActionPending, publicActiveFilterTags, publicExcludedAllergens, publicFilterCount, setDishAllergenMap, setGalleryLightboxSrc, setHomeHeroSlide, setInfoModalItem, setMenuAllergenAccordionOpen, setMenuItemVariantModal, setPublicActiveFilterTags, setPublicExcludedAllergens, showcaseImages, translateDescription } = shell.publicStore;
  const { addCustomPokeToOrder, addDishToOrder, changeOrderEditPokeBuilder, closeDrinksModal, closeOrderDrawer, confirmDrinksSelection, confirmPokeSizeChange, countSelectionsForGroup, decrementPokeSizeChangeOption, draggingOrderItemId, drinksModalOpen, drinksModalSelections, editPokeDecrementOption, editPokeIncrementOption, getDisplayDetailsForOrderItem, getOrderEditGroupEffectiveLimits, getOrderEditPhaseLabel, getOrderEditPokeSelectionCount, getOrderItemEditPricePreview, handleOrderDrawerAnimationEnd, isOrderEditValid, openDrinksModal, openOrderDrawer, openOrderItemEdit, orderClosing, orderCount, orderItemEditModal, orderItemsList, orderOpen, orderTotalAmount, pokeSizeChangeModal, removeFromOrder, saveOrderItemEdit, setDraggingOrderItemId, setOrderItemEditModal, setPokeSizeChangeModal, startAnotherPoke, updateDishQty, updateDishQtyById, updateDrinkSelection } = shell.cart;
  const { activePhaseIndex, activePokeStorySegment, canProceedGroup, confirmPokeExtraPrompt, decrementOption, filteredPokeCurrentOptions, getBuilderGroupLimit, getGroupSelectionCount, getOptionQuantity, goNextPokeStep, incrementOption, isUnlimitedPokeGroup, maxSequentialAccessibleStep, mobilePokeSummarySheetOpen, orderTotal, phaseGroupCounts, phaseKeyFromGroupName, phaseToStep, pickBuilder, pokeActionMessage, pokeActionTimerRef, pokeAddedMessage, pokeAllergenAccordionOpen, pokeBuilderItemsPublic, pokeBuilderNote, pokeBuilderSizeTierClass, pokeCurrentGroup, pokeExtraPrompt, pokeFlowStep, pokeLimitMessage, pokeLimitTimerRef, pokeMaxVisitedStep, pokePhases, pokeProgressRef, pokeStepsTotal, pokeStoryLeftSegments, pokeStoryRef, pokeStoryRightSegments, pokeStorySegments, pokeSummaryModalOpen, pokeSummaryRowStrongContent, pokeSummaryRows, scrollPokeProgressIntoView, selectedBuilder, selectedBuilderId, selectedByGroup, setMobilePokeSummarySheetOpen, setPokeActionMessage, setPokeAllergenAccordionOpen, setPokeBuilderNote, setPokeExtraPrompt, setPokeFlowStep, setPokeLimitMessage, setPokeStoryInfoModalOpen, setPokeSummaryModalOpen, showPokeActionMessage } = shell.pokeBuilder;
  const { canGoStep2, canGoStep3, canGoStep4, customerTouched, goToCheckout, handlePickupDateChange, isEmailValid, isPhoneValid, isPickupAsapSelected, menuCheckoutCompleted, menuCheckoutForm, menuCheckoutMessage, menuCheckoutProgress, menuCheckoutStep, pickupAllowedHours, pickupAllowedMinutesForHour, pickupDateNotice, pickupDateTimeLabel, setCustomerTouched, setMenuCheckoutCompleted, setMenuCheckoutForm, setMenuCheckoutStep, submitCheckoutOrder, todayIsoForPickup } = shell.checkout;
  const { activeTableCoverRule, assignOrderItemCourse, isTableOrderMode, leaveClosedTable, setTableAllergenModalOpen, setTableGuestCount, setTableGuestInput, showTableCoursePlanner, submitTableGuestName, submitTableOrder, tableAccessRevoked, tableAllergenModalOpen, tableCourseBuckets, tableGuestCount, tableGuestInput, tableGuestModalOpen, tableGuestName, tableGuestsList, tableOrderNumber, tableOrderSuccessOpen, tableTopbarMessage, tableValidating } = shell.table;
  const { TOTEM_KB_ROWS, handleTotemKey, isTotemLoggedIn, setTotemKbCaps, setTotemKbField, setTotemLangMenuOpen, setTotemPasswordInput, setTotemPickupChoice, submitTotemLogin, submitTotemOrder, totemKbCaps, totemKbField, totemLangMenuOpen, totemLoginBusy, totemLoginError, totemOrderSuccess, totemPasswordInput, totemPickupChoice } = shell.totem;
  const { ordersBlockedModalOpen, setOrdersBlockedModalOpen } = shell.publicStore;

  if (route === "/amministrazione") {
    return (
      <ShellProvider value={shell}>
      <div className="app-root">
        <div className="page-loading-overlay" aria-live="polite" aria-busy="true">
          <span className="page-loading-spinner page-loading-spinner-lg" aria-hidden="true" />
        </div>
      </div>
      </ShellProvider>
    );
  }

  return (
    <ShellProvider value={shell}>
    <>
      <svg className="home-blob-goo-defs" xmlns="http://www.w3.org/2000/svg" version="1.1" aria-hidden="true" focusable="false">
        <defs>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation="10"></feGaussianBlur>
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 21 -7" result="goo"></feColorMatrix>
            <feBlend in="SourceGraphic" in2="goo" result="mix"></feBlend>
          </filter>
        </defs>
      </svg>
    <div
      className={`app-root${isPokeManagerMarketingPortal ? " portal-pokemanager" : ""}${
        isTableOrderMode ? " table-order-mode" : ""
      }`.trim()}
    >
      <header className="topbar">
        <div className="container topbar-content">
            <>
              <button className="brand plain" onClick={() => (isTableOrderMode ? goToMenuPage() : goTo("/"))}>
                {isPokeManagerMarketingPortal && isDefaultTenantLogo ? (
                  <span className="brand-wordmark brand-wordmark--manager">{publicBrandLabel}</span>
                ) : (
                  <img src={resolvedLogoUrl} alt={publicBrandLabel} className="brand-logo" />
                )}
              </button>
              {tableTopbarMessage && <p className="table-topbar-message">{tableTopbarMessage}</p>}
              <nav className="main-nav">
                {isTotemLoggedIn ? (
                  <>
                    {/* Totem nav: replace Home/Menu with Filtro allergeni + Resoconto */}
                    <button
                      className="nav-link-btn totem-nav-btn"
                      onClick={() => {
                        if (route === "/totem/crea-la-tua-poke") {
                          setPokeAllergenAccordionOpen(true);
                        } else {
                          setMenuAllergenAccordionOpen(true);
                        }
                      }}
                    >
                      <wa-icon name="filter" variant="solid" aria-hidden="true" style={{ marginRight: "6px" } as React.CSSProperties}></wa-icon>
                      {t("filterAllergens")}
                    </button>
                    <button
                      className="nav-link-btn totem-nav-btn"
                      onClick={() => {
                        if (route === "/totem/crea-la-tua-poke") {
                          setPokeSummaryModalOpen(true);
                        } else {
                          orderOpen ? closeOrderDrawer() : openOrderDrawer();
                        }
                      }}
                    >
                      <wa-icon name="bowl-rice" variant="solid" aria-hidden="true" style={{ marginRight: "6px" } as React.CSSProperties}></wa-icon>
                      {t("orderSummaryPokeTab")}
                      {orderCount > 0 && <span className="order-badge order-badge--inline">{orderCount}</span>}
                    </button>
                    <button className="cta home-blob-btn" onClick={() => goToPokePage()}>
                      <span className="home-blob-btn__label">{t("createPoke")}</span>
                      <span className="home-blob-btn__inner" aria-hidden="true">
                        <span className="home-blob-btn__blobs">
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                        </span>
                      </span>
                    </button>
                    <button
                      className="order-icon-btn"
                      onClick={() => (orderOpen ? closeOrderDrawer() : openOrderDrawer())}
                      aria-label={t("openOrder")}
                    >
                      <wa-icon name="clipboard" variant="regular" aria-hidden="true"></wa-icon>
                      {orderCount > 0 && <span className="order-badge">{orderCount}</span>}
                    </button>
                    {/* Selettore lingua inline per il totem */}
                    <div className={`totem-lang-selector ${totemLangMenuOpen ? "open" : ""}`.trim()}>
                      <button
                        className="totem-lang-selector__trigger"
                        onClick={() => setTotemLangMenuOpen((prev) => !prev)}
                        aria-label={t("changeLanguage")}
                      >
                        {uiLanguage === "it" ? "🇮🇹" : uiLanguage === "en" ? "🇬🇧" : uiLanguage === "de" ? "🇩🇪" : uiLanguage === "es" ? "🇪🇸" : uiLanguage === "fr" ? "🇫🇷" : uiLanguage === "zh" ? "🇨🇳" : "🇯🇵"}
                      </button>
                      <div className="totem-lang-selector__dropdown">
                        {[
                          { code: "it" as UiLanguage, flag: "🇮🇹", label: "Italiano" },
                          { code: "en" as UiLanguage, flag: "🇬🇧", label: "English" },
                          { code: "de" as UiLanguage, flag: "🇩🇪", label: "Deutsch" },
                          { code: "es" as UiLanguage, flag: "🇪🇸", label: "Español" },
                          { code: "fr" as UiLanguage, flag: "🇫🇷", label: "Français" },
                          { code: "zh" as UiLanguage, flag: "🇨🇳", label: "中文" },
                          { code: "ja" as UiLanguage, flag: "🇯🇵", label: "日本語" },
                        ]
                          .filter((entry) => entry.code !== uiLanguage)
                          .map((entry) => (
                            <button
                              key={entry.code}
                              className="totem-lang-selector__option"
                              onClick={() => {
                                setUiLanguage(entry.code);
                                setTotemLangMenuOpen(false);
                              }}
                            >
                              <span>{entry.flag}</span>
                              <small>{entry.label}</small>
                            </button>
                          ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {!isTableOrderMode && (
                      <button
                        className={`nav-link-btn ${route === "/" ? "active" : ""}`.trim()}
                        onClick={() => goTo("/")}
                      >
                        {t("home")}
                      </button>
                    )}
                    <button
                      className={`nav-link-btn ${route === "/menu" ? "active" : ""}`.trim()}
                      onClick={goToMenuPage}
                    >
                      {t("menu")}
                    </button>
                    <button className="cta home-blob-btn" onClick={() => goToPokePage()}>
                      <span className="home-blob-btn__label">{t("createPoke")}</span>
                      <span className="home-blob-btn__inner" aria-hidden="true">
                        <span className="home-blob-btn__blobs">
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                        </span>
                      </span>
                    </button>
                    <button
                      className={`order-icon-btn ${isTableOrderMode ? "table-mobile-cart-btn" : ""}`.trim()}
                      onClick={() => (orderOpen ? closeOrderDrawer() : openOrderDrawer())}
                      aria-label={t("openOrder")}
                    >
                      <wa-icon name="clipboard" variant="regular" aria-hidden="true"></wa-icon>
                      {orderCount > 0 && <span className="order-badge">{orderCount}</span>}
                    </button>
                    {!isTableOrderMode && (
                      <button
                        className={`mobile-menu-toggle ${mobileMenuOpen ? "active" : ""}`.trim()}
                        onClick={() => setMobileMenuOpen((old) => !old)}
                        aria-label={mobileMenuOpen ? t("closeMobileMenu") : t("openMobileMenu")}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="mobile-nav-sheet"
                      >
                        <i className={`fa-solid ${mobileMenuOpen ? "fa-xmark" : "fa-bars"}`.trim()} aria-hidden="true"></i>
                        {orderCount > 0 && <span className="order-badge">{orderCount}</span>}
                      </button>
                    )}
                  </>
                )}
              </nav>
            </>
        </div>
        {/* ── Barra categorie orizzontale (solo /menu, non totem) ── */}
        {route === "/menu" && !isTotemLoggedIn && menu && filteredMenuCategories.length > 0 && (
          <nav className="menu-cat-strip" aria-label="Categorie menu">
            <div className="menu-cat-strip__track">
              {filteredMenuCategories.map((cat) => {
                const iconSrc = categoryHomeIcon(cat.name);
                return (
                  <button
                    key={cat.id}
                    className="menu-cat-strip__item"
                    onClick={() => {
                      const el = document.getElementById(`menu-category-${cat.id}`);
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  >
                    {iconSrc && (
                      <img
                        src={iconSrc}
                        alt=""
                        aria-hidden="true"
                        className="menu-cat-strip__icon"
                      />
                    )}
                    <span className="menu-cat-strip__label">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {settingsNotice && (
        <div
          className={`settings-toast settings-toast-${settingsNotice.kind} ${settingsNoticeVisible ? "visible" : "hidden"}`.trim()}
          role="status"
          aria-live="polite"
        >
          {settingsNotice.kind === "success" ? <span className="settings-toast-check">✓</span> : <span>!</span>}
          <span>{settingsNotice.message}</span>
        </div>
      )}

      {!isTableOrderMode && mobileMenuOpen && (
        <div className="mobile-nav-overlay" onClick={() => setMobileMenuOpen(false)}>
          <nav
            id="mobile-nav-sheet"
            className="mobile-nav-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t("mobileNavigationMenu")}
            onClick={(e) => e.stopPropagation()}
          >
            {!isTableOrderMode && (
              <button
                className={route === "/" ? "active" : ""}
                onClick={() => {
                  goTo("/");
                  setMobileMenuOpen(false);
                }}
              >
                <span className="mobile-nav-item-label">
                  <i className="fa-solid fa-house" aria-hidden="true"></i>
                  <span>{t("home")}</span>
                </span>
              </button>
            )}
            <button
              className={route === "/menu" ? "active" : ""}
              onClick={() => {
                goToMenuPage();
                setMobileMenuOpen(false);
              }}
            >
              <span className="mobile-nav-item-label">
                <i className="fa-solid fa-book-open" aria-hidden="true"></i>
                <span>{t("menu")}</span>
              </span>
            </button>
            <button
              className="mobile-order-entry"
              onClick={() => {
                setMobileMenuOpen(false);
                if (!orderOpen) openOrderDrawer();
              }}
            >
              <span className="mobile-order-entry-label">
                <i className="fa-solid fa-receipt" aria-hidden="true"></i>
                <span>{t("orderSummary")}</span>
              </span>
              {orderCount > 0 && <span className="mobile-order-badge">{orderCount}</span>}
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (isTableOrderMode) {
                  submitTableOrder();
                  return;
                }
                goTo("/completa-ordine");
              }}
            >
              <span className="mobile-nav-item-label">
                <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                <span>{isTableOrderMode ? t("sendOrder") : t("completeOrder")}</span>
              </span>
            </button>
          </nav>
        </div>
      )}

      {activePokeStorySegment && (
        <div className="poke-story-modal-overlay" onClick={() => setPokeStoryInfoModalOpen(null)}>
          <article
            className="poke-story-modal-card"
            role="dialog"
            aria-modal="true"
            aria-label={t("pokeStoryDetailAria", { name: activePokeStorySegment.name })}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="poke-story-modal-close"
              aria-label={t("closeDetails")}
              onClick={() => setPokeStoryInfoModalOpen(null)}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
            <p className="poke-story-modal-kicker" style={{ color: activePokeStorySegment.color }}>
              {activePokeStorySegment.pct} {activePokeStorySegment.name}
            </p>
            <h4>{activePokeStorySegment.desc}</h4>
            <p>{activePokeStorySegment.details}</p>
          </article>
        </div>
      )}

      {(loading || routeOverlayLoading) && (
        <div className="page-loading-overlay" aria-live="polite" aria-busy="true">
          <span className="page-loading-spinner page-loading-spinner-lg" aria-hidden="true"></span>
        </div>
      )}

      {tableOrderSuccessOpen && isTableOrderMode && <TableOrderSuccessModal />}

      {isTableOrderMode && tableGuestModalOpen && <TableGuestModal />}

      {isTableOrderMode && tableAccessRevoked && <TableAccessRevokedScreen />}

        <div className={`language-fab ${languageMenuOpen ? "open" : ""}`.trim()}>
          <button
            className="language-fab-main"
            onClick={() => setLanguageMenuOpen((prev) => !prev)}
            aria-expanded={languageMenuOpen}
            aria-label={t("changeLanguage")}
          >
            {uiLanguage === "it"
              ? "🇮🇹"
              : uiLanguage === "en"
                ? "🇬🇧"
                : uiLanguage === "de"
                  ? "🇩🇪"
                  : uiLanguage === "es"
                    ? "🇪🇸"
                    : uiLanguage === "fr"
                      ? "🇫🇷"
                      : uiLanguage === "zh"
                        ? "🇨🇳"
                        : "🇯🇵"}
          </button>
          <div className="language-fab-list">
            {[
              { code: "en" as UiLanguage, flag: "🇬🇧", label: "English" },
              { code: "de" as UiLanguage, flag: "🇩🇪", label: "Deutsch" },
              { code: "es" as UiLanguage, flag: "🇪🇸", label: "Español" },
              { code: "fr" as UiLanguage, flag: "🇫🇷", label: "Français" },
              { code: "zh" as UiLanguage, flag: "🇨🇳", label: "中文" },
              { code: "ja" as UiLanguage, flag: "🇯🇵", label: "日本語" },
              { code: "it" as UiLanguage, flag: "🇮🇹", label: "Italiano" }
            ]
              .filter((entry) => entry.code !== uiLanguage)
              .map((entry) => (
                <button
                  key={entry.code}
                  className="language-fab-option"
                  onClick={() => {
                    setUiLanguage(entry.code);
                    setLanguageMenuOpen(false);
                  }}
                >
                  <span>{entry.flag}</span>
                  <small>{entry.label}</small>
                </button>
              ))}
          </div>
        </div>

      {route === "/crea-la-tua-poke" && isTableOrderMode && <TablePokeBar />}
      {route === "/crea-la-tua-poke" && isTableOrderMode && mobilePokeSummarySheetOpen && <TablePokeSummarySheet />}
      {loading && (
        <section className="container page-loading" aria-live="polite" aria-busy="true">
          <span className="page-loading-spinner" aria-hidden="true"></span>
          <p>{loadingLabel}</p>
        </section>
      )}
      {error && <div className="container state error">{error}</div>}

      {/* ── Totem login screen ─────────────────────────────────────────────── */}
      {route === "/totem" && !isTotemLoggedIn && <TotemLoginScreen />}

      {/* ── Totem global sidebar — shown on all /totem/* routes ─────────── */}
      {isTotemLoggedIn && menu && (route === "/totem" || route === "/totem/crea-la-tua-poke" || route === "/totem/completa-ordine") && <TotemCategorySidebar />}

      {/* ── Totem virtual keyboard ───────────────────────────────────────── */}
      {isTotemLoggedIn && totemKbField && <TotemKeyboard />}

      {/* ── Totem order success overlay ───────────────────────────────────── */}
      {totemOrderSuccess && <TotemOrderSuccess />}

      {!loading && !error && route === "/" && home && menu && <HomePage />}

      {!loading && !error && (route === "/menu" || (route === "/totem" && isTotemLoggedIn)) && menu && <MenuPage />}

      {!loading && !error && (route === "/crea-la-tua-poke" || route === "/totem/crea-la-tua-poke") && menu && <PokeBuilderPage />}

      {orderOpen && (
        <div className={`overlay ${orderClosing ? "overlay-closing" : ""}`} onClick={closeOrderDrawer}>
          <div
            className={`order-drawer ${orderClosing ? "closing" : ""}`}
            onAnimationEnd={handleOrderDrawerAnimationEnd}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="order-drawer-head">
              <h4>{t("yourOrder")}</h4>
              <button className="order-drawer-close" onClick={closeOrderDrawer} aria-label={t("closeOrder")}>
                <wa-icon name="xmark" variant="solid" aria-hidden="true"></wa-icon>
              </button>
            </div>
            {orderItemsList.length === 0 && <p>{t("orderEmpty")}</p>}
            {orderItemsList.length > 0 && (
              <>
                <div className="order-list">
                  {showTableCoursePlanner ? (
                    <div className="table-course-board">
                      {TABLE_COURSES.map((course) => (
                        <section
                          key={`course-${course}`}
                          className="table-course-column"
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (draggingOrderItemId === null) return;
                            assignOrderItemCourse(draggingOrderItemId, course);
                            setDraggingOrderItemId(null);
                          }}
                        >
                          <header>Portata {course}</header>
                          {tableCourseBuckets[course].map((item) => (
                            <div
                              key={item.id}
                              className="order-row table-course-item"
                              draggable
                              onDragStart={() => setDraggingOrderItemId(item.id)}
                              onDragEnd={() => setDraggingOrderItemId(null)}
                            >
                              <div className="order-row-main">
                                <div className="order-row-head">
                                  <strong>{item.name}</strong>
                                  <span className="order-row-price">{formatCurrency(item.price * item.quantity)}</span>
                                </div>
                                <p>{formatCurrency(item.price)} x {item.quantity}</p>
                                {getDisplayDetailsForOrderItem(item).length > 0 && (
                                  <ul className="order-item-details">
                                    {getDisplayDetailsForOrderItem(item).map((detail, idx) => (
                                      <li key={`${item.id}-detail-${idx}`}>{detail}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                              <div className="order-row-actions">
                                <div className="table-course-quick-actions">
                                  {TABLE_COURSES.map((targetCourse) => (
                                    <button
                                      key={`item-${item.id}-course-${targetCourse}`}
                                      type="button"
                                      className={clampCourse(item.course) === targetCourse ? "active" : ""}
                                      onClick={() => assignOrderItemCourse(item.id, targetCourse)}
                                    >
                                      P{targetCourse}
                                    </button>
                                  ))}
                                </div>
                                <div className="dish-qty-controls">
                                  <button className="qty-text-action" onClick={() => updateDishQtyById(item.id, -1)}>
                                    -
                                  </button>
                                  <span>{item.quantity}</span>
                                  <button className="qty-text-action" onClick={() => updateDishQtyById(item.id, 1)}>
                                    +
                                  </button>
                                </div>
                                <button className="order-remove-btn" onClick={() => removeFromOrder(item.id)} aria-label={t("removeProduct")}>
                                  {t("remove")}
                                </button>
                              </div>
                            </div>
                          ))}
                        </section>
                      ))}
                    </div>
                  ) : (
                    orderItemsList.map((item) => (
                      <div key={item.id} className="order-row">
                        <div className="order-row-main">
                          <div className="order-row-head">
                            <strong>{item.name}</strong>
                            <span className="order-row-price">{formatCurrency(item.price * item.quantity)}</span>
                          </div>
                          <p>{formatCurrency(item.price)} x {item.quantity}</p>
                          {getDisplayDetailsForOrderItem(item).length > 0 && (
                            <ul className="order-item-details">
                              {getDisplayDetailsForOrderItem(item).map((detail, idx) => (
                                <li key={`${item.id}-detail-${idx}`}>{detail}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div className="order-row-actions">
                          <div className="dish-qty-controls">
                            <button className="qty-text-action" onClick={() => updateDishQtyById(item.id, -1)}>
                              -
                            </button>
                            <span>{item.quantity}</span>
                            <button className="qty-text-action" onClick={() => updateDishQtyById(item.id, 1)}>
                              +
                            </button>
                          </div>
                          <button className="order-edit-btn" onClick={() => openOrderItemEdit(item)}>
                            Modifica
                          </button>
                          <button className="order-remove-btn" onClick={() => removeFromOrder(item.id)} aria-label={t("removeProduct")}>
                            {t("remove")}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <p className="order-total">{t("total")}: {formatCurrency(orderTotalAmount)}</p>
                <div className="order-drawer-actions">
                <button className="cta big" disabled={orderItemsList.length === 0} onClick={goToCheckout}>
                  {isTableOrderMode ? t("sendOrder") : t("completeOrder")}
                </button>
                  {getBeverageOptions().length > 0 && (
                    <button
                      type="button"
                      className="cta big home-blob-btn order-drawer-add-drinks"
                      onClick={openDrinksModal}
                    >
                      <span className="home-blob-btn__label">{t("addDrinks")}</span>
                      <span className="home-blob-btn__inner" aria-hidden="true">
                        <span className="home-blob-btn__blobs">
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                          <span className="home-blob-btn__blob"></span>
                        </span>
                      </span>
                    </button>
                  )}
                </div>
                {!isTableOrderMode && (
                  <p className="order-next-step-note">
                    {t("orderNextStepNote")}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {drinksModalOpen && (() => {
        const drinks = getBeverageOptions();
        const drinkGroups = buildOptionDisplayGroups(drinks, true, []);
        const selectedTotal = Object.entries(drinksModalSelections).reduce((sum, [idStr, qty]) => {
          const option = drinks.find((d) => d.id === Number(idStr));
          if (!option) return sum;
          return sum + Number(option.price || 0) * (qty || 0);
        }, 0);
        const selectedCount = Object.values(drinksModalSelections).reduce((sum, q) => sum + (q || 0), 0);
        const renderDrinkChip = (option: BeverageOption) => {
          const optionQty = drinksModalSelections[option.id] || 0;
          const hasSurcharge = Number(option.price || 0) > 0;
          return (
            <div
              key={`drink-option-${option.id}`}
              role="button"
              tabIndex={0}
              className={`option-chip ${hasSurcharge ? "option-chip--surcharge" : ""} ${optionQty > 0 ? "selected" : ""}`.trim()}
              onClick={() => updateDrinkSelection(option.id, 1)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") updateDrinkSelection(option.id, 1);
              }}
            >
              <span className="option-chip-label">
                {hasSurcharge ? <OptionSurchargeCrownIcon /> : null}
                {option.name}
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
                        updateDrinkSelection(option.id, -1);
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
                        updateDrinkSelection(option.id, 1);
                      }}
                      aria-label={t("increaseQty")}
                    >
                      +
                    </button>
                  </span>
                ) : (
                  <em className={hasSurcharge ? "chip-price-surcharge" : undefined}>
                    {hasSurcharge ? `+ ${formatCurrency(Number(option.price || 0))}` : ""}
                  </em>
                )}
              </div>
            </div>
          );
        };
        return (
          <div className="overlay modal-center drinks-modal-overlay" onClick={closeDrinksModal}>
            <article className="info-modal drinks-modal" onClick={(e) => e.stopPropagation()}>
              <header className="drinks-modal-header">
                <h4>{t("addDrinks")}</h4>
                <button
                  type="button"
                  className="drinks-modal-close"
                  onClick={closeDrinksModal}
                  aria-label={t("close")}
                >
                  <wa-icon name="xmark" variant="solid" aria-hidden="true"></wa-icon>
                </button>
              </header>
              <div className="drinks-modal-body">
                {drinks.length === 0 ? (
                  <p className="drinks-modal-empty">{t("noDrinksAvailable")}</p>
                ) : (
                  <div
                    className="option-grid option-grid--poke-builder drinks-modal-grid"
                    style={
                      {
                        "--poke-chip-w": `${pokeOptionGridWidthCh(drinks)}ch`
                      } as CSSProperties
                    }
                  >
                    {drinkGroups.map((group, groupIdx) => (
                      <Fragment key={`drink-group-${group.key}-${groupIdx}`}>
                        {drinkGroups.length > 0 && (
                          <div
                            className="poke-phase-tag-separator"
                            style={{ "--tag-color": group.color } as CSSProperties}
                            aria-hidden="true"
                          >
                            <span
                              className="poke-phase-tag-separator__pill"
                              style={{ borderColor: group.color, color: group.color } as CSSProperties}
                            >
                              {group.name}
                            </span>
                          </div>
                        )}
                        {group.options.map((option) => renderDrinkChip(option as BeverageOption))}
                      </Fragment>
                    ))}
                  </div>
                )}
              </div>
              <footer className="drinks-modal-footer">
                <div className="drinks-modal-summary">
                  <span>{selectedCount > 0 ? `${selectedCount} ${selectedCount === 1 ? t("drinkSelectedOne") : t("drinkSelectedMany")}` : t("noDrinksSelected")}</span>
                  {selectedCount > 0 && <strong>{formatCurrency(selectedTotal)}</strong>}
                </div>
                <div className="drinks-modal-actions">
                  <button type="button" className="drinks-modal-btn drinks-modal-btn--ghost" onClick={closeDrinksModal}>
                    {t("cancel")}
                  </button>
                  <button
                    type="button"
                    className="drinks-modal-btn drinks-modal-btn--primary"
                    disabled={selectedCount === 0}
                    onClick={confirmDrinksSelection}
                  >
                    {t("addToOrder")}
                  </button>
                </div>
              </footer>
            </article>
          </div>
        );
      })()}

      {/* ── Totem inline checkout (without pickup time/contact details) ─── */}
      {!loading && !error && (route === "/completa-ordine" || route === "/totem/completa-ordine") && isTotemLoggedIn && <TotemCheckoutPage />}

      {!loading && !error && route === "/completa-ordine" && !isTotemLoggedIn && <CheckoutPage />}

      {ordersBlockedModalOpen && (
        <div
          className="overlay modal-center orders-blocked-overlay"
          onClick={() => setOrdersBlockedModalOpen(false)}
        >
          <article
            className="info-modal orders-blocked-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="orders-blocked-icon" aria-hidden="true">
              <wa-icon name="ban" variant="solid"></wa-icon>
            </div>
            <h4 className="orders-blocked-title">{t("ordersBlockedTitle")}</h4>
            {appSettings.site.orders_blocked.reason.trim() ? (
              <p className="orders-blocked-reason">
                {appSettings.site.orders_blocked.reason.trim()}
              </p>
            ) : (
              <p className="orders-blocked-reason muted">
                {t("ordersBlockedDefaultReason")}
              </p>
            )}
            <div className="orders-blocked-actions">
              <button
                type="button"
                className="cta orders-blocked-close-btn"
                onClick={() => setOrdersBlockedModalOpen(false)}
              >
                {t("understood")}
              </button>
            </div>
          </article>
        </div>
      )}

      {galleryLightboxSrc && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={t("galleryTitle")}
          onClick={() => setGalleryLightboxSrc(null)}
        >
          <button
            type="button"
            className="gallery-lightbox-close"
              aria-label={t("close")}
            onClick={() => setGalleryLightboxSrc(null)}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
          <figure
            className="gallery-lightbox-figure"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={galleryLightboxSrc}
              alt={t("galleryTitle")}
              className="gallery-lightbox-img"
            />
          </figure>
        </div>
      )}

      {infoModalItem && (
        <div className="overlay" onClick={() => setInfoModalItem(null)}>
          <div className="info-modal" onClick={(e) => e.stopPropagation()}>
            <div className="info-modal-head">
              <h4>{infoModalParsed.cleanName}</h4>
              <button className="plain-link" onClick={() => setInfoModalItem(null)}>
                {t("close")}
              </button>
            </div>
            <div className="info-modal-product">
              <div className="info-modal-thumb">
                {infoModalItem.image_url ? (
                  <img src={resolveMediaSrc(infoModalItem.image_url)} alt={infoModalParsed.cleanName} className="info-modal-thumb-img" />
                ) : (
                  <span>IMG</span>
                )}
              </div>
              <div className="info-modal-content">
                <p>{translateDescription(infoModalItem.description) || t("descriptionAvailableInStore")}</p>
                <strong className="info-modal-price">{formatCurrency(infoModalItem.price)}</strong>
              </div>
            </div>
            <section className="info-modal-allergens">
              <h5>{t("allergensPresent")}</h5>
              {infoModalAllergens.length > 0 ? (
                <div className="info-modal-allergen-grid">
                  {infoModalAllergens.map((allergen) => (
                    <div key={`info-modal-allergen-${allergen.id}`} className="info-modal-allergen-item">
                      {allergen.icon_url ? (
                        <img src={allergen.icon_url} alt={getAllergenDisplayTitle(allergen.id, uiLanguage)} />
                      ) : (
                        <span className="allergen-fallback">{allergen.id}</span>
                      )}
                      <small>
                        {allergen.id}. {getAllergenDisplayTitle(allergen.id, uiLanguage)}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">{t("noAllergenSpecifiedForDish")}</p>
              )}
            </section>
            <div className="info-modal-actions">
              <button
                className="dish-add-btn"
                onClick={() => {
                  addDishToOrder(infoModalItem);
                  setInfoModalItem(null);
                }}
              >
                {t("add")}
              </button>
            </div>
          </div>
        </div>
      )}

      {menuItemVariantModal && (
        <div className="overlay modal-center" onClick={() => setMenuItemVariantModal(null)}>
          <article className="info-modal admin-modal public-variant-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setMenuItemVariantModal(null)}
              aria-label={t("close")}
            >
              <wa-icon name="xmark" variant="solid" aria-hidden="true"></wa-icon>
            </button>
            <p className="muted">
              <strong>{menuItemVariantModal.item.name}</strong>
            </p>
            <h4>{t("selectVariants")}</h4>
            <div className="admin-item-variant-public-list public-variant-poke-style">
              {getMenuItemVariants(menuItemVariantModal.item).map((variant) => {
                const limits = getVariantLimits(variant);
                const selection = menuItemVariantModal.selectedByVariantId[variant.id] ?? {};
                const totalSelected = countSelectedForVariant(selection);
                const isMulti = limits.max > 1;
                const remainingSlots = Math.max(0, limits.max - totalSelected);
                const validationStatus =
                  totalSelected < limits.min
                    ? "missing"
                    : totalSelected > limits.max
                    ? "overflow"
                    : "ok";
                const chipOptionsForWidth = variant.choices.map((c) => ({
                  name: translateDescription(c.name),
                  price: Math.max(0, Number(c.extra_price || 0))
                }));
                return (
                <section key={`public-variant-${variant.id}`} className={`admin-item-variant-public-group ${isMulti ? "is-multi" : "is-single"} ${validationStatus !== "ok" ? `is-${validationStatus}` : ""}`.trim()}>
                  <div className="admin-item-variant-public-head">
                  <h5>{translateDescription(variant.name)}</h5>
                    <small className="admin-item-variant-public-limits">
                      {isMulti ? (
                        <>
                          {t("selectedMax", { selected: String(totalSelected), max: String(limits.max) })}
                          {limits.min > 0 && limits.min !== limits.max && t("minPart", { min: String(limits.min) })}
                        </>
                      ) : limits.min > 0 ? (
                        <>{t("variantRequired")}</>
                      ) : (
                        <>{t("variantOptional")}</>
                      )}
                    </small>
                  </div>
                  {validationStatus === "missing" && (
                    <span className="admin-item-variant-public-status is-missing">
                      <wa-icon name="triangle-exclamation" variant="solid" aria-hidden="true"></wa-icon>
                      {limits.min - totalSelected === 1
                        ? t("variantSelectMore1")
                        : t("variantSelectMoreN", { n: String(limits.min - totalSelected) })}
                    </span>
                  )}
                  <div
                    className="option-grid option-grid--poke-builder"
                    style={
                      {
                        "--poke-chip-w": `${pokeOptionGridWidthCh(chipOptionsForWidth)}ch`
                      } as CSSProperties
                    }
                  >
                    {variant.choices.map((choice) => {
                      const qty = selection[choice.id] ?? 0;
                      const selected = qty > 0;
                      const extraPrice = Math.max(0, Number(choice.extra_price || 0));
                      const hasSurcharge = !choice.included && extraPrice > 0;
                      const handleIncrement = () => {
                            setMenuItemVariantModal((old) => {
                              if (!old) return old;
                          const current = old.selectedByVariantId[variant.id] ?? {};
                          if (isMulti) {
                            const total = Object.values(current).reduce((s, q) => s + (q > 0 ? q : 0), 0);
                            if (total >= limits.max) return old;
                            const currentQty = current[choice.id] ?? 0;
                              return {
                                ...old,
                              selectedByVariantId: {
                                ...old.selectedByVariantId,
                                [variant.id]: { ...current, [choice.id]: currentQty + 1 }
                              }
                            };
                          }
                          // Single: toggla la scelta (sostituisce)
                          return {
                            ...old,
                            selectedByVariantId: {
                              ...old.selectedByVariantId,
                              [variant.id]: { [choice.id]: 1 }
                            }
                          };
                        });
                      };
                      const handleDecrement = () => {
                        setMenuItemVariantModal((old) => {
                          if (!old) return old;
                          const current = old.selectedByVariantId[variant.id] ?? {};
                          const currentQty = current[choice.id] ?? 0;
                          if (currentQty <= 0) return old;
                          const nextChoices = { ...current };
                          if (currentQty === 1) delete nextChoices[choice.id];
                          else nextChoices[choice.id] = currentQty - 1;
                          return {
                            ...old,
                            selectedByVariantId: { ...old.selectedByVariantId, [variant.id]: nextChoices }
                          };
                        });
                      };
                      const canIncrement = !isMulti || (qty < limits.max && remainingSlots > 0);
                      return (
                        <div
                          key={`public-variant-choice-${variant.id}-${choice.id}`}
                          role="button"
                          tabIndex={0}
                          className={`option-chip ${hasSurcharge ? "option-chip--surcharge" : ""} ${selected ? "selected" : ""} ${!canIncrement && !selected ? "disabled" : ""}`.trim()}
                          onClick={() => {
                            if (selected) return;
                            if (!canIncrement) return;
                            handleIncrement();
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              if (selected) return;
                              if (!canIncrement) return;
                              handleIncrement();
                            }
                          }}
                        >
                          <span className="option-chip-label">
                            {hasSurcharge ? <OptionSurchargeCrownIcon /> : null}
                            {translateDescription(choice.name)}
                          </span>
                          <div className="option-chip-trailing">
                            {qty > 0 ? (
                              <span
                                className="chip-qty-pill"
                                role="group"
                                aria-label={`Quantità ${qty}`}
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  className="chip-qty-pill-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDecrement();
                                  }}
                                  aria-label={t("decreaseQty")}
                                >
                                  −
                        </button>
                                <span className="chip-qty-pill-num">{qty}</span>
                                <button
                                  type="button"
                                  className="chip-qty-pill-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (qty >= limits.max || remainingSlots <= 0) return;
                                    if (isMulti) handleIncrement();
                                  }}
                                  aria-label={t("increaseQty")}
                                  disabled={!isMulti || qty >= limits.max || remainingSlots <= 0}
                                >
                                  +
                                </button>
                              </span>
                            ) : (
                              <em className={hasSurcharge ? "chip-price-surcharge" : undefined}>
                                {hasSurcharge ? `+ ${formatCurrency(extraPrice)}` : ""}
                              </em>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
                );
              })}
            </div>
            {(() => {
              const baseCodes = Array.isArray(menuItemVariantModal.item.allergen_codes)
                ? menuItemVariantModal.item.allergen_codes
                : [];
              const variantCodes: number[] = [];
              for (const variant of getMenuItemVariants(menuItemVariantModal.item)) {
                const selection = menuItemVariantModal.selectedByVariantId[variant.id] ?? {};
                for (const choiceIdRaw of Object.keys(selection)) {
                  if ((selection[Number(choiceIdRaw)] ?? 0) <= 0) continue;
                  const selectedChoice = variant.choices.find((c) => c.id === Number(choiceIdRaw));
                  if (selectedChoice && Array.isArray(selectedChoice.allergen_codes)) {
                    variantCodes.push(...selectedChoice.allergen_codes);
                  }
                }
              }
              const allCodes = Array.from(new Set([...baseCodes, ...variantCodes])).sort((a, b) => a - b);
              if (allCodes.length === 0) return null;
              const displayed = ALLERGEN_OPTIONS.filter((option) => allCodes.includes(option.id));
              return (
                <section className="public-variant-allergens">
                  <h5 className="public-variant-allergens__title">{t("allergensPresent")}</h5>
                  <div className="public-variant-allergens__grid">
                    {displayed.map((allergen) => (
                      <span
                        key={`public-variant-allergen-${allergen.id}`}
                        className="public-variant-allergen-chip"
                        title={`${allergen.id}. ${getAllergenDisplayTitle(allergen.id, uiLanguage)}`}
                      >
                        {allergen.icon_url ? (
                          <img src={allergen.icon_url} alt={getAllergenDisplayTitle(allergen.id, uiLanguage)} />
                        ) : (
                          <span className="public-variant-allergen-chip__fallback">{allergen.id}</span>
                        )}
                        <small>
                          {allergen.id}. {getAllergenDisplayTitle(allergen.id, uiLanguage)}
                        </small>
                      </span>
              ))}
            </div>
                </section>
              );
            })()}
            <label className="field-label">
              <span>{t("orderNotes")}</span>
              <textarea
                placeholder={t("orderNotesPlaceholder")}
                value={menuItemVariantModal.note}
                readOnly={isTotemLoggedIn}
                className={isTotemLoggedIn && totemKbField === "modal_note" ? "totem-kb-active-input" : ""}
                onChange={isTotemLoggedIn ? undefined : (e) =>
                  setMenuItemVariantModal((old) => {
                    if (!old) return old;
                    return { ...old, note: e.target.value };
                  })
                }
                onPointerDown={isTotemLoggedIn ? (e) => { e.preventDefault(); setTotemKbField("modal_note"); setTotemKbCaps(false); } : undefined}
              />
            </label>
            <div className="admin-modal-actions">
              <span className="public-variant-total-price">{formatCurrency(getMenuItemVariantModalPricePreview())}</span>
              <button className="plain-link public-variant-cancel-btn" onClick={() => setMenuItemVariantModal(null)}>
                {t("cancel")}
              </button>
              <button
                className="cta"
                onClick={confirmMenuItemVariantSelection}
                disabled={(() => {
                  if (!menuItemVariantModal) return true;
                  for (const variant of getMenuItemVariants(menuItemVariantModal.item)) {
                    const limits = getVariantLimits(variant);
                    const total = countSelectedForVariant(menuItemVariantModal.selectedByVariantId[variant.id]);
                    if (total < limits.min || total > limits.max) return true;
                  }
                  return false;
                })()}
              >
                {t("addProduct")}
              </button>
            </div>
          </article>
        </div>
      )}

      {orderItemEditModal && (
        <div className="overlay modal-center" onClick={() => setOrderItemEditModal(null)}>
          <article className="info-modal admin-modal public-variant-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setOrderItemEditModal(null)}
              aria-label={t("close")}
            >
              <wa-icon name="xmark" variant="solid" aria-hidden="true"></wa-icon>
            </button>
            <h4>{t("editProduct")}</h4>
            {orderItemEditModal.mode === "menu_variant" && orderItemEditModal.menuItem && orderItemEditModal.selectedByVariantId && (
              <>
                <p className="muted">
                  <strong>{orderItemEditModal.menuItem.name}</strong>
                </p>
                <div className="admin-item-variant-public-list public-variant-poke-style">
                  {getMenuItemVariants(orderItemEditModal.menuItem).map((variant) => {
                    const limits = getVariantLimits(variant);
                    const selection = orderItemEditModal.selectedByVariantId![variant.id] ?? {};
                    const totalSelected = countSelectedForVariant(selection);
                    const isMulti = limits.max > 1;
                    const remainingSlots = Math.max(0, limits.max - totalSelected);
                    const validationStatus =
                      totalSelected < limits.min
                        ? "missing"
                        : totalSelected > limits.max
                        ? "overflow"
                        : "ok";
                    const chipOptionsForWidth = variant.choices.map((c) => ({
                      name: translateDescription(c.name),
                      price: Math.max(0, Number(c.extra_price || 0))
                    }));
                    return (
                    <section key={`edit-variant-${variant.id}`} className={`admin-item-variant-public-group ${isMulti ? "is-multi" : "is-single"} ${validationStatus !== "ok" ? `is-${validationStatus}` : ""}`.trim()}>
                      <div className="admin-item-variant-public-head">
                      <h5>{translateDescription(variant.name)}</h5>
                        <small className="admin-item-variant-public-limits">
                          {isMulti ? (
                            <>
                              Selezionati {totalSelected} / Max {limits.max}
                              {limits.min > 0 && limits.min !== limits.max && ` (Min ${limits.min})`}
                            </>
                          ) : limits.min > 0 ? (
                            <>Obbligatorio · Max 1</>
                          ) : (
                            <>Facoltativo · Max 1</>
                          )}
                        </small>
                      </div>
                      {validationStatus === "missing" && (
                        <span className="admin-item-variant-public-status is-missing">
                          <wa-icon name="triangle-exclamation" variant="solid" aria-hidden="true"></wa-icon>
                          {limits.min - totalSelected === 1
                            ? "Seleziona ancora 1 opzione"
                            : `Seleziona ancora ${limits.min - totalSelected} opzioni`}
                        </span>
                      )}
                      <div
                        className="option-grid option-grid--poke-builder"
                        style={
                          {
                            "--poke-chip-w": `${pokeOptionGridWidthCh(chipOptionsForWidth)}ch`
                          } as CSSProperties
                        }
                      >
                        {variant.choices.map((choice) => {
                          const qty = selection[choice.id] ?? 0;
                          const selected = qty > 0;
                          const extraPrice = Math.max(0, Number(choice.extra_price || 0));
                          const hasSurcharge = !choice.included && extraPrice > 0;
                          const handleIncrement = () => {
                                setOrderItemEditModal((old) => {
                                  if (!old || old.mode !== "menu_variant" || !old.selectedByVariantId) return old;
                              const current = old.selectedByVariantId[variant.id] ?? {};
                              if (isMulti) {
                                const total = Object.values(current).reduce((s, q) => s + (q > 0 ? q : 0), 0);
                                if (total >= limits.max) return old;
                                const currentQty = current[choice.id] ?? 0;
                                  return {
                                    ...old,
                                  selectedByVariantId: {
                                    ...old.selectedByVariantId,
                                    [variant.id]: { ...current, [choice.id]: currentQty + 1 }
                                  }
                                };
                              }
                              return {
                                ...old,
                                selectedByVariantId: {
                                  ...old.selectedByVariantId,
                                  [variant.id]: { [choice.id]: 1 }
                                }
                              };
                            });
                          };
                          const handleDecrement = () => {
                            setOrderItemEditModal((old) => {
                              if (!old || old.mode !== "menu_variant" || !old.selectedByVariantId) return old;
                              const current = old.selectedByVariantId[variant.id] ?? {};
                              const currentQty = current[choice.id] ?? 0;
                              if (currentQty <= 0) return old;
                              const nextChoices = { ...current };
                              if (currentQty === 1) delete nextChoices[choice.id];
                              else nextChoices[choice.id] = currentQty - 1;
                              return {
                                ...old,
                                selectedByVariantId: { ...old.selectedByVariantId, [variant.id]: nextChoices }
                              };
                            });
                          };
                          const canIncrement = !isMulti || (qty < limits.max && remainingSlots > 0);
                          return (
                            <div
                              key={`edit-choice-${variant.id}-${choice.id}`}
                              role="button"
                              tabIndex={0}
                              className={`option-chip ${hasSurcharge ? "option-chip--surcharge" : ""} ${selected ? "selected" : ""} ${!canIncrement && !selected ? "disabled" : ""}`.trim()}
                              onClick={() => {
                                if (selected) return;
                                if (!canIncrement) return;
                                handleIncrement();
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  if (selected) return;
                                  if (!canIncrement) return;
                                  handleIncrement();
                                }
                              }}
                            >
                              <span className="option-chip-label">
                                {hasSurcharge ? <OptionSurchargeCrownIcon /> : null}
                                {translateDescription(choice.name)}
                              </span>
                              <div className="option-chip-trailing">
                                {qty > 0 ? (
                                  <span
                                    className="chip-qty-pill"
                                    role="group"
                                    aria-label={`Quantità ${qty}`}
                                    onClick={(e) => e.stopPropagation()}
                                    onKeyDown={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      className="chip-qty-pill-btn"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDecrement();
                                      }}
                                      aria-label={t("decreaseQty")}
                                    >
                                      −
                            </button>
                                    <span className="chip-qty-pill-num">{qty}</span>
                                    <button
                                      type="button"
                                      className="chip-qty-pill-btn"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (qty >= limits.max || remainingSlots <= 0) return;
                                        if (isMulti) handleIncrement();
                                      }}
                                      aria-label={t("increaseQty")}
                                      disabled={!isMulti || qty >= limits.max || remainingSlots <= 0}
                                    >
                                      +
                                    </button>
                                  </span>
                                ) : (
                                  <em className={hasSurcharge ? "chip-price-surcharge" : undefined}>
                                    {hasSurcharge ? `+ ${formatCurrency(extraPrice)}` : ""}
                                  </em>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                    );
                  })}
                </div>
                {(() => {
                  const baseCodes = Array.isArray(orderItemEditModal.menuItem.allergen_codes)
                    ? orderItemEditModal.menuItem.allergen_codes
                    : [];
                  const variantCodes: number[] = [];
                  for (const variant of getMenuItemVariants(orderItemEditModal.menuItem)) {
                    const selection = orderItemEditModal.selectedByVariantId![variant.id] ?? {};
                    for (const choiceIdRaw of Object.keys(selection)) {
                      if ((selection[Number(choiceIdRaw)] ?? 0) <= 0) continue;
                      const selectedChoice = variant.choices.find((c) => c.id === Number(choiceIdRaw));
                      if (selectedChoice && Array.isArray(selectedChoice.allergen_codes)) {
                        variantCodes.push(...selectedChoice.allergen_codes);
                      }
                    }
                  }
                  const allCodes = Array.from(new Set([...baseCodes, ...variantCodes])).sort((a, b) => a - b);
                  if (allCodes.length === 0) return null;
                  const displayed = ALLERGEN_OPTIONS.filter((option) => allCodes.includes(option.id));
                  return (
                    <section className="public-variant-allergens">
                      <h5 className="public-variant-allergens__title">{t("allergensPresent")}</h5>
                      <div className="public-variant-allergens__grid">
                        {displayed.map((allergen) => (
                          <span
                            key={`edit-variant-allergen-${allergen.id}`}
                            className="public-variant-allergen-chip"
                            title={`${allergen.id}. ${getAllergenDisplayTitle(allergen.id, uiLanguage)}`}
                          >
                            {allergen.icon_url ? (
                              <img src={allergen.icon_url} alt={getAllergenDisplayTitle(allergen.id, uiLanguage)} />
                            ) : (
                              <span className="public-variant-allergen-chip__fallback">{allergen.id}</span>
                            )}
                            <small>
                              {allergen.id}. {getAllergenDisplayTitle(allergen.id, uiLanguage)}
                            </small>
                          </span>
                  ))}
                </div>
                    </section>
                  );
                })()}
                <label className="field-label">
                  <span>Note</span>
                  <textarea
                    placeholder={t("orderNotesPlaceholder")}
                    value={orderItemEditModal.note || ""}
                    readOnly={isTotemLoggedIn}
                    className={isTotemLoggedIn && totemKbField === "edit_note" ? "totem-kb-active-input" : ""}
                    onPointerDown={isTotemLoggedIn ? (e) => {
                      e.preventDefault();
                      setTotemKbField("edit_note");
                      setTotemKbCaps(false);
                    } : undefined}
                    onChange={isTotemLoggedIn ? undefined : (e) =>
                      setOrderItemEditModal((old) => {
                        if (!old || old.mode !== "menu_variant") return old;
                        return { ...old, note: e.target.value };
                      })
                    }
                  />
                </label>
              </>
            )}
            {orderItemEditModal.mode === "poke" && orderItemEditModal.pokeBuilder && orderItemEditModal.selectedByGroup && (() => {
              const pokeBuilder = orderItemEditModal.pokeBuilder!;
              const selectedByGroup = orderItemEditModal.selectedByGroup!;
              type GroupValidation =
                | { status: "ok"; min: number; max: number; selected: number }
                | { status: "missing"; min: number; max: number; selected: number; missing: number }
                | { status: "overflow"; min: number; max: number; selected: number; overflow: number };
              const groupValidations = new Map<number, GroupValidation>();
              const invalidGroupLabels: { label: string; status: "missing" | "overflow"; delta: number }[] = [];
              for (const group of pokeBuilder.groups) {
                if (isBeverageGroupName(group.name)) continue;
                const limits = getOrderEditGroupEffectiveLimits(pokeBuilder, group.id);
                const selected = getOrderEditPokeSelectionCount(pokeBuilder, selectedByGroup, group.id);
                if (limits.max > 0 && selected > limits.max) {
                  const overflow = selected - limits.max;
                  groupValidations.set(group.id, { status: "overflow", min: limits.min, max: limits.max, selected, overflow });
                  invalidGroupLabels.push({ label: getOrderEditPhaseLabel(pokeBuilder, group.id), status: "overflow", delta: overflow });
                } else if (selected < limits.min) {
                  const missing = limits.min - selected;
                  groupValidations.set(group.id, { status: "missing", min: limits.min, max: limits.max, selected, missing });
                  invalidGroupLabels.push({ label: getOrderEditPhaseLabel(pokeBuilder, group.id), status: "missing", delta: missing });
                } else {
                  groupValidations.set(group.id, { status: "ok", min: limits.min, max: limits.max, selected });
                }
              }
              const hasErrors = invalidGroupLabels.length > 0;
              return (
              <>
                {pokeBuilderItemsPublic.length > 1 ? (
                  <div className="order-edit-poke-size-row">
                    <span className="order-edit-poke-size-label">Dimensione</span>
                    <div className="order-edit-poke-size-options">
                      {[...pokeBuilderItemsPublic]
                        .sort((a, b) => a.price - b.price || a.id - b.id)
                        .map((sizeBuilder) => {
                          const selected = sizeBuilder.id === orderItemEditModal.pokeBuilder!.id;
                          return (
                            <button
                              key={`order-edit-size-${sizeBuilder.id}`}
                              type="button"
                              className={`order-edit-poke-size-btn ${selected ? "selected" : ""}`.trim()}
                              onClick={() => changeOrderEditPokeBuilder(sizeBuilder.id)}
                            >
                              <span className="order-edit-poke-size-name">{sizeBuilder.name}</span>
                              <span className="order-edit-poke-size-price">{formatCurrency(Number(sizeBuilder.price || 0))}</span>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ) : (
                <p className="muted">
                  <strong>{orderItemEditModal.pokeBuilder.name}</strong>
                </p>
                )}
                {hasErrors && (
                  <div className="order-edit-poke-alert" role="alert">
                    <wa-icon name="triangle-exclamation" variant="solid" aria-hidden="true"></wa-icon>
                    <div className="order-edit-poke-alert-body">
                      <strong>{t("pokeMissingTitle")}</strong>
                      <ul>
                        {invalidGroupLabels.map((entry, idx) => (
                          <li key={`order-edit-alert-${idx}`}>
                            <span className="order-edit-poke-alert-phase">{entry.label}:</span>{" "}
                            {entry.status === "missing"
                              ? t("variantSelectMoreN", { n: String(entry.delta) })
                              : t("variantSelectMoreN", { n: String(entry.delta) })}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                <label className="field-label poke-note-field" style={{ display: "block", margin: "8px 0" }}>
                  <span>{t("pokeNoteLabel")}</span>
                  <textarea
                    placeholder={t("pokeNotePlaceholder")}
                    value={orderItemEditModal.note || ""}
                    maxLength={200}
                    rows={2}
                    style={{ width: "100%", resize: "vertical" }}
                    readOnly={isTotemLoggedIn}
                    className={isTotemLoggedIn && totemKbField === "edit_note" ? "totem-kb-active-input" : ""}
                    onPointerDown={isTotemLoggedIn ? (e) => {
                      e.preventDefault();
                      setTotemKbField("edit_note");
                      setTotemKbCaps(false);
                    } : undefined}
                    onChange={isTotemLoggedIn ? undefined : (e) =>
                      setOrderItemEditModal((old) => {
                        if (!old || old.mode !== "poke") return old;
                        return { ...old, note: e.target.value };
                      })
                    }
                  />
                </label>
                <div className="order-edit-poke-groups">
                  {pokeBuilder.groups.filter((group) => !isBeverageGroupName(group.name)).map((group) => {
                    const validation = groupValidations.get(group.id);
                    const limits = { min: validation?.min ?? 0, max: validation?.max ?? 0 };
                    const groupClassNames = [
                      "order-edit-poke-group",
                      validation?.status === "missing" ? "is-missing" : "",
                      validation?.status === "overflow" ? "is-overflow" : ""
                    ]
                      .filter(Boolean)
                      .join(" ");
                        return (
                    <section key={`edit-poke-group-${group.id}`} className={groupClassNames}>
                      <div className="order-edit-poke-group-head">
                        <h5>{getOrderEditPhaseLabel(pokeBuilder, group.id)}</h5>
                        <small>
                          {Number.isFinite(limits.max) ? `Min ${limits.min} - Max ${limits.max}` : `Min ${limits.min}`}
                        </small>
                      </div>
                      {validation && validation.status !== "ok" && (
                        <span
                          className={`order-edit-poke-group-status ${
                            validation.status === "missing" ? "is-missing" : "is-overflow"
                          }`}
                        >
                          <wa-icon name="triangle-exclamation" variant="solid" aria-hidden="true"></wa-icon>
                          {validation.status === "missing"
                            ? `Aggiungi ${validation.missing} ${validation.missing === 1 ? "ingrediente" : "ingredienti"}`
                            : `Rimuovi ${validation.overflow} ${validation.overflow === 1 ? "ingrediente" : "ingredienti"}`}
                        </span>
                      )}
                      <div className="order-edit-poke-options">
                        {group.options.map((option) => {
                          const qty = selectedByGroup?.[group.id]?.[option.id] ?? 0;
                          const hasExtra = Number(option.price || 0) > 0;
                          return (
                            <div
                              key={`edit-poke-option-${group.id}-${option.id}`}
                              className={`order-edit-poke-option ${qty > 0 ? "selected" : ""}`.trim()}
                            >
                              <span>{option.name}</span>
                              <div className="order-edit-poke-option-actions">
                                {hasExtra && <span className="order-edit-poke-option-price">+{formatCurrency(Number(option.price || 0))}</span>}
                                <button type="button" className="qty-text-action" onClick={() => editPokeDecrementOption(group.id, option.id)}>
                                  -
                                </button>
                                <small>{qty}</small>
                                <button
                                  type="button"
                                  className="qty-text-action"
                                  onClick={() => editPokeIncrementOption(group.id, option.id)}
                                  disabled={option.is_out_of_stock}
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                    );
                  })}
                </div>
              </>
              );
            })()}
            <div className="admin-modal-actions order-edit-modal-actions">
              <span className="public-variant-total-price">{formatCurrency(getOrderItemEditPricePreview())}</span>
              <button className="plain-link public-variant-cancel-btn" onClick={() => setOrderItemEditModal(null)}>
                {t("cancel")}
              </button>
              <button className="cta" onClick={saveOrderItemEdit} disabled={!isOrderEditValid}>
                {t("saveChanges")}
              </button>
            </div>
          </article>
        </div>
      )}

      {pokeSizeChangeModal && (() => {
        const { nextBuilder, draftSelectedByGroup } = pokeSizeChangeModal;
        const overflowGroups = nextBuilder.groups
          .filter((group) => !isUnlimitedPokeGroup(group.name))
          .map((group) => {
            const max = Math.max(0, Number(group.force_max || 0));
            const selectionMap = draftSelectedByGroup[group.id] ?? {};
            const selected = countSelectionsForGroup(selectionMap);
            const toRemove = Math.max(0, selected - max);
            return { group, max, selected, toRemove, selectionMap };
          })
          .filter((entry) => entry.toRemove > 0);
        const hasOverflow = overflowGroups.length > 0;
        return (
          <div className="overlay modal-center poke-size-change-overlay" onClick={() => setPokeSizeChangeModal(null)}>
            <article className="info-modal admin-modal poke-size-change-modal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPokeSizeChangeModal(null)}
                aria-label={t("close")}
              >
                <wa-icon name="xmark" variant="solid" aria-hidden="true"></wa-icon>
              </button>
              <h4>Cambia dimensione</h4>
              <p className="muted poke-size-change-hint">
                Cambiando dimensione in <strong>{nextBuilder.name}</strong> devi eliminare alcuni ingredienti per rispettare i nuovi limiti.
              </p>
              <div className="poke-size-change-list">
                {overflowGroups.map(({ group, max, selected, toRemove, selectionMap }) => (
                  <section key={`size-change-group-${group.id}`} className="poke-size-change-group">
                    <div className="poke-size-change-group-head">
                      <h5>{getOrderEditPhaseLabel(nextBuilder, group.id)}</h5>
                      <span className="poke-size-change-counts">
                        Selezionati {selected} / Max {max}
                      </span>
                    </div>
                    <span className="poke-size-change-badge">
                      <wa-icon name="triangle-exclamation" variant="solid" aria-hidden="true"></wa-icon>
                      Da eliminare: {toRemove}
                    </span>
                    <div className="poke-size-change-options">
                      {Object.entries(selectionMap)
                        .filter(([, qty]) => qty > 0)
                        .map(([optionIdRaw, qty]) => {
                          const optionId = Number(optionIdRaw);
                          const option = group.options.find((entry) => entry.id === optionId);
                          if (!option) return null;
                          return (
                            <div key={`size-change-option-${group.id}-${optionId}`} className="poke-size-change-option">
                              <span className="poke-size-change-option-name">{option.name}</span>
                              <div className="poke-size-change-option-actions">
                                <button
                                  type="button"
                                  className="qty-text-action"
                                  aria-label={`Rimuovi ${option.name}`}
                                  onClick={() => decrementPokeSizeChangeOption(group.id, optionId)}
                                >
                                  -
                                </button>
                                <small>{qty}</small>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </section>
                ))}
              </div>
              <div className="admin-modal-actions poke-size-change-actions">
                <button className="plain-link public-variant-cancel-btn" onClick={() => setPokeSizeChangeModal(null)}>
                  Annulla
                </button>
                <button
                  className="cta"
                  onClick={confirmPokeSizeChange}
                  disabled={hasOverflow}
                >
                  Conferma
                </button>
              </div>
            </article>
          </div>
        );
      })()}

      {!isTableOrderMode && !isTotemLoggedIn && (
        <section className="final-cta-fullbleed">
          <div className="container final-cta-inner">
            <div className="final-cta-text">
              <p className="section-kicker final-kicker">{t("visitKicker")}</p>
              <h2 className="final-headline">{t("visitTitle")}</h2>
              <p className="final-body">{t("visitBody")}</p>
            </div>
            <div className="final-cta-actions">
              <a
                className="phone-cta home-blob-btn home-blob-btn--yellow"
                href={`tel:${businessPhone}`}
              >
                <span className="home-blob-btn__label">
                  <i className="fa-solid fa-phone" aria-hidden="true"></i>
                  <span>{t("callUs")}</span>
                </span>
                <span className="home-blob-btn__inner" aria-hidden="true">
                  <span className="home-blob-btn__blobs">
                    <span className="home-blob-btn__blob"></span>
                    <span className="home-blob-btn__blob"></span>
                    <span className="home-blob-btn__blob"></span>
                    <span className="home-blob-btn__blob"></span>
                  </span>
                </span>
              </a>
                <button className="menu-cta menu-cta-outline-white home-blob-btn" onClick={goToMenuPage}>
                <span className="home-blob-btn__label">{t("goToMenu")}</span>
                <span className="home-blob-btn__inner" aria-hidden="true">
                  <span className="home-blob-btn__blobs">
                    <span className="home-blob-btn__blob"></span>
                    <span className="home-blob-btn__blob"></span>
                    <span className="home-blob-btn__blob"></span>
                    <span className="home-blob-btn__blob"></span>
                  </span>
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {!isTableOrderMode && !isTotemLoggedIn && (
        <footer className="site-footer">
          <div className="container footer-grid">
            <div>
              {isPokeManagerMarketingPortal && isDefaultTenantLogo ? (
                <div className="footer-brand-wordmark">{publicBrandLabel}</div>
              ) : (
                <img src={resolvedLogoUrl} alt={publicBrandLabel} className="footer-brand-logo" />
              )}
              <p>{t("aboutHighlight")}</p>
            </div>
            <div>
              <h5>{t("callUs")}</h5>
              <p>{businessAddress}</p>
              <a href={`tel:${businessPhone}`}>{businessPhone}</a>
            </div>
            <div>
              <h5>{t("menu")}</h5>
              <button className="plain-link" onClick={() => goTo("/")}>
                {t("home")}
              </button>
              <button className="plain-link" onClick={goToMenuPage}>
                {t("menu")}
              </button>
            </div>
            {(PRIVACY_POLICY_URL || COOKIE_POLICY_URL) && (
              <div className="footer-privacy-links">
                <h5>Privacy</h5>
                {PRIVACY_POLICY_URL && (
                  <a href={PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer">Privacy Policy</a>
                )}
                {COOKIE_POLICY_URL && (
                  <a href={COOKIE_POLICY_URL} target="_blank" rel="noopener noreferrer">Cookie Policy</a>
                )}
              </div>
            )}
          </div>
        </footer>
      )}
      {/* Modal allergeni per piatto — ordine tavolo (z-index massimo, fuori da qualsiasi stacking context) */}
      {isTableOrderMode && tableAllergenModalOpen && <TableAllergenModal />}
      {(tableValidating || publicActionPending) && (
        <div
          className={tableValidating ? "page-loading-overlay" : "page-loading-overlay action-pending-overlay"}
          aria-live="polite"
          aria-busy="true"
        >
          <span className="page-loading-spinner page-loading-spinner-lg" aria-hidden="true" />
        </div>
      )}
    </div>
    </>
    </ShellProvider>
  );
}
