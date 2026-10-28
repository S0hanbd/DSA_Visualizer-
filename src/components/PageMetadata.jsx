import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { seoHead } from "../seo/site.js";

export default function PageMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const template = document.createElement("template");
    template.innerHTML = seoHead(
      pathname,
      import.meta.env.VITE_SITE_URL,
      import.meta.env.VITE_SEO_NOINDEX === "true",
    );
    document.head
      .querySelectorAll("[data-seo], title")
      .forEach((node) => node.remove());
    document.head.append(template.content);
  }, [pathname]);
  return null;
}
