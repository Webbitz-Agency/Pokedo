import { useShell } from "../shell/ShellContext";

export function TotemOrderSuccess() {
  const shell = useShell();
  const { t } = shell.nav;

  return (
    <div className="totem-order-success-overlay">
      <div className="totem-order-success-card">
        <div className="totem-order-success-icon" aria-hidden="true">✓</div>
        <h2>{t("totemOrderSentTitle")}</h2>
        <p>{t("totemOrderSentSub")}</p>
        <p className="totem-order-success-reset">{t("totemOrderSentReset")}</p>
      </div>
    </div>
  );
}
