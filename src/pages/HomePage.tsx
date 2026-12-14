import * as React from "react";
import { useShell } from "../shell/ShellContext";
import { HERO_TRAIL_LENGTH, HERO_PHASE_PROGRESS_THRESHOLDS, DEFAULT_APP_SETTINGS } from "../constants";
import { resolveMediaSrc } from "../api";
import { goTo, slug } from "../lib/helpers";
import { AboutFishLanes } from "../components/AboutFishLanes";
import { CategoryScrollCarouselSection } from "../components/CategoryScrollCarouselSection";

export function HomePage() {
  const shell = useShell();
  const { goToMenuPage, goToPokePage, loading, t } = shell.nav;
  const { appSettings, businessAddress, businessPhone } = shell.settings;
  const { aboutStripRef, featuredFoodCategories, galleryImages, heroTrailProgress, home, homeHeroSlide, menu, setGalleryLightboxSrc, setHomeHeroSlide, showcaseImages } = shell.publicStore;
  const { pokeStoryLeftSegments, pokeStoryRef, pokeStoryRightSegments, pokeStorySegments, setPokeStoryInfoModalOpen } = shell.pokeBuilder;

  return (
    <>
      <section
        className="hero-home hero-home-v2 hero-home-carousel"
        aria-roledescription="carousel"
        aria-label={t("home")}
      >
        <div className="hero-carousel-viewport">
          <div
            className="hero-carousel-track"
            style={{ transform: `translate3d(-${homeHeroSlide * 50}%, 0, 0)` }}
          >
            <div
              id="home-hero-slide-1"
              className="hero-carousel-slide hero-carousel-slide--bleed"
              role="group"
              aria-roledescription="slide"
              aria-label="1 / 2"
              aria-hidden={homeHeroSlide !== 0}
            >
              <img
                className="hero-carousel-bleed-img"
                src={resolveMediaSrc(appSettings.site.home_hero_url || DEFAULT_APP_SETTINGS.site.home_hero_url)}
                alt=""
              />
              <div className="hero-carousel-bleed-scrim" aria-hidden="true" />
              <div className="hero-carousel-bleed-inner hero-carousel-bleed-inner--mirror">
                <p className="hero-carousel-slide2-lead fade-up">{t("homeHeroSlide2Title")}</p>
                <p className="hero-carousel-slide2-sub fade-up">{t("homeHeroSlide2Sub")}</p>
                <button
                  type="button"
                  className="menu-cta hero-carousel-cta hero-carousel-cta--menu fade-up home-blob-btn"
                  onClick={goToMenuPage}
                >
                  <span className="home-blob-btn__label">{t("goFullMenu")}</span>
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
            <div
              id="home-hero-slide-2"
              className="hero-carousel-slide hero-carousel-slide--split"
              role="group"
              aria-roledescription="slide"
              aria-label="2 / 2"
              aria-hidden={homeHeroSlide !== 1}
            >
              <div className="hero-slide-watermark" aria-hidden="true">
                <img src="/immagini/decorazioni/hero.svg" alt="" />
              </div>
              <div className="hero-slide-visual">
                <img src="/immagini/decorazioni/hero.svg" alt="" />
              </div>
              <div className="hero-slide-center-photo" aria-hidden="true">
                <div className="hero-poke-showcase">
                  <img
                    className="hero-poke-svg"
                    src={`${import.meta.env.BASE_URL}immagini/categorie/poke.svg`}
                    alt=""
                  />
                  <svg
                    className="hero-poke-trail"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      className="hero-poke-trail-path"
                      d="M 25 7 A 53.75 53.75 0 0 0 25 93"
                      style={{
                        strokeDasharray: HERO_TRAIL_LENGTH,
                        strokeDashoffset:
                          HERO_TRAIL_LENGTH * (1 - heroTrailProgress)
                      }}
                    />
                  </svg>
                  {[
                    { key: "base", textKey: "heroPhaseBase" },
                    { key: "proteine", textKey: "heroPhaseProteins" },
                    { key: "green", textKey: "heroPhaseGreen" },
                    { key: "salse", textKey: "heroPhasesSauces" },
                    { key: "crunchy", textKey: "heroPhaseCrunchy" }
                  ].map((phase, idx) => {
                    const revealed =
                      heroTrailProgress >=
                      HERO_PHASE_PROGRESS_THRESHOLDS[idx];
                    return (
                      <span
                        key={phase.key}
                        className={
                          "hero-poke-phase-label" +
                          ` hero-poke-phase-label--${phase.key}` +
                          (revealed ? " is-revealed" : "")
                        }
                      >
                        {t(phase.textKey)}
                      </span>
                    );
                  })}
                </div>
              </div>
              <div className="hero-slide-copy hero-slide-copy--split">
                <p className="hero-carousel-lead fade-up">{t("homeHeroSlide1Lead")}</p>
                <p className="hero-carousel-slide1-sub fade-up">{t("heroSubtitle")}</p>
                <button
                  type="button"
                  className="menu-cta menu-cta-blue hero-carousel-cta fade-up home-blob-btn"
                  onClick={() => goToPokePage()}
                >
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
              </div>
            </div>
          </div>
        </div>
        <div className="hero-carousel-dots" role="tablist" aria-label="Slide">
          {[0, 1].map((idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              tabIndex={homeHeroSlide === idx ? 0 : -1}
              aria-selected={homeHeroSlide === idx}
              aria-controls={idx === 0 ? "home-hero-slide-1" : "home-hero-slide-2"}
              aria-label={`${idx + 1} / 2`}
              className={`hero-carousel-dot ${homeHeroSlide === idx ? "is-active" : ""}`.trim()}
              onClick={() => setHomeHeroSlide(idx)}
            />
          ))}
        </div>
        <div className="hero-stats-strip">
          <div className="container hero-stats-inner">
            <div className="hero-stat-item">
              <strong>100%</strong>
              <span>{t("statFreshIngredients")}</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat-item">
              <strong>{t("statTakeaway")}</strong>
              <span>{t("statTakeawaySub")}</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat-item">
              <strong>{t("statPoke")}</strong>
              <span>{t("statPokeSub")}</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat-item">
              <strong>San Miniato (PI)</strong>
              <span>{t("statLocationSub")}</span>
            </div>
          </div>
        </div>
      </section>

      <section ref={aboutStripRef} className="about-strip about-strip-v2">
        <AboutFishLanes triggerRef={aboutStripRef} />
        <div className="container about-split about-split-v2 section-padding">
          <div className="about-image about-shadow-right about-reveal-left">
            <img
              src={resolveMediaSrc(appSettings.site.about_image_url || DEFAULT_APP_SETTINGS.site.about_image_url)}
                alt="Pokè signature"
                loading="lazy"
                decoding="async"
              />
            </div>
          <article className="about-text about-reveal-right">
              <p className="eyebrow">{t("aboutEyebrow")}</p>
              <h4>{t("aboutHighlight")}</h4>
              <p>{t("aboutBody1")}</p>
              <p>{t("aboutBody2")}</p>
              <div className="about-meta">
                <span>{businessAddress}</span>
                <a
                  className="about-call-btn home-blob-btn home-blob-btn--yellow"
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
              </div>
            </article>
        </div>
      </section>

      {/* ── Poke Story sticky-scroll section ─────────────────────── */}
      <section className="poke-story-section" ref={pokeStoryRef as React.RefObject<HTMLElement>}>
        <div className="poke-story-sticky">
          {/* Title block — sticks near navbar */}
          <div className="poke-story-text-block">
            <p className="poke-story-eyebrow">{t("pokeStoryEyebrow")}</p>
            <h2 className="poke-story-headline">{t("pokeStoryHeadline")}</h2>
        </div>
          {/* 3-column layout: left labels | circle | right labels */}
          <div className="poke-story-visual">
            {/* LEFT: Green + Crunchy */}
            <div className="poke-story-labels poke-story-labels-left">
              {pokeStoryLeftSegments.map((seg) => (
                <div
                  key={seg.idx}
                  data-ring-label={seg.idx}
                  className="poke-story-label"
                  style={{ opacity: 0, transform: "translateX(-20px)", transition: "opacity 0.45s ease, transform 0.45s ease", ['--label-color' as string]: seg.color }}
                >
                  <div className="poke-label-text">
                    <span className="poke-label-pct" style={{ color: seg.color }}>{seg.pct} <em>{seg.name}</em></span>
                    <span>{seg.desc}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* CENTER: Circle + SVG ring */}
            <div className="poke-story-ring-and-mobile-cards">
              <div className="poke-story-mobile-cards" aria-label={t("pokeStoryCompositionAria")}>
                {pokeStorySegments.map((seg) => (
                  <button
                    key={`mobile-poke-card-${seg.idx}`}
                    type="button"
                    className="poke-story-mobile-card"
                    data-mobile-card-label={seg.idx}
                    onClick={() => setPokeStoryInfoModalOpen(seg.idx)}
                    style={{ ['--mobile-card-accent' as string]: seg.color }}
                    aria-label={t("openDetails", { pct: seg.pct, name: seg.name })}
                  >
                    <span className="poke-story-mobile-card-info" aria-hidden="true">
                      <i className="fa-solid fa-circle-info"></i>
                    </span>
                    <span className="poke-story-mobile-card-pct">{seg.pct}</span>
                    <span className="poke-story-mobile-card-name">{seg.name}</span>
                  </button>
                ))}
              </div>
              <div
                className="poke-story-ring-wrap"
                style={{ opacity: 0, transform: "scale(0.85)", transition: "opacity 0.6s ease, transform 0.6s ease" }}
              >
              <div
                className="poke-story-circle-hit"
              role="button"
              tabIndex={0}
                aria-label={t("composePokeAria")}
                onClick={() => goToPokePage()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                    goToPokePage();
                  }
                }}
              >
                <div
                  className="poke-story-circle-bg"
                  style={{ backgroundImage: "url(/immagini/poke.png)" }}
                />
                <div className="poke-story-circle-glass" aria-hidden="true">
                  <span className="poke-story-circle-glass-label">
                    {t("composePokeAria")}
                  </span>
                </div>
              </div>
              {/* r=258, cx=cy=280, circ≈1620.93. Ring ~23px outside gray circle (r_gray=235).
                  Each dash is (pct*circ - 32) to create a visible gap between segments. */}
                <svg className="poke-story-svg" viewBox="0 0 560 560" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                {/* Base 40% → 0.4×1620.93-16=632.37px — starts at -90° */}
                <circle data-ring-idx="0" cx="280" cy="280" r="258"
                  fill="none" stroke="#2563eb" strokeWidth="11" strokeLinecap="round"
                  strokeDasharray="632.37 1620.93" strokeDashoffset="632.37"
                  transform="rotate(-90,280,280)" />
                {/* Proteine 30% → 0.3×1620.93-16=470.28px — starts at 54° */}
                <circle data-ring-idx="1" cx="280" cy="280" r="258"
                  fill="none" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round"
                  strokeDasharray="470.28 1620.93" strokeDashoffset="470.28"
                  transform="rotate(54,280,280)" />
                {/* Green 25% → 0.25×1620.93-16=389.23px — starts at 162° */}
                <circle data-ring-idx="2" cx="280" cy="280" r="258"
                  fill="none" stroke="#22c55e" strokeWidth="11" strokeLinecap="round"
                  strokeDasharray="389.23 1620.93" strokeDashoffset="389.23"
                  transform="rotate(162,280,280)" />
                {/* Crunchy 5% → 0.05×1620.93-16=65.05px — starts at 252° */}
                <circle data-ring-idx="3" cx="280" cy="280" r="258"
                  fill="none" stroke="#ef4444" strokeWidth="11" strokeLinecap="round"
                  strokeDasharray="65.05 1620.93" strokeDashoffset="65.05"
                  transform="rotate(252,280,280)" />
                </svg>
              </div>
              <p className="poke-story-mobile-hint">{t("pokeStoryMobileHint")}</p>
            </div>

            {/* RIGHT: Base + Proteine */}
            <div className="poke-story-labels poke-story-labels-right">
              {pokeStoryRightSegments.map((seg) => (
                <div
                  key={seg.idx}
                  data-ring-label={seg.idx}
                  className="poke-story-label"
                  style={{ opacity: 0, transform: "translateX(20px)", transition: "opacity 0.45s ease, transform 0.45s ease", ['--label-color' as string]: seg.color }}
                >
                  <div className="poke-label-text">
                    <span className="poke-label-pct" style={{ color: seg.color }}>{seg.pct} <em>{seg.name}</em></span>
                    <span>{seg.desc}</span>
                  </div>
                </div>
          ))}
        </div>
          </div>
        </div>
      </section>
      {/* ────────────────────────────────────────────────────────── */}

      <CategoryScrollCarouselSection
        categories={featuredFoodCategories}
        showcaseImages={showcaseImages}
        resolveMediaSrc={resolveMediaSrc}
        slug={slug}
        kicker={t("dishesKicker")}
        title={t("dishesTitle")}
        viewAllLabel={t("viewAllMenu")}
        dishesWord={t("dishes")}
        onCategoryNavigate={goTo}
        onViewAll={goToMenuPage}
      />

      <section className="gallery-strip gallery-strip-v2 section-padding">
        <div className="container gallery-header-row">
          <p className="section-kicker">{t("galleryKicker")}</p>
          <h3>{t("galleryTitle")}</h3>
        </div>
        <div className="gallery-marquee-wrapper">
          <div className="gallery-fade-left" aria-hidden="true" />
          <div className="gallery-fade-right" aria-hidden="true" />
          {/* Riga 1 — sinistra → destra */}
          <div className="gallery-marquee-track">
            <div className="gallery-marquee-inner gallery-marquee-ltr">
              {galleryImages.map((imageUrl, idx) => (
                <button
                  key={`g1a-${idx}`}
                  type="button"
                  className="gallery-marquee-item"
                  onClick={() => setGalleryLightboxSrc(imageUrl)}
                  aria-label={`${t("galleryTitle")} ${idx + 1}`}
                >
                  <img src={imageUrl} alt={`Galleria ${idx + 1}`} loading="lazy" decoding="async" />
                </button>
              ))}
              {galleryImages.map((imageUrl, idx) => (
                <button
                  key={`g1b-${idx}`}
                  type="button"
                  className="gallery-marquee-item"
                  onClick={() => setGalleryLightboxSrc(imageUrl)}
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <img src={imageUrl} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
        </div>
        </div>
          {/* Riga 2 — destra → sinistra */}
          <div className="gallery-marquee-track">
            <div className="gallery-marquee-inner gallery-marquee-rtl">
              {galleryImages.map((imageUrl, idx) => (
                <button
                  key={`g2a-${idx}`}
                  type="button"
                  className="gallery-marquee-item"
                  onClick={() => setGalleryLightboxSrc(imageUrl)}
                  aria-label={`${t("galleryTitle")} ${idx + 1}`}
                >
                  <img src={imageUrl} alt={`Galleria ${idx + 1}`} loading="lazy" decoding="async" />
                </button>
              ))}
              {galleryImages.map((imageUrl, idx) => (
                <button
                  key={`g2b-${idx}`}
                  type="button"
                  className="gallery-marquee-item"
                  onClick={() => setGalleryLightboxSrc(imageUrl)}
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <img src={imageUrl} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
          </div>
          </div>
        </div>
      </section>

    </>
  );
}
