import { useShell } from "../shell/ShellContext";
import { goTo } from "../lib/helpers";
import { categoryHomeIcon, categoryCarouselIconKind } from "../components/CategoryScrollCarouselSection";

export function TotemCategorySidebar() {
  const shell = useShell();
  const { route } = shell.nav;
  const { menu } = shell.publicStore;

  if (!menu) return null;

  return (
    <nav className="totem-category-sidebar" aria-label="Categorie menu">
      <ul className="totem-category-sidebar__list">
        {(menu.categories ?? []).filter((cat: any) => !cat.hidden).map((cat: any) => {
          const iconSrc = categoryHomeIcon(cat.name);
          const handleClick = () => {
            if (route !== "/totem") {
              goTo("/totem");
              setTimeout(() => {
                const el = document.getElementById(`menu-category-${cat.id}`);
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 300);
            } else {
              const el = document.getElementById(`menu-category-${cat.id}`);
              if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          };
          return (
            <li key={cat.id}>
              {iconSrc ? (
                <button
                  type="button"
                  className="category-carousel-card category-carousel-card--split-editorial totem-sidebar-cat-card"
                  onClick={handleClick}
                >
                  <div className="category-carousel-card-visual category-carousel-card-visual--icon category-carousel-card-visual--split-editorial">
                    <div className="category-carousel-card-media category-carousel-card-media--icon category-carousel-card-media--split-editorial">
                      <img
                        className="category-carousel-card-icon-img"
                        src={iconSrc}
                        alt=""
                        aria-hidden="true"
                        data-carousel-icon={categoryCarouselIconKind(iconSrc)}
                      />
                    </div>
                    <h4 className="category-carousel-card-title">{cat.name}</h4>
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  className="totem-category-sidebar__btn"
                  onClick={handleClick}
                >
                  {cat.name}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
