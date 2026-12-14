import { useShell } from "../shell/ShellContext";
import { formatCurrency } from "../api";

export function TablePokeSummarySheet() {
  const shell = useShell();
  const { t } = shell.nav;
  const { pokeSummaryRowStrongContent, pokeSummaryRows, selectedBuilder, setMobilePokeSummarySheetOpen } = shell.pokeBuilder;

  return (
    <div className="mobile-poke-summary-overlay" onClick={() => setMobilePokeSummarySheetOpen(false)}>
      <section className="mobile-poke-summary-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="mobile-poke-summary-head">
          <h4>{t("pokeSummaryTitle")}</h4>
          <button
            type="button"
            className="mobile-poke-summary-close"
            onClick={() => setMobilePokeSummarySheetOpen(false)}
            aria-label={t("closePokeSummary")}
          >
            <wa-icon name="xmark" variant="solid" aria-hidden="true"></wa-icon>
          </button>
        </header>
        <ul className="mobile-poke-summary-ul">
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
            <li key={`mobile-summary-${row.label}`}>
              <span className="poke-summary-phase-label">{row.label}</span>
              <strong className="poke-summary-strong">{pokeSummaryRowStrongContent(row)}</strong>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
