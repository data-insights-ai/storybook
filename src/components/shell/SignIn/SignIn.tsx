import { Children, isValidElement, type FormEvent, type ReactNode } from "react";
import logo from "../../../assets/logo.svg";
import logoInverse from "../../../assets/logo-inverse.svg";
import { Eyebrow } from "../../text/Eyebrow";
import "./SignIn.css";

/**
 * The sign-in page: the ground, one card, the seal before the eyebrow. The
 * one brand moment of a product; the identity provider's hosted login
 * copies it (ground, primary, font), so the two read as one place.
 *
 * - **Use it** for the page that asks who someone is, before the app.
 * - **Not** inside the app frame; a session that expires there opens a
 *   `ConfirmDialog` or sends the person here.
 *
 * It follows the theme: in daylight the paper ground (`--di-bg-page`) with a
 * surface card and the navy button; after dark the night ground (the same
 * role, remapped) with a navy surface card and the paper-white button. The
 * text is IBM Plex Sans at 400, the title in the display face. The access
 * boundary is stated in plain words under the button, never in a tooltip.
 * Depth is a step in tone: no rules inside the card or under it.
 */
export function SignIn({
  kicker,
  eyebrow,
  title,
  lede,
  restriction,
  foot,
  onSubmit,
  children,
}: {
  /** Who is asking, first in the line under the card. Absent, the line starts with `foot`. */
  kicker?: string;
  /** The class of workspace, in the mono track after the seal. Absent, the card opens with the title, without the seal. */
  eyebrow?: string;
  title: string;
  lede: string;
  /** Who may sign in, under the fields. Absent, the card ends with the fields. */
  restriction?: string;
  /** What protects the sign-in, after the kicker: a list, or one string whose items are separated by " · ". A line breaks only between items. Without it and `kicker` there is no line under the card. */
  foot?: string | readonly string[];
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  /** The fields, and one `SignInVersion` beside the mark. */
  children: ReactNode;
}) {
  /*
   * `SignInVersion` sits in the kicker above the card, not in the form,
   * so it is picked out of `children` by type.
   */
  const version: ReactNode[] = [];
  const fields: ReactNode[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement(child) && child.type === SignInVersion) version.push(child);
    else fields.push(child);
  });

  const underCard = [...(kicker ? [kicker] : []), ...footItems(foot)];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit?.(event);
  }

  return (
    <main className="di-login" data-brand="">
      <div className="di-login-stack">
        <p className="di-login-kicker">
          <img className="di-login-logo di-login-logo-day" src={logo} alt="datAInsights" />
          <img className="di-login-logo di-login-logo-night" src={logoInverse} alt="datAInsights" />
          {version}
        </p>

        <form className="di-login-card" aria-label={title} onSubmit={handleSubmit}>
          <div className="di-login-body">
            {eyebrow && <Eyebrow variant="sealed">{eyebrow}</Eyebrow>}
            <h1 className="di-login-title">{title}</h1>
            <p className="di-login-lede">{lede}</p>
            <div className="di-login-form">{fields}</div>
            {restriction && <p className="di-login-restrict">{restriction}</p>}
          </div>
        </form>

        {underCard.length > 0 && (
          <ul className="di-login-foot">
            {underCard.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

function footItems(foot: string | readonly string[] = []): readonly string[] {
  return typeof foot === "string"
    ? foot
        .split("·")
        .map((item) => item.trim())
        .filter(Boolean)
    : foot;
}

/**
 * The build beside the mark. A slot rather than a string, because the
 * library already draws a version — `Tag mono` — and a bare string
 * could not put it in the mono track.
 */
export function SignInVersion({ children }: { children: ReactNode }) {
  return <span className="di-login-version">{children}</span>;
}
