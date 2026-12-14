import { useShell } from "../shell/ShellContext";

export function TablePokeBar() {
  const shell = useShell();
  const { t } = shell.nav;
  const { setMobilePokeSummarySheetOpen } = shell.pokeBuilder;

  return (
    <button
      className="table-summary-fab"
      onClick={() => setMobilePokeSummarySheetOpen(true)}
      type="button"
    >
      {t("pokeSummaryTitle")}
    </button>
  );
}
