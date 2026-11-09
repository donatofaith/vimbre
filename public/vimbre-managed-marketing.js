(function (w, d) {
  var choices = { analytics: null, marketing: null },
    loaded = new Set(),
    initial = w.location.pathname;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function () {
    w.dataLayer.push(arguments);
  };
  w.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  function update() {
    w.gtag("consent", "update", {
      analytics_storage:
        choices.analytics === "accepted" ? "granted" : "denied",
      ad_storage: choices.marketing === "accepted" ? "granted" : "denied",
      ad_user_data: choices.marketing === "accepted" ? "granted" : "denied",
      ad_personalization:
        choices.marketing === "accepted" ? "granted" : "denied",
    });
    activate();
  }
  function activate() {
    if (
      w.location.pathname !== initial ||
      /[?&#](access_token|refresh_token|code|token|invite|email)=/i.test(
        w.location.search + w.location.hash,
      )
    )
      return;
    d.querySelectorAll("template[data-vimbre-snippet]").forEach(function (t) {
      var id = t.dataset.vimbreSnippet;
      if (loaded.has(id) || choices[t.dataset.consent] !== "accepted") return;
      loaded.add(id);
      var fragment = t.content.cloneNode(true);
      fragment.querySelectorAll("script").forEach(function (old) {
        var s = d.createElement("script");
        Array.from(old.attributes).forEach(function (a) {
          s.setAttribute(a.name, a.value);
        });
        if (s.src && !s.hasAttribute("async")) s.async = false;
        s.textContent = old.textContent;
        old.replaceWith(s);
      });
      t.parentNode.insertBefore(fragment, t.nextSibling);
    });
  }
  function choose(category, value) {
    if (value !== "accepted" && value !== "declined") return;
    var revoke = choices[category] === "accepted" && value === "declined";
    choices[category] = value;
    try {
      w.localStorage.setItem("vimbre:" + category + "-consent:v1", value);
    } catch (e) {}
    update();
    w.dispatchEvent(new Event("vimbre:" + category + "-consent"));
    if (revoke) w.location.reload();
  }
  ["analytics", "marketing"].forEach(function (category) {
    try {
      choices[category] = w.localStorage.getItem(
        "vimbre:" + category + "-consent:v1",
      );
    } catch (e) {}
  });
  w.vimbreAnalytics = {
    get consent() {
      return choices.analytics;
    },
    choose: function (v) {
      choose("analytics", v);
    },
  };
  w.vimbreMeta = {
    get consent() {
      return choices.marketing;
    },
    choose: function (v) {
      choose("marketing", v);
    },
    pageView: function () {},
  };
  w.addEventListener("storage", function (e) {
    if (/^vimbre:(analytics|marketing)-consent:v1$/.test(e.key || ""))
      w.location.reload();
  });
  // Reload route transitions so scoped scripts cannot survive into excluded or private pages.
  ["pushState", "replaceState"].forEach(function (method) {
    var original = w.history[method];
    w.history[method] = function (state, title, url) {
      if (url && new URL(url, w.location.href).pathname !== initial) {
        w.location.assign(new URL(url, w.location.href).href);
        return;
      }
      return original.apply(this, arguments);
    };
  });
  w.addEventListener("popstate", function () {
    if (w.location.pathname !== initial) w.location.reload();
  });
  d.addEventListener("DOMContentLoaded", update);
  update();
})(window, document);
