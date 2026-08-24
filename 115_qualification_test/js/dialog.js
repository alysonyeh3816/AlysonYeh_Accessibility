(() => {
  "use strict";

  /*
    =========================================================
    通用單一 Dialog
    =========================================================

    同一個 <dialog> 有兩種開啟來源：

    1. 頁面載入後自動開啟
       data-auto-open

       → triggerElement = null
       → 關閉後不強制把焦點送到 main、header 或其他元素
       → 下一次 Tab 依原頁面 DOM 的循序焦點順序操作

    2. 使用者按按鈕開啟
       data-dialog-open="dialog-id"

       → 記住這次是哪一顆按鈕開啟
       → 關閉後焦點回到該按鈕
  */


  const dialog = document.querySelector(
    "dialog.a11y-dialog"
  );

  if (!dialog) {
    return;
  }


  /*
    null：
    系統／頁面自動開啟

    HTMLElement：
    某顆按鈕開啟
  */
  let triggerElement = null;


  /*
    可透過 Tab 操作的常見元素
  */
  const focusableSelector = [
    'a[href]',
    'area[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'iframe',
    'audio[controls]',
    'video[controls]',
    '[contenteditable="true"]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(",");


  /*
    取得 Dialog 內目前可操作的元素
  */
  function getFocusableElements() {
    return [
      ...dialog.querySelectorAll(
        focusableSelector
      )
    ].filter((element) => {
      return (
        !element.hasAttribute("hidden") &&
        element.getAttribute("aria-hidden") !== "true" &&
        element.getClientRects().length > 0
      );
    });
  }


  /*
    Dialog 開啟後的初始焦點
  */
  function moveInitialFocus() {
    const initialFocusTarget =
      dialog.querySelector(
        "[data-dialog-initial-focus]"
      );

    if (
      initialFocusTarget &&
      typeof initialFocusTarget.focus === "function"
    ) {
      initialFocusTarget.focus({
        preventScroll: true
      });

      return;
    }


    const focusableElements =
      getFocusableElements();

    if (focusableElements.length > 0) {
      focusableElements[0].focus({
        preventScroll: true
      });

      return;
    }


    /*
      最後保底：
      若 Dialog 沒有任何可操作元素，
      讓 Dialog 本身可被程式化聚焦。
    */
    if (!dialog.hasAttribute("tabindex")) {
      dialog.setAttribute(
        "tabindex",
        "-1"
      );
    }

    dialog.focus({
      preventScroll: true
    });
  }


  /*
    開啟 Dialog
  */
  function openDialog(trigger = null) {
    if (dialog.open) {
      return;
    }


    /*
      有傳入按鈕：
      → 記住按鈕。

      沒有傳入：
      → 代表系統自動開啟。
    */
    triggerElement =
      trigger instanceof HTMLElement
        ? trigger
        : null;


    document.documentElement.classList.add(
      "a11y-dialog-open"
    );


    /*
      使用原生 HTMLDialogElement.showModal()
      開啟模態對話框。
    */
    dialog.showModal();


    requestAnimationFrame(() => {
      moveInitialFocus();
    });
  }


  /*
    關閉 Dialog
  */
  function closeDialog() {
    if (!dialog.open) {
      return;
    }


    const elementToRestore =
      triggerElement;


    /*
      如果這次是「頁面載入自動開啟」，
      不指定新的頁面焦點目標。

      對話框關閉後，
      使用者下一次按 Tab 時，
      依原頁面的 DOM 循序焦點順序操作。
    */
    if (
      !elementToRestore &&
      dialog.contains(document.activeElement) &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }


    dialog.close();

    document.documentElement.classList.remove(
      "a11y-dialog-open"
    );


    /*
      如果這次是由按鈕開啟，
      關閉後焦點回到該按鈕。
    */
    if (
      elementToRestore &&
      document.contains(elementToRestore) &&
      !elementToRestore.disabled &&
      typeof elementToRestore.focus === "function"
    ) {
      elementToRestore.focus({
        preventScroll: true
      });
    }


    triggerElement = null;
  }


  /*
    Tab / Shift + Tab 焦點循環
  */
  function trapFocus(event) {
    if (event.key !== "Tab") {
      return;
    }


    const focusableElements =
      getFocusableElements();


    if (focusableElements.length === 0) {
      event.preventDefault();

      moveInitialFocus();

      return;
    }


    const firstElement =
      focusableElements[0];

    const lastElement =
      focusableElements[
        focusableElements.length - 1
      ];

    const currentElement =
      document.activeElement;

    const currentIndex =
      focusableElements.indexOf(
        currentElement
      );


    /*
      若目前焦點在 tabindex="-1" 的標題：

      Tab
      → 第一個可操作元素

      Shift + Tab
      → 最後一個可操作元素
    */
    if (currentIndex === -1) {
      event.preventDefault();

      if (event.shiftKey) {
        lastElement.focus();
      } else {
        firstElement.focus();
      }

      return;
    }


    /*
      Shift + Tab：
      第一個元素再往前時，
      回到最後一個元素。
    */
    if (
      event.shiftKey &&
      currentElement === firstElement
    ) {
      event.preventDefault();

      lastElement.focus();

      return;
    }


    /*
      Tab：
      最後一個元素再往後時，
      回到第一個元素。
    */
    if (
      !event.shiftKey &&
      currentElement === lastElement
    ) {
      event.preventDefault();

      firstElement.focus();
    }
  }


  /*
    開啟按鈕與關閉按鈕
  */
  document.addEventListener(
    "click",
    (event) => {
      const openButton =
        event.target.closest(
          "[data-dialog-open]"
        );


      if (openButton) {
        const targetId =
          openButton.getAttribute(
            "data-dialog-open"
          );


        if (targetId === dialog.id) {
          openDialog(
            openButton
          );
        }

        return;
      }


      const closeButton =
        event.target.closest(
          "[data-dialog-close]"
        );


      if (
        closeButton &&
        dialog.contains(closeButton)
      ) {
        closeDialog();
      }
    }
  );


  /*
    Tab / Shift + Tab：
    焦點只能在 Dialog 中循環。
  */
  document.addEventListener(
    "keydown",
    (event) => {
      if (!dialog.open) {
        return;
      }

      if (event.key === "Tab") {
        trapFocus(event);
      }
    },
    true
  );


  /*
    Escape：
    原生 <dialog> 會觸發 cancel event。

    阻止瀏覽器直接關閉，
    改由 closeDialog() 統一處理，
    才能正確執行焦點回復規則。
  */
  dialog.addEventListener(
    "cancel",
    (event) => {
      event.preventDefault();

      closeDialog();
    }
  );


  /*
    如果其他 JavaScript 意外把焦點送出 Dialog，
    再把焦點拉回 Dialog。
  */
  document.addEventListener(
    "focusin",
    (event) => {
      if (!dialog.open) {
        return;
      }

      if (
        dialog.contains(
          event.target
        )
      ) {
        return;
      }

      moveInitialFocus();
    }
  );


  /*
    頁面載入後自動開啟一次
  */
  function autoOpenDialog() {
    if (
      dialog.hasAttribute(
        "data-auto-open"
      )
    ) {
      openDialog(null);
    }
  }


  if (
    document.readyState === "loading"
  ) {
    document.addEventListener(
      "DOMContentLoaded",
      autoOpenDialog,
      {
        once: true
      }
    );
  } else {
    autoOpenDialog();
  }
})();
