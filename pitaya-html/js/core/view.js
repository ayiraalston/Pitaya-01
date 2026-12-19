// Fills plain HTML with data. The HTML in each page is the template; these attributes connect it:
//
//   data-en="Hello"                English version of the element's text
//   data-en-placeholder="Name"     English version of an attribute
//   data-text="title"              replaces the text with data.title
//   data-if="done" / "!done"       keeps the element only when the value is true / false
//   data-each="lessons"            repeats the element for every item of data.lessons
//   data-class="active ? a b : c"  adds classes depending on a value (separate rules with ;)
//   data-bind="href:url onclick:save disabled:busy"   attributes, properties and events
//   data-icon="check"              draws an icon from js/core/icons.js
//   data-component="plant" data-props="stage:stage compact=true"   shared component
//
// Values come from the function given to Pitaya.page(). Calling ctx.update() draws the page
// again and changes only what is different, so focus and typed text are preserved.
(function () {
  "use strict";
  const P = window.Pitaya;
  const PROPERTIES = new Set(["value", "checked", "disabled", "readOnly"]);
  const components = {};

  const read = (data, name) => (name[0] === "!" ? !data[name.slice(1)] : data[name]);
  const words = (text) => (text || "").trim().split(/\s+/).filter(Boolean);

  function parse(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  }

  function conditionalClasses(rules, data) {
    return rules
      .split(";")
      .map((rule) => {
        const [, name, yes, no = ""] = rule.match(/^\s*(\S+)\s*\?\s*(.*?)(?:\s+:\s+(.*))?$/);
        return read(data, name) ? yes : no;
      })
      .join(" ");
  }

  function renderComponent(source, data) {
    const props = { class: source.getAttribute("class") || "" };
    for (const pair of words(source.dataset.props)) {
      const [, name, kind, value] = pair.match(/^([^:=]+)([:=])(.*)$/);
      props[name] = kind === ":" ? read(data, value) : value;
    }
    const component = components[source.dataset.component];
    if (!component) throw new Error(`Unknown component: ${source.dataset.component}`);
    component.root = component.root || parse(component.template);
    const values = component.data(props);
    if (!values) return [];
    const [node] = render(component.root, Object.assign(Object.create(P.globals), values));
    for (const name of words(props.class)) node.classList.add(name);
    node._source = source;
    node._key = values.key;
    return [node];
  }

  function renderOne(source, data) {
    if (source.dataset.component) return renderComponent(source, data);
    const node = source.cloneNode(false);
    node._source = source;
    node._key = data.key;
    node._props = {};
    node._events = {};
    const set = source.dataset;

    if (P.prefs.language === "en") {
      for (const { name, value } of [...source.attributes])
        if (name.startsWith("data-en-")) node.setAttribute(name.slice(8), value);
    }
    if (set.class) {
      const all = `${source.getAttribute("class") || ""} ${conditionalClasses(set.class, data)}`;
      node.setAttribute("class", words(all).join(" "));
    }

    if (set.text !== undefined) node.textContent = read(data, set.text) ?? "";
    else if (set.en !== undefined)
      node.textContent = P.prefs.language === "en" ? set.en : source.textContent;
    else
      for (const child of source.childNodes)
        for (const rendered of render(child, data)) node.append(rendered);

    for (const pair of words(set.bind)) {
      const colon = pair.indexOf(":");
      const name = pair.slice(0, colon);
      const value = read(data, pair.slice(colon + 1));
      if (name.startsWith("on")) node._events[name] = value;
      else if (PROPERTIES.has(name)) node._props[name] = value ?? "";
      else if (value === undefined || value === null || value === false) node.removeAttribute(name);
      else node.setAttribute(name, value);
    }
    if (node.hasAttribute("data-icon")) drawIcon(node);
    Object.assign(node, node._events, node._props);
    return [node];
  }

  function drawIcon(node) {
    const shape = P.icons[node.getAttribute("data-icon")];
    if (!shape) throw new Error(`Unknown icon: ${node.getAttribute("data-icon")}`);
    node.innerHTML = shape;
    const defaults = {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    };
    for (const name in defaults) node.setAttribute(name, defaults[name]);
  }

  /** Returns the nodes a piece of template HTML produces for the given data. */
  function render(source, data) {
    if (source.nodeType !== Node.ELEMENT_NODE) {
      const node = source.cloneNode(false);
      node._source = source;
      return [node];
    }
    const { if: condition, each } = source.dataset;
    if (condition && !read(data, condition)) return [];
    if (!each) return renderOne(source, data);
    return read(data, each).flatMap((item) =>
      renderOne(source, Object.assign(Object.create(data), item)),
    );
  }

  /** Makes `old` look like `fresh` without recreating elements that are still the same. */
  function patch(old, fresh) {
    if (old.nodeType !== Node.ELEMENT_NODE) {
      if (old.data !== fresh.data) old.data = fresh.data;
      return;
    }
    const keep = old.hasAttribute("data-keep-style") ? "style" : "";
    for (const { name } of [...old.attributes])
      if (name !== keep && name !== "open" && !fresh.hasAttribute(name)) old.removeAttribute(name);
    for (const { name, value } of [...fresh.attributes])
      if (name !== keep && old.getAttribute(name) !== value) old.setAttribute(name, value);
    for (const name in old._events) if (!(name in (fresh._events || {}))) old[name] = null;

    if (old.hasAttribute("data-outlet")) return; // The layout never touches the page inside it.
    if (old.hasAttribute("data-icon") || !fresh.firstElementChild) {
      if (old.innerHTML !== fresh.innerHTML) old.innerHTML = fresh.innerHTML;
    } else patchChildren(old, fresh);

    old._events = fresh._events;
    old._props = fresh._props;
    Object.assign(old, fresh._events);
    for (const name in fresh._props)
      if (old[name] !== fresh._props[name]) old[name] = fresh._props[name];
  }

  function patchChildren(old, fresh) {
    const available = [...old.childNodes];
    let position = old.firstChild;
    for (const child of [...fresh.childNodes]) {
      const index = available.findIndex(
        (node) => node._source === child._source && node._key === child._key,
      );
      let node = child;
      if (index >= 0) {
        [node] = available.splice(index, 1);
        patch(node, child);
      }
      if (node === position) position = position.nextSibling;
      else old.insertBefore(node, position);
    }
    available.forEach((node) => node.remove());
  }

  /** Draws `source` (a template element) into `target`, which may already show a previous version. */
  function draw(target, source, data) {
    const [fresh] = render(source, Object.assign(Object.create(P.globals), data));
    if (target._source === source) patch(target, fresh);
    else {
      target.replaceWith(fresh);
      target = fresh;
    }
    openDialogs(target);
    return target;
  }

  function openDialogs(target) {
    for (const dialog of target.querySelectorAll("dialog[data-modal]")) {
      if (dialog.open) continue;
      dialog.oncancel = (event) => event.preventDefault();
      dialog.showModal();
      dialog.querySelector("[data-focus]").focus();
    }
  }

  P.component = (name, definition) => (components[name] = definition);
  P.parse = parse;
  P.draw = draw;
})();
