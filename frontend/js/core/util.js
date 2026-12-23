/*
 * Arcade collector (simple build): shared namespace and tiny helpers.
 * Everything hangs off one global, `Arcade`, so the prototype runs from a double-click (file://) with no build step:
 *   Arcade.util        helpers below
 *   Arcade.icons       Lucide icon data + Icon()
 *   Arcade.components  one render function per UI component (returns an HTML string)
 *   Arcade.data        fixtures, formatting, validation, config file, CSV, session store
 *   Arcade.screens     one entry point per screen
 */
(function () {
  const A = (window.Arcade = window.Arcade || {});
  A.components = A.components || {};
  A.data = A.data || {};
  A.screens = A.screens || {};

  let seq = 0;

  A.util = {
    /** Escapes text for use inside HTML. Always run user-entered or file-sourced text through this. */
    esc(value) {
      return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    /** Joins class names, dropping falsy values. */
    cx(...values) {
      return values.filter(Boolean).join(' ');
    },
    /** Renders an attribute object as ` name="value"` pairs. `true` renders a bare attribute; null, undefined and false are skipped. */
    attrs(map) {
      if (!map) return '';
      return Object.keys(map).map((name) => {
        const v = map[name];
        if (v === null || v === undefined || v === false) return '';
        return v === true ? ` ${name}` : ` ${name}="${A.util.esc(v)}"`;
      }).join('');
    },
    /** Unique id for label/hint wiring. */
    uid(prefix) {
      seq += 1;
      return `${prefix || 'id'}-${seq}`;
    },
    $(selector, root) {
      return (root || document).querySelector(selector);
    },
    $$(selector, root) {
      return Array.from((root || document).querySelectorAll(selector));
    },
    /** Pluralises "1 PLC" / "2 PLCs". */
    count(n, one, many) {
      return `${n} ${n === 1 ? one : many}`;
    },
    /** Replaces an element with rendered HTML and returns the new element. */
    replaceWith(el, html) {
      const holder = document.createElement('template');
      holder.innerHTML = html.trim();
      const next = holder.content.firstElementChild;
      el.replaceWith(next);
      return next;
    },
  };
})();
