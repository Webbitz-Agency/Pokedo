import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { formatCurrency, isNetworkError, publicApi, resolveMediaSrc } from "../api";
import { isPokeManagerMarketingPortal } from "../portal";
import type { UiLanguage } from "../i18n";
import { translateText } from "../i18n";
import type { MenuItem, MenuCategory, CartItem, PokeSummaryLinePart, PokeSummaryRowModel, BuilderItem, Order, Route, AppSettings, BeverageOption } from "../types";
import { ORDER_STORAGE_PUBLIC_KEY, PUBLIC_FILTERS_STORAGE_KEY, UI_LANGUAGE_STORAGE_KEY, HERO_PHASE_PROGRESS_THRESHOLDS, HERO_TRAIL_DRAW_MS, HERO_TRAIL_CYCLE_MS, PICKUP_PREP_BUFFER_MINUTES, PICKUP_HOUR_ASAP_VALUE, DEFAULT_APP_SETTINGS } from "../constants";
import { extractAllergenCodesFromName, clampCourse, hhmmToMinutes, getTodayIsoDate, getMinutesOfDayFromDate, detectRoute, getTableNumberFromPath, getTableOrderStorageKey, getTableGuestStorageScope, getTableGuestSessionStorageKey, getTableGuestNameStorageKey, getTableGuestCountStorageKey, readPublicFiltersFromStorage, isBeverageGroupName, readOrderItemsFromStorage, goTo, formatDateDdMmYyyy, cleanPhaseDisplayName, normalizeAppSettings, parseTimeToMinutes, sanitizeAllergenCodes, filterMenuItemVariantsForAllFilters, menuItemVisibleInPublicFilters, getTagRuleKey, matchesAdditionalFilterTags } from "../lib/helpers";
import { OptionSurchargeCrownIcon } from "../components/OptionSurchargeCrownIcon";
import { ALLERGEN_OPTIONS, getAllergenTitleByCode } from "../components/allergen-icons";
import pokedoLogo from "../pokedoLogo.png";
// CTA 3D hover: decommentare quando riattivi ./Poke3DHoverButton.tsx
// import Poke3DHoverButton from "../components/Poke3DHoverButton";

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
export function useShellState() {
  const [route, setRoute] = useState<Route>(detectRoute(`${window.location.pathname}${window.location.search}`));
  const [navigationTick, setNavigationTick] = useState(0);
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(UI_LANGUAGE_STORAGE_KEY);
      return saved === "en" || saved === "de" || saved === "es" || saved === "fr" || saved === "zh" || saved === "ja" || saved === "it"
        ? saved
        : "it";
    } catch {
      return "it";
    }
  });
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [totemLangMenuOpen, setTotemLangMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [routeOverlayLoading, setRouteOverlayLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [homeHeroSlide, setHomeHeroSlide] = useState(0);
  const [saving, setSaving] = useState(false);
  // Overlay di attesa per le azioni pubbliche (ingresso tavolo, invio ordine):
  // blocca i tap ripetuti finché la richiesta non è conclusa.
  const [publicActionPending, setPublicActionPending] = useState(false);
  const [tableValidating, setTableValidating] = useState(false);

  function setPublicSaving(on: boolean) {
    setSaving(on);
    setPublicActionPending(on);
  }

  // ── Totem mode ──────────────────────────────────────────────────────────────
  const [isTotemLoggedIn, setIsTotemLoggedIn] = useState<boolean>(() => {
    try { return window.sessionStorage.getItem("pokedo_totem_auth") === "1"; } catch { return false; }
  });
  const [totemPasswordInput, setTotemPasswordInput] = useState("");
  const [totemLoginError, setTotemLoginError] = useState("");
  const [totemLoginBusy, setTotemLoginBusy] = useState(false);
  const [totemOrderSuccess, setTotemOrderSuccess] = useState(false);
  const [totemPickupChoice, setTotemPickupChoice] = useState<"now" | "later" | null>(null);
  const [totemKbField, setTotemKbField] = useState<"first_name" | "last_name" | "phone" | "order_note" | "modal_note" | "edit_note" | "poke_note" | null>(null);
  const [totemKbCaps, setTotemKbCaps] = useState(true);
  const [dishAllergenMap, setDishAllergenMap] = useState<Record<number, number[]>>({});
  const [tableAllergenModalOpen, setTableAllergenModalOpen] = useState(false);
  const [pendingTableOrderSubmit, setPendingTableOrderSubmit] = useState(false);
  // ────────────────────────────────────────────────────────────────────────────

  const [settingsNotice, setSettingsNotice] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [settingsNoticeVisible, setSettingsNoticeVisible] = useState(false);
  const settingsNoticeHideTimer = useRef<number | null>(null);
  const settingsNoticeRemoveTimer = useRef<number | null>(null);

  const [home, setHome] = useState<any>(null);
  const [menu, setMenu] = useState<{ categories: MenuCategory[] } | null>(null);
  const [pokeRules, setPokeRules] = useState<{ builder_items: BuilderItem[] } | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [ordersBlockedModalOpen, setOrdersBlockedModalOpen] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);

  const [menuItemVariantModal, setMenuItemVariantModal] = useState<{
    item: MenuItem;
    selectedByVariantId: Record<number, Record<number, number>>;
    note: string;
  } | null>(null);
  const [orderItemEditModal, setOrderItemEditModal] = useState<{
    cartItemId: number;
    mode: "menu_variant" | "poke";
    menuItem?: MenuItem;
    selectedByVariantId?: Record<number, Record<number, number>>;
    note?: string;
    pokeBuilder?: BuilderItem;
    selectedByGroup?: Record<number, Record<number, number>>;
  } | null>(null);
  const [pokeSizeChangeModal, setPokeSizeChangeModal] = useState<{
    nextBuilder: BuilderItem;
    draftSelectedByGroup: Record<number, Record<number, number>>;
  } | null>(null);
  const [publicExcludedAllergens, setPublicExcludedAllergens] = useState<number[]>(
    () => readPublicFiltersFromStorage().excludedAllergens
  );
  const [publicActiveFilterTags, setPublicActiveFilterTags] = useState<string[]>(
    () => readPublicFiltersFromStorage().activeFilterTags
  );
  const [orderItems, setOrderItems] = useState<Record<number, CartItem>>(() =>
    readOrderItemsFromStorage(ORDER_STORAGE_PUBLIC_KEY)
  );
  const [orderStorageKey, setOrderStorageKey] = useState(ORDER_STORAGE_PUBLIC_KEY);
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderClosing, setOrderClosing] = useState(false);
  const [drinksModalOpen, setDrinksModalOpen] = useState(false);
  const [drinksModalSelections, setDrinksModalSelections] = useState<Record<number, number>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pokeStoryInfoModalOpen, setPokeStoryInfoModalOpen] = useState<number | null>(null);
  /* Lightbox per la galleria home: la stringa è l'URL dell'immagine clickata.
     Null = chiuso. Vedi sezione `.gallery-strip-v2` e il blocco di chiusura
     nel return del componente (ESC / click backdrop / pulsante chiudi). */
  const [galleryLightboxSrc, setGalleryLightboxSrc] = useState<string | null>(null);
  const [infoModalItem, setInfoModalItem] = useState<MenuItem | null>(null);

  const [selectedBuilderId, setSelectedBuilderId] = useState<number | null>(null);
  const [pokeFlowStep, setPokeFlowStep] = useState(0);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<number, Record<number, number>>>({});
  const [pokeLimitMessage, setPokeLimitMessage] = useState("");
  const [pokeAddedMessage, setPokeAddedMessage] = useState("");
  const [pokeActionMessage, setPokeActionMessage] = useState("");
  const [pokeMaxVisitedStep, setPokeMaxVisitedStep] = useState(0);
  // Nota libera scritta nella fase Bevande: finisce nei dettagli della poke ("Note: ...")
  const [pokeBuilderNote, setPokeBuilderNote] = useState("");
  const pokeLimitTimerRef = useRef<number | null>(null);
  const pokeActionTimerRef = useRef<number | null>(null);
  const pokeProgressRef = useRef<HTMLDivElement | null>(null);
  const pokeStoryRef = useRef<HTMLElement | null>(null);
  const aboutStripRef = useRef<HTMLElement | null>(null);
  const [menuCheckoutStep, setMenuCheckoutStep] = useState(1);
  const [menuCheckoutMessage, setMenuCheckoutMessage] = useState("");
  const [menuCheckoutCompleted, setMenuCheckoutCompleted] = useState(false);
  const [pickupNowTick, setPickupNowTick] = useState<Date>(() => new Date());
  const [customerTouched, setCustomerTouched] = useState({ phone: false, email: false });
  const [tableOrderSuccessOpen, setTableOrderSuccessOpen] = useState(false);
  const [tableOrderNumber, setTableOrderNumber] = useState<string | null>(() => {
    try {
      return window.sessionStorage.getItem("pokedo_table_number");
    } catch {
      return null;
    }
  });
  const [tableGuestSessionId, setTableGuestSessionId] = useState("");
  const [tableGuestTableSessionId, setTableGuestTableSessionId] = useState<number | null>(null);
  const [tableGuestName, setTableGuestName] = useState("");
  const [tableGuestInput, setTableGuestInput] = useState("");
  const [tableGuestCount, setTableGuestCount] = useState(1);
  const [tableGuestsList, setTableGuestsList] = useState<string[]>([]);
  const [tableApiCoverRule, setTableApiCoverRule] = useState<{ name: string; cost_pp: number } | null>(null);
  const [tableGuestModalOpen, setTableGuestModalOpen] = useState(false);
  const [tableGuestPendingName, setTableGuestPendingName] = useState(false);
  const [tableAccessRevoked, setTableAccessRevoked] = useState(false);
  const [menuAllergenAccordionOpen, setMenuAllergenAccordionOpen] = useState(false);
  const [pokeAllergenAccordionOpen, setPokeAllergenAccordionOpen] = useState(false);
  const [pokeSummaryModalOpen, setPokeSummaryModalOpen] = useState(false);
  const [pokeExtraPrompt, setPokeExtraPrompt] = useState<{
    phaseLabel: string;
    nextStepWithExtra: number;
    nextStepSkipExtra: number;
  } | null>(null);
  const [mobilePokeSummarySheetOpen, setMobilePokeSummarySheetOpen] = useState(false);
  const [draggingOrderItemId, setDraggingOrderItemId] = useState<number | null>(null);
  const [menuCheckoutForm, setMenuCheckoutForm] = useState({
    pickup_date: getTodayIsoDate(),
    pickup_hour: "",
    pickup_minute: "",
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
    order_note: "",
    customer_allergen_codes: [] as number[]
  });
  // true dopo che l'utente ha scelto manualmente la data di ritiro:
  // disattiva il riallineamento automatico alla prima data disponibile.
  const pickupDateTouchedRef = useRef(false);
  // Banner mostrato quando l'utente sceglie una data non ordinabile
  // (giorno di chiusura, oppure oggi senza più orari disponibili).
  const [pickupDateNotice, setPickupDateNotice] = useState("");
  const [dynamicDescriptionMap, setDynamicDescriptionMap] = useState<Record<string, string>>(() => {
    try {
      const raw = window.localStorage.getItem("pokedo_translation_cache");
      if (raw) return JSON.parse(raw) as Record<string, string>;
    } catch { /* ignore */ }
    return {};
  });
  const phaseLabelMap = useMemo(
    () => ({
      base: appSettings.site.poke_phase_labels.base || translateText(uiLanguage, "phase_base"),
      proteine: appSettings.site.poke_phase_labels.proteine || translateText(uiLanguage, "phase_proteins"),
      green: appSettings.site.poke_phase_labels.green || translateText(uiLanguage, "phase_green"),
      salsa: appSettings.site.poke_phase_labels.salsa || translateText(uiLanguage, "phase_sauces"),
      crunchy: appSettings.site.poke_phase_labels.crunchy || translateText(uiLanguage, "phase_crunchy")
    }),
    [appSettings, uiLanguage]
  );
  const t = (key: string, vars?: Record<string, string | number>) => {
    if (key === "phase_base") return phaseLabelMap.base;
    if (key === "phase_proteins") return phaseLabelMap.proteine;
    if (key === "phase_green") return phaseLabelMap.green;
    if (key === "phase_sauces") return phaseLabelMap.salsa;
    if (key === "phase_crunchy") return phaseLabelMap.crunchy;
    return translateText(uiLanguage, key, vars);
  };
  const resolvedLogoUrl = resolveMediaSrc(appSettings.activity.logo_url) || pokedoLogo;
  const isDefaultTenantLogo = !String(appSettings.activity.logo_url ?? "").trim();
  const publicBrandLabel = isPokeManagerMarketingPortal
    ? "PokeManager"
    : appSettings.activity.business_name || "Pokedo";
  const businessPhone = appSettings.activity.business_phone || DEFAULT_APP_SETTINGS.activity.business_phone;
  const businessAddress = appSettings.activity.address || home?.restaurant?.address || DEFAULT_APP_SETTINGS.activity.address;
  const translateDescription = (value?: string | null) => {
    const text = String(value ?? "").trim();
    if (!text) return "";
    if (uiLanguage === "it") return text;
    return dynamicDescriptionMap[`${uiLanguage}::${text}`] ?? text;
  };

  useEffect(() => {
    const onPop = () => {
      setRoute(detectRoute(`${window.location.pathname}${window.location.search}`));
      setNavigationTick((prev) => prev + 1);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const onNavigateStart = () => setRouteOverlayLoading(true);
    window.addEventListener("app:navigate-start", onNavigateStart as EventListener);
    return () => window.removeEventListener("app:navigate-start", onNavigateStart as EventListener);
  }, []);

  useEffect(() => {
    if (pokeStoryInfoModalOpen === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPokeStoryInfoModalOpen(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pokeStoryInfoModalOpen]);

  /* Gallery lightbox: ESC chiude il modale + scroll-lock sul body finché
     aperto (impedisce lo scroll della pagina sotto al modale). */
  useEffect(() => {
    if (galleryLightboxSrc === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGalleryLightboxSrc(null);
    };
    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [galleryLightboxSrc]);

  useEffect(() => {
    return () => {
      if (settingsNoticeHideTimer.current) window.clearTimeout(settingsNoticeHideTimer.current);
      if (settingsNoticeRemoveTimer.current) window.clearTimeout(settingsNoticeRemoveTimer.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (route !== "/amministrazione") return;
    const base =
      (import.meta.env.VITE_POKEMANAGER_ORIGIN as string | undefined)?.trim().replace(/\/$/, "") ||
      "http://127.0.0.1:5174";
    const q = window.location.search || "";
    const h = window.location.hash || "";
    window.location.replace(`${base}/login${q}${h}`);
  }, [route]);

  useEffect(() => {
    const tableFromPath = getTableNumberFromPath(window.location.pathname);
    if (!tableFromPath) {
      setTableOrderNumber(null);
      setTableValidating(false);
      return;
    }
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = params.get("code")?.trim() ?? "";
    const storageKey = `pokedo_table_code_${tableFromPath}`;
    let storedCode = "";
    try {
      storedCode = window.sessionStorage.getItem(storageKey)?.trim() || "";
    } catch {
      storedCode = "";
    }
    // Fallback al codice già salvato in questa sessione: una navigazione
    // interna che perde il ?code dall'URL non deve buttare fuori dal tavolo.
    const codeToTry = codeFromUrl || storedCode;
    if (!codeToTry) {
      setTableOrderNumber(null);
      setTableValidating(false);
      goTo("/menu");
      return;
    }
    const alreadyValidated = Boolean(storedCode) && storedCode === codeToTry;
    // Overlay bloccante solo al primo ingresso dal QR: alle navigazioni
    // successive la ri-validazione gira in background senza congelare i tap.
    if (!alreadyValidated) setTableValidating(true);
    (async () => {
      try {
        await publicApi.validateTableAccess({ table_number: tableFromPath, access_code: codeToTry });
        if (cancelled) return;
        setTableOrderNumber(tableFromPath);
        try {
          window.sessionStorage.setItem("pokedo_table_number", tableFromPath);
          window.sessionStorage.setItem(storageKey, codeToTry);
        } catch {
          // noop
        }
      } catch (e: unknown) {
        if (cancelled) return;
        if (isNetworkError(e) && alreadyValidated) {
          // Rete momentaneamente assente ma codice già validato in questa
          // sessione: si resta al tavolo, la verifica rigira alla prossima
          // navigazione e il polling ospiti rileva comunque una revoca.
          setTableOrderNumber(tableFromPath);
          return;
        }
        if (isNetworkError(e)) {
          showSettingsNotice("error", t("tableNetworkError"));
        }
        setTableOrderNumber(null);
        try {
          window.sessionStorage.removeItem("pokedo_table_number");
          window.sessionStorage.removeItem(storageKey);
        } catch {
          // noop
        }
        goTo("/menu");
      } finally {
        if (!cancelled) setTableValidating(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [route, navigationTick]);

  useEffect(() => {
    if (tableOrderNumber) {
      const key = getTableOrderStorageKey(tableOrderNumber);
      setOrderStorageKey(key);
      setOrderItems({});
      return;
    }
    setOrderStorageKey(ORDER_STORAGE_PUBLIC_KEY);
    setOrderItems(readOrderItemsFromStorage(ORDER_STORAGE_PUBLIC_KEY));
  }, [tableOrderNumber]);

  useEffect(() => {
    if (!tableOrderNumber) {
      setTableGuestSessionId("");
      setTableGuestTableSessionId(null);
      setTableGuestName("");
      setTableGuestInput("");
      setTableGuestCount(1);
      setTableGuestsList([]);
      setTableGuestModalOpen(false);
      setTableGuestPendingName(false);
      setTableApiCoverRule(null);
      return;
    }
    const accessCode = getCurrentTableAccessCode();
    if (!accessCode) return;

    const scope = getTableGuestStorageScope(tableOrderNumber, accessCode);
    const sessionStorageKey = getTableGuestSessionStorageKey(scope);
    const nameStorageKey = getTableGuestNameStorageKey(scope);
    let resolvedSessionId = "";
    let resolvedName = "";
    try {
      resolvedSessionId = window.localStorage.getItem(sessionStorageKey) || "";
      if (!resolvedSessionId) {
        resolvedSessionId = generateTableGuestSessionId();
        window.localStorage.setItem(sessionStorageKey, resolvedSessionId);
      }
      resolvedName = (window.localStorage.getItem(nameStorageKey) || "").trim();
    } catch {
      resolvedSessionId = generateTableGuestSessionId();
      resolvedName = "";
    }
    setTableGuestSessionId(resolvedSessionId);
    setTableGuestName(resolvedName);
    setTableGuestInput(resolvedName);
    // Ripristina il count salvato per questa sessione, default 1
    const countKey = getTableGuestCountStorageKey(scope);
    let savedCount = 1;
    try {
      const raw = window.localStorage.getItem(countKey);
      if (raw) savedCount = Math.max(1, Math.min(10, parseInt(raw, 10) || 1));
    } catch { /* noop */ }
    setTableGuestCount(savedCount);

    let cancelled = false;
    publicApi
      .getTableGuests({ table_number: tableOrderNumber, access_code: accessCode })
      .then((result: { guests?: string[]; table_session_id?: number | null; cover_rule?: { name?: string; cost_pp?: number } }) => {
        if (cancelled) return;
        const guests = Array.isArray(result?.guests) ? result.guests.filter((name) => name.trim().length > 0) : [];
        setTableGuestsList(guests);
        const fetchedSessionId = typeof result?.table_session_id === "number" ? result.table_session_id : null;
        setTableGuestTableSessionId(fetchedSessionId);
        // Salva la cover_rule attiva restituita dall'API (fonte autoritativa)
        if (result?.cover_rule && typeof result.cover_rule.cost_pp === "number") {
          setTableApiCoverRule({ name: String(result.cover_rule.name ?? "Coperto"), cost_pp: result.cover_rule.cost_pp });
        }
        if (!resolvedName) {
          setTableGuestPendingName(true);
          setTableAccessRevoked(false);
          setTableGuestModalOpen(true);
          return;
        }
        setTableGuestPendingName(false);
        if (!fetchedSessionId || (tableGuestTableSessionId !== null && fetchedSessionId !== tableGuestTableSessionId)) {
          setTableGuestModalOpen(false);
          setTableAccessRevoked(true);
          return;
        }
        setTableAccessRevoked(false);
        setTableGuestModalOpen(false);
      })
      .catch(() => {
        if (cancelled) return;
        setTableGuestsList([]);
        setTableAccessRevoked(false);
        setTableGuestPendingName(!resolvedName);
        setTableGuestModalOpen(!resolvedName);
      });

    return () => {
      cancelled = true;
    };
  }, [tableOrderNumber, navigationTick, route, tableGuestTableSessionId]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [route, navigationTick]);

  useEffect(() => {
    if (!tableOrderNumber || tableAccessRevoked || tableGuestPendingName || !tableGuestName.trim()) return;
    const accessCode = getCurrentTableAccessCode();
    if (!accessCode) return;
    const intervalId = window.setInterval(() => {
      publicApi
        .getTableGuests({ table_number: tableOrderNumber, access_code: accessCode })
        .then((result: { table_session_id?: number | null }) => {
          const fetchedSessionId = typeof result?.table_session_id === "number" ? result.table_session_id : null;
          if (!fetchedSessionId) {
            setTableAccessRevoked(true);
            setTableGuestModalOpen(false);
            return;
          }
          if (tableGuestTableSessionId !== null && fetchedSessionId !== tableGuestTableSessionId) {
            setTableAccessRevoked(true);
            setTableGuestModalOpen(false);
          }
        })
        .catch(() => {
          // noop
        });
    }, 5000);
    return () => window.clearInterval(intervalId);
  }, [tableOrderNumber, tableGuestTableSessionId, tableAccessRevoked, tableGuestPendingName, tableGuestName]);

  useEffect(() => {
    try {
      window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, uiLanguage);
    } catch {
      // noop
    }
  }, [uiLanguage]);

  useEffect(() => {
    setLanguageMenuOpen(false);
  }, [route, navigationTick]);

  useEffect(() => {
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [route, navigationTick]);

  useEffect(() => {
    if (uiLanguage === "it") {
      return;
    }
    const targetLanguage: "en" | "de" | "es" | "fr" | "zh" | "ja" =
      uiLanguage === "en"
        ? "en"
        : uiLanguage === "de"
          ? "de"
          : uiLanguage === "es"
            ? "es"
            : uiLanguage === "fr"
              ? "fr"
              : uiLanguage === "zh"
                ? "zh"
                : "ja";
    const uniqueTexts = new Set<string>();

    (home?.categories ?? []).forEach((category: any) => {
      const description = String(category?.description ?? "").trim();
      if (description) uniqueTexts.add(description);
    });
    (menu?.categories ?? []).forEach((category) => {
      const categoryDescription = String(category?.description ?? "").trim();
      if (categoryDescription) uniqueTexts.add(categoryDescription);
      category.items.forEach((item) => {
        const itemDescription = String(item?.description ?? "").trim();
        if (itemDescription) uniqueTexts.add(itemDescription);
        (item.variants ?? []).forEach((variant) => {
          const variantName = String(variant?.name ?? "").trim();
          if (variantName) uniqueTexts.add(variantName);
          (variant.choices ?? []).forEach((choice) => {
            const choiceName = String(choice?.name ?? "").trim();
            if (choiceName) uniqueTexts.add(choiceName);
          });
        });
      });
    });
    (pokeRules?.builder_items ?? []).forEach((builderItem) => {
      const builderName = String(builderItem?.name ?? "").trim();
      if (builderName) uniqueTexts.add(builderName);
      builderItem.groups.forEach((group) => {
        const groupDescription = String(group?.description ?? "").trim();
        if (groupDescription) uniqueTexts.add(groupDescription);
        // Solo le fasi custom (es. "Bevande"): quelle standard usano le etichette del gestionale
        const groupLabel = cleanPhaseDisplayName(String(group?.name ?? ""));
        if (groupLabel && !phaseKeyFromGroupName(groupLabel)) uniqueTexts.add(groupLabel);
        (group.options ?? []).forEach((option) => {
          const optName = String(option?.name ?? "").trim();
          if (optName) uniqueTexts.add(optName);
      });
      });
    });
    (appSettings.site.tag_rules ?? []).forEach((rule: { name: string }) => {
      const tagName = String(rule?.name ?? "").trim();
      if (tagName) uniqueTexts.add(tagName);
    });

    const textsToTranslate = Array.from(uniqueTexts).filter(
      (text) => !dynamicDescriptionMap[`${uiLanguage}::${text}`] && text.length <= 1000
    );
    if (textsToTranslate.length === 0) return;

    let cancelled = false;
    (async () => {
      try {
        const response = await publicApi.translateBatch({
          target_language: targetLanguage,
          texts: textsToTranslate
        });
        if (cancelled) return;
        const translations = (response?.translations ?? {}) as Record<string, string>;
        setDynamicDescriptionMap((old) => {
          const next = { ...old };
          textsToTranslate.forEach((source) => {
            const translated = String(translations[source] ?? "").trim();
            if (translated && translated !== source) {
              next[`${uiLanguage}::${source}`] = translated;
            }
          });
          try { window.localStorage.setItem("pokedo_translation_cache", JSON.stringify(next)); } catch { /* ignore */ }
          return next;
        });
      } catch {
        // On failure, do NOT cache anything — allow retry on next language change
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uiLanguage, menu, home, pokeRules, appSettings]);

  // Pre-fetch translations for all non-Italian languages in the background so
  // language switches are instant. Runs 2s after content loads; skips texts already cached.
  useEffect(() => {
    if (!menu || !home) return;

    const ALL_LANGS: Array<"en" | "de" | "es" | "fr" | "zh" | "ja"> = ["en", "de", "es", "fr", "zh", "ja"];

    const uniqueTexts = new Set<string>();
    (home?.categories ?? []).forEach((cat: any) => {
      const d = String(cat?.description ?? "").trim();
      if (d && d.length <= 1000) uniqueTexts.add(d);
    });
    (menu?.categories ?? []).forEach((cat) => {
      const d = String(cat?.description ?? "").trim();
      if (d && d.length <= 1000) uniqueTexts.add(d);
      cat.items.forEach((item) => {
        const id = String(item?.description ?? "").trim();
        if (id && id.length <= 1000) uniqueTexts.add(id);
        (item.variants ?? []).forEach((variant) => {
          const variantName = String(variant?.name ?? "").trim();
          if (variantName && variantName.length <= 1000) uniqueTexts.add(variantName);
          (variant.choices ?? []).forEach((choice) => {
            const choiceName = String(choice?.name ?? "").trim();
            if (choiceName && choiceName.length <= 1000) uniqueTexts.add(choiceName);
          });
        });
      });
    });
    (pokeRules?.builder_items ?? []).forEach((bi) => {
      const biName = String(bi?.name ?? "").trim();
      if (biName && biName.length <= 1000) uniqueTexts.add(biName);
      bi.groups.forEach((g) => {
        const gd = String(g?.description ?? "").trim();
        if (gd && gd.length <= 1000) uniqueTexts.add(gd);
        const gLabel = cleanPhaseDisplayName(String(g?.name ?? ""));
        if (gLabel && !phaseKeyFromGroupName(gLabel)) uniqueTexts.add(gLabel);
        (g.options ?? []).forEach((option) => {
          const optName = String(option?.name ?? "").trim();
          if (optName && optName.length <= 1000) uniqueTexts.add(optName);
        });
      });
    });
    (appSettings.site.tag_rules ?? []).forEach((rule: { name: string }) => {
      const tagName = String(rule?.name ?? "").trim();
      if (tagName && tagName.length <= 1000) uniqueTexts.add(tagName);
    });

    const allTexts = Array.from(uniqueTexts);
    if (allTexts.length === 0) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      for (const lang of ALL_LANGS) {
        if (cancelled) break;
        // Read latest cache from localStorage to avoid redundant fetches
        let existingCache: Record<string, string> = {};
        try {
          const raw = window.localStorage.getItem("pokedo_translation_cache");
          if (raw) existingCache = JSON.parse(raw) as Record<string, string>;
        } catch { /* ignore */ }
        const missing = allTexts.filter((text) => !existingCache[`${lang}::${text}`]);
        if (missing.length === 0) continue;
        try {
          const response = await publicApi.translateBatch({ target_language: lang, texts: missing });
          if (cancelled) break;
          const translations = (response?.translations ?? {}) as Record<string, string>;
        setDynamicDescriptionMap((old) => {
          const next = { ...old };
            missing.forEach((source) => {
              const translated = String(translations[source] ?? "").trim();
              if (translated && translated !== source) {
                next[`${lang}::${source}`] = translated;
              }
            });
            try { window.localStorage.setItem("pokedo_translation_cache", JSON.stringify(next)); } catch { /* ignore */ }
          return next;
        });
        } catch { /* silent — on error skip this language */ }
        // Small delay between languages to be gentle with the API
        await new Promise<void>((res) => setTimeout(res, 400));
      }
    }, 2000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [menu, home, pokeRules, appSettings]);

  async function loadPublic() {
    const [homeData, menuData, rulesData, settingsData] = await Promise.all([
      publicApi.getHomeContent(),
      publicApi.getMenu(),
      publicApi.getPokeRules(),
      publicApi.getSettings()
    ]);
    const safeHome = homeData && typeof homeData === "object" ? homeData : null;
    const safeMenu = menuData && typeof menuData === "object" ? menuData : {};
    const safeCategories = Array.isArray((safeMenu as { categories?: unknown }).categories)
      ? ((safeMenu as { categories: MenuCategory[] }).categories ?? [])
      : [];
    const safeRules = rulesData && typeof rulesData === "object" ? rulesData : null;

    setHome(safeHome);
    setMenu({ categories: safeCategories });
    if (safeRules) {
      setPokeRules(safeRules);
    }
    setAppSettings(normalizeAppSettings(settingsData ?? {}));
  }

  /** Sessioni aperte prima dell'introduzione di tenant_id in sessionStorage: recupera da API. */

  /** Deep link coerente: /amministrazione/...?tenant=<id> per account tenant. */

  // Caricamento dati a ogni cambio rotta (forma pubblica dell'ex loadAll:
  // il ramo admin è stato rimosso perché nella vetrina /amministrazione
  // reindirizza al gestionale e non esiste UI admin).
  async function loadAll() {
    const shouldBlockLoading =
      (route === "/" && (!home || !menu)) ||
      (route === "/menu" && !menu) ||
      (route === "/crea-la-tua-poke" && (!menu || !pokeRules)) ||
      (route === "/totem/crea-la-tua-poke" && (!menu || !pokeRules)) ||
      ((route === "/totem" || route === "/totem/completa-ordine") && isTotemLoggedIn && !menu);

    setLoading(shouldBlockLoading);
    setError(null);
    try {
      await loadPublic();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Errore sconosciuto";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  useEffect(() => {
    if (loading) return;
    const timeout = window.setTimeout(() => {
      setRouteOverlayLoading(false);
    }, 160);
    return () => window.clearTimeout(timeout);
  }, [loading, route, navigationTick]);

  // Block homepage in totem mode — redirect to /totem
  useEffect(() => {
    if (isTotemLoggedIn && route === "/") {
      goTo("/totem");
    }
  }, [isTotemLoggedIn, route]);

  // After a totem order succeeds, reset to menu after 5 seconds.
  useEffect(() => {
    if (!totemOrderSuccess) return;
    const timer = window.setTimeout(() => {
      setTotemOrderSuccess(false);
      goTo("/totem");
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [totemOrderSuccess]);

  useEffect(() => {
    if (route !== "/crea-la-tua-poke" && route !== "/totem/crea-la-tua-poke") return;
    const params = new URLSearchParams(window.location.search);
    const sizeParam = params.get("size");
    if (!sizeParam) {
      if (!selectedBuilderId) setPokeFlowStep(0);
      return;
    }
    const parsedId = Number(sizeParam);
    if (Number.isNaN(parsedId)) return;
    const allowed = (pokeRules?.builder_items ?? []).some((b) => b.id === parsedId && b.active !== false);
    if (!allowed) {
      const url = new URL(window.location.href);
      url.searchParams.delete("size");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
      if (selectedBuilderId === parsedId) {
        setSelectedBuilderId(null);
        setPokeFlowStep(0);
      }
      return;
    }
    if (selectedBuilderId !== parsedId) {
      pickBuilder(parsedId, "url");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, selectedBuilderId, pokeRules]);

  useEffect(() => {
    if (route !== "/menu" || loading || !menu) return;
    const targetId = window.location.hash.replace("#", "").trim();
    if (!targetId) return;
    const targetElement = document.getElementById(targetId);
    if (!targetElement) return;
    window.setTimeout(() => {
      targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }, [route, loading, menu, navigationTick]);

  useEffect(() => {
    if (route === "/amministrazione" || loading) return;
    const selector = [
      ".hero-overlay > *",
      ".section-title",
      ".category-mosaic-tile",
      ".category-bento-card",
      ".about-manifesto-text",
      ".about-number-card",
      ".final-cta-inner",
      ".gallery-scroll-item",
      ".mosaic-item",
      ".visit-cta",
      ".menu-hero-content > *",
      ".builder-size-cards .size-card",
      ".menu-category-section",
      ".menu-dish-item",
      ".poke-phase-strip",
      ".poke-builder-main",
      ".poke-builder-summary",
      ".poke-added-card",
      ".checkout-progress",
      ".checkout-step-card"
    ].join(", ");

    const revealTargets = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
      (element) => !element.closest(".admin-dashboard")
    );
    if (revealTargets.length === 0) return;

    revealTargets.forEach((element, index) => {
      element.classList.add("reveal-item");
      element.style.setProperty("--reveal-delay", `${(index % 8) * 36}ms`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          target.classList.add("is-visible");
          observer.unobserve(target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
    );

    revealTargets.forEach((element) => observer.observe(element));

    const aboutSplits = Array.from(document.querySelectorAll<HTMLElement>(".about-split")).filter(
      (element) => !element.closest(".admin-dashboard")
    );
    const aboutObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          target.classList.add("about-in-view");
          aboutObserver.unobserve(target);
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
    );
    aboutSplits.forEach((element) => aboutObserver.observe(element));

    return () => {
      observer.disconnect();
      aboutObserver.disconnect();
    };
  }, [route, loading, navigationTick]);

  // ── Poke Story scroll-driven ring animation ─────────────────────────────
  useEffect(() => {
    if (route !== "/") return;
    const section = pokeStoryRef.current;
    if (!section) return;

    const CIRC = 2 * Math.PI * 258; // circumference for r=258
    const GAP = 16;                  // px gap between each segment
    const SEG_PCTS = [0.4, 0.3, 0.25, 0.05];

    const onScroll = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = section.offsetHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.max(0, Math.min(1, -rect.top / scrollable)) : 0;

      const rings = section.querySelectorAll<SVGCircleElement>("[data-ring-idx]");
      rings.forEach((ring) => {
        const idx = Number(ring.dataset.ringIdx);
        const segStart = SEG_PCTS.slice(0, idx).reduce((s, p) => s + p, 0);
        const segPct = SEG_PCTS[idx];
        const t = Math.max(0, Math.min(1, (progress - segStart) / segPct));
        const segLen = segPct * CIRC - GAP;
        ring.style.strokeDashoffset = String(Math.max(0, segLen * (1 - t)));
      });

      const labels = section.querySelectorAll<HTMLElement>("[data-ring-label]");
      labels.forEach((label) => {
        const idx = Number(label.dataset.ringLabel);
        const segStart = SEG_PCTS.slice(0, idx).reduce((s, p) => s + p, 0);
        const threshold = segStart + SEG_PCTS[idx] * 0.4;
        const visible = progress >= threshold;
        label.style.opacity = visible ? "1" : "0";
        label.style.transform = visible ? "translateX(0)" : (
          label.closest(".poke-story-labels-left") ? "translateX(-20px)" : "translateX(20px)"
        );
        label.classList.toggle("is-label-visible", visible);
      });

      const mobileCards = section.querySelectorAll<HTMLElement>("[data-mobile-card-label]");
      mobileCards.forEach((card) => {
        const idx = Number(card.dataset.mobileCardLabel);
        const segStart = SEG_PCTS.slice(0, idx).reduce((s, p) => s + p, 0);
        const threshold = segStart + SEG_PCTS[idx] * 0.4;
        const visible = progress >= threshold;
        card.classList.toggle("is-label-visible", visible);
      });

      // Show circle as soon as the section enters/overlaps the viewport
      const circleEl = section.querySelector<HTMLElement>(".poke-story-ring-wrap");
      if (circleEl) {
        const inView = rect.top < window.innerHeight && rect.bottom > 0;
        circleEl.style.opacity = inView ? "1" : "0";
        circleEl.style.transform = inView ? "scale(1)" : "scale(0.85)";
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    /* Due frame: dopo il mount il layout (offsetHeight / sticky) può stabilizzarsi subito dopo */
    onScroll();
    let innerRaf = 0;
    const outerRaf = requestAnimationFrame(() => {
      innerRaf = requestAnimationFrame(onScroll);
    });
    return () => {
      cancelAnimationFrame(outerRaf);
      cancelAnimationFrame(innerRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [route, loading, home, menu]);
  // ────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (pokeLimitTimerRef.current) window.clearTimeout(pokeLimitTimerRef.current);
      if (pokeActionTimerRef.current) window.clearTimeout(pokeActionTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(orderStorageKey, JSON.stringify(orderItems));
    } catch {
      // noop: if storage is unavailable we keep in-memory behavior
    }
  }, [orderItems, orderStorageKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PUBLIC_FILTERS_STORAGE_KEY,
        JSON.stringify({
          excludedAllergens: publicExcludedAllergens,
          activeFilterTags: publicActiveFilterTags
        })
      );
    } catch {
      // noop
    }
  }, [publicExcludedAllergens, publicActiveFilterTags]);

  useEffect(() => {
    if (route === "/amministrazione") return;
    const intervalId = window.setInterval(() => {
      loadPublic().catch(() => {
        // noop: next cycle retries
      });
    }, 12000);
    return () => window.clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  const showcaseImages = useMemo(
    () => [
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=80"
    ],
    []
  );
  const optimizeGalleryImageSrc = useCallback((url: string) => {
    const clean = String(url || "").trim();
    if (!clean) return "";
    if (!/^https?:\/\//i.test(clean)) return clean;
    try {
      const parsed = new URL(clean);
      const host = parsed.hostname.toLowerCase();
      if (host.includes("images.unsplash.com")) {
        parsed.searchParams.set("auto", "format");
        parsed.searchParams.set("fit", "crop");
        parsed.searchParams.set("w", "720");
        parsed.searchParams.set("q", "60");
        return parsed.toString();
      }
      return clean;
    } catch {
      return clean;
    }
  }, []);
  const galleryImages = (appSettings.site.gallery_images.length > 0 ? appSettings.site.gallery_images : showcaseImages)
    .map((imageUrl) => resolveMediaSrc(imageUrl))
    .map((imageUrl) => optimizeGalleryImageSrc(imageUrl))
    .filter((imageUrl) => String(imageUrl || "").trim().length > 0);
  const featuredFoodCategories = useMemo(() => {
    const categories = home?.categories ?? [];
    const beverageKeywords = ["bevande", "birre", "vini", "bollicine", "amari", "caff"];
    return categories.filter((c: any) => {
      const normalized = String(c.name || "").toLowerCase();
      return !beverageKeywords.some((k) => normalized.includes(k));
    });
  }, [home]);
  const additionalFilterTagOptions = useMemo(
    () =>
      (appSettings.site.tag_rules ?? [])
        .filter((rule) => rule.additional_filter)
        .map((rule) => ({
          id: getTagRuleKey(rule.name),
          name: rule.name.trim() || "Tag",
          color: rule.color
        }))
        .filter((rule) => rule.id),
    [appSettings.site.tag_rules]
  );
  const publicFilterCount = publicExcludedAllergens.length + publicActiveFilterTags.length;
  const filteredMenuCategories = useMemo(() => {
    if (!menu) return [];
    if (publicExcludedAllergens.length === 0 && publicActiveFilterTags.length === 0) return menu.categories;
    return menu.categories
      .map((category) => {
        // Le categorie bevanda non vengono mai filtrate: le bevande devono
        // essere sempre visibili indipendentemente da allergeni/tag attivi
        if (category.is_beverage) return category;
        return {
          ...category,
          items: category.items.filter((item) =>
            menuItemVisibleInPublicFilters(item, publicExcludedAllergens, publicActiveFilterTags)
          )
        };
      })
      .filter((category) => category.is_beverage || category.items.length > 0);
  }, [menu, publicExcludedAllergens, publicActiveFilterTags]);
  const infoModalParsed = useMemo(() => {
    if (!infoModalItem) return { cleanName: "", allergens: null as string | null };
    return extractAllergenCodesFromName(infoModalItem.name);
  }, [infoModalItem]);
  const infoModalAllergenCodes = useMemo(() => {
    if (!infoModalItem) return [] as number[];
    const fromItem = Array.isArray(infoModalItem.allergen_codes)
      ? infoModalItem.allergen_codes
          .map((value) => Number(value))
          .filter((value) => Number.isInteger(value) && value >= 1 && value <= 14)
      : [];
    if (fromItem.length > 0) {
      return Array.from(new Set(fromItem)).sort((a, b) => a - b);
    }
    if (!infoModalParsed.allergens) return [] as number[];
    return Array.from(
      new Set(
        infoModalParsed.allergens
          .split(",")
          .map((value) => Number(value.trim()))
          .filter((value) => Number.isInteger(value) && value >= 1 && value <= 14)
      )
    ).sort((a, b) => a - b);
  }, [infoModalItem, infoModalParsed]);
  const infoModalAllergens = useMemo(
    () => ALLERGEN_OPTIONS.filter((option) => infoModalAllergenCodes.includes(option.id)),
    [infoModalAllergenCodes]
  );

  const pokeBuilderItems = useMemo(() => pokeRules?.builder_items ?? [], [pokeRules]);
  const pokeBuilderItemsPublic = useMemo(
    () => pokeBuilderItems.filter((item) => item.active !== false),
    [pokeBuilderItems]
  );
  /** Tier visivo per card dimensione: prezzo crescente → small / medium / large (Large resta scala 1). */
  const pokeBuilderSizeTierClass = useMemo(() => {
    const sorted = [...pokeBuilderItemsPublic].sort((a, b) => a.price - b.price || a.id - b.id);
    const map = new Map<number, string>();
    const n = sorted.length;
    sorted.forEach((item, i) => {
      let tier: "small" | "medium" | "large";
      if (n <= 1) tier = "large";
      else if (n === 2) tier = i === 0 ? "small" : "large";
      else tier = i === 0 ? "small" : i === n - 1 ? "large" : "medium";
      map.set(item.id, `size-card-tier--${tier}`);
    });
    return map;
  }, [pokeBuilderItemsPublic]);
  const selectedBuilder = useMemo(
    () => pokeBuilderItems.find((item) => item.id === selectedBuilderId) ?? null,
    [pokeBuilderItems, selectedBuilderId]
  );
  const selectedGroups = selectedBuilder?.groups ?? [];
  const pokeCurrentGroup = pokeFlowStep > 0 ? selectedGroups[pokeFlowStep - 1] ?? null : null;
  const filteredPokeCurrentOptions = useMemo(() => {
    if (!pokeCurrentGroup) return [] as BuilderItem["groups"][number]["options"];
    // Per il gruppo "Bevande" prendiamo le opzioni dagli items delle categorie
    // del menu marcate `is_beverage = true`, così la fase finale del poke e il
    // modal "Aggiungi bevande" condividono la stessa fonte di verità.
    const isBeverageGroup = pokeCurrentGroup.name.toLowerCase().includes("bevand");
    const sourceOptions = isBeverageGroup ? getBeverageOptions() : pokeCurrentGroup.options;
    const activeOptions = sourceOptions.filter((option) => !option.is_out_of_stock);
    // Rimuovi duplicati "NessunX!" quando esiste già "NessunX" senza punto esclamativo
    const normalizedNames = new Set(activeOptions.map((o) => o.name.replace(/!+$/g, "").trim().toLowerCase()));
    const deduped = activeOptions.filter((option) => {
      if (!option.name.endsWith("!")) return true;
      const withoutBang = option.name.replace(/!+$/g, "").trim().toLowerCase();
      return !normalizedNames.has(withoutBang) || !activeOptions.some((o) => !o.name.endsWith("!") && o.name.trim().toLowerCase() === withoutBang);
    });
    // Le bevande non vengono mai filtrate per allergeni/tag
    if (isBeverageGroup) return deduped;
    if (publicExcludedAllergens.length === 0 && publicActiveFilterTags.length === 0) return deduped;
    return deduped.filter((option) => {
      if (publicExcludedAllergens.length > 0) {
      const optionAllergens = sanitizeAllergenCodes(option.allergen_codes ?? []);
        if (optionAllergens.some((code) => publicExcludedAllergens.includes(code))) return false;
      }
      return matchesAdditionalFilterTags(option.tag_ids, publicActiveFilterTags);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pokeCurrentGroup, publicExcludedAllergens, publicActiveFilterTags, menu]);

  const selectedOptionsWithPrice = useMemo(() => {
    if (!selectedBuilder) return [] as BuilderItem["groups"][number]["options"];
    const selected: BuilderItem["groups"][number]["options"][number][] = [];
    for (const [groupIdRaw, groupSelection] of Object.entries(selectedByGroup)) {
      const groupId = Number(groupIdRaw);
      const group = selectedBuilder.groups.find((value) => value.id === groupId);
      if (!group) continue;
      for (const [optionIdRaw, qty] of Object.entries(groupSelection)) {
        const optionId = Number(optionIdRaw);
        const option = group.options.find((value) => value.id === optionId);
        if (!option || option.is_out_of_stock) continue;
        for (let i = 0; i < qty; i += 1) selected.push(option);
      }
    }
    return selected;
  }, [selectedByGroup, selectedBuilder]);

  const orderTotal = useMemo(() => {
    const base = selectedBuilder?.price ?? 0;
    return base + selectedOptionsWithPrice.reduce((sum, o) => sum + o.price, 0);
  }, [selectedBuilder, selectedOptionsWithPrice]);
  const pokeStepsTotal = 1 + selectedGroups.length;
  const selectedOptionsByGroup = useMemo(() => {
    if (!selectedBuilder)
      return [] as {
        group: BuilderItem["groups"][number];
        selections: { option: BuilderItem["groups"][number]["options"][number]; quantity: number }[];
      }[];
    return selectedBuilder.groups.map((group) => {
      const qtyByOption = selectedByGroup[group.id] ?? {};
      const selections = group.options
        .filter((option) => !option.is_out_of_stock && (qtyByOption[option.id] ?? 0) > 0)
        .map((option) => ({ option, quantity: qtyByOption[option.id] ?? 0 }));
      return { group, selections };
    });
  }, [selectedByGroup, selectedBuilder]);
  const pokePhases = useMemo(
    () => [
      { key: "dimensione", label: t("phase_size") },
      { key: "base", label: t("phase_base") },
      { key: "proteine", label: t("phase_proteins") },
      { key: "green", label: t("phase_green") },
      { key: "salsa", label: t("phase_sauces") },
      { key: "crunchy", label: t("phase_crunchy") }
    ],
    [uiLanguage]
  );
  function phaseKeyFromGroupName(name: string) {
    const normalized = name.toLowerCase();
    if (normalized.includes("base")) return "base";
    if (normalized.includes("prote")) return "proteine";
    if (normalized.includes("green")) return "green";
    if (normalized.includes("sals")) return "salsa";
    if (normalized.includes("crunch")) return "crunchy";
    return null;
  }
  const phaseToStep = useMemo(() => {
    const map: Record<string, number> = { dimensione: 0 };
    selectedGroups.forEach((group, idx) => {
      const phaseKey = phaseKeyFromGroupName(group.name);
      if (!phaseKey) return;
      if (map[phaseKey] === undefined) map[phaseKey] = idx + 1;
    });
    return map;
  }, [selectedGroups]);
  const phaseGroupCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    selectedGroups.forEach((group) => {
      const phaseKey = phaseKeyFromGroupName(group.name) ?? "crunchy";
      counts[phaseKey] = (counts[phaseKey] ?? 0) + 1;
    });
    return counts;
  }, [selectedGroups]);

  useEffect(() => {
    if (!selectedBuilder || (publicExcludedAllergens.length === 0 && publicActiveFilterTags.length === 0)) return;
    setSelectedByGroup((old) => {
      let changed = false;
      const next: Record<number, Record<number, number>> = {};
      selectedBuilder.groups.forEach((group) => {
        const currentSelection = old[group.id] ?? {};
        if (Object.keys(currentSelection).length === 0) return;
        // I gruppi bevanda non vengono mai ripuliti dai filtri
        const isBeverageGroup = group.name.toLowerCase().includes("bevand");
        if (isBeverageGroup) {
          next[group.id] = currentSelection;
          return;
        }
        const allowedOptionIds = new Set(
          group.options
            .filter((option) => {
              if (option.is_out_of_stock) return false;
              if (publicExcludedAllergens.length > 0) {
              const optionAllergens = sanitizeAllergenCodes(option.allergen_codes ?? []);
                if (optionAllergens.some((code) => publicExcludedAllergens.includes(code))) return false;
              }
              return matchesAdditionalFilterTags(option.tag_ids, publicActiveFilterTags);
            })
            .map((option) => option.id)
        );
        const filteredSelection: Record<number, number> = {};
        Object.entries(currentSelection).forEach(([optionIdRaw, qty]) => {
          const optionId = Number(optionIdRaw);
          if (!allowedOptionIds.has(optionId)) {
            changed = true;
            return;
          }
          filteredSelection[optionId] = qty;
        });
        if (Object.keys(filteredSelection).length > 0) {
          next[group.id] = filteredSelection;
        }
      });
      return changed ? next : old;
    });
  }, [selectedBuilder, publicExcludedAllergens, publicActiveFilterTags]);
  function getBuilderGroupLimit(item: BuilderItem, keyword: string) {
    const group = item.groups.find((g) => g.name.toLowerCase().includes(keyword));
    if (!group) return 0;
    return Math.max(group.force_max, group.force_min);
  }
  function isExtraGroup(name: string) {
    return name.toLowerCase().includes("extra");
  }
  /** Fasi senza vincoli di quantità: ingredienti extra e bevande (min 0, max libero). */
  function isUnlimitedPokeGroup(name: string) {
    return isExtraGroup(name) || isBeverageGroupName(name);
  }
  function getBaseKey(name: string) {
    return phaseKeyFromGroupName(name) ?? name.toLowerCase();
  }
  function displayPhaseName(rawName: string) {
    const cleaned = cleanPhaseDisplayName(rawName);
    const phaseKey = phaseKeyFromGroupName(cleaned);
    if (phaseKey === "base") return t("phase_base");
    if (phaseKey === "proteine") return t("phase_proteins");
    if (phaseKey === "green") return t("phase_green");
    if (phaseKey === "salsa") return t("phase_sauces");
    if (phaseKey === "crunchy") return t("phase_crunchy");
    return cleaned;
  }
  const activePhaseKey = useMemo(() => {
    if (pokeFlowStep === 0 || !pokeCurrentGroup) return "dimensione";
    return phaseKeyFromGroupName(pokeCurrentGroup.name) ?? "crunchy";
  }, [pokeFlowStep, pokeCurrentGroup]);
  const activePhaseIndex = useMemo(
    () => Math.max(0, pokePhases.findIndex((phase) => phase.key === activePhaseKey)),
    [pokePhases, activePhaseKey]
  );
  const pokeSummaryRows = useMemo((): PokeSummaryRowModel[] => {
    const rows: Record<string, PokeSummaryRowModel> = {};

    selectedOptionsByGroup.forEach((entry) => {
      // Salta i gruppi senza selezioni: il riepilogo mostra solo ciò che
      // è stato effettivamente scelto, senza placeholder "Nessun X".
      if (entry.selections.length === 0) return;

      const baseKey = getBaseKey(entry.group.name);
      const cleanedGroupName = phaseKeyFromGroupName(entry.group.name)
        ? displayPhaseName(entry.group.name)
        : translateDescription(displayPhaseName(entry.group.name));
      if (!rows[baseKey]) {
        rows[baseKey] = { label: cleanedGroupName, normalParts: [], extraParts: [] };
      }
      const parts: PokeSummaryLinePart[] = entry.selections.map((selection) => {
        const hasSurcharge = selection.option.price > 0;
        return {
          text: `${translateDescription(selection.option.name)} x${selection.quantity}`,
          hasSurcharge,
          surchargeTotal: hasSurcharge ? selection.option.price * selection.quantity : 0
        };
      });
      if (isExtraGroup(entry.group.name)) {
        rows[baseKey].extraParts.push(...parts);
      } else {
        rows[baseKey].label = cleanedGroupName;
        rows[baseKey].normalParts.push(...parts);
      }
    });

    return Object.values(rows);
    // dynamicDescriptionMap/uiLanguage: le voci del riepilogo sono tradotte a schermo
    // (i dettagli salvati nel carrello restano coi nomi italiani del database).
  }, [selectedOptionsByGroup, uiLanguage, dynamicDescriptionMap]);

  const pokeSummarySegments = useCallback((parts: PokeSummaryLinePart[]) => {
    return (
      <>
        {parts.map((part, idx) => (
          <Fragment key={`${idx}-${part.text}`}>
            {idx > 0 ? ", " : null}
            <span
              className={`poke-summary-chip ${part.hasSurcharge ? "poke-summary-chip--premium" : ""}`.trim()}
            >
              {part.hasSurcharge ? <OptionSurchargeCrownIcon className="poke-summary-modal-crown" /> : null}
              <span className="poke-summary-chip-text">{part.text}</span>
              {part.hasSurcharge ? (
                <span className="poke-summary-chip-price">{formatCurrency(part.surchargeTotal)}</span>
              ) : null}
            </span>
          </Fragment>
        ))}
      </>
    );
  }, []);

  const pokeSummaryRowStrongContent = useCallback(
    (row: PokeSummaryRowModel) => {
      return (
        <>
          {row.normalParts.length > 0
            ? pokeSummarySegments(row.normalParts)
            : `${t("nonePrefix")} ${row.label.toLowerCase()}`}
          {row.extraParts.length > 0 && (
            <>
              <span className="poke-summary-extras-gap">{" + "}</span>
              {pokeSummarySegments(row.extraParts)}
            </>
          )}
        </>
      );
    },
    [pokeSummarySegments, t]
  );
  const maxSequentialAccessibleStep = useMemo(() => {
    if (!selectedBuilderId) return 0;
    let maxStep = 1;
    for (let idx = 0; idx < selectedGroups.length; idx += 1) {
      const group = selectedGroups[idx];
      const selectedCount = getGroupSelectionCount(group.id);
      const validForStep = isUnlimitedPokeGroup(group.name)
        ? true
        : group.required
          ? selectedCount >= group.force_min && selectedCount <= group.force_max
          : selectedCount <= group.force_max;
      if (!validForStep) break;
      maxStep = idx + 2;
    }
    return maxStep;
  }, [selectedBuilderId, selectedGroups, selectedByGroup]);

  const orderItemsList = useMemo(() => Object.values(orderItems), [orderItems]);
  const tableCourseBuckets = useMemo(() => {
    const buckets: Record<1 | 2 | 3, CartItem[]> = { 1: [], 2: [], 3: [] };
    orderItemsList.forEach((item) => {
      buckets[clampCourse(item.course)].push(item);
    });
    return buckets;
  }, [orderItemsList]);
  const orderCount = useMemo(
    () => orderItemsList.reduce((sum, item) => sum + item.quantity, 0),
    [orderItemsList]
  );
  const orderTotalAmount = useMemo(
    () => orderItemsList.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [orderItemsList]
  );
  const pokeStorySegments = useMemo(
    () => [
      {
        idx: 0,
        color: "#2563eb",
        pct: "40%",
        name: phaseLabelMap.base,
        desc: translateText(uiLanguage, "pokeStoryBaseDesc"),
        details: translateText(uiLanguage, "pokeStoryBaseDetails")
      },
      {
        idx: 1,
        color: "#f59e0b",
        pct: "30%",
        name: phaseLabelMap.proteine,
        desc: translateText(uiLanguage, "pokeStoryProteinsDesc"),
        details: translateText(uiLanguage, "pokeStoryProteinsDetails")
      },
      {
        idx: 2,
        color: "#22c55e",
        pct: "25%",
        name: phaseLabelMap.green,
        desc: translateText(uiLanguage, "pokeStoryGreenDesc"),
        details: translateText(uiLanguage, "pokeStoryGreenDetails")
      },
      {
        idx: 3,
        color: "#ef4444",
        pct: "5%",
        name: phaseLabelMap.crunchy,
        desc: translateText(uiLanguage, "pokeStoryCrunchyDesc"),
        details: translateText(uiLanguage, "pokeStoryCrunchyDetails")
      }
    ],
    [uiLanguage, phaseLabelMap]
  );
  const pokeStoryLeftSegments = useMemo(() => pokeStorySegments.filter((seg) => seg.idx >= 2), [pokeStorySegments]);
  const pokeStoryRightSegments = useMemo(() => pokeStorySegments.filter((seg) => seg.idx <= 1), [pokeStorySegments]);
  const activePokeStorySegment = useMemo(
    () => pokeStorySegments.find((seg) => seg.idx === pokeStoryInfoModalOpen) ?? null,
    [pokeStoryInfoModalOpen, pokeStorySegments]
  );
  const isTableOrderMode = Boolean(tableOrderNumber);
  useEffect(() => {
    const shouldLockBodyScroll = (!isTableOrderMode && mobileMenuOpen) || pokeStoryInfoModalOpen !== null;
    if (!shouldLockBodyScroll) {
      return;
    }

    // Lock background scroll without changing layout/scroll position.
    const preventScroll = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest(".mobile-nav-sheet, .poke-story-modal-card")) return;
      event.preventDefault();
    };
    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });

    return () => {
      window.removeEventListener("wheel", preventScroll);
      window.removeEventListener("touchmove", preventScroll);
    };
  }, [isTableOrderMode, mobileMenuOpen, pokeStoryInfoModalOpen]);
  const showTableCoursePlanner = isTableOrderMode && orderItemsList.length >= 2;
  const activeTableCoverRule = useMemo(() => {
    if (!isTableOrderMode) return null;
    // Preferisce la regola coperto restituita dall'API (calcolata lato server)
    if (tableApiCoverRule) return tableApiCoverRule;
    // Fallback: calcolo lato client in base all'orario
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    for (const rule of appSettings.site.table_cover_rules) {
      if (!rule.active) continue;
      const start = hhmmToMinutes(rule.start_time);
      const end = hhmmToMinutes(rule.end_time);
      if (start === null || end === null) continue;
      const inRange = start <= end ? minutes >= start && minutes <= end : minutes >= start || minutes <= end;
      if (inRange) return rule;
    }
    return null;
  }, [isTableOrderMode, tableApiCoverRule, appSettings.site.table_cover_rules]);
  const tableTopbarMessage = useMemo(() => {
    if (!isTableOrderMode) return "";
    const guest = tableGuestName.trim();
    if (!guest) return "";
    const peopleCount = Math.max(1, Number(tableGuestCount) || 1);
    const coverCost = activeTableCoverRule ? Math.max(0, Number(activeTableCoverRule.cost_pp) || 0) : 0;
    const coverTotal = coverCost > 0 ? coverCost * peopleCount : 0;
    const coverLabel = coverTotal > 0 ? formatCurrency(coverTotal) : formatCurrency(0);
    return `Benvenuto ${guest}!\nPersone per questo dispositivo: ${peopleCount}  Coperto: ${coverLabel}`;
  }, [isTableOrderMode, tableGuestName, tableGuestCount, activeTableCoverRule]);
  const menuCheckoutProgress = useMemo(() => Math.min(100, (menuCheckoutStep / 4) * 100), [menuCheckoutStep]);
  const canGoStep2 = orderItemsList.length > 0;
  const isPickupAsapSelected = menuCheckoutForm.pickup_hour === PICKUP_HOUR_ASAP_VALUE;
  const canGoStep3 =
    menuCheckoutForm.pickup_date !== "" &&
    (isPickupAsapSelected || (menuCheckoutForm.pickup_hour !== "" && menuCheckoutForm.pickup_minute !== ""));
  const phoneDigitsOnly = useMemo(
    () => menuCheckoutForm.phone.replace(/\D/g, ""),
    [menuCheckoutForm.phone]
  );
  const isPhoneValid = phoneDigitsOnly.length === 10;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(menuCheckoutForm.email.trim());
  const canGoStep4 =
    menuCheckoutForm.first_name.trim().length > 0 &&
    menuCheckoutForm.last_name.trim().length > 0 &&
    isPhoneValid &&
    isEmailValid;
  const pickupTimeLabel = useMemo(() => {
    if (menuCheckoutForm.pickup_hour === PICKUP_HOUR_ASAP_VALUE) return t("pickupAsapLabel");
    if (!menuCheckoutForm.pickup_hour || !menuCheckoutForm.pickup_minute) return "";
    return `${menuCheckoutForm.pickup_hour}:${menuCheckoutForm.pickup_minute}`;
  }, [menuCheckoutForm.pickup_hour, menuCheckoutForm.pickup_minute, t]);
  // Converte JS getDay() (0=Dom) in indice ISO (0=Lun, ..., 6=Dom)
  const getIsoDayIndex = (date: Date) => (date.getDay() + 6) % 7;

  // Genera slot per un giorno specifico basandosi sulle regole
  const buildSlotsForDate = (dateStr: string, rules: AppSettings["site"]["pickup_time_rule"]) => {
    if (!dateStr) return [];
    const date = new Date(dateStr + "T00:00:00");
    const dayIdx = getIsoDayIndex(date);
    const dayRule = rules.find((d) => d.day === dayIdx);
    if (!dayRule || !dayRule.enabled) return [];
    const seen = new Set<number>();
    const slots: { hour: string; minute: string; minutes: number }[] = [];
    for (const w of dayRule.slots) {
      const start = parseTimeToMinutes(w.start_time);
      const end = parseTimeToMinutes(w.end_time);
      if (start === null || end === null || start > end) continue;
      const step = Math.max(1, Number(w.interval_minutes) || 5);
      for (let m = start; m <= end; m += step) {
        if (seen.has(m)) continue;
        seen.add(m);
        slots.push({ hour: String(Math.floor(m / 60)).padStart(2, "0"), minute: String(m % 60).padStart(2, "0"), minutes: m });
      }
    }
    slots.sort((a, b) => a.minutes - b.minutes);
    return slots;
  };

  const todayIsoForPickup = useMemo(() => {
    const y = pickupNowTick.getFullYear();
    const m = String(pickupNowTick.getMonth() + 1).padStart(2, "0");
    const d = String(pickupNowTick.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [pickupNowTick]);

  // Trova il prossimo giorno disponibile con slot futuri
  const nextAvailablePickupDate = useMemo(() => {
    const rules = appSettings.site.pickup_time_rule;
    const now = pickupNowTick;
    const threshold = getMinutesOfDayFromDate(now) + PICKUP_PREP_BUFFER_MINUTES;
    for (let i = 0; i < 14; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() + i);
      const dayIdx = getIsoDayIndex(date);
      const dayRule = rules.find((d) => d.day === dayIdx);
      if (!dayRule || !dayRule.enabled || !dayRule.slots.length) continue;
      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      if (i === 0) {
        const slots = buildSlotsForDate(dateStr, rules);
        if (!slots.some((s) => s.minutes >= threshold)) continue;
      }
      return dateStr;
    }
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appSettings.site.pickup_time_rule, pickupNowTick]);

  // Scelta manuale della data di ritiro: le date non ordinabili (giorno di
  // chiusura, oppure oggi senza più orari) tornano alla prima data utile
  // mostrando un banner di avviso.
  const handlePickupDateChange = (val: string) => {
    pickupDateTouchedRef.current = true;
    let nextDate = val && val < todayIsoForPickup ? nextAvailablePickupDate : val;
    let notice = "";
    if (nextDate) {
      const date = new Date(nextDate + "T00:00:00");
      const dayRule = appSettings.site.pickup_time_rule.find((d) => d.day === getIsoDayIndex(date));
      if (!dayRule || !dayRule.enabled) {
        notice = t("pickupDayClosed");
        nextDate = nextAvailablePickupDate;
      } else if (nextDate === todayIsoForPickup) {
        const threshold = getMinutesOfDayFromDate(pickupNowTick) + PICKUP_PREP_BUFFER_MINUTES;
        const slots = buildSlotsForDate(nextDate, appSettings.site.pickup_time_rule);
        if (!slots.some((s) => s.minutes >= threshold)) {
          notice = t("pickupNoSlotsToday");
          nextDate = nextAvailablePickupDate;
        }
      }
    }
    setPickupDateNotice(notice);
    setMenuCheckoutForm((old) => ({ ...old, pickup_date: nextDate, pickup_hour: "", pickup_minute: "" }));
  };

  const pickupBaseSlots = useMemo(
    () => buildSlotsForDate(menuCheckoutForm.pickup_date, appSettings.site.pickup_time_rule),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [menuCheckoutForm.pickup_date, appSettings.site.pickup_time_rule]
  );

  const pickupAllowedSlots = useMemo(() => {
    if (menuCheckoutForm.pickup_date !== todayIsoForPickup) {
      return pickupBaseSlots.map(({ hour, minute }) => ({ hour, minute }));
    }
    const threshold = getMinutesOfDayFromDate(pickupNowTick) + PICKUP_PREP_BUFFER_MINUTES;
    return pickupBaseSlots
      .filter((slot) => slot.minutes >= threshold)
      .map(({ hour, minute }) => ({ hour, minute }));
  }, [pickupBaseSlots, menuCheckoutForm.pickup_date, todayIsoForPickup, pickupNowTick]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPickupNowTick(new Date());
    }, 30_000);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  // Auto-avanza (o torna indietro) alla prima data disponibile basandosi sulle regole correnti.
  // Gestisce anche la race condition: default settings → domani; poi settings reali → oggi.
  useEffect(() => {
    if (!menuCheckoutForm.pickup_date) return;
    const isPastDate = menuCheckoutForm.pickup_date < todayIsoForPickup;
    const date = new Date(menuCheckoutForm.pickup_date + "T00:00:00");
    const dayIdx = getIsoDayIndex(date);
    const dayRule = appSettings.site.pickup_time_rule.find((d) => d.day === dayIdx);
    const isDayClosed = !dayRule || !dayRule.enabled;
    const threshold = getMinutesOfDayFromDate(pickupNowTick) + PICKUP_PREP_BUFFER_MINUTES;
    const hasNoFutureSlots =
      menuCheckoutForm.pickup_date === todayIsoForPickup &&
      !pickupBaseSlots.some((s) => s.minutes >= threshold);
    // Se la data attuale è DOPO la prima disponibile (es. dopo aggiornamento settings),
    // riporta alla prima data utile — ma solo finché l'utente non ha scelto
    // manualmente una data: una scelta esplicita futura è legittima.
    const isLaterThanNeeded =
      !pickupDateTouchedRef.current && menuCheckoutForm.pickup_date > nextAvailablePickupDate;
    if (isPastDate || isDayClosed || hasNoFutureSlots || isLaterThanNeeded) {
      setMenuCheckoutForm((old) => ({
        ...old,
        pickup_date: nextAvailablePickupDate,
        pickup_hour: "",
        pickup_minute: ""
      }));
    }
  }, [menuCheckoutForm.pickup_date, pickupBaseSlots, pickupNowTick, todayIsoForPickup, nextAvailablePickupDate, appSettings.site.pickup_time_rule]);
  const pickupAllowedHours = useMemo(
    () => Array.from(new Set(pickupAllowedSlots.map((entry) => entry.hour))),
    [pickupAllowedSlots]
  );
  const pickupAllowedMinutesForHour = useMemo(() => {
    if (!menuCheckoutForm.pickup_hour) return [] as string[];
    return pickupAllowedSlots
      .filter((entry) => entry.hour === menuCheckoutForm.pickup_hour)
      .map((entry) => entry.minute);
  }, [pickupAllowedSlots, menuCheckoutForm.pickup_hour]);
  useEffect(() => {
    if (!menuCheckoutForm.pickup_hour) return;
    if (menuCheckoutForm.pickup_hour === PICKUP_HOUR_ASAP_VALUE) {
      if (!appSettings.site.pickup_asap_enabled) {
        setMenuCheckoutForm((old) => ({ ...old, pickup_hour: "", pickup_minute: "" }));
      } else if (menuCheckoutForm.pickup_minute) {
        setMenuCheckoutForm((old) => ({ ...old, pickup_minute: "" }));
      }
      return;
    }
    if (!pickupAllowedHours.includes(menuCheckoutForm.pickup_hour)) {
      setMenuCheckoutForm((old) => ({ ...old, pickup_hour: "", pickup_minute: "" }));
      return;
    }
    if (menuCheckoutForm.pickup_minute && !pickupAllowedMinutesForHour.includes(menuCheckoutForm.pickup_minute)) {
      setMenuCheckoutForm((old) => ({ ...old, pickup_minute: "" }));
    }
  }, [
    menuCheckoutForm.pickup_hour,
    menuCheckoutForm.pickup_minute,
    pickupAllowedHours,
    pickupAllowedMinutesForHour,
    appSettings.site.pickup_asap_enabled
  ]);
  const pickupDateTimeLabel = useMemo(() => {
    if (!menuCheckoutForm.pickup_date || !pickupTimeLabel) return "";
    return `${formatDateDdMmYyyy(menuCheckoutForm.pickup_date)} ${pickupTimeLabel}`;
  }, [menuCheckoutForm.pickup_date, pickupTimeLabel]);

  function getCurrentTableAccessCode() {
    if (!tableOrderNumber) return "";
    const codeStorageKey = `pokedo_table_code_${tableOrderNumber}`;
    try {
      return window.sessionStorage.getItem(codeStorageKey) || "";
    } catch {
      return "";
    }
  }

  function generateTableGuestSessionId() {
    try {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
      }
    } catch {
      // noop
    }
    return `${Date.now()}_${Math.floor(Math.random() * 1_000_000)}`;
  }

  function leaveClosedTable(target: "menu" | "home" = "menu") {
    if (!tableOrderNumber) {
      goTo(target === "home" ? "/" : "/menu");
      return;
    }
    const accessCode = getCurrentTableAccessCode();
    const codeStorageKey = `pokedo_table_code_${tableOrderNumber}`;
    const scope = accessCode ? getTableGuestStorageScope(tableOrderNumber, accessCode) : "";
    try {
      window.sessionStorage.removeItem("pokedo_table_number");
      window.sessionStorage.removeItem(codeStorageKey);
      if (scope) {
        window.localStorage.removeItem(getTableGuestSessionStorageKey(scope));
        window.localStorage.removeItem(getTableGuestNameStorageKey(scope));
      }
    } catch {
      // noop
    }
    setTableOrderNumber(null);
    setTableGuestSessionId("");
    setTableGuestTableSessionId(null);
    setTableGuestName("");
    setTableGuestInput("");
    setTableGuestsList([]);
    setTableGuestModalOpen(false);
    setTableGuestPendingName(false);
    setTableAccessRevoked(false);
    setOrderItems({});
    setOrderOpen(false);
    setOrderClosing(false);
    goTo(target === "home" ? "/" : "/menu");
  }
  function goToMenuPage() {
    if (tableOrderNumber) {
      const codeStorageKey = `pokedo_table_code_${tableOrderNumber}`;
      let code = "";
      try {
        code = window.sessionStorage.getItem(codeStorageKey) || "";
      } catch {
        code = "";
      }
      const search = code ? `?code=${encodeURIComponent(code)}` : "";
      goTo(`/tavolo/${encodeURIComponent(tableOrderNumber)}${search}`);
      return;
    }
    if (isTotemLoggedIn) {
      goTo("/totem");
      return;
    }
    goTo("/menu");
  }

  function goToPokePage(sizeId?: number) {
    if (appSettings.site.orders_blocked.enabled) {
      setOrdersBlockedModalOpen(true);
      return;
    }
    if (tableOrderNumber) {
      const codeStorageKey = `pokedo_table_code_${tableOrderNumber}`;
      let code = "";
      try {
        code = window.sessionStorage.getItem(codeStorageKey) || "";
      } catch {
        code = "";
      }
      const params = new URLSearchParams();
      if (code) params.set("code", code);
      params.set("view", "poke");
      if (sizeId !== undefined) params.set("size", String(sizeId));
      goTo(`/tavolo/${encodeURIComponent(tableOrderNumber)}?${params.toString()}`);
      return;
    }
    const search = sizeId !== undefined ? `?size=${encodeURIComponent(String(sizeId))}` : "";
    const base = isTotemLoggedIn ? "/totem/crea-la-tua-poke" : "/crea-la-tua-poke";
    goTo(`${base}${search}`);
  }

  useEffect(() => {
    if (!appSettings.site.orders_blocked.enabled) return;
    if (route !== "/crea-la-tua-poke" && route !== "/completa-ordine" && route !== "/totem/crea-la-tua-poke" && route !== "/totem/completa-ordine") return;
    setOrdersBlockedModalOpen(true);
    goTo(isTableOrderMode && tableOrderNumber ? `/tavolo/${encodeURIComponent(tableOrderNumber)}` : "/");
  }, [appSettings.site.orders_blocked.enabled, route, isTableOrderMode, tableOrderNumber]);

  useEffect(() => {
    if (!isTableOrderMode || route !== "/completa-ordine") return;
    goToMenuPage();
  }, [isTableOrderMode, route]);

  useEffect(() => {
    if (!isTableOrderMode || route !== "/") return;
    goToMenuPage();
  }, [isTableOrderMode, route]);

  useEffect(() => {
    if (route !== "/") {
      setHomeHeroSlide(0);
    }
  }, [route]);

  useEffect(() => {
    if (route !== "/" || loading) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = window.setInterval(() => {
      setHomeHeroSlide((s) => (s + 1) % 2);
    }, 12000);
    return () => window.clearInterval(id);
  }, [route, loading]);

  /* Hero slide 1 — animazione "fasi del poke": una linea curva si traccia
     progressivamente da `base` (in alto) fino a `crunchy` (in basso)
     passando per gli altri 3 pallini, e ciascuna label appare ESATTAMENTE
     quando la testa della linea raggiunge la y del proprio pallino
     (sync 1:1 fra avanzamento del tratto e reveal dell'etichetta).

     `heroTrailProgress` ∈ [0, 1]:
       - 0       → linea invisibile (dasharray totalmente offset)
       - x       → frazione di arco tracciata
       - 1       → linea completa, tutte le label rivelate
     Avanzamento guidato da `requestAnimationFrame` per avere un valore
     continuo (non a step), così le soglie di reveal delle label
     (HERO_PHASE_PROGRESS_THRESHOLDS) corrispondono geometricamente al
     punto di toccamento del pallino. Ciclo:
       0..HERO_TRAIL_DRAW_MS              → progress 0 → 1 (linear)
       HERO_TRAIL_DRAW_MS..CYCLE_MS       → hold a 1
       wrap                               → reset a 0 e riparte */
  const [heroTrailProgress, setHeroTrailProgress] = useState(0);
  useEffect(() => {
    if (route !== "/") {
      setHeroTrailProgress(0);
      return;
    }
    if (loading) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHeroTrailProgress(1);
      return;
    }
    let frameId = 0;
    let startTime = 0;
    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const cyclePos = (now - startTime) % HERO_TRAIL_CYCLE_MS;
      const next =
        cyclePos < HERO_TRAIL_DRAW_MS ? cyclePos / HERO_TRAIL_DRAW_MS : 1;
      // Update senza filtro epsilon: serve che `progress` raggiunga
      // ESATTAMENTE 1 alla fine della draw phase, altrimenti la soglia
      // di reveal di `crunchy` (HERO_PHASE_PROGRESS_THRESHOLDS[4] === 1)
      // non viene mai soddisfatta e l'ultima label resta nascosta. React
      // bailout interno gestisce comunque i no-op se prev === next.
      setHeroTrailProgress(next);
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [route, loading]);

  useEffect(() => {
    if (!tableOrderSuccessOpen) return;
    const timeoutId = window.setTimeout(() => {
      setTableOrderSuccessOpen(false);
      goToMenuPage();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 3000);
    return () => window.clearTimeout(timeoutId);
  }, [tableOrderSuccessOpen]);

  function showSettingsNotice(kind: "success" | "error", message: string) {
    if (settingsNoticeHideTimer.current) window.clearTimeout(settingsNoticeHideTimer.current);
    if (settingsNoticeRemoveTimer.current) window.clearTimeout(settingsNoticeRemoveTimer.current);
    setSettingsNotice({ kind, message });
    setSettingsNoticeVisible(false);
    window.requestAnimationFrame(() => {
      setSettingsNoticeVisible(true);
    });
    // Gli errori restano visibili più a lungo: 2,2s non bastano per
    // leggere e capire cosa è andato storto.
    const visibleMs = kind === "error" ? 4200 : 2200;
    settingsNoticeHideTimer.current = window.setTimeout(() => {
      setSettingsNoticeVisible(false);
    }, visibleMs);
    settingsNoticeRemoveTimer.current = window.setTimeout(() => {
      setSettingsNotice(null);
    }, visibleMs + 350);
  }

  function resetBuilder() {
    setSelectedBuilderId(null);
    setPokeFlowStep(0);
    setPokeMaxVisitedStep(0);
    setSelectedByGroup({});
    setPokeBuilderNote("");
    setPokeLimitMessage("");
    setPokeAddedMessage("");
    setPokeActionMessage("");
  }

  function getMenuItemVariants(item: MenuItem) {
    return filterMenuItemVariantsForAllFilters(item, publicExcludedAllergens, publicActiveFilterTags);
  }

  function getMenuItemQuantity(itemId: number) {
    return orderItemsList
      .filter((entry) => Number(entry.source_item_id ?? entry.id) === itemId)
      .reduce((sum, entry) => sum + Math.max(0, Number(entry.quantity || 0)), 0);
  }

  function getVariantLimits(variant: { force_min?: number; force_max?: number }) {
    const max = Math.max(1, Number(variant.force_max ?? 1));
    const min = Math.max(0, Math.min(Number(variant.force_min ?? 1), max));
    return { min, max };
  }

  function countSelectedForVariant(selection: Record<number, number> | undefined): number {
    if (!selection) return 0;
    return Object.values(selection).reduce((sum, qty) => sum + (qty > 0 ? qty : 0), 0);
  }

  function openMenuItemVariantModal(item: MenuItem) {
    const variants = getMenuItemVariants(item);
    if (variants.length === 0) return;
    const selectedByVariantId: Record<number, Record<number, number>> = {};
    variants.forEach((variant) => {
      const limits = getVariantLimits(variant);
      const firstChoice = variant.choices[0];
      if (limits.max === 1 && firstChoice && limits.min >= 1) {
        selectedByVariantId[variant.id] = { [firstChoice.id]: 1 };
      } else {
        selectedByVariantId[variant.id] = {};
      }
    });
    setMenuItemVariantModal({ item, selectedByVariantId, note: "" });
  }

  useEffect(() => {
    if (publicExcludedAllergens.length === 0 && publicActiveFilterTags.length === 0) return;
    const pruneSelection = (item: MenuItem, selectedByVariantId: Record<number, Record<number, number>>) => {
      const variants = filterMenuItemVariantsForAllFilters(item, publicExcludedAllergens, publicActiveFilterTags);
      const nextSelected: Record<number, Record<number, number>> = {};
      variants.forEach((variant) => {
        const limits = getVariantLimits(variant);
        const visibleIds = new Set(variant.choices.map((choice) => choice.id));
        const cleaned: Record<number, number> = {};
        for (const [choiceIdRaw, qty] of Object.entries(selectedByVariantId[variant.id] ?? {})) {
          const choiceId = Number(choiceIdRaw);
          if (visibleIds.has(choiceId) && qty > 0) cleaned[choiceId] = qty;
        }
        if (Object.keys(cleaned).length === 0) {
          const firstChoice = variant.choices[0];
          if (limits.max === 1 && firstChoice && limits.min >= 1) {
            cleaned[firstChoice.id] = 1;
          }
        }
        nextSelected[variant.id] = cleaned;
      });
      return nextSelected;
    };

    setMenuItemVariantModal((old) => {
      if (!old) return old;
      const nextSelected = pruneSelection(old.item, old.selectedByVariantId);
      return { ...old, selectedByVariantId: nextSelected };
    });
    setOrderItemEditModal((old) => {
      if (!old || old.mode !== "menu_variant" || !old.menuItem || !old.selectedByVariantId) return old;
      const nextSelected = pruneSelection(old.menuItem, old.selectedByVariantId);
      return { ...old, selectedByVariantId: nextSelected };
    });
  }, [publicExcludedAllergens, publicActiveFilterTags]);

  /* Scroll to top ad ogni cambio di step nel checkout */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [menuCheckoutStep]);

  /* Scroll to top quando appare la schermata "Aggiungi all'ordine" nel Poke Builder */
  useEffect(() => {
    if (pokeAddedMessage) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [pokeAddedMessage]);

  /* Scroll to top ad ogni cambio di step nel Poke Builder */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pokeFlowStep]);

  /* Pre-popola customer_allergen_codes nella griglia in alto con i filtri attivi
     quando si arriva allo step 3 del checkout asporto */
  useEffect(() => {
    if (menuCheckoutStep !== 3) return;
    if (publicExcludedAllergens.length === 0) return;
    setMenuCheckoutForm((old) => {
      const merged = [...new Set([...old.customer_allergen_codes, ...publicExcludedAllergens])].sort((a, b) => a - b);
      return { ...old, customer_allergen_codes: merged };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuCheckoutStep]);

  /* Pre-popola dishAllergenMap con i filtri attivi quando si apre il modal allergeni tavolo */
  useEffect(() => {
    if (!tableAllergenModalOpen) return;
    const allergens = [...new Set([...publicExcludedAllergens, ...menuCheckoutForm.customer_allergen_codes])];
    if (allergens.length === 0) return;
    setDishAllergenMap((old) => {
      const next = { ...old };
      for (const item of orderItemsList) {
        if (!next[item.id] || next[item.id].length === 0) {
          next[item.id] = allergens.slice();
        }
      }
      return next;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableAllergenModalOpen]);

  /* Quando i modal con note si chiudono, resetta il campo tastiera totem */
  useEffect(() => {
    if (!menuItemVariantModal && totemKbField === "modal_note") setTotemKbField(null);
  }, [menuItemVariantModal]);

  useEffect(() => {
    if (!orderItemEditModal && totemKbField === "edit_note") setTotemKbField(null);
  }, [orderItemEditModal]);

  useEffect(() => {
    const onBeveragePhase = Boolean(pokeCurrentGroup && isBeverageGroupName(pokeCurrentGroup.name));
    if (!onBeveragePhase && totemKbField === "poke_note") setTotemKbField(null);
  }, [pokeCurrentGroup]);

  function confirmMenuItemVariantSelection() {
    if (!menuItemVariantModal) return;
    const { item, selectedByVariantId, note } = menuItemVariantModal;
    const variants = getMenuItemVariants(item);
    if (variants.length === 0) {
      setMenuItemVariantModal(null);
      addDishToOrder(item);
      return;
    }
    const parsed = extractAllergenCodesFromName(item.name);
    const details: string[] = [];
    let extraTotal = 0;
    const selectedSignature: string[] = [];
    for (const variant of variants) {
      const limits = getVariantLimits(variant);
      const selection = selectedByVariantId[variant.id] ?? {};
      const totalSelected = countSelectedForVariant(selection);
      if (totalSelected < limits.min) {
        showSettingsNotice("error", `Per ${variant.name} seleziona almeno ${limits.min} ${limits.min === 1 ? "opzione" : "opzioni"}`);
        return;
      }
      if (totalSelected > limits.max) {
        showSettingsNotice("error", `Per ${variant.name} puoi selezionare al massimo ${limits.max} ${limits.max === 1 ? "opzione" : "opzioni"}`);
        return;
      }
      const variantLabels: string[] = [];
      for (const [choiceIdRaw, qty] of Object.entries(selection)) {
        if (qty <= 0) continue;
        const choice = variant.choices.find((entry) => entry.id === Number(choiceIdRaw));
        if (!choice) continue;
      const extraPrice = Math.max(0, Number(choice.extra_price || 0));
        const qtyPrefix = qty > 1 ? `${qty}x ` : "";
        const label = choice.included || extraPrice <= 0
          ? `${qtyPrefix}${choice.name}`
          : `${qtyPrefix}${choice.name} (+${formatCurrency(extraPrice * qty)})`;
        variantLabels.push(label);
        if (!choice.included && extraPrice > 0) extraTotal += extraPrice * qty;
        selectedSignature.push(`${variant.id}:${choice.id}x${qty}`);
      }
      if (variantLabels.length > 0) {
        // Una riga per scelta: su scontrino e gestionale le varianti vanno una sotto l'altra
        for (const variantLabel of variantLabels) {
          details.push(`${variant.name}: ${variantLabel}`);
        }
      }
    }
    const cleanNote = String(note || "").trim();
    if (cleanNote) {
      details.push(`Note: ${cleanNote}`);
      selectedSignature.push(`n:${encodeURIComponent(cleanNote)}`);
    }
    const finalPrice = Number(item.price || 0) + extraTotal;
    const signature = selectedSignature.join("|");
    const existingEntry = orderItemsList.find(
      (entry) =>
        Number(entry.source_item_id ?? entry.id) === item.id &&
        String(entry.variant_signature || "") === signature
    );
    const cartId = existingEntry ? existingEntry.id : -(Date.now() + Math.round(Math.random() * 999));
    const serializedSelection: Record<number, Record<number, number>> = {};
    for (const [vIdRaw, choiceMap] of Object.entries(selectedByVariantId)) {
      const vId = Number(vIdRaw);
      const filtered: Record<number, number> = {};
      for (const [cIdRaw, qty] of Object.entries(choiceMap)) {
        const cId = Number(cIdRaw);
        if (qty > 0) filtered[cId] = qty;
      }
      if (Object.keys(filtered).length > 0) serializedSelection[vId] = filtered;
    }
    setOrderItems((old) => {
      const current = old[cartId];
      if (current) {
        return {
          ...old,
          [cartId]: { ...current, quantity: current.quantity + 1 }
        };
      }
      return {
        ...old,
        [cartId]: {
          id: cartId,
          source_item_id: item.id,
          variant_signature: signature,
          variant_selected_by_variant_id: serializedSelection,
          variant_note: cleanNote || undefined,
          name: parsed.cleanName,
          price: finalPrice,
          quantity: 1,
          details,
          course: 1
        }
      };
    });
    setMenuItemVariantModal(null);
  }

  function getMenuItemVariantModalPricePreview() {
    if (!menuItemVariantModal) return 0;
    const { item, selectedByVariantId } = menuItemVariantModal;
    const variants = getMenuItemVariants(item);
    let extraTotal = 0;
    for (const variant of variants) {
      const selection = selectedByVariantId[variant.id] ?? {};
      for (const [choiceIdRaw, qty] of Object.entries(selection)) {
        if (qty <= 0) continue;
        const choice = variant.choices.find((entry) => entry.id === Number(choiceIdRaw));
      if (!choice) continue;
      const extraPrice = Math.max(0, Number(choice.extra_price || 0));
        if (!choice.included && extraPrice > 0) extraTotal += extraPrice * qty;
      }
    }
    return Number(item.price || 0) + extraTotal;
  }

  function getMenuItemById(itemId: number) {
    if (!menu) return null;
    for (const category of menu.categories) {
      const found = category.items.find((item) => item.id === itemId);
      if (found) return found;
    }
    return null;
  }

  // Pesca gli items delle categorie menu con `is_beverage = true`, nell'ordine
  // delle categorie e dei prodotti definito in PokeManager.
  function getBeverageOptions(): BeverageOption[] {
    if (!menu) return [];
    const options: BeverageOption[] = [];
    const seenIds = new Set<number>();
    for (const category of menu.categories) {
      if (category.active === false) continue;
      if (!category.is_beverage) continue;
      const categoryName = String(category.name || "").trim();
      for (const item of category.items) {
        const itemActive = (item as MenuItem & { active?: boolean }).active;
        if (itemActive === false) continue;
        if (seenIds.has(item.id)) continue;
        seenIds.add(item.id);
        const parsed = extractAllergenCodesFromName(item.name);
        options.push({
          id: item.id,
          name: parsed.cleanName,
          price: Number(item.price || 0),
          is_out_of_stock: false,
          allergen_codes: Array.isArray(item.allergen_codes) ? item.allergen_codes : [],
          tag_ids: [],
          category_id: category.id,
          category_name: categoryName
        });
      }
    }
    return options;
  }

  function openDrinksModal() {
    setDrinksModalSelections({});
    setDrinksModalOpen(true);
  }

  function closeDrinksModal() {
    setDrinksModalOpen(false);
    setDrinksModalSelections({});
  }

  function updateDrinkSelection(optionId: number, delta: number) {
    setDrinksModalSelections((old) => {
      const current = old[optionId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const { [optionId]: _removed, ...rest } = old;
        return rest;
      }
      return { ...old, [optionId]: next };
    });
  }

  // Conferma e aggiunge le bevande selezionate al carrello come item indipendenti.
  // Ogni bevanda diventa un cart item separato (id univoco con timestamp + offset).
  function confirmDrinksSelection() {
    const entries = Object.entries(drinksModalSelections).filter(([, qty]) => qty && qty > 0);
    if (entries.length === 0) {
      closeDrinksModal();
      return;
    }
    const options = getBeverageOptions();
    setOrderItems((old) => {
      const next = { ...old };
      // base id: massimo id già usato + 1; usiamo timestamp per assicurare unicità
      const baseId = Date.now();
      let offset = 0;
      for (const [idStr, qty] of entries) {
        const optionId = Number(idStr);
        const option = options.find((opt) => opt.id === optionId);
        if (!option || !qty) continue;
        const cartId = baseId + offset;
        offset += 1;
        next[cartId] = {
          id: cartId,
          source_item_id: 0,
          name: option.name,
          price: Number(option.price || 0),
          quantity: qty,
          course: 1
        };
      }
      return next;
    });
    closeDrinksModal();
  }

  function openOrderItemEdit(item: CartItem) {
    if (item.poke_builder_id && item.poke_selected_by_group) {
      const builder = pokeBuilderItems.find((entry) => entry.id === item.poke_builder_id);
      if (!builder) {
        showSettingsNotice("error", "Non riesco a trovare la configurazione poke di questo prodotto.");
        return;
      }
      setOrderItemEditModal({
        cartItemId: item.id,
        mode: "poke",
        pokeBuilder: builder,
        selectedByGroup: JSON.parse(JSON.stringify(item.poke_selected_by_group)) as Record<number, Record<number, number>>,
        note: item.poke_note || ""
      });
      return;
    }

    const sourceId = Number(item.source_item_id || 0);
    if (sourceId > 0) {
      const menuItem = getMenuItemById(sourceId);
      const variants = menuItem ? getMenuItemVariants(menuItem) : [];
      if (menuItem && variants.length > 0) {
        const selectedByVariantId: Record<number, Record<number, number>> = {};
        variants.forEach((variant) => {
          const limits = getVariantLimits(variant);
          const stored = item.variant_selected_by_variant_id?.[variant.id];
          const choiceMap: Record<number, number> = {};
          if (stored && typeof stored === "object") {
            for (const [cIdRaw, qty] of Object.entries(stored)) {
              const cId = Number(cIdRaw);
              const q = Number(qty);
              if (variant.choices.some((c) => c.id === cId) && q > 0) {
                choiceMap[cId] = q;
              }
            }
          }
          if (Object.keys(choiceMap).length === 0) {
            // Fallback: prima choice o nulla
            if (limits.min >= 1 && variant.choices[0]) {
              choiceMap[variant.choices[0].id] = 1;
            }
          }
          selectedByVariantId[variant.id] = choiceMap;
        });
        setOrderItemEditModal({
          cartItemId: item.id,
          mode: "menu_variant",
          menuItem,
          selectedByVariantId,
          note: item.variant_note || ""
        });
        return;
      }
    }

    showSettingsNotice("error", "Questo prodotto non ha opzioni modificabili.");
  }

  function getOrderEditPokeSelectionCount(
    builder: BuilderItem,
    selectedByGroupMap: Record<number, Record<number, number>>,
    groupId: number
  ) {
    const qtyByOption = selectedByGroupMap[groupId] ?? {};
    const group = builder.groups.find((entry) => entry.id === groupId);
    if (!group) return Object.values(qtyByOption).reduce((sum, qty) => sum + qty, 0);
    return Object.entries(qtyByOption).reduce((sum, [optionIdRaw, qty]) => {
      const optionId = Number(optionIdRaw);
      const option = group.options.find((entry) => entry.id === optionId);
      if (!option || option.is_out_of_stock) return sum;
      return sum + qty;
    }, 0);
  }

  /**
   * Migra le quantità scelte da un builder all'altro quando si cambia "dimensione".
   * Match dei gruppi per nome di fase + indice ordinale (gestisce gruppi extra),
   * match delle opzioni per nome (case-insensitive trim).
   * Le quantità vengono cappate al nuovo `force_max` del gruppo.
   */
  function migratePokeSelectionsToBuilder(
    oldBuilder: BuilderItem,
    oldSelections: Record<number, Record<number, number>>,
    newBuilder: BuilderItem
  ): Record<number, Record<number, number>> {
    const groupOrdinalIndex = (builder: BuilderItem, groupId: number) => {
      const group = builder.groups.find((entry) => entry.id === groupId);
      if (!group) return -1;
      const baseName = displayPhaseName(group.name);
      const sameNameGroups = builder.groups.filter((entry) => displayPhaseName(entry.name) === baseName);
      return sameNameGroups.findIndex((entry) => entry.id === groupId);
    };
    const next: Record<number, Record<number, number>> = {};
    for (const newGroup of newBuilder.groups) {
      const newPhaseName = displayPhaseName(newGroup.name);
      const sameNameNew = newBuilder.groups.filter((entry) => displayPhaseName(entry.name) === newPhaseName);
      const newIndex = sameNameNew.findIndex((entry) => entry.id === newGroup.id);
      const oldGroup = oldBuilder.groups.find((entry) => {
        if (displayPhaseName(entry.name) !== newPhaseName) return false;
        return groupOrdinalIndex(oldBuilder, entry.id) === newIndex;
      });
      if (!oldGroup) continue;
      const oldGroupSelections = oldSelections[oldGroup.id] ?? {};
      const migratedGroup: Record<number, number> = {};
      let runningTotal = 0;
      const maxQty = isUnlimitedPokeGroup(newGroup.name)
        ? Number.POSITIVE_INFINITY
        : Math.max(0, Number(newGroup.force_max || 0));
      for (const [optionIdRaw, qty] of Object.entries(oldGroupSelections)) {
        if (qty <= 0) continue;
        const oldOption = oldGroup.options.find((entry) => entry.id === Number(optionIdRaw));
        if (!oldOption) continue;
        const targetName = oldOption.name.trim().toLowerCase();
        const newOption = newGroup.options.find((entry) => entry.name.trim().toLowerCase() === targetName);
        if (!newOption || newOption.is_out_of_stock) continue;
        const remaining = Math.max(0, maxQty - runningTotal);
        if (remaining <= 0) break;
        const cappedQty = Math.min(qty, remaining);
        if (cappedQty <= 0) continue;
        migratedGroup[newOption.id] = (migratedGroup[newOption.id] ?? 0) + cappedQty;
        runningTotal += cappedQty;
      }
      if (Object.keys(migratedGroup).length > 0) {
        next[newGroup.id] = migratedGroup;
      }
    }
    return next;
  }

  /**
   * Variante della migrazione che NON cappa al force_max del nuovo builder.
   * Serve per rilevare eccessi e mostrare il modal di rimozione manuale.
   */
  function mapPokeSelectionsToBuilderNoCap(
    oldBuilder: BuilderItem,
    oldSelections: Record<number, Record<number, number>>,
    newBuilder: BuilderItem
  ): Record<number, Record<number, number>> {
    const groupOrdinalIndex = (builder: BuilderItem, groupId: number) => {
      const group = builder.groups.find((entry) => entry.id === groupId);
      if (!group) return -1;
      const baseName = displayPhaseName(group.name);
      const sameNameGroups = builder.groups.filter((entry) => displayPhaseName(entry.name) === baseName);
      return sameNameGroups.findIndex((entry) => entry.id === groupId);
    };
    const next: Record<number, Record<number, number>> = {};
    for (const newGroup of newBuilder.groups) {
      const newPhaseName = displayPhaseName(newGroup.name);
      const sameNameNew = newBuilder.groups.filter((entry) => displayPhaseName(entry.name) === newPhaseName);
      const newIndex = sameNameNew.findIndex((entry) => entry.id === newGroup.id);
      const oldGroup = oldBuilder.groups.find((entry) => {
        if (displayPhaseName(entry.name) !== newPhaseName) return false;
        return groupOrdinalIndex(oldBuilder, entry.id) === newIndex;
      });
      if (!oldGroup) continue;
      const oldGroupSelections = oldSelections[oldGroup.id] ?? {};
      const migratedGroup: Record<number, number> = {};
      for (const [optionIdRaw, qty] of Object.entries(oldGroupSelections)) {
        if (qty <= 0) continue;
        const oldOption = oldGroup.options.find((entry) => entry.id === Number(optionIdRaw));
        if (!oldOption) continue;
        const targetName = oldOption.name.trim().toLowerCase();
        const newOption = newGroup.options.find((entry) => entry.name.trim().toLowerCase() === targetName);
        if (!newOption || newOption.is_out_of_stock) continue;
        migratedGroup[newOption.id] = (migratedGroup[newOption.id] ?? 0) + qty;
      }
      if (Object.keys(migratedGroup).length > 0) {
        next[newGroup.id] = migratedGroup;
      }
    }
    return next;
  }

  function countSelectionsForGroup(selections: Record<number, number> | undefined): number {
    if (!selections) return 0;
    return Object.values(selections).reduce((sum, qty) => sum + (qty > 0 ? qty : 0), 0);
  }

  function changeOrderEditPokeBuilder(nextBuilderId: number) {
    if (!orderItemEditModal || orderItemEditModal.mode !== "poke" || !orderItemEditModal.pokeBuilder || !orderItemEditModal.selectedByGroup) return;
    if (orderItemEditModal.pokeBuilder.id === nextBuilderId) return;
    const nextBuilder = pokeBuilderItemsPublic.find((entry) => entry.id === nextBuilderId);
    if (!nextBuilder) return;
    const mappedNoCap = mapPokeSelectionsToBuilderNoCap(orderItemEditModal.pokeBuilder, orderItemEditModal.selectedByGroup, nextBuilder);
    const hasOverflow = nextBuilder.groups.some((group) => {
      if (isUnlimitedPokeGroup(group.name)) return false;
      const max = Math.max(0, Number(group.force_max || 0));
      const selected = countSelectionsForGroup(mappedNoCap[group.id]);
      return max > 0 && selected > max;
    });
    if (hasOverflow) {
      setPokeSizeChangeModal({ nextBuilder, draftSelectedByGroup: mappedNoCap });
      return;
    }
    setOrderItemEditModal((old) => {
      if (!old || old.mode !== "poke" || !old.pokeBuilder || !old.selectedByGroup) return old;
      const migrated = migratePokeSelectionsToBuilder(old.pokeBuilder, old.selectedByGroup, nextBuilder);
      return {
        ...old,
        pokeBuilder: nextBuilder,
        selectedByGroup: migrated
      };
    });
  }

  function decrementPokeSizeChangeOption(groupId: number, optionId: number) {
    setPokeSizeChangeModal((old) => {
      if (!old) return old;
      const groupSelections = old.draftSelectedByGroup[groupId] ?? {};
      const currentQty = groupSelections[optionId] ?? 0;
      if (currentQty <= 0) return old;
      const nextGroup = { ...groupSelections };
      if (currentQty === 1) {
        delete nextGroup[optionId];
      } else {
        nextGroup[optionId] = currentQty - 1;
      }
      const nextDraft = { ...old.draftSelectedByGroup };
      if (Object.keys(nextGroup).length === 0) {
        delete nextDraft[groupId];
      } else {
        nextDraft[groupId] = nextGroup;
      }
      return { ...old, draftSelectedByGroup: nextDraft };
    });
  }

  function confirmPokeSizeChange() {
    if (!pokeSizeChangeModal) return;
    const { nextBuilder, draftSelectedByGroup } = pokeSizeChangeModal;
    const stillOverflow = nextBuilder.groups.some((group) => {
      if (isUnlimitedPokeGroup(group.name)) return false;
      const max = Math.max(0, Number(group.force_max || 0));
      const selected = countSelectionsForGroup(draftSelectedByGroup[group.id]);
      return max > 0 && selected > max;
    });
    if (stillOverflow) return;
    setOrderItemEditModal((old) => {
      if (!old || old.mode !== "poke") return old;
      return {
        ...old,
        pokeBuilder: nextBuilder,
        selectedByGroup: draftSelectedByGroup
      };
    });
    setPokeSizeChangeModal(null);
  }

  function getOrderEditPhaseLabel(builder: BuilderItem, groupId: number) {
    const group = builder.groups.find((entry) => entry.id === groupId);
    if (!group) return "fase";
    const baseName = displayPhaseName(group.name);
    const sameNameGroups = builder.groups.filter((entry) => displayPhaseName(entry.name) === baseName);
    if (sameNameGroups.length <= 1) return baseName;
    const index = sameNameGroups.findIndex((entry) => entry.id === groupId);
    if (index === 0) return baseName;
    if (index === 1) return `${baseName} Extra`;
    return index > 1 ? `${baseName} Extra ${index}` : baseName;
  }

  function getOrderEditGroupEffectiveLimits(builder: BuilderItem, groupId: number) {
    const group = builder.groups.find((entry) => entry.id === groupId);
    if (!group) return { min: 0, max: 0 };
    const baseName = displayPhaseName(group.name);
    const normalizedBaseName = baseName.trim().toLowerCase();
    const sameNameGroups = builder.groups.filter((entry) => displayPhaseName(entry.name) === baseName);
    const index = sameNameGroups.findIndex((entry) => entry.id === groupId);
    const isExtraPhase = index > 0 || isExtraGroup(group.name);
    const isBeveragePhase = isBeverageGroupName(normalizedBaseName) || isBeverageGroupName(group.name);
    return {
      min: isExtraPhase || isBeveragePhase ? 0 : Math.max(0, Number(group.force_min || 0)),
      // Fasi extra e bevande: quantità libera
      max: isExtraPhase || isBeveragePhase ? Number.POSITIVE_INFINITY : Math.max(0, Number(group.force_max || 0))
    };
  }

  function getDisplayDetailsForOrderItem(item: CartItem) {
    const details = Array.isArray(item.details) ? item.details : [];
    if (!item.poke_builder_id) return details;
    const phaseSeenCount: Record<string, number> = {};
    return details.map((detail) => {
      const separatorIdx = detail.indexOf(":");
      if (separatorIdx <= 0) return detail;
      const rawPhase = detail.slice(0, separatorIdx).trim();
      const tail = detail.slice(separatorIdx + 1);
      const normalizedPhase = rawPhase.toLowerCase();
      if (!normalizedPhase || normalizedPhase === "note" || normalizedPhase.startsWith("note ")) return detail;
      const count = (phaseSeenCount[normalizedPhase] ?? 0) + 1;
      phaseSeenCount[normalizedPhase] = count;
      if (count === 1) return detail;
      if (count === 2) return `${rawPhase} Extra:${tail}`;
      return `${rawPhase} Extra ${count - 1}:${tail}`;
    });
  }

  function editPokeIncrementOption(groupId: number, optionId: number) {
    setOrderItemEditModal((old) => {
      if (!old || old.mode !== "poke" || !old.pokeBuilder || !old.selectedByGroup) return old;
      const group = old.pokeBuilder.groups.find((entry) => entry.id === groupId);
      if (!group) return old;
      const option = group.options.find((entry) => entry.id === optionId);
      if (!option || option.is_out_of_stock) return old;
      const selectedCount = getOrderEditPokeSelectionCount(old.pokeBuilder, old.selectedByGroup, groupId);
      const limits = getOrderEditGroupEffectiveLimits(old.pokeBuilder, groupId);
      if (Number.isFinite(limits.max) && selectedCount >= limits.max) return old;
      const groupSelection = old.selectedByGroup[groupId] ?? {};
      return {
        ...old,
        selectedByGroup: {
          ...old.selectedByGroup,
          [groupId]: {
            ...groupSelection,
            [optionId]: (groupSelection[optionId] ?? 0) + 1
          }
        }
      };
    });
  }

  function editPokeDecrementOption(groupId: number, optionId: number) {
    setOrderItemEditModal((old) => {
      if (!old || old.mode !== "poke" || !old.selectedByGroup) return old;
      const groupSelection = old.selectedByGroup[groupId] ?? {};
      const currentQty = groupSelection[optionId] ?? 0;
      if (currentQty <= 0) return old;
      const nextSelection = { ...groupSelection };
      if (currentQty === 1) {
        delete nextSelection[optionId];
      } else {
        nextSelection[optionId] = currentQty - 1;
      }
      return {
        ...old,
        selectedByGroup: {
          ...old.selectedByGroup,
          [groupId]: nextSelection
        }
      };
    });
  }

  function saveOrderItemEdit() {
    if (!orderItemEditModal) return;
    if (orderItemEditModal.mode === "menu_variant" && orderItemEditModal.menuItem && orderItemEditModal.selectedByVariantId) {
      const variants = getMenuItemVariants(orderItemEditModal.menuItem);
      const details: string[] = [];
      let extraTotal = 0;
      const selectedSignature: string[] = [];
      for (const variant of variants) {
        const limits = getVariantLimits(variant);
        const selection = orderItemEditModal.selectedByVariantId![variant.id] ?? {};
        const totalSelected = countSelectedForVariant(selection);
        if (totalSelected < limits.min) {
          showSettingsNotice("error", `Per ${variant.name} seleziona almeno ${limits.min} ${limits.min === 1 ? "opzione" : "opzioni"}`);
          return;
        }
        if (totalSelected > limits.max) {
          showSettingsNotice("error", `Per ${variant.name} puoi selezionare al massimo ${limits.max} ${limits.max === 1 ? "opzione" : "opzioni"}`);
          return;
        }
        const variantLabels: string[] = [];
        for (const [choiceIdRaw, qty] of Object.entries(selection)) {
          if (qty <= 0) continue;
          const choice = variant.choices.find((entry) => entry.id === Number(choiceIdRaw));
          if (!choice) continue;
        const extraPrice = Math.max(0, Number(choice.extra_price || 0));
          const qtyPrefix = qty > 1 ? `${qty}x ` : "";
          const label = choice.included || extraPrice <= 0
            ? `${qtyPrefix}${choice.name}`
            : `${qtyPrefix}${choice.name} (+${formatCurrency(extraPrice * qty)})`;
          variantLabels.push(label);
          if (!choice.included && extraPrice > 0) extraTotal += extraPrice * qty;
          selectedSignature.push(`${variant.id}:${choice.id}x${qty}`);
        }
        if (variantLabels.length > 0) {
          // Una riga per scelta: su scontrino e gestionale le varianti vanno una sotto l'altra
          for (const variantLabel of variantLabels) {
            details.push(`${variant.name}: ${variantLabel}`);
          }
        }
      }
      const cleanNote = String(orderItemEditModal.note || "").trim();
      if (cleanNote) {
        details.push(`Note: ${cleanNote}`);
        selectedSignature.push(`n:${encodeURIComponent(cleanNote)}`);
      }
      const baseName = extractAllergenCodesFromName(orderItemEditModal.menuItem.name).cleanName;
      const nextPrice = Number(orderItemEditModal.menuItem.price || 0) + extraTotal;
      const nextSignature = selectedSignature.join("|");
      const serializedSelection: Record<number, Record<number, number>> = {};
      for (const [vIdRaw, choiceMap] of Object.entries(orderItemEditModal.selectedByVariantId!)) {
        const vId = Number(vIdRaw);
        const filtered: Record<number, number> = {};
        for (const [cIdRaw, qty] of Object.entries(choiceMap)) {
          const cId = Number(cIdRaw);
          if (qty > 0) filtered[cId] = qty;
        }
        if (Object.keys(filtered).length > 0) serializedSelection[vId] = filtered;
      }
      setOrderItems((old) => {
        const current = old[orderItemEditModal.cartItemId];
        if (!current) return old;
        return {
          ...old,
          [orderItemEditModal.cartItemId]: {
            ...current,
            source_item_id: orderItemEditModal.menuItem?.id,
            variant_signature: nextSignature,
            variant_selected_by_variant_id: serializedSelection,
            variant_note: cleanNote || undefined,
            name: baseName,
            details,
            price: nextPrice
          }
        };
      });
      setOrderItemEditModal(null);
      return;
    }

    if (orderItemEditModal.mode === "poke" && orderItemEditModal.pokeBuilder && orderItemEditModal.selectedByGroup) {
      const builder = orderItemEditModal.pokeBuilder;
      for (const group of builder.groups) {
        if (isBeverageGroupName(group.name)) continue;
        const limits = getOrderEditGroupEffectiveLimits(builder, group.id);
        const selectedCount = getOrderEditPokeSelectionCount(builder, orderItemEditModal.selectedByGroup, group.id);
        if (selectedCount < limits.min) {
          showSettingsNotice("error", `Completa la fase ${getOrderEditPhaseLabel(builder, group.id)}`);
          return;
        }
      }
      // Come in addCustomPokeToOrder: bevande scorporate come voci separate,
      // fasi senza selezioni senza riga placeholder.
      const beverageSelections: { option: BuilderItem["groups"][number]["options"][number]; quantity: number }[] = [];
      const details: string[] = [];
      let extra = 0;
      for (const group of builder.groups) {
        const selections = Object.entries(orderItemEditModal.selectedByGroup?.[group.id] ?? {})
          .map(([optionIdRaw, quantity]) => {
            const option = group.options.find((entry) => entry.id === Number(optionIdRaw));
            if (!option || option.is_out_of_stock || quantity <= 0) return null;
            return { option, quantity };
          })
          .filter(Boolean) as { option: BuilderItem["groups"][number]["options"][number]; quantity: number }[];
        if (isBeverageGroupName(group.name)) {
          beverageSelections.push(...selections);
          continue;
        }
        extra += selections.reduce((sum, entry) => sum + Number(entry.option.price || 0) * entry.quantity, 0);
        if (selections.length === 0) continue;
        const cleanedGroupName = getOrderEditPhaseLabel(builder, group.id);
        details.push(`${cleanedGroupName}: ${selections.map((entry) => `${entry.option.name} x${entry.quantity}`).join(", ")}`);
      }
      const cleanPokeNote = String(orderItemEditModal.note || "").trim();
      if (cleanPokeNote) {
        details.push(`Note: ${cleanPokeNote}`);
      }
      const nextPrice = Number(builder.price || 0) + extra;
      const pokeSelectedByGroup = JSON.parse(JSON.stringify(orderItemEditModal.selectedByGroup)) as Record<number, Record<number, number>>;
      for (const group of builder.groups) {
        if (isBeverageGroupName(group.name)) delete pokeSelectedByGroup[group.id];
      }
      setOrderItems((old) => {
        const current = old[orderItemEditModal.cartItemId];
        if (!current) return old;
        const next = {
          ...old,
          [orderItemEditModal.cartItemId]: {
            ...current,
            poke_builder_id: builder.id,
            poke_selected_by_group: pokeSelectedByGroup,
            poke_note: cleanPokeNote || undefined,
            name: `Poke personalizzata - ${builder.name}`,
            details,
            price: nextPrice
          }
        };
        let offset = 0;
        for (const selection of beverageSelections) {
          const cartId = Date.now() + offset;
          offset += 1;
          next[cartId] = {
            id: cartId,
            source_item_id: 0,
            name: selection.option.name,
            price: Number(selection.option.price || 0),
            quantity: selection.quantity,
            course: 1
          };
        }
        return next;
      });
      setOrderItemEditModal(null);
    }
  }

  function getOrderItemEditPricePreview() {
    if (!orderItemEditModal) return 0;
    if (orderItemEditModal.mode === "menu_variant" && orderItemEditModal.menuItem && orderItemEditModal.selectedByVariantId) {
      const variants = getMenuItemVariants(orderItemEditModal.menuItem);
      let extraTotal = 0;
      for (const variant of variants) {
        const selection = orderItemEditModal.selectedByVariantId[variant.id] ?? {};
        for (const [choiceIdRaw, qty] of Object.entries(selection)) {
          if (qty <= 0) continue;
          const choice = variant.choices.find((entry) => entry.id === Number(choiceIdRaw));
        if (!choice) continue;
        const extraPrice = Math.max(0, Number(choice.extra_price || 0));
          if (!choice.included && extraPrice > 0) extraTotal += extraPrice * qty;
        }
      }
      return Number(orderItemEditModal.menuItem.price || 0) + extraTotal;
    }
    if (orderItemEditModal.mode === "poke" && orderItemEditModal.pokeBuilder && orderItemEditModal.selectedByGroup) {
      const extra = orderItemEditModal.pokeBuilder.groups.reduce((sum, group) => {
        if (isBeverageGroupName(group.name)) return sum;
        return (
          sum +
          Object.entries(orderItemEditModal.selectedByGroup?.[group.id] ?? {}).reduce((groupSum, [optionIdRaw, quantity]) => {
            const option = group.options.find((entry) => entry.id === Number(optionIdRaw));
            if (!option || option.is_out_of_stock || quantity <= 0) return groupSum;
            return groupSum + option.price * quantity;
          }, 0)
        );
      }, 0);
      return Number(orderItemEditModal.pokeBuilder.price || 0) + extra;
    }
    return 0;
  }

  const isOrderEditValid = useMemo(() => {
    if (!orderItemEditModal) return true;
    if (orderItemEditModal.mode === "poke" && orderItemEditModal.pokeBuilder && orderItemEditModal.selectedByGroup) {
      const builder = orderItemEditModal.pokeBuilder;
      const selectedByGroup = orderItemEditModal.selectedByGroup;
      for (const group of builder.groups) {
        const limits = getOrderEditGroupEffectiveLimits(builder, group.id);
        const selected = getOrderEditPokeSelectionCount(builder, selectedByGroup, group.id);
        if (selected < limits.min) return false;
        if (limits.max > 0 && selected > limits.max) return false;
      }
      return true;
    }
    if (orderItemEditModal.mode === "menu_variant" && orderItemEditModal.menuItem && orderItemEditModal.selectedByVariantId) {
      const variants = getMenuItemVariants(orderItemEditModal.menuItem);
      for (const variant of variants) {
        const limits = getVariantLimits(variant);
        const total = countSelectedForVariant(orderItemEditModal.selectedByVariantId[variant.id]);
        if (total < limits.min) return false;
        if (total > limits.max) return false;
      }
      return true;
    }
    return true;
  }, [orderItemEditModal]);

  function addDishToOrder(item: MenuItem) {
    if (appSettings.site.orders_blocked.enabled) {
      setOrdersBlockedModalOpen(true);
      return;
    }
    const variants = getMenuItemVariants(item);
    if (variants.length > 0) {
      openMenuItemVariantModal(item);
      return;
    }
    const parsed = extractAllergenCodesFromName(item.name);
    setOrderItems((old) => {
      const existing = old[item.id];
      if (existing) {
        return {
          ...old,
          [item.id]: { ...existing, quantity: existing.quantity + 1 }
        };
      }
      return {
        ...old,
        [item.id]: {
          id: item.id,
          source_item_id: item.id,
          name: parsed.cleanName,
          price: item.price,
          quantity: 1,
          course: 1
        }
      };
    });
  }

  function updateDishQty(item: MenuItem, delta: number) {
    const variants = getMenuItemVariants(item);
    if (variants.length > 0) {
      if (delta > 0) {
        openMenuItemVariantModal(item);
        return;
      }
      const matching = orderItemsList.find((entry) => Number(entry.source_item_id ?? entry.id) === item.id);
      if (!matching) return;
      updateDishQtyById(matching.id, delta);
      return;
    }
    updateDishQtyById(item.id, delta);
  }

  function updateDishQtyById(itemId: number, delta: number) {
    setOrderItems((old) => {
      const existing = old[itemId];
      if (!existing) return old;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        const { [itemId]: _removed, ...rest } = old;
        return rest;
      }
      return {
        ...old,
        [itemId]: { ...existing, quantity: nextQty }
      };
    });
  }

  function removeFromOrder(itemId: number) {
    setOrderItems((old) => {
      const { [itemId]: _removed, ...rest } = old;
      return rest;
    });
  }

  function assignOrderItemCourse(itemId: number, course: 1 | 2 | 3) {
    setOrderItems((old) => {
      const existing = old[itemId];
      if (!existing) return old;
      if (clampCourse(existing.course) === course) return old;
      return {
        ...old,
        [itemId]: {
          ...existing,
          course
        }
      };
    });
  }

  function addCustomPokeToOrder() {
    if (!selectedBuilder) return;
    const hasInvalidGroup = selectedGroups.some((group) => !canProceedGroup(group));
    if (hasInvalidGroup) {
      showPokeActionMessage("Completa prima tutte le selezioni richieste");
      return;
    }
    // Le bevande scelte nella fase "Bevande" diventano voci separate del carrello
    // (come dal modal "Aggiungi bevande"): non entrano nei dettagli né nel prezzo della poke.
    const beverageSelections = selectedOptionsByGroup
      .filter((entry) => isBeverageGroupName(entry.group.name))
      .flatMap((entry) => entry.selections);
    const beverageTotal = beverageSelections.reduce(
      (sum, selection) => sum + Number(selection.option.price || 0) * selection.quantity,
      0
    );
    // Le fasi senza selezioni non generano righe: i placeholder "Nessun X" seguivano
    // la lingua del cliente e arrivavano non tradotti su scontrini e gestionale.
    const details = selectedOptionsByGroup
      .filter((entry) => !isBeverageGroupName(entry.group.name) && entry.selections.length > 0)
      .map((entry) => {
        const cleanedGroupName = getOrderEditPhaseLabel(selectedBuilder, entry.group.id);
        return `${cleanedGroupName}: ${entry.selections
          .map((selection) => `${selection.option.name} x${selection.quantity}`)
          .join(", ")}`;
      });
    const cleanPokeNote = pokeBuilderNote.trim();
    if (cleanPokeNote) {
      details.push(`Note: ${cleanPokeNote}`);
    }
    const pokeSelectedByGroup = JSON.parse(JSON.stringify(selectedByGroup)) as Record<number, Record<number, number>>;
    for (const group of selectedBuilder.groups) {
      if (isBeverageGroupName(group.name)) delete pokeSelectedByGroup[group.id];
    }
    const customId = -Date.now();
    setOrderItems((old) => {
      const next = { ...old };
      next[customId] = {
        id: customId,
        poke_builder_id: selectedBuilder.id,
        poke_selected_by_group: pokeSelectedByGroup,
        poke_note: cleanPokeNote || undefined,
        name: `Poke personalizzata - ${selectedBuilder.name}`,
        price: orderTotal - beverageTotal,
        quantity: 1,
        details,
        course: 1
      };
      let offset = 0;
      for (const selection of beverageSelections) {
        const cartId = Date.now() + offset;
        offset += 1;
        next[cartId] = {
          id: cartId,
          source_item_id: 0,
          name: selection.option.name,
          price: Number(selection.option.price || 0),
          quantity: selection.quantity,
          course: 1
        };
      }
      return next;
    });
    setPokeAddedMessage(t("pokeAddedToOrder"));
  }

  function startAnotherPoke() {
    resetBuilder();
    const url = new URL(window.location.href);
    if (url.searchParams.has("size")) {
      url.searchParams.delete("size");
      if (tableOrderNumber) {
        url.searchParams.set("view", "poke");
      }
      window.history.replaceState({}, "", `${url.pathname}${url.search}`);
    }
    scrollPokeProgressIntoView();
  }

  function openOrderDrawer() {
    setOrderOpen(true);
    setOrderClosing(false);
  }

  function closeOrderDrawer() {
    if (!orderOpen || orderClosing) return;
    setOrderClosing(true);
  }

  function handleOrderDrawerAnimationEnd() {
    if (!orderClosing) return;
    setOrderOpen(false);
    setOrderClosing(false);
  }

  function goToCheckout() {
    if (isTableOrderMode) {
      if (tableAccessRevoked) {
        return;
      }
      if (!tableGuestName.trim()) {
        setPendingTableOrderSubmit(true);
        setTableGuestModalOpen(true);
        return;
      }
      // Se ci sono allergeni attivi mostra prima il modal per associarli ai piatti
      if (publicExcludedAllergens.length > 0) {
        setTableAllergenModalOpen(true);
        return;
      }
      submitTableOrder();
      return;
    }
    closeOrderDrawer();
    setMenuCheckoutStep(1);
    setMenuCheckoutMessage("");
    setMenuCheckoutCompleted(false);
    goTo(isTotemLoggedIn ? "/totem/completa-ordine" : "/completa-ordine");
  }

  async function submitTableOrder() {
    if (!isTableOrderMode || orderItemsList.length === 0 || !tableOrderNumber) return;
    if (tableAccessRevoked) return;
    const guestName = tableGuestName.trim();
    if (!guestName) {
      setTableGuestModalOpen(true);
      return;
    }
    const accessCode = getCurrentTableAccessCode();
    if (!accessCode || !tableGuestSessionId || !tableGuestTableSessionId) {
      setTableAccessRevoked(true);
      return;
    }
    setPublicSaving(true);
    try {
      const tableDishAllergenParts = orderItemsList
        .filter((item) => (dishAllergenMap[item.id] ?? []).length > 0)
        .map((item) => {
          const labels = (dishAllergenMap[item.id] ?? []).map((code) => getAllergenTitleByCode(code));
          return `${item.name} (${labels.join(", ")})`;
        });
      const tableDishAllergenNote = tableDishAllergenParts.length > 0 ? `Attenzione: ${tableDishAllergenParts.join(" | ")}` : "";
      const tableNote = [`Ordine tavolo ${tableOrderNumber} - ${guestName}`, tableDishAllergenNote].filter(Boolean).join(" \u2014 ");
      await publicApi.createOrder({
        source: "qr_table",
        service_type: "table",
        access_code: accessCode,
        customer_name: `Tavolo ${tableOrderNumber} - ${guestName}`,
        table_number: tableOrderNumber,
        note: tableNote,
        total_price: orderTotalAmount,
        payload: {
          type: "table_qr_order",
          table_number: tableOrderNumber,
          guest_name: guestName,
          table_session_id: tableGuestTableSessionId,
          session_id: tableGuestSessionId,
          items: orderItemsList.map((item) => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            unit_price: item.price,
            details: item.details ?? [],
            course: clampCourse(item.course)
          }))
        }
      });
      setOrderItems({});
      setDishAllergenMap({});
      resetBuilder();
      setTableOrderSuccessOpen(true);
      setOrderOpen(false);
      setOrderClosing(false);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "";
      if (message.toLowerCase().includes("chius") || message.toLowerCase().includes("scadut")) {
        setTableAccessRevoked(true);
      } else {
        showSettingsNotice("error", e instanceof Error ? e.message : "Errore invio ordine tavolo");
      }
    } finally {
      setPublicSaving(false);
    }
  }

  async function submitTableGuestName() {
    if (!tableOrderNumber || !tableGuestSessionId) return;
    const guestName = tableGuestInput.trim();
    if (!guestName) return;
    const guestNames = [guestName];
    const accessCode = getCurrentTableAccessCode();
    if (!accessCode) return;
    setPublicSaving(true);
    try {
      const result = (await publicApi.joinTable({
        table_number: tableOrderNumber,
        access_code: accessCode,
        session_id: tableGuestSessionId,
        guest_name: guestName,
        covers_count: tableGuestCount,
        guest_names: guestNames
      })) as {
        guests?: string[];
        guest_name?: string;
        table_session_id?: number | null;
        cover_rule?: { name?: string; cost_pp?: number };
      };
      const savedName = String(result?.guest_name || guestName).trim();
      const scope = getTableGuestStorageScope(tableOrderNumber, accessCode);
      try {
        window.localStorage.setItem(getTableGuestNameStorageKey(scope), savedName);
        // Persiste il count scelto dall'utente per questa sessione
        window.localStorage.setItem(getTableGuestCountStorageKey(scope), String(tableGuestCount));
      } catch {
        // noop
      }
      setTableGuestName(savedName);
      setTableGuestInput(savedName);
      setTableGuestModalOpen(false);
      setTableGuestPendingName(false);
      setTableAccessRevoked(false);
      setTableGuestsList(Array.isArray(result?.guests) ? result.guests : []);
      setTableGuestTableSessionId(typeof result?.table_session_id === "number" ? result.table_session_id : null);
      // Salva la cover_rule dall'API (fonte autoritativa)
      const apiRule = result?.cover_rule;
      if (apiRule && typeof apiRule.cost_pp === "number") {
        setTableApiCoverRule({ name: String(apiRule.name ?? "Coperto"), cost_pp: apiRule.cost_pp });
      }
      if (pendingTableOrderSubmit) {
        setPendingTableOrderSubmit(false);
        if (publicExcludedAllergens.length > 0) {
          setTableAllergenModalOpen(true);
        } else {
          submitTableOrder();
        }
      }
    } catch (e: unknown) {
      // Senza questo catch l'invio fallito restava muto: spinner di un
      // attimo e nessun messaggio, come un tasto che non funziona.
      const message = e instanceof Error ? e.message : "";
      if (message.toLowerCase().includes("chius") || message.toLowerCase().includes("scadut")) {
        setTableAccessRevoked(true);
      } else {
        showSettingsNotice("error", t("tableNetworkError"));
      }
    } finally {
      setPublicSaving(false);
    }
  }

  const TOTEM_KB_ROWS = [
    ["1","2","3","4","5","6","7","8","9","0"],
    ["Q","W","E","R","T","Y","U","I","O","P"],
    ["A","S","D","F","G","H","J","K","L"],
    ["Z","X","C","V","B","N","M"],
  ];

  function handleTotemKey(key: string) {
    if (!totemKbField) return;
    const isSpecial = key === "⌫" || key === " ";
    if (totemKbField === "modal_note") {
      setMenuItemVariantModal((old) => {
        if (!old) return old;
        const cur = old.note ?? "";
        if (key === "⌫") return { ...old, note: cur.slice(0, -1) };
        if (key === " ") return { ...old, note: cur + " " };
        const ch = totemKbCaps ? key.toUpperCase() : key.toLowerCase();
        return { ...old, note: cur + ch };
      });
    } else if (totemKbField === "edit_note") {
      setOrderItemEditModal((old) => {
        if (!old) return old;
        const cur = (old as { note?: string }).note ?? "";
        if (key === "⌫") return { ...old, note: cur.slice(0, -1) };
        if (key === " ") return { ...old, note: cur + " " };
        const ch = totemKbCaps ? key.toUpperCase() : key.toLowerCase();
        return { ...old, note: cur + ch };
      });
    } else if (totemKbField === "poke_note") {
      setPokeBuilderNote((cur) => {
        if (key === "⌫") return cur.slice(0, -1);
        if (key === " ") return cur + " ";
        const ch = totemKbCaps ? key.toUpperCase() : key.toLowerCase();
        return cur + ch;
      });
    } else {
      setMenuCheckoutForm((old) => {
        const cur: string = old[totemKbField as keyof typeof old] as string ?? "";
        if (key === "⌫") return { ...old, [totemKbField]: cur.slice(0, -1) };
        if (key === " ") return { ...old, [totemKbField]: cur + " " };
        const ch = totemKbCaps ? key.toUpperCase() : key.toLowerCase();
        return { ...old, [totemKbField]: cur + ch };
      });
    }
    /* Auto-caps: dopo la prima lettera reale si disattiva il maiuscolo */
    if (!isSpecial && totemKbCaps) {
      setTotemKbCaps(false);
    }
  }

  async function submitTotemLogin() {
    const pw = totemPasswordInput.trim();
    if (!pw) return;
    setTotemLoginBusy(true);
    setTotemLoginError("");
    try {
      await publicApi.validateTotem({ password: pw });
      try { window.sessionStorage.setItem("pokedo_totem_auth", "1"); } catch { /* noop */ }
      setIsTotemLoggedIn(true);
      setTotemPasswordInput("");
      // Stay at /totem — the menu renders here now
    } catch (e: unknown) {
      setTotemLoginError(e instanceof Error ? e.message : "Password non valida");
    } finally {
      setTotemLoginBusy(false);
    }
  }

  async function submitTotemOrder() {
    if (orderItemsList.length === 0) return;
    const firstName = menuCheckoutForm.first_name.trim();
    const lastName = menuCheckoutForm.last_name.trim();
    const customerName = `${firstName} ${lastName}`.trim();
    if (!customerName) return;
    const isLater = totemPickupChoice === "later";
    const pickupTimeText = isLater
      ? (menuCheckoutForm.pickup_hour === PICKUP_HOUR_ASAP_VALUE
          ? "Prima possibile"
          : `${menuCheckoutForm.pickup_hour}:${menuCheckoutForm.pickup_minute}`)
      : null;
    setPublicSaving(true);
    try {
      const customerAllergenCodes = menuCheckoutForm.customer_allergen_codes.slice().sort((a, b) => a - b);
      const customerAllergenLabels = customerAllergenCodes.map((code) => getAllergenTitleByCode(code));
      const allergensNote = customerAllergenLabels.length > 0 ? `Allergeni: ${customerAllergenLabels.join(" ")}` : "";
      const dishAllergenNoteParts = orderItemsList
        .filter((item) => (dishAllergenMap[item.id] ?? []).length > 0)
        .map((item) => {
          const labels = (dishAllergenMap[item.id] ?? []).map((code) => getAllergenTitleByCode(code));
          return `${item.name} (${labels.join(", ")})`;
        });
      const dishAllergenNote = dishAllergenNoteParts.length > 0 ? `Attenzione: ${dishAllergenNoteParts.join(" | ")}` : "";
      const pickupNote = isLater && menuCheckoutForm.pickup_date
        ? `Ritiro il ${formatDateDdMmYyyy(menuCheckoutForm.pickup_date)} alle ${pickupTimeText}`
        : "";
      const totemNote = [allergensNote, pickupNote, menuCheckoutForm.order_note.trim(), dishAllergenNote].filter(Boolean).join(" — ");
      await publicApi.createOrder({
        source: "totem",
        service_type: "totem",
        customer_name: customerName,
        table_number: null,
        note: totemNote || undefined,
        total_price: orderTotalAmount,
        payload: {
          type: "totem_order",
          totem_pickup_type: isLater ? "later" : "now",
          ...(isLater && menuCheckoutForm.pickup_date ? {
            pickup_date: menuCheckoutForm.pickup_date,
            pickup_time: pickupTimeText ?? undefined
          } : {}),
          contact: { first_name: firstName, last_name: lastName },
          customer_allergen_codes: customerAllergenCodes,
          customer_allergen_labels: customerAllergenLabels,
          items: orderItemsList.map((item) => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            unit_price: item.price,
            details: item.details ?? []
          }))
        }
      });
      setOrderItems({});
      resetBuilder();
      setOrderOpen(false);
      setOrderClosing(false);
      setDishAllergenMap({});
      setTotemPickupChoice(null);
      pickupDateTouchedRef.current = false;
      setPickupDateNotice("");
      setMenuCheckoutForm({
        first_name: "",
        last_name: "",
        phone: "",
        email: "",
        pickup_date: getTodayIsoDate(),
        pickup_hour: "",
        pickup_minute: "",
        order_note: "",
        customer_allergen_codes: []
      });
      setTotemOrderSuccess(true);
    } catch (e: unknown) {
      showSettingsNotice("error", e instanceof Error ? e.message : "Errore invio ordine totem");
    } finally {
      setPublicSaving(false);
    }
  }

  async function submitCheckoutOrder() {
    if (orderItemsList.length === 0) return;
    const customerName = `${menuCheckoutForm.first_name} ${menuCheckoutForm.last_name}`.trim();
    setPublicSaving(true);
    try {
      const customerOrderNote = String(menuCheckoutForm.order_note || "").trim();
      const customerAllergenCodes = menuCheckoutForm.customer_allergen_codes.slice().sort((a, b) => a - b);
      const customerAllergenLabels = customerAllergenCodes.map((code) => getAllergenTitleByCode(code));
      const customerAllergensLabel =
        customerAllergenLabels.length > 0 ? customerAllergenLabels.join(" ") : "";
      // Nota e payload restano sempre in italiano (lo scontrino e il gestionale
      // sono letti dal ristoratore); la UI continua a mostrare l'etichetta tradotta.
      const pickupTimeLabelIt = isPickupAsapSelected ? "Prima possibile" : pickupTimeLabel;
      const pickupNote = isPickupAsapSelected
        ? `Ritiro richiesto il ${formatDateDdMmYyyy(menuCheckoutForm.pickup_date)}: ${pickupTimeLabelIt}`
        : `Ritiro richiesto il ${formatDateDdMmYyyy(menuCheckoutForm.pickup_date)} alle ${pickupTimeLabelIt}`;
      const regularDishAllergenParts = orderItemsList
        .filter((item) => (dishAllergenMap[item.id] ?? []).length > 0)
        .map((item) => {
          const labels = (dishAllergenMap[item.id] ?? []).map((code) => getAllergenTitleByCode(code));
          return `${item.name} (${labels.join(", ")})`;
        });
      const regularDishAllergenNote = regularDishAllergenParts.length > 0 ? `Attenzione: ${regularDishAllergenParts.join(" | ")}` : "";
      const orderNote = [
        pickupNote,
        customerAllergensLabel ? `Allergeni: ${customerAllergensLabel}` : "",
        customerOrderNote,
        regularDishAllergenNote
      ].filter(Boolean).join(" \u2014 ");
      await publicApi.createOrder({
        source: "website",
        service_type: "pickup",
        customer_name: customerName || null,
        table_number: null,
        note: orderNote,
        total_price: orderTotalAmount,
        payload: {
          type: "menu_checkout_order",
          contact: {
            first_name: menuCheckoutForm.first_name,
            last_name: menuCheckoutForm.last_name,
            phone: menuCheckoutForm.phone,
            email: menuCheckoutForm.email
          },
          pickup_date: menuCheckoutForm.pickup_date,
          pickup_time: pickupTimeLabelIt,
          pickup_asap: isPickupAsapSelected,
          customer_note: customerOrderNote,
          customer_allergen_codes: customerAllergenCodes,
          customer_allergen_labels: customerAllergenLabels,
          items: orderItemsList.map((item) => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            unit_price: item.price,
            details: item.details ?? []
          }))
        }
      });
      setOrderItems({});
      setDishAllergenMap({});
      setMenuCheckoutStep(1);
      setMenuCheckoutMessage("Ordine inviato correttamente.");
      setMenuCheckoutCompleted(true);
      pickupDateTouchedRef.current = false;
      setPickupDateNotice("");
      setMenuCheckoutForm({
        pickup_date: getTodayIsoDate(),
        pickup_hour: "",
        pickup_minute: "",
        first_name: "",
        last_name: "",
        phone: "",
        email: "",
        order_note: "",
        customer_allergen_codes: []
      });
    } catch (e: unknown) {
      setMenuCheckoutMessage(e instanceof Error ? e.message : t("orderSendError"));
    } finally {
      setPublicSaving(false);
    }
  }

  function pickBuilder(itemId: number, source: "manual" | "url" = "manual") {
    const entry = pokeBuilderItems.find((b) => b.id === itemId);
    if (!entry || entry.active === false) return;
    setSelectedBuilderId(itemId);
    setPokeFlowStep(1);
    setPokeMaxVisitedStep(1);
    setSelectedByGroup({});
    setPokeLimitMessage("");
    setPokeAddedMessage("");
    setPokeActionMessage("");
    if (source === "manual" && (route === "/crea-la-tua-poke" || route === "/totem/crea-la-tua-poke")) {
      const url = new URL(window.location.href);
      url.searchParams.set("size", String(itemId));
      if (tableOrderNumber) {
        url.searchParams.set("view", "poke");
      }
      window.history.replaceState({}, "", `${url.pathname}${url.search}`);
    }
  }

  function showPokeLimitMessage(message: string) {
    setPokeLimitMessage(message);
    if (pokeLimitTimerRef.current) window.clearTimeout(pokeLimitTimerRef.current);
    pokeLimitTimerRef.current = window.setTimeout(() => {
      setPokeLimitMessage("");
    }, 3000);
  }

  function showPokeActionMessage(message: string) {
    setPokeActionMessage(message);
    if (pokeActionTimerRef.current) window.clearTimeout(pokeActionTimerRef.current);
    pokeActionTimerRef.current = window.setTimeout(() => {
      setPokeActionMessage("");
    }, 2500);
  }

  function getGroupSelectionCount(groupId: number) {
    const qtyByOption = selectedByGroup[groupId] ?? {};
    const group = selectedBuilder?.groups.find((entry) => entry.id === groupId);
    if (!group) return Object.values(qtyByOption).reduce((sum, qty) => sum + qty, 0);
    return Object.entries(qtyByOption).reduce((sum, [optionIdRaw, qty]) => {
      const optionId = Number(optionIdRaw);
      const option = group.options.find((entry) => entry.id === optionId);
      if (!option || option.is_out_of_stock) return sum;
      return sum + qty;
    }, 0);
  }

  function getOptionQuantity(groupId: number, optionId: number) {
    return selectedByGroup[groupId]?.[optionId] ?? 0;
  }

  function incrementOption(
    group: BuilderItem["groups"][number],
    option: BuilderItem["groups"][number]["options"][number]
  ) {
    if (option.is_out_of_stock) return;
    // Bevande e fasi "Extra" non hanno limite di quantità totale
    const isUnlimitedGroup = isUnlimitedPokeGroup(group.name);
    const selectedCount = getGroupSelectionCount(group.id);
    if (!isUnlimitedGroup && selectedCount >= group.force_max) {
      showPokeLimitMessage(`Max ${group.force_max} ${displayPhaseName(group.name)} — ${t("phaseMaxHint")}`);
      return;
    }
    setPokeLimitMessage("");
    setPokeActionMessage("");
    setSelectedByGroup((old) => {
      const groupSelection = old[group.id] ?? {};
      return {
        ...old,
        [group.id]: {
          ...groupSelection,
          [option.id]: (groupSelection[option.id] ?? 0) + 1
        }
      };
    });
  }

  function decrementOption(groupId: number, optionId: number) {
    setSelectedByGroup((old) => {
      const groupSelection = old[groupId] ?? {};
      const currentQty = groupSelection[optionId] ?? 0;
      if (currentQty <= 0) return old;
      const nextSelection = { ...groupSelection };
      if (currentQty === 1) {
        delete nextSelection[optionId];
      } else {
        nextSelection[optionId] = currentQty - 1;
      }
      return {
        ...old,
        [groupId]: nextSelection
      };
    });
    setPokeActionMessage("");
  }

  function canProceedGroup(group: BuilderItem["groups"][number]) {
    // Bevande e fasi "Extra": nessun vincolo (min 0, max libero)
    if (isUnlimitedPokeGroup(group.name)) return true;
    const selectedCount = getGroupSelectionCount(group.id);
    if (!group.required) return selectedCount <= group.force_max;
    return selectedCount >= group.force_min && selectedCount <= group.force_max;
  }

  function scrollPokeProgressIntoView() {
    /* Su mobile lo stepper desktop è display:none, quindi scrollIntoView non porta in cima:
       come fallback portiamo la finestra in alto. */
    const isMobile = typeof window !== "undefined" && window.matchMedia("(max-width: 1024px)").matches;
    if (isMobile) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    pokeProgressRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goNextPokeStep() {
    if (pokeFlowStep === 0) {
      if (!selectedBuilderId) {
        showPokeActionMessage("Seleziona prima la dimensione");
        return;
      }
      setPokeFlowStep(1);
      setPokeMaxVisitedStep((old) => Math.max(old, 1));
      setPokeActionMessage("");
      scrollPokeProgressIntoView();
      return;
    }
    if (!pokeCurrentGroup) return;
    if (!canProceedGroup(pokeCurrentGroup)) {
      const selectedCount = getGroupSelectionCount(pokeCurrentGroup.id);
      if (selectedCount < pokeCurrentGroup.force_min) {
        const missing = pokeCurrentGroup.force_min - selectedCount;
        showPokeActionMessage(`${missing} ${displayPhaseName(pokeCurrentGroup.name)} ${t("next").toLowerCase()}`);
        return;
      }
      showPokeActionMessage(`${displayPhaseName(pokeCurrentGroup.name)}: max raggiunto`);
      return;
    }
    /* Se passando avanti il prossimo gruppo è un “Extra” della stessa fase del gruppo attuale,
       chiediamo prima conferma con un modal Sì/No. */
    if (selectedBuilder) {
      const currentGroupIndex = pokeFlowStep - 1; // selectedGroups index del gruppo corrente
      const currentGroup = selectedBuilder.groups[currentGroupIndex];
      const nextGroupIndex = currentGroupIndex + 1;
      const nextGroup = selectedBuilder.groups[nextGroupIndex];
      if (
        currentGroup &&
        nextGroup &&
        !isExtraGroup(currentGroup.name) &&
        isExtraGroup(nextGroup.name) &&
        phaseKeyFromGroupName(currentGroup.name) === phaseKeyFromGroupName(nextGroup.name)
      ) {
        // Trova lo step "salta gli extra di questa fase": primo gruppo successivo non-extra (o non della stessa fase)
        let skipIndex = nextGroupIndex;
        const phaseKey = phaseKeyFromGroupName(currentGroup.name);
        while (
          skipIndex < selectedBuilder.groups.length &&
          isExtraGroup(selectedBuilder.groups[skipIndex].name) &&
          phaseKeyFromGroupName(selectedBuilder.groups[skipIndex].name) === phaseKey
        ) {
          skipIndex += 1;
        }
        const nextStepWithExtra = Math.min(pokeStepsTotal - 1, pokeFlowStep + 1);
        // Se non ci sono altri gruppi dopo gli extra, lo step "salta" porta all'ultima posizione valida
        const nextStepSkipExtra = Math.min(pokeStepsTotal - 1, skipIndex + 1);
        setPokeExtraPrompt({
          phaseLabel: displayPhaseName(currentGroup.name),
          nextStepWithExtra,
          nextStepSkipExtra
        });
        return;
      }
    }
    setPokeFlowStep((s) => {
      const next = Math.min(pokeStepsTotal - 1, s + 1);
      setPokeMaxVisitedStep((old) => Math.max(old, next));
      return next;
    });
    setPokeActionMessage("");
    scrollPokeProgressIntoView();
  }

  function confirmPokeExtraPrompt(addExtra: boolean) {
    if (!pokeExtraPrompt) return;
    const target = addExtra ? pokeExtraPrompt.nextStepWithExtra : pokeExtraPrompt.nextStepSkipExtra;
    setPokeFlowStep(target);
    setPokeMaxVisitedStep((old) => Math.max(old, target));
    setPokeActionMessage("");
    setPokeExtraPrompt(null);
    scrollPokeProgressIntoView();
  }

  const loadingLabel =
    route === "/"
      ? t("loadingHome")
      : route === "/menu"
        ? t("loadingMenu")
        : route === "/crea-la-tua-poke"
          ? t("loadingPokeBuilder")
          : route === "/completa-ordine"
            ? t("loadingOrderPage")
            : t("loadingAdmin");

  const shell = {
    nav: {
      error,
      goToMenuPage,
      goToPokePage,
      languageMenuOpen,
      loading,
      loadingLabel,
      mobileMenuOpen,
      navigationTick,
      route,
      routeOverlayLoading,
      setError,
      setLanguageMenuOpen,
      setLoading,
      setMobileMenuOpen,
      setNavigationTick,
      setRoute,
      setRouteOverlayLoading,
      setUiLanguage,
      t,
      uiLanguage,
    },
    settings: {
      appSettings,
      businessAddress,
      businessPhone,
      isDefaultTenantLogo,
      publicBrandLabel,
      resolvedLogoUrl,
      setAppSettings,
      setSettingsNotice,
      setSettingsNoticeVisible,
      settingsNotice,
      settingsNoticeHideTimer,
      settingsNoticeRemoveTimer,
      settingsNoticeVisible,
      showSettingsNotice,
    },
    publicStore: {
      saving,
      ordersBlockedModalOpen,
      setOrdersBlockedModalOpen,
      aboutStripRef,
      additionalFilterTagOptions,
      confirmMenuItemVariantSelection,
      countSelectedForVariant,
      dishAllergenMap,
      dynamicDescriptionMap,
      featuredFoodCategories,
      filteredMenuCategories,
      galleryImages,
      galleryLightboxSrc,
      getBeverageOptions,
      getMenuItemById,
      getMenuItemQuantity,
      getMenuItemVariantModalPricePreview,
      getMenuItemVariants,
      getVariantLimits,
      heroTrailProgress,
      home,
      homeHeroSlide,
      infoModalAllergenCodes,
      infoModalAllergens,
      infoModalItem,
      infoModalParsed,
      loadPublic,
      menu,
      menuAllergenAccordionOpen,
      menuItemVariantModal,
      openMenuItemVariantModal,
      optimizeGalleryImageSrc,
      publicActionPending,
      publicActiveFilterTags,
      publicExcludedAllergens,
      publicFilterCount,
      setDishAllergenMap,
      setDynamicDescriptionMap,
      setGalleryLightboxSrc,
      setHeroTrailProgress,
      setHome,
      setHomeHeroSlide,
      setInfoModalItem,
      setMenu,
      setMenuAllergenAccordionOpen,
      setMenuItemVariantModal,
      setPublicActionPending,
      setPublicActiveFilterTags,
      setPublicExcludedAllergens,
      setPublicSaving,
      showcaseImages,
      translateDescription,
    },
    cart: {
      addCustomPokeToOrder,
      addDishToOrder,
      changeOrderEditPokeBuilder,
      closeDrinksModal,
      closeOrderDrawer,
      confirmDrinksSelection,
      confirmPokeSizeChange,
      countSelectionsForGroup,
      decrementPokeSizeChangeOption,
      draggingOrderItemId,
      drinksModalOpen,
      drinksModalSelections,
      editPokeDecrementOption,
      editPokeIncrementOption,
      getDisplayDetailsForOrderItem,
      getOrderEditGroupEffectiveLimits,
      getOrderEditPhaseLabel,
      getOrderEditPokeSelectionCount,
      getOrderItemEditPricePreview,
      handleOrderDrawerAnimationEnd,
      isOrderEditValid,
      mapPokeSelectionsToBuilderNoCap,
      migratePokeSelectionsToBuilder,
      openDrinksModal,
      openOrderDrawer,
      openOrderItemEdit,
      orderClosing,
      orderCount,
      orderItemEditModal,
      orderItems,
      orderItemsList,
      orderOpen,
      orderStorageKey,
      orderTotalAmount,
      pokeSizeChangeModal,
      removeFromOrder,
      saveOrderItemEdit,
      setDraggingOrderItemId,
      setDrinksModalOpen,
      setDrinksModalSelections,
      setOrderClosing,
      setOrderItemEditModal,
      setOrderItems,
      setOrderOpen,
      setOrderStorageKey,
      setPokeSizeChangeModal,
      startAnotherPoke,
      updateDishQty,
      updateDishQtyById,
      updateDrinkSelection,
    },
    pokeBuilder: {
      activePhaseIndex,
      activePhaseKey,
      activePokeStorySegment,
      canProceedGroup,
      confirmPokeExtraPrompt,
      decrementOption,
      displayPhaseName,
      filteredPokeCurrentOptions,
      getBaseKey,
      getBuilderGroupLimit,
      getGroupSelectionCount,
      getOptionQuantity,
      goNextPokeStep,
      incrementOption,
      isExtraGroup,
      isUnlimitedPokeGroup,
      maxSequentialAccessibleStep,
      mobilePokeSummarySheetOpen,
      orderTotal,
      phaseGroupCounts,
      phaseKeyFromGroupName,
      phaseLabelMap,
      phaseToStep,
      pickBuilder,
      pokeActionMessage,
      pokeActionTimerRef,
      pokeAddedMessage,
      pokeAllergenAccordionOpen,
      pokeBuilderItems,
      pokeBuilderItemsPublic,
      pokeBuilderNote,
      pokeBuilderSizeTierClass,
      pokeCurrentGroup,
      pokeExtraPrompt,
      pokeFlowStep,
      pokeLimitMessage,
      pokeLimitTimerRef,
      pokeMaxVisitedStep,
      pokePhases,
      pokeProgressRef,
      pokeRules,
      pokeStepsTotal,
      pokeStoryInfoModalOpen,
      pokeStoryLeftSegments,
      pokeStoryRef,
      pokeStoryRightSegments,
      pokeStorySegments,
      pokeSummaryModalOpen,
      pokeSummaryRowStrongContent,
      pokeSummaryRows,
      pokeSummarySegments,
      resetBuilder,
      scrollPokeProgressIntoView,
      selectedBuilder,
      selectedBuilderId,
      selectedByGroup,
      selectedGroups,
      selectedOptionsByGroup,
      selectedOptionsWithPrice,
      setMobilePokeSummarySheetOpen,
      setPokeActionMessage,
      setPokeAddedMessage,
      setPokeAllergenAccordionOpen,
      setPokeBuilderNote,
      setPokeExtraPrompt,
      setPokeFlowStep,
      setPokeLimitMessage,
      setPokeMaxVisitedStep,
      setPokeRules,
      setPokeStoryInfoModalOpen,
      setPokeSummaryModalOpen,
      setSelectedBuilderId,
      setSelectedByGroup,
      showPokeActionMessage,
      showPokeLimitMessage,
    },
    checkout: {
      buildSlotsForDate,
      canGoStep2,
      canGoStep3,
      canGoStep4,
      customerTouched,
      getIsoDayIndex,
      goToCheckout,
      handlePickupDateChange,
      isEmailValid,
      isPhoneValid,
      isPickupAsapSelected,
      menuCheckoutCompleted,
      menuCheckoutForm,
      menuCheckoutMessage,
      menuCheckoutProgress,
      menuCheckoutStep,
      nextAvailablePickupDate,
      phoneDigitsOnly,
      pickupAllowedHours,
      pickupAllowedMinutesForHour,
      pickupAllowedSlots,
      pickupBaseSlots,
      pickupDateNotice,
      pickupDateTimeLabel,
      pickupDateTouchedRef,
      pickupNowTick,
      pickupTimeLabel,
      setCustomerTouched,
      setMenuCheckoutCompleted,
      setMenuCheckoutForm,
      setMenuCheckoutMessage,
      setMenuCheckoutStep,
      setPickupDateNotice,
      setPickupNowTick,
      submitCheckoutOrder,
      todayIsoForPickup,
    },
    table: {
      activeTableCoverRule,
      assignOrderItemCourse,
      generateTableGuestSessionId,
      getCurrentTableAccessCode,
      isTableOrderMode,
      leaveClosedTable,
      pendingTableOrderSubmit,
      setPendingTableOrderSubmit,
      setTableAccessRevoked,
      setTableAllergenModalOpen,
      setTableApiCoverRule,
      setTableGuestCount,
      setTableGuestInput,
      setTableGuestModalOpen,
      setTableGuestName,
      setTableGuestPendingName,
      setTableGuestSessionId,
      setTableGuestTableSessionId,
      setTableGuestsList,
      setTableOrderNumber,
      setTableOrderSuccessOpen,
      setTableValidating,
      showTableCoursePlanner,
      submitTableGuestName,
      submitTableOrder,
      tableAccessRevoked,
      tableAllergenModalOpen,
      tableApiCoverRule,
      tableCourseBuckets,
      tableGuestCount,
      tableGuestInput,
      tableGuestModalOpen,
      tableGuestName,
      tableGuestPendingName,
      tableGuestSessionId,
      tableGuestTableSessionId,
      tableGuestsList,
      tableOrderNumber,
      tableOrderSuccessOpen,
      tableTopbarMessage,
      tableValidating,
    },
    totem: {
      TOTEM_KB_ROWS,
      handleTotemKey,
      isTotemLoggedIn,
      setIsTotemLoggedIn,
      setTotemKbCaps,
      setTotemKbField,
      setTotemLangMenuOpen,
      setTotemLoginBusy,
      setTotemLoginError,
      setTotemOrderSuccess,
      setTotemPasswordInput,
      setTotemPickupChoice,
      submitTotemLogin,
      submitTotemOrder,
      totemKbCaps,
      totemKbField,
      totemLangMenuOpen,
      totemLoginBusy,
      totemLoginError,
      totemOrderSuccess,
      totemPasswordInput,
      totemPickupChoice,
    },
  };
  return shell;
}

export type ShellState = ReturnType<typeof useShellState>;
