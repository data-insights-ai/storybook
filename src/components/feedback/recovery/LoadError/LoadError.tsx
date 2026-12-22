import { useState, type ReactNode } from "react";
import { Button } from "../../../actions/Button";
import { CopyValue } from "../../../actions/CopyValue";
import { Toolbar } from "../../../actions/Toolbar";
import { Notice, NoticeAction, NoticeBody, NoticeIcon, NoticeText, NoticeTitle } from "../../Notice";
import { useSecondsLeft } from "./useSecondsLeft";

const waitText = (left: number, at: Date, labels: LoadErrorLabels, locale: string | undefined) =>
  left <= 60
    ? labels.retryAfter(left)
    : labels.retryAt(new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(at));

export type LoadErrorLabels = {
  retry: string;
  /** A wait of a minute or less, counting down: "You can try again in 30 s." */
  retryAfter: (seconds: number) => string;
  /** A longer wait, as the time it ends (an hourly or daily allowance): "You can try again from 8 Nov, 14:00." */
  retryAt: (time: string) => string;
  copyReference: string;
  copied: string;
  /** Shown and said when the reference could not be copied; as `CopyValue`'s `failedLabel`. */
  copyFailed?: string;
};

/**
 * What a reader sees in place of a list or a page that could not be read: a
 * failure in plain words, not an empty list. Try again waits out a rate
 * limit's `retryAt`, counting down a minute or less and naming the time a
 * longer wait ends. The wait is announced once, not at every second. A `reference` (the request id) is
 * there to copy for support; `children` holds one more way out, such as a
 * link back or to the usage page.
 */
export function LoadError({
  title,
  body,
  note,
  reference,
  retryAt,
  onRetry,
  labels,
  locale,
  children,
}: {
  title?: string;
  body: string;
  /** One more line, such as the request allowance a rate limit counts against. */
  note?: string;
  reference?: string;
  retryAt?: Date;
  onRetry?: () => void;
  labels: LoadErrorLabels;
  /** BCP 47 language tag the end of a longer wait is written in. */
  locale?: string;
  children?: ReactNode;
}) {
  const left = useSecondsLeft(retryAt);
  // The wait as it began: what is announced, while the seconds beside it run unheard.
  const until = retryAt?.getTime();
  const [begun, setBegun] = useState({ until, left });
  if (!Object.is(begun.until, until)) setBegun({ until, left });
  return (
    <Notice tone="danger">
      <NoticeIcon />
      <NoticeText>
        {title ? <NoticeTitle>{title}</NoticeTitle> : null}
        <NoticeBody>{body}</NoticeBody>
        {note ? <NoticeBody>{note}</NoticeBody> : null}
        <span role="status" className="di-sr">
          {left > 0 && retryAt ? waitText(begun.left, retryAt, labels, locale) : ""}
        </span>
        {left > 0 && retryAt ? (
          <NoticeBody>
            <span aria-hidden>{waitText(left, retryAt, labels, locale)}</span>
          </NoticeBody>
        ) : null}
        {reference ? (
          <NoticeBody>
            <CopyValue
              value={reference}
              copyLabel={labels.copyReference}
              copiedLabel={labels.copied}
              failedLabel={labels.copyFailed}
              mono
            />
          </NoticeBody>
        ) : null}
      </NoticeText>
      {onRetry || children ? (
        <NoticeAction>
          <Toolbar>
            {onRetry ? (
              <Button variant="secondary" onClick={onRetry} aria-disabled={left > 0}>
                {labels.retry}
              </Button>
            ) : null}
            {children}
          </Toolbar>
        </NoticeAction>
      ) : null}
    </Notice>
  );
}
