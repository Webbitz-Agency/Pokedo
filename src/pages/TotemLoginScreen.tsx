import { useShell } from "../shell/ShellContext";
import { resolveMediaSrc } from "../api";

export function TotemLoginScreen() {
  const shell = useShell();
  const { error } = shell.nav;
  const { appSettings } = shell.settings;
  const { setTotemPasswordInput, submitTotemLogin, totemLoginBusy, totemLoginError, totemPasswordInput } = shell.totem;

  return (
    <div className="totem-login-screen">
      <div className="totem-login-card">
        <div className="totem-login-logo">
          {appSettings.activity.logo_url ? (
            <img src={resolveMediaSrc(appSettings.activity.logo_url)} alt={appSettings.activity.business_name} className="totem-login-logo-img" />
          ) : (
            <span className="totem-login-brand">{appSettings.activity.business_name || "Pokedo"}</span>
          )}
        </div>
        <h2 className="totem-login-title">Accesso Totem</h2>
        <p className="totem-login-sub">Inserisci la password per attivare il totem di ordinazione.</p>
        <form
          className="totem-login-form"
          onSubmit={(e) => { e.preventDefault(); void submitTotemLogin(); }}
        >
          <input
            type="password"
            className="totem-login-input"
            placeholder="Password"
            value={totemPasswordInput}
            onChange={(e) => setTotemPasswordInput(e.target.value)}
            autoFocus
          />
          {totemLoginError && <p className="totem-login-error">{totemLoginError}</p>}
          <button
            type="submit"
            className="totem-login-btn"
            disabled={totemLoginBusy || !totemPasswordInput.trim()}
          >
            {totemLoginBusy ? "Accesso…" : "Entra"}
          </button>
        </form>
      </div>
    </div>
  );
}
