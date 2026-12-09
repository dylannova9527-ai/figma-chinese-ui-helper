(function startFigmaZhContentScript() {
  "use strict";

  var core = globalThis.FigmaZhCore;
  var dictionaries = globalThis.FigmaZhDictionaries;
  if (!core || !dictionaries) {
    return;
  }

  var enabled = true;
  var observer = null;
  var queuedRoots = new Set();
  var flushScheduled = false;
  var originalText = new Map();
  var originalAttributes = new Map();

  var safeUiAncestorSelector = [
    "button",
    "[role='button']",
    "[role='menuitem']",
    "[role='menuitemcheckbox']",
    "[role='menuitemradio']",
    "[role='tab']",
    "[role='dialog']",
    "[role='alertdialog']",
    "[role='toolbar']",
    "[role='navigation']",
    "nav",
    "header",
    "aside",
    "h1",
    "h2",
    "h3",
    "h4",
    "[aria-label]",
    "[title]",
    "[data-testid]"
  ].join(",");

  var excludedVisibleSelector = [
    "input",
    "textarea",
    "canvas",
    "[contenteditable='true']",
    "[role='textbox']",
    "[role='tree']",
    "[role='treeitem']",
    "[role='gridcell']",
    "[data-figma-user-content]",
    "[class*='canvas']",
    "[id*='canvas']"
  ].join(",");

  var excludedAttributeSelector = [
    "canvas",
    "[contenteditable='true']",
    "[role='tree']",
    "[role='treeitem']",
    "[role='gridcell']",
    "[data-figma-user-content]",
    "[class*='canvas']",
    "[id*='canvas']"
  ].join(",");

  function isExcluded(element, selector) {
    return Boolean(element && element.closest && element.closest(selector));
  }

  function isSafeVisibleTextNode(node) {
    var parent = node && node.parentElement;
    if (!parent || isExcluded(parent, excludedVisibleSelector)) {
      return false;
    }
    var listItem = parent.closest("[role='listitem']");
    var navigation = parent.closest("nav,aside,[role='navigation'],[role='menu']");
    if (listItem && !navigation) {
      return false;
    }
    return Boolean(parent.closest(safeUiAncestorSelector));
  }

  function markTranslated(element) {
    if (element && element.dataset) {
      element.dataset.figmaZhCn = "translated";
    }
  }

  function translateTextNode(node) {
    if (!enabled || !isSafeVisibleTextNode(node)) {
      return;
    }
    var source = node.nodeValue;
    var translated = core.translate(source, dictionaries.visible, dictionaries.patterns);
    if (translated === source) {
      return;
    }
    if (!originalText.has(node)) {
      originalText.set(node, source);
    }
    node.nodeValue = translated;
    markTranslated(node.parentElement);
  }

  function rememberAttribute(element, name, value) {
    var values = originalAttributes.get(element);
    if (!values) {
      values = new Map();
      originalAttributes.set(element, values);
    }
    if (!values.has(name)) {
      values.set(name, value);
    }
  }

  function translateAttributes(element) {
    if (
      !enabled ||
      !element ||
      element.nodeType !== Node.ELEMENT_NODE ||
      isExcluded(element, excludedAttributeSelector)
    ) {
      return;
    }

    ["aria-label", "title", "placeholder"].forEach(function translateAttribute(name) {
      if (!element.hasAttribute(name) || !core.shouldTranslateAttribute(name)) {
        return;
      }
      var source = element.getAttribute(name);
      var translated = core.translate(source, dictionaries.attributes, dictionaries.patterns);
      if (translated === source) {
        return;
      }
      rememberAttribute(element, name, source);
      element.setAttribute(name, translated);
      markTranslated(element);
    });
  }

  function translateRoot(root) {
    if (!enabled || !root) {
      return;
    }

    if (root.nodeType === Node.TEXT_NODE) {
      translateTextNode(root);
      return;
    }

    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) {
      return;
    }

    if (root.nodeType === Node.ELEMENT_NODE) {
      translateAttributes(root);
    }

    var walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode: function acceptNode(node) {
          if (
            node.nodeType === Node.ELEMENT_NODE &&
            isExcluded(node, excludedAttributeSelector)
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    var current = walker.nextNode();
    while (current) {
      if (current.nodeType === Node.TEXT_NODE) {
        translateTextNode(current);
      } else {
        translateAttributes(current);
      }
      current = walker.nextNode();
    }
  }

  function flushQueuedRoots() {
    flushScheduled = false;
    var roots = Array.from(queuedRoots);
    queuedRoots.clear();
    roots.forEach(translateRoot);
  }

  function queueRoot(root) {
    if (!root) {
      return;
    }
    queuedRoots.add(root);
    if (!flushScheduled) {
      flushScheduled = true;
      requestAnimationFrame(flushQueuedRoots);
    }
  }

  function restoreEnglish() {
    if (observer) {
      observer.disconnect();
    }

    originalText.forEach(function restoreText(value, node) {
      if (node) {
        node.nodeValue = value;
        if (node.parentElement && node.parentElement.dataset) {
          delete node.parentElement.dataset.figmaZhCn;
        }
      }
    });
    originalText.clear();

    originalAttributes.forEach(function restoreElement(values, element) {
      values.forEach(function restoreAttribute(value, name) {
        element.setAttribute(name, value);
      });
      if (element.dataset) {
        delete element.dataset.figmaZhCn;
      }
    });
    originalAttributes.clear();

    queuedRoots.clear();
  }

  function observe() {
    if (observer) {
      observer.disconnect();
    }
    observer = new MutationObserver(function handleMutations(mutations) {
      mutations.forEach(function handleMutation(mutation) {
        if (mutation.type === "characterData") {
          queueRoot(mutation.target);
          return;
        }
        if (mutation.type === "attributes") {
          queueRoot(mutation.target);
          return;
        }
        mutation.addedNodes.forEach(queueRoot);
      });
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["aria-label", "title", "placeholder"]
    });
  }

  function enableTranslation() {
    enabled = true;
    translateRoot(document.documentElement);
    observe();
  }

  function disableTranslation() {
    enabled = false;
    restoreEnglish();
  }

  chrome.storage.local.get({ enabled: true }).then(function applyInitialState(result) {
    if (result.enabled === false) {
      disableTranslation();
    } else {
      enableTranslation();
    }
  });

  chrome.storage.onChanged.addListener(function handleStorageChange(changes, areaName) {
    if (areaName !== "local" || !changes.enabled) {
      return;
    }
    if (changes.enabled.newValue === false) {
      disableTranslation();
    } else {
      enableTranslation();
    }
  });
})();
