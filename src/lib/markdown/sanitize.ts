import DOMPurify from "dompurify";
import type { Attachment } from "svelte/attachments";

const ALLOWED_ELEMENTS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "br",
  "hr",
  "strong",
  "b",
  "em",
  "i",
  "del",
  "s",
  "code",
  "pre",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];

const ALLOWED_ATTRIBUTES = ["href", "title", "target", "rel"];

type SetHtmlTarget = HTMLElement & {
  setHTML?: (
    input: string,
    options?: { sanitizer?: { elements: string[]; attributes: string[] } },
  ) => void;
};

function hardenLinks(container: HTMLElement): void {
  const anchors = container.querySelectorAll("a");
  for (const anchor of anchors) {
    const href = anchor.getAttribute("href");
    if (href) {
      const trimmed = href.trim().toLowerCase();
      const safeProtocol =
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("mailto:") ||
        trimmed.startsWith("#") ||
        trimmed.startsWith("/");
      if (!safeProtocol) {
        anchor.removeAttribute("href");
      }
    }
    anchor.setAttribute("rel", "noopener noreferrer");
    if (anchor.getAttribute("href")?.startsWith("http")) {
      anchor.setAttribute("target", "_blank");
    }
  }
}

export function safeHtml(html: string): Attachment<HTMLElement> {
  return (element) => {
    const target = element as SetHtmlTarget;

    if ("setHTML" in Element.prototype && typeof target.setHTML === "function") {
      target.setHTML(html, {
        sanitizer: {
          elements: ALLOWED_ELEMENTS,
          attributes: ALLOWED_ATTRIBUTES,
        },
      });
    } else {
      element.innerHTML = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [...ALLOWED_ELEMENTS, "#text"],
        ALLOWED_ATTR: ALLOWED_ATTRIBUTES,
        ALLOW_ARIA_ATTR: false,
        ALLOW_DATA_ATTR: false,
        KEEP_CONTENT: false,
      });
    }
    hardenLinks(element);
  };
}
