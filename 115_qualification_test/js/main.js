
(() => {
  "use strict";

  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");
  const desktopQuery = window.matchMedia("(min-width: 921px)");

  function syncNav() {
    if (desktopQuery.matches) {
      nav.hidden = false;
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "主要選單");
    } else if (menuButton.getAttribute("aria-expanded") !== "true") {
      nav.hidden = true;
    }
  }

  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!open));
    nav.hidden = open;
  });
  desktopQuery.addEventListener("change", syncNav);
  syncNav();

  document.querySelectorAll(".primary-nav a").forEach(link => {
    link.addEventListener("click", () => {
      if (!desktopQuery.matches) {
        nav.hidden = true;
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "主要選單");
      }
    });
  });

  const rail = document.querySelector(".utility-rail");
  const railButton = document.querySelector(".utility-toggle");
  railButton.addEventListener("click", () => {
    const open = rail.dataset.open === "true";
    rail.dataset.open = String(!open);
    railButton.setAttribute("aria-expanded", String(!open));
    railButton.textContent = open ? "≫" : "≪";
    
    const utiList = rail.querySelectorAll("li");
    if (rail.dataset.open === "true") {
      utiList.forEach(li => {
        li.classList.remove("utility-rail-closed");
        li.classList.add("utility-rail-show");
      });
    } else {
      utiList.forEach(li => {
        li.classList.remove("utility-rail-show");
        li.classList.add("utility-rail-closed");
      });
    }
  });
  

  const slides = [...document.querySelectorAll(".slide")];
  const dots = [...document.querySelectorAll(".carousel-dot")];
  const prevButton = document.querySelector(".carousel-button.prev");
  const nextButton = document.querySelector(".carousel-button.next");
  const pauseButton = document.getElementById("carousel-pause");

  let current = 0;


  let userPaused = false;

  let timer = null;


  dots.forEach((dot, i) => {
    const image = slides[i]?.querySelector("img");
    const imageText = image?.getAttribute("alt")?.trim();

    if (imageText) {
      dot.setAttribute(
        "aria-label",
        `第 ${i + 1} 張活動：${imageText}`
      );
    }
  });

  function updateCarousel(index) {
    current = (index + slides.length) % slides.length;

    slides.forEach((slide, i) => {
      slide.classList.remove("is-current", "is-prev", "is-next");
      slide.hidden = false;

      if (i === current) slide.classList.add("is-current");
      if (i === (current - 1 + slides.length) % slides.length) {
        slide.classList.add("is-prev");
      }
      if (i === (current + 1) % slides.length) {
        slide.classList.add("is-next");
      }

      slide.setAttribute(
        "aria-hidden",
        i === current ? "false" : "true"
      );
    });

    dots.forEach((dot, i) => {
      if (i === current) {
        dot.setAttribute("aria-current", "true");
      } else {
        dot.removeAttribute("aria-current");
      }
    });
  }

  function startTimer() {
    clearInterval(timer);
    timer = null;

    if (!userPaused) {
      timer = setInterval(
        () => updateCarousel(current + 1),
        5000
      );
    }
  }

  function setPaused(value) {
    userPaused = value;

    pauseButton.setAttribute(
      "aria-pressed",
      String(userPaused)
    );


    pauseButton.textContent = userPaused ? "▶" : "⏸︎";

    startTimer();
  }

  prevButton.addEventListener("click", () => {
    updateCarousel(current - 1);
  });

  nextButton.addEventListener("click", () => {
    updateCarousel(current + 1);
  });


  pauseButton.addEventListener("click", () => {
    setPaused(!userPaused);
  });


  dots.forEach((dot, i) => {
    dot.addEventListener("click", () => {
      updateCarousel(i);
    });
  });

  updateCarousel(0);
  startTimer();

  const searchInput = document.getElementById("site-search");
  const searchButton = document.getElementById("search-button");
  const cards = [...document.querySelectorAll(".card")];
  const resultCount = document.getElementById("search-result-count");

  function runSearch() {
    const keyword = searchInput.value.trim().toLowerCase();
    let visible = 0;
    cards.forEach(card => {
      const match = !keyword || card.dataset.search.toLowerCase().includes(keyword)
        || card.textContent.toLowerCase().includes(keyword);
      card.hidden = !match;
      if (match) visible += 1;
    });
    // Intentionally updates only visually; no aria-live/status is provided.
    resultCount.textContent = keyword
      ? `搜尋「${searchInput.value.trim()}」，共顯示 ${visible} 項課程。`
      : `目前顯示 ${visible} 項課程。`;
  }

  searchButton.addEventListener("click", runSearch);
  searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      runSearch();
    }
  });

  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const panels = [...document.querySelectorAll('[role="tabpanel"]')];

  function activateTab(tab, setFocus = true) {
    tabs.forEach(item => {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(panel => {
      panel.hidden = panel.id !== tab.getAttribute("aria-controls");
    });
    if (setFocus) tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab, false));
    tab.addEventListener("keydown", event => {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = tabs.length - 1;
      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex]);
      }
    });
  });

  const bookingForm = document.getElementById("booking-form");
  const dialog = document.getElementById("confirm-dialog");
  const confirmForm = document.getElementById("confirm-form");
  const cancelButton = document.getElementById("dialog-cancel");
  const confirmError = document.getElementById("confirm-error");
  const bookingStatus = document.getElementById("booking-status");
  let opener = null;
  let originalName = "";
  let originalPhone = "";

  function getFocusable(container) {
    return [...container.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    )].filter(el => !el.hidden);
  }

  function closeDialog() {
    dialog.close();
    document.body.classList.remove("dialog-open");
    confirmForm.reset();
    confirmError.textContent = "";
    if (opener) opener.focus();
  }

  bookingForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!bookingForm.reportValidity()) return;

    opener = event.submitter;
    originalName = document.getElementById("full-name").value.trim();
    originalPhone = document.getElementById("phone").value.trim();

    dialog.showModal();
    document.body.classList.add("dialog-open");
    document.getElementById("confirm-name").focus();
  });

  cancelButton.addEventListener("click", closeDialog);

  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    closeDialog();
  });

  dialog.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const focusables = getFocusable(dialog);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  confirmForm.addEventListener("submit", event => {
    event.preventDefault();
    const enteredName = document.getElementById("confirm-name").value.trim();
    const enteredPhone = document.getElementById("confirm-phone").value.trim();

    if (enteredName !== originalName || enteredPhone !== originalPhone) {
      confirmError.textContent = "再次輸入的姓名或電話與前一頁資料不一致。";
      return;
    }

    closeDialog();
    bookingForm.reset();
    bookingStatus.textContent = "預約資料已送出，我們將以電話與您聯絡。";
  });
})();
