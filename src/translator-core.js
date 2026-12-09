(function initFigmaZhCore(root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.FigmaZhCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCore() {
  "use strict";

  function splitWhitespace(value) {
    var source = String(value);
    var leadingMatch = source.match(/^\s*/);
    var trailingMatch = source.match(/\s*$/);
    var leading = leadingMatch ? leadingMatch[0] : "";
    var trailing = trailingMatch ? trailingMatch[0] : "";
    var end = source.length - trailing.length;
    return {
      leading: leading,
      core: source.slice(leading.length, end),
      trailing: trailing
    };
  }

  function translate(value, dictionary, patterns) {
    if (typeof value !== "string" || value.trim() === "") {
      return value;
    }

    var parts = splitWhitespace(value);
    var exact = dictionary[parts.core];
    if (typeof exact === "string") {
      return parts.leading + exact + parts.trailing;
    }

    var patternList = Array.isArray(patterns) ? patterns : [];
    for (var index = 0; index < patternList.length; index += 1) {
      var item = patternList[index];
      if (item.expression.test(parts.core)) {
        item.expression.lastIndex = 0;
        return parts.leading + parts.core.replace(item.expression, item.replace) + parts.trailing;
      }
      item.expression.lastIndex = 0;
    }

    return value;
  }

  function shouldTranslateAttribute(name) {
    return name === "aria-label" || name === "title" || name === "placeholder";
  }

  return Object.freeze({
    splitWhitespace: splitWhitespace,
    translate: translate,
    shouldTranslateAttribute: shouldTranslateAttribute
  });
});
