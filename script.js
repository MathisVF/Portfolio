/* Portfolio Mathis Verde Ferreira
   1. Interrupteur clair / sombre (choix mémorisé dans le navigateur).
   2. Bouton de la page en cours dans la barre du bas.
   3. Écran de chargement de l'accueil : un rayon fait le tour de l'iris
      et lui rend ses couleurs, le pourcentage suit la progression.
   4. Fin du chargement : l'œil glisse au centre de l'orbite de l'accueil,
      puis le cercle se trace et les outils apparaissent autour. */

(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  // 1. Interrupteur clair / sombre (activé = mode sombre)
  var toggle = document.querySelector(".theme-switch");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (toggle)
      toggle.setAttribute("aria-checked", theme === "dark" ? "true" : "false");
  }

  applyTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");

  if (toggle) {
    toggle.addEventListener("click", function () {
      var theme =
        root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(theme);
      try {
        localStorage.setItem("theme", theme);
      } catch (e) {
        /* stockage indisponible */
      }
    });
  }

  // 2. Page en cours
  var current = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav__btn").forEach(function (link) {
    if (link.getAttribute("href") === current) {
      link.setAttribute("aria-current", "page");
    }
  });

  // Accueil uniquement : l'œil, son emplacement et l'orbite
  var orbit = document.querySelector(".orbit");
  var slot = document.querySelector(".orbit__eye");
  var eye = slot ? slot.querySelector(".loader__eye") : null;
  if (!orbit || !slot || !eye) return;

  var sweep = eye.querySelector(".loader__sweep");
  var radius = eye.querySelector(".loader__radius");
  var cx = 120,
    cy = 70,
    r = 40; // centre et rayon de l'iris (+ marge)

  // portion de disque de 0 à angle (en radians), départ en haut
  function sector(angle) {
    if (angle <= 0) return "M" + cx + " " + cy + "Z";
    if (angle >= Math.PI * 2) {
      return (
        "M" +
        cx +
        " " +
        (cy - r) +
        " A" +
        r +
        " " +
        r +
        " 0 1 1 " +
        cx +
        " " +
        (cy + r) +
        " A" +
        r +
        " " +
        r +
        " 0 1 1 " +
        cx +
        " " +
        (cy - r) +
        "Z"
      );
    }
    var x = cx + r * Math.sin(angle);
    var y = cy - r * Math.cos(angle);
    var large = angle > Math.PI ? 1 : 0;
    return (
      "M" +
      cx +
      " " +
      cy +
      " L" +
      cx +
      " " +
      (cy - r) +
      " A" +
      r +
      " " +
      r +
      " 0 " +
      large +
      " 1 " +
      x.toFixed(2) +
      " " +
      y.toFixed(2) +
      "Z"
    );
  }

  function paintIris(p) {
    sweep.setAttribute("d", sector(p * Math.PI * 2));
    radius.setAttribute(
      "transform",
      "rotate(" + (p * 360).toFixed(2) + " " + cx + " " + cy + ")",
    );
  }

  function activateOrbit() {
    // laisse le navigateur afficher l'état de départ avant de lancer les transitions
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        orbit.classList.add("is-active");
      });
    });
  }

  var loader = document.querySelector(".loader");
  if (loader && root.classList.contains("has-loader")) {
    runLoader(loader);
  } else {
    // visite suivante : pas d'écran de chargement, l'œil est déjà coloré
    paintIris(1);
    activateOrbit();
  }

  // 3. Écran de chargement
  function runLoader(el) {
    var stage = el.querySelector(".loader__stage");
    var value = el.querySelector(".loader__value");
    var duration = reduceMotion ? 600 : 2200;
    var pageLoaded = document.readyState === "complete";
    var start = null;

    stage.appendChild(eye); // l'œil passe au centre de l'écran de chargement

    window.addEventListener("load", function () {
      pageLoaded = true;
    });
    // sécurité : ne jamais bloquer l'accueil si le chargement traîne
    setTimeout(function () {
      pageLoaded = true;
    }, 6000);

    function render(p) {
      paintIris(p);
      var pct = Math.round(p * 100);
      value.textContent = pct;
      el.setAttribute("aria-valuenow", pct);
    }

    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      var p = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // accélère puis ralentit
      if (!pageLoaded) p = Math.min(p, 0.99);
      render(p);
      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        setTimeout(function () {
          finish(el);
        }, 250); // court arrêt sur l'œil coloré
      }
    }

    render(0);
    requestAnimationFrame(frame);
  }

  // 4. L'œil glisse vers son emplacement, puis l'orbite s'anime
  function finish(el) {
    root.classList.remove("is-loading"); // les animations de l'accueil démarrent
    el.classList.add("is-done"); // le fond et le pourcentage s'effacent
    try {
      sessionStorage.setItem("intro-seen", "1");
    } catch (e) {
      /* stockage indisponible */
    }

    var done = false;
    function settle() {
      if (done) return;
      done = true;
      slot.appendChild(eye); // l'œil rejoint la page d'accueil
      eye.classList.remove("is-moving");
      eye.style.transform = "";
      root.classList.remove("has-loader");
      activateOrbit();
    }

    if (reduceMotion) {
      settle();
      return;
    }

    var from = eye.getBoundingClientRect();
    var to = slot.getBoundingClientRect();
    var scale = to.width / from.width;
    var dx = to.left - from.left;
    var dy = to.top - from.top;

    eye.classList.add("is-moving");
    void eye.getBoundingClientRect(); // fixe l'état de départ avant la transition
    eye.style.transform =
      "translate(" +
      dx.toFixed(1) +
      "px," +
      dy.toFixed(1) +
      "px) scale(" +
      scale.toFixed(4) +
      ")";

    eye.addEventListener("transitionend", function onEnd(e) {
      if (e.propertyName !== "transform") return;
      eye.removeEventListener("transitionend", onEnd);
      settle();
    });
    setTimeout(settle, 1200); // filet de sécurité
  }
})();
