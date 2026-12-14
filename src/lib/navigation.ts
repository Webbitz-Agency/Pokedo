import type { Route } from "../types";
import { getAdminRolePersisted, getAdminTenantIdPersisted } from "../api";

export function detectRoute(pathOrPathname: string): Route {
  const [pathname, rawSearch = ""] = pathOrPathname.split("?");
  const search = rawSearch ? `?${rawSearch}` : "";
  const params = new URLSearchParams(search);
  if (pathname.startsWith("/tavolo/")) {
    if (params.get("view") === "poke") return "/crea-la-tua-poke";
    if (params.get("view") === "checkout") return "/completa-ordine";
    return "/menu";
  }
  if (pathname.startsWith("/amministrazione")) return "/amministrazione";
  if (pathname.startsWith("/totem/crea-la-tua-poke")) return "/totem/crea-la-tua-poke";
  if (pathname.startsWith("/totem/completa-ordine")) return "/totem/completa-ordine";
  if (pathname.startsWith("/totem")) return "/totem";
  if (pathname.startsWith("/crea-la-tua-poke")) return "/crea-la-tua-poke";
  if (pathname.startsWith("/completa-ordine")) return "/completa-ordine";
  if (pathname.startsWith("/menu")) return "/menu";
  return "/";
}

export function getTableNumberFromPath(pathname: string) {
  const match = pathname.match(/^\/tavolo\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : null;
}

export function goTo(path: string) {
  const resolved = withTenantAdminQueryParam(path);
  const currentRoute = detectRoute(`${window.location.pathname}${window.location.search}`);
  const nextRoute = detectRoute(resolved);
  if (currentRoute !== nextRoute) {
    window.dispatchEvent(new CustomEvent("app:navigate-start"));
  }
  window.history.pushState({}, "", resolved);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function slug(value: string) {
  return value.toLowerCase().replace(/\s+/g, "-");
}

export function routeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getAdminPokeSlug(name: string) {
  const normalized = name.toLowerCase();
  if (normalized.includes("small")) return "poke_small";
  if (normalized.includes("medium")) return "poke_medio";
  if (normalized.includes("large")) return "poke_large";
  return routeSlug(name).replace(/-/g, "_");
}

export function withTenantAdminQueryParam(path: string): string {
  const role = getAdminRolePersisted();
  const tid = getAdminTenantIdPersisted();
  if (role !== "tenant" || tid == null || !path.startsWith("/amministrazione") || path.includes("/pokemanager")) {
    return path;
  }
  try {
    const u = new URL(path, window.location.origin);
    u.searchParams.set("tenant", String(tid));
    return u.pathname + u.search + u.hash;
  } catch {
    return path.includes("?") ? `${path}&tenant=${tid}` : `${path}?tenant=${tid}`;
  }
}

export function resolveCustomerPublicUrl(path: string) {
  const rawPath = String(path || "").trim();
  if (rawPath.startsWith("http://") || rawPath.startsWith("https://")) {
    return rawPath;
  }
  const normalizedPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  const envOrigin = (import.meta.env.VITE_CUSTOMER_PUBLIC_ORIGIN as string | undefined)?.trim().replace(/\/$/, "");
  const localhostHosts = new Set(["localhost", "127.0.0.1"]);
  const current = typeof window !== "undefined" ? new URL(window.location.href) : null;
  const currentHost = (current?.hostname || "").toLowerCase();
  const currentIsLocal = localhostHosts.has(currentHost);
  if (envOrigin) {
    try {
      const env = new URL(envOrigin);
      const envHost = env.hostname.toLowerCase();
      const envIsLocal = localhostHosts.has(envHost);
      // If we are on production domain, ignore accidental localhost env values.
      if (!(envIsLocal && !currentIsLocal)) {
        return `${env.origin}${normalizedPath}`;
      }
    } catch {
      // ignore malformed env value and fallback to automatic origin resolution
    }
  }
  if (current && currentIsLocal && current.port === "5174") {
    return `${current.protocol}//${current.hostname}:5173${normalizedPath}`;
  }
  if (current) {
    return `${current.origin}${normalizedPath}`;
  }
  return normalizedPath;
}

export function getPokeManagerMarketingSiteOrigin(): string {
  const env = (import.meta.env.VITE_POKEMANAGER_MARKETING_ORIGIN as string | undefined)?.trim().replace(/\/$/, "");
  if (env) return env;
  if (typeof window !== "undefined") {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:5174`;
  }
  return "http://localhost:5174";
}
