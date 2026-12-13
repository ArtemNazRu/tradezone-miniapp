(function () {
  var data = window.TZ_CONTENT;
  var app = document.getElementById("app");
  var mainClick = null;
  var backTarget = "courses";

  var TABS = [
    { id: "home", label: "Главная" },
    { id: "courses", label: "Курсы" },
    { id: "free", label: "Бесплатно" },
    { id: "contacts", label: "Контакты" },
  ];

  function tg() {
    return window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  }

  function inTelegram() {
    var webApp = tg();
    if (!webApp) return false;
    if (webApp.initData) return true;
    return !!(webApp.platform && webApp.platform !== "unknown");
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function haptic(kind) {
    var webApp = tg();
    var feedback = webApp && webApp.HapticFeedback;
    if (!feedback) return;
    try {
      if (kind === "select" && feedback.selectionChanged) feedback.selectionChanged();
      else if (feedback.impactOccurred) feedback.impactOccurred(kind || "light");
    } catch (error) {
      /* HapticFeedback отсутствует вне Telegram */
    }
  }

  function isTelegramUrl(url) {
    return /^https:\/\/(t\.me|telegram\.me)\//i.test(url);
  }

  function openExternal(url) {
    if (!url) return;
    haptic("medium");
    var webApp = tg();
    if (url.indexOf("mailto:") === 0 || url.indexOf("tel:") === 0) {
      window.location.href = url;
      return;
    }
    if (inTelegram() && webApp) {
      try {
        if (isTelegramUrl(url) && webApp.openTelegramLink) webApp.openTelegramLink(url);
        else if (webApp.openLink) webApp.openLink(url, { try_instant_view: false });
        else window.open(url, "_blank", "noopener,noreferrer");
        return;
      } catch (error) {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function courseById(id) {
    var list = data.courses || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function icon(name) {
    var paths = {
      back: '<path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
      home: '<path d="M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      courses: '<path d="M5 5 H15 A4 4 0 0 1 19 9 V19 H8 A3 3 0 0 1 5 16 Z M5 16 H19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      free: '<path d="M12 3 L14.2 8.2 L20 9 L15.6 13 L16.8 19 L12 16 L7.2 19 L8.4 13 L4 9 L9.8 8.2 Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
      contacts: '<path d="M5 6 H19 V16 H8 L5 19 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || "") + "</svg>";
  }

  function stars() {
    return '<div class="stars" aria-label="Оценка 5 из 5">★★★★★</div>';
  }

  function parseRoute() {
    var raw = (location.hash || "").replace(/^#/, "");
    if (raw.indexOf("course/") === 0) {
      return { view: "course", tab: "courses", courseId: raw.slice(7) };
    }
    if (raw === "reviews") return { view: "reviews", tab: "home", courseId: null };
    if (raw === "courses" || raw === "free" || raw === "contacts" || raw === "home") {
      return { view: "tab", tab: raw, courseId: null };
    }
    return { view: "tab", tab: "home", courseId: null };
  }

  function rememberOrigin() {
    var route = parseRoute();
    if (route.view === "tab") backTarget = route.tab;
  }

  function go(hash) {
    var current = (location.hash || "#home").replace(/^#/, "");
    if (current === hash) return;
    rememberOrigin();
    haptic("select");
    location.hash = hash;
  }

  function goBack() {
    var route = parseRoute();
    var dest = "home";
    if (route.view === "course") dest = backTarget || "courses";
    if (route.view === "reviews") dest = "home";
    haptic("light");
    if ((location.hash || "#home").replace(/^#/, "") === dest) return;
    location.hash = dest;
  }

  function applyTheme(scheme) {
    var theme = scheme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f3f6ef" : "#0c1410");
    var webApp = tg();
    if (!inTelegram() || !webApp) return;
    var styles = getComputedStyle(document.documentElement);
    var bg = styles.getPropertyValue("--bg").trim();
    try {
      if (webApp.setHeaderColor && /^#[0-9a-fA-F]{6}$/.test(bg)) webApp.setHeaderColor(bg);
      if (webApp.setBackgroundColor && /^#[0-9a-fA-F]{6}$/.test(bg)) webApp.setBackgroundColor(bg);
      if (webApp.setBottomBarColor && /^#[0-9a-fA-F]{6}$/.test(bg)) webApp.setBottomBarColor(bg);
    } catch (error) {
      /* цвет шапки необязателен */
    }
  }

  function syncThemeFromTelegram() {
    if (!inTelegram()) return;
    var webApp = tg();
    var params = new URLSearchParams(location.search);
    var forced = params.get("theme");
    if (!inTelegram() && (forced === "light" || forced === "dark")) return;
    applyTheme(webApp.colorScheme === "light" ? "light" : "dark");
    var themeParams = webApp.themeParams || {};
    var root = document.documentElement;
    if (themeParams.bg_color) root.style.setProperty("--bg", themeParams.bg_color);
    if (themeParams.secondary_bg_color) root.style.setProperty("--card", themeParams.secondary_bg_color);
    if (themeParams.text_color) root.style.setProperty("--text", themeParams.text_color);
    if (themeParams.hint_color) root.style.setProperty("--muted", themeParams.hint_color);
    if (themeParams.section_separator_color) root.style.setProperty("--line", themeParams.section_separator_color);
    applyTheme(webApp.colorScheme === "light" ? "light" : "dark");
  }

  function applyInsets() {
    var webApp = tg();
    if (!inTelegram() || !webApp) return;
    var safe = webApp.safeAreaInset || {};
    var content = webApp.contentSafeAreaInset || {};
    var root = document.documentElement;
    root.style.setProperty("--sa-top", (safe.top || 0) + "px");
    root.style.setProperty("--sa-bottom", (safe.bottom || 0) + "px");
    root.style.setProperty("--csa-top", (content.top || 0) + "px");
    var height = webApp.viewportStableHeight || webApp.viewportHeight;
    if (height) root.style.setProperty("--app-height", height + "px");
  }

  function topbar(title, withBack) {
    if (!withBack) {
      return (
        '<header class="topbar"><div class="brand">' +
        '<div class="logo-plate"><img src="assets/logo.png" alt="" width="30" height="30"></div>' +
        "<div><div class=\"brand-name\">TRADE ZONE</div><div class=\"brand-sub\">" +
        esc(data.meta.tagline) +
        "</div></div></div></header>"
      );
    }
    return (
      '<header class="topbar"><button class="icon-btn" type="button" data-action="back" aria-label="Назад">' +
      icon("back") +
      '</button><div class="topbar-title">' +
      esc(title) +
      "</div></header>"
    );
  }

  function tabs(active) {
    return (
      '<nav class="tabs" aria-label="Разделы">' +
      TABS.map(function (tab) {
        var on = tab.id === active ? " is-on" : "";
        return (
          '<button class="tab' +
          on +
          '" type="button" data-action="tab" data-tab="' +
          tab.id +
          '"' +
          (on ? ' aria-current="page"' : "") +
          ">" +
          icon(tab.id) +
          "<span>" +
          esc(tab.label) +
          "</span></button>"
        );
      }).join("") +
      "</nav>"
    );
  }

  function renderHome() {
    var hero = data.hero;
    var stats = hero.stats
      .map(function (item) {
        return "<div class=\"stat\"><b>" + esc(item.value) + "</b><span>" + esc(item.label) + "</span></div>";
      })
      .join("");
    var steps = data.path
      .map(function (step) {
        return (
          "<li><div class=\"path-num\">" +
          esc(step.num) +
          "</div><div><h3>" +
          esc(step.title) +
          "</h3><p>" +
          esc(step.text) +
          "</p></div></li>"
        );
      })
      .join("");
    var audience = data.audience
      .map(function (line, index) {
        var num = index + 1 < 10 ? "0" + (index + 1) : String(index + 1);
        return "<div class=\"fit\"><i>" + num + "</i><span>" + esc(line) + "</span></div>";
      })
      .join("");
    var preview = data.courses
      .map(function (course) {
        return (
          '<button class="mini-course" type="button" data-action="course" data-id="' +
          esc(course.id) +
          '"><img src="' +
          esc(course.image) +
          '" alt="' +
          esc(course.imageAlt) +
          '" width="1000" height="500"><div><span class="chip ' +
          esc(course.levelTone) +
          '">' +
          esc(course.level) +
          "</span><strong>" +
          esc(course.title) +
          "</strong><em>" +
          esc(course.price) +
          "</em></div></button>"
        );
      })
      .join("");
    var about = data.about;
    var facts = about.facts
      .map(function (fact) {
        return "<li>" + esc(fact) + "</li>";
      })
      .join("");
    var firstReview = data.reviews[0];

    return (
      topbar("", false) +
      '<main class="screen has-tabs">' +
      '<section class="hero"><p class="eyebrow">Школа трейдинга</p><h1>' +
      esc(hero.title) +
      '</h1><p class="hero-lead">' +
      esc(hero.subtitle) +
      '</p><div class="stats">' +
      stats +
      '</div><button class="btn btn-primary" type="button" data-action="tab" data-tab="courses">Смотреть курсы</button></section>' +
      '<section class="section"><div class="section-head"><h2>Путь</h2></div><ol class="path">' +
      steps +
      "</ol></section>" +
      '<section class="section"><div class="section-head"><h2>' +
      esc(data.audienceTitle) +
      '</h2></div><div class="fit-list">' +
      audience +
      "</div></section>" +
      '<section><div class="section" style="padding-bottom:8px"><div class="section-head"><h2>Курсы</h2><button class="linkish" type="button" data-action="tab" data-tab="courses">Все</button></div></div><div class="hscroll">' +
      preview +
      "</div></section>" +
      '<section class="section"><div class="section-head"><h2>Основатель</h2></div><article class="about"><img src="' +
      esc(about.photo) +
      '" alt="' +
      esc(about.photoAlt) +
      '" width="840" height="1074"><div class="about-body"><h2>' +
      esc(about.name) +
      '</h2><p class="role">' +
      esc(about.role) +
      "</p><ul class=\"facts\">" +
      facts +
      '</ul><p class="highlight">' +
      esc(about.highlight) +
      "</p></div></article></section>" +
      '<section class="section"><div class="section-head"><h2>Отзывы</h2><button class="linkish" type="button" data-action="reviews">Все</button></div><button class="quote-teaser" type="button" data-action="reviews">' +
      stars() +
      "<q>" +
      esc(firstReview.text) +
      "</q><span>" +
      esc(firstReview.name) +
      " · " +
      esc(firstReview.rating) +
      " — все истории</span></button></section>" +
      '<section class="section"><div class="section-head"><h2>Бесплатно</h2><button class="linkish" type="button" data-action="tab" data-tab="free">Открыть</button></div><p class="hero-lead" style="margin-top:0">' +
      esc(data.freeLead) +
      "</p></section></main>" +
      tabs("home")
    );
  }

  function renderCourses() {
    var cards = data.courses
      .map(function (course) {
        return (
          '<button class="course-card" type="button" data-action="course" data-id="' +
          esc(course.id) +
          '"><img src="' +
          esc(course.image) +
          '" alt="' +
          esc(course.imageAlt) +
          '" width="1000" height="500"><div class="course-body"><div class="chips"><span class="chip">' +
          esc(course.kind) +
          '</span><span class="chip ' +
          esc(course.levelTone) +
          '">' +
          esc(course.level) +
          "</span></div><h2>" +
          esc(course.title) +
          "</h2><p>" +
          esc(course.summary) +
          '</p><div class="chips"><span class="chip">' +
          esc(course.duration) +
          '</span><span class="chip">' +
          esc(course.start) +
          '</span></div><div class="price-row"><span class="price">' +
          esc(course.price) +
          '</span><span class="more">Подробнее</span></div></div></button>'
        );
      })
      .join("");
    return (
      topbar("", false) +
      '<main class="screen has-tabs"><div class="page-intro"><p class="eyebrow">Курсы и подписки</p><h1>Выберите формат</h1><p>Программы с нуля и для практикующих, плюс закрытый клуб.</p></div><div class="course-list">' +
      cards +
      "</div></main>" +
      tabs("courses")
    );
  }

  function renderCourse(course) {
    var points = course.points
      .map(function (point) {
        return "<li>" + esc(point) + "</li>";
      })
      .join("");
    var cta = inTelegram()
      ? ""
      : '<div class="sticky-cta"><button class="btn btn-primary" type="button" data-action="open" data-url="' +
        esc(course.url) +
        '">' +
        esc(course.cta) +
        "</button></div>";
    return (
      topbar(course.title, true) +
      '<main class="screen detail"><div class="detail-hero"><img src="' +
      esc(course.image) +
      '" alt="' +
      esc(course.imageAlt) +
      '" width="1000" height="500"></div><div class="detail-body"><div class="chips"><span class="chip">' +
      esc(course.kind) +
      '</span><span class="chip ' +
      esc(course.levelTone) +
      '">' +
      esc(course.level) +
      "</span><span class=\"chip\">" +
      esc(course.duration) +
      "</span><span class=\"chip\">" +
      esc(course.start) +
      '</span></div><h1>' +
      esc(course.title) +
      '</h1><div class="price">' +
      esc(course.price) +
      '</div><p class="summary">' +
      esc(course.summary) +
      '</p><h2 style="font-size:16px">Что внутри</h2><ul class="points">' +
      points +
      "</ul></div></main>" +
      cta
    );
  }

  function renderFree() {
    var cards = data.free
      .map(function (item) {
        return (
          '<article class="free-card"><span class="lesson-pill">' +
          esc(item.lessons) +
          "</span><h2>" +
          esc(item.title) +
          "</h2><p>" +
          esc(item.text) +
          '</p><button class="btn btn-primary" type="button" data-action="open" data-url="' +
          esc(item.url) +
          '">' +
          esc(item.cta) +
          "</button></article>"
        );
      })
      .join("");
    return (
      topbar("", false) +
      '<main class="screen has-tabs"><div class="page-intro"><p class="eyebrow">Бесплатно</p><h1>' +
      esc(data.freeTitle) +
      "</h1><p>" +
      esc(data.freeLead) +
      '</p></div><div class="free-list">' +
      cards +
      "</div></main>" +
      tabs("free")
    );
  }

  function renderReviews() {
    var cards = data.reviews
      .map(function (review) {
        return (
          '<article class="review-card">' +
          stars() +
          "<q>" +
          esc(review.text) +
          '</q><div class="review-foot"><div class="who"><div class="avatar" aria-hidden="true">' +
          esc(review.name.slice(0, 1)) +
          '</div><div class="review-name">' +
          esc(review.name) +
          '</div></div><div class="rating-pill">' +
          esc(review.rating) +
          "</div></div></article>"
        );
      })
      .join("");
    var dots = data.reviews
      .map(function (_, index) {
        return (
          '<button class="dot' +
          (index === 0 ? " is-on" : "") +
          '" type="button" data-action="dot" data-index="' +
          index +
          '" aria-label="Отзыв ' +
          (index + 1) +
          '"></button>'
        );
      })
      .join("");
    return (
      topbar("Отзывы", true) +
      '<main class="screen"><div class="review-head"><h1>' +
      esc(data.reviewsTitle) +
      "</h1><p>" +
      esc(data.reviewsSubtitle) +
      '</p></div><div class="review-track" id="review-track">' +
      cards +
      '</div><div class="dots" id="review-dots">' +
      dots +
      '</div><p class="swipe-hint">Листайте в сторону</p></main>'
    );
  }

  function renderContacts() {
    var rows = data.contacts.items
      .map(function (item) {
        return (
          '<button class="contact-row" type="button" data-action="open" data-url="' +
          esc(item.url) +
          '"><small>' +
          esc(item.label) +
          "</small><b>" +
          esc(item.value) +
          "</b></button>"
        );
      })
      .join("");
    var legal = data.contacts.legal
      .map(function (line) {
        return "<p>" + esc(line) + "</p>";
      })
      .join("");
    return (
      topbar("", false) +
      '<main class="screen has-tabs"><div class="page-intro"><p class="eyebrow">Контакты</p><h1>' +
      esc(data.contacts.title) +
      "</h1><p>" +
      esc(data.contacts.lead) +
      "</p><p>" +
      esc(data.contacts.closing) +
      '</p></div><div class="contact-list">' +
      rows +
      '<button class="btn btn-ghost" type="button" data-action="open" data-url="' +
      esc(data.contacts.siteUrl) +
      '">' +
      esc(data.contacts.siteLabel) +
      "</button></div><footer class=\"legal\">" +
      legal +
      "</footer></main>" +
      tabs("contacts")
    );
  }

  function render() {
    if (!data) {
      app.innerHTML = '<main class="screen"><div class="page-intro"><h1>Нет данных</h1><p>Проверьте файл data.js</p></div></main>';
      return;
    }
    var route = parseRoute();
    var html = "";
    if (route.view === "course") {
      var course = courseById(route.courseId);
      if (!course) {
        location.hash = "courses";
        return;
      }
      html = renderCourse(course);
    } else if (route.view === "reviews") html = renderReviews();
    else if (route.tab === "courses") html = renderCourses();
    else if (route.tab === "free") html = renderFree();
    else if (route.tab === "contacts") html = renderContacts();
    else html = renderHome();

    app.innerHTML = html;
    var screen = app.querySelector(".screen");
    if (screen) screen.scrollTop = 0;
    bindReviews();
    syncChrome(route);
  }

  function bindReviews() {
    var track = document.getElementById("review-track");
    var dots = document.querySelectorAll("#review-dots .dot");
    if (!track || !dots.length) return;
    var update = function () {
      var card = track.firstElementChild;
      var width = card ? card.getBoundingClientRect().width : 1;
      var index = Math.round(track.scrollLeft / (width + 12));
      if (index < 0) index = 0;
      if (index > dots.length - 1) index = dots.length - 1;
      for (var i = 0; i < dots.length; i += 1) dots[i].classList.toggle("is-on", i === index);
    };
    track.addEventListener("scroll", update, { passive: true });
    update();
  }

  function syncChrome(route) {
    var webApp = tg();
    if (!inTelegram() || !webApp) return;
    try {
      if (route.view === "tab") webApp.BackButton.hide();
      else webApp.BackButton.show();
    } catch (error) {
      /* BackButton есть только внутри Telegram */
    }
    try {
      if (mainClick) {
        webApp.MainButton.offClick(mainClick);
        mainClick = null;
      }
      if (route.view === "course") {
        var course = courseById(route.courseId);
        if (!course) {
          webApp.MainButton.hide();
          return;
        }
        mainClick = function () {
          openExternal(course.url);
        };
        webApp.MainButton.setParams({
          text: course.cta,
          color: "#2f7416",
          text_color: "#ffffff",
          is_active: true,
          is_visible: true,
        });
        webApp.MainButton.onClick(mainClick);
      } else {
        webApp.MainButton.hide();
      }
    } catch (error) {
      /* MainButton есть только внутри Telegram */
    }
  }

  document.body.addEventListener("click", function (event) {
    var target = event.target.closest("[data-action]");
    if (!target || !app.contains(target)) return;
    var action = target.getAttribute("data-action");
    if (action === "tab") {
      go(target.getAttribute("data-tab") || "home");
      return;
    }
    if (action === "course") {
      go("course/" + target.getAttribute("data-id"));
      return;
    }
    if (action === "reviews") {
      go("reviews");
      return;
    }
    if (action === "back") {
      goBack();
      return;
    }
    if (action === "open") {
      openExternal(target.getAttribute("data-url"));
      return;
    }
    if (action === "dot") {
      var track = document.getElementById("review-track");
      var index = Number(target.getAttribute("data-index") || 0);
      var card = track && track.children[index];
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      haptic("select");
    }
  });

  window.addEventListener("hashchange", function () {
    render();
  });

  function boot() {
    var webApp = tg();
    if (inTelegram() && webApp) {
      try {
        webApp.ready();
        webApp.expand();
        if (webApp.disableVerticalSwipes) webApp.disableVerticalSwipes();
      } catch (error) {
        /* вне клиента методы могут быть недоступны */
      }
      syncThemeFromTelegram();
      applyInsets();
      try {
        webApp.onEvent("themeChanged", function () {
          document.documentElement.style.removeProperty("--bg");
          document.documentElement.style.removeProperty("--card");
          document.documentElement.style.removeProperty("--text");
          document.documentElement.style.removeProperty("--muted");
          document.documentElement.style.removeProperty("--line");
          syncThemeFromTelegram();
        });
        webApp.onEvent("viewportChanged", applyInsets);
        webApp.onEvent("safeAreaChanged", applyInsets);
        webApp.onEvent("contentSafeAreaChanged", applyInsets);
        webApp.BackButton.onClick(goBack);
      } catch (error) {
        /* события SDK необязательны в браузере */
      }
      var start = webApp.initDataUnsafe && webApp.initDataUnsafe.start_param;
      if (start && !location.hash) {
        if (start === "reviews" || start === "courses" || start === "free" || start === "contacts") {
          location.hash = start;
        } else if (start.indexOf("course_") === 0) {
          location.hash = "course/" + start.slice(7);
        }
      }
    }
    if (!location.hash) location.hash = "home";
    else render();
  }

  boot();
})();
