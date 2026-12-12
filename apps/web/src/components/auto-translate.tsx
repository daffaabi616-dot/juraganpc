'use client';

import { useEffect } from 'react';
import { PHRASES } from '@/lib/phrases';
import type { Lang } from '@/lib/i18n-text';

const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA']);
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const;

const PREFIXES: [RegExp, string][] = [
  [/^butuh motherboard socket (.+)$/i, 'Requires motherboard socket $1'],
  [/^stok (.+)$/i, 'Stock $1'],
  [/^(\d+) komponen$/i, '$1 parts'],
  [/^(\d+) unit$/i, '$1 units'],
  [/^(\d+) pesanan$/i, '$1 orders'],
  [/^menampilkan (.+) dari (.+) komponen$/i, 'Showing $1 of $2 parts'],
];

export function AutoTranslate({ lang }: { lang: Lang }) {
  useEffect(() => {
    if (lang !== 'en') return;

    function lookup(value: string): string | null {
      const key = value.replace(/\s+/g, ' ').trim().toLowerCase();
      if (!key) return null;
      const exact = PHRASES[key];
      if (exact) return exact;
      const original = value.replace(/\s+/g, ' ').trim();
      for (const [pattern, replacement] of PREFIXES) {
        if (pattern.test(original)) return original.replace(pattern, replacement);
      }
      return null;
    }

    function textNode(node: Text) {
      const raw = node.nodeValue;
      if (!raw) return;
      const hit = lookup(raw);
      if (!hit) return;
      const lead = raw.match(/^\s*/)?.[0] ?? '';
      const trail = raw.match(/\s*$/)?.[0] ?? '';
      node.nodeValue = `${lead}${hit}${trail}`;
    }

    function attributes(element: Element) {
      for (const name of ATTRS) {
        const value = element.getAttribute(name);
        if (!value) continue;
        const hit = lookup(value);
        if (hit) element.setAttribute(name, hit);
      }
    }

    function walk(node: Node) {
      if (node.nodeType === Node.TEXT_NODE) {
        textNode(node as Text);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const element = node as Element;
      if (SKIP.has(element.tagName)) return;
      attributes(element);
      element.childNodes.forEach(walk);
    }

    walk(document.body);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          textNode(mutation.target as Text);
          continue;
        }
        mutation.addedNodes.forEach(walk);
        if (mutation.type === 'attributes' && mutation.target instanceof Element) {
          attributes(mutation.target);
        }
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS],
    });
    document.documentElement.lang = 'en';

    return () => observer.disconnect();
  }, [lang]);

  return null;
}