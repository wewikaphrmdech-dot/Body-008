/* ==========================================================================
   Body Scent — script.js (shared by every page)
   Each section runs only when its page's elements exist.
   - product.html : #filter-bar, #product-list
   - order.html   : #orderForm, #customerName, #contact, #items, #total, #note
   - admin.html   : #ordersTable tbody
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Config
     ------------------------------------------------------------------------ */
  var PRODUCTS_URL = "products.json";

  var APPS_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbyenFlQ5S0Luvxx2hmw2n97-Ki3on6wTQ6INe-Z6owSwb-XIX-v4RPDLUN0MxFqhnc3MQ/exec";

  var ORDERS_CSV_URL =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vRcDdsZ64SOSKZ3phuI-X_c6Fz7k3Fba_7CN1L2uvlp8i5dnIQUp0BQXc549pVtubO2jIXJ0vMru-vC/pub?gid=0&single=true&output=csv";

  var MOODS = [
    { key: "all", label: "ทั้งหมด" },
    { key: "fresh", label: "Fresh" },
    { key: "sweet", label: "Sweet" },
    { key: "confident", label: "Confident" },
    { key: "romance", label: "Romance" }
  ];

  var TYPE_LABELS = {
    spray: "สเปรย์",
    rollon: "โรลออน"
  };

  var MOOD_LABELS = {
    fresh: "Fresh",
    sweet: "Sweet",
    confident: "Confident",
    romance: "Romance"
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function setFieldValue(node, value) {
    if (!node) return;
    if ("value" in node) {
      node.value = value;
    } else {
      node.textContent = value;
    }
  }

  function getFieldValue(id) {
    var node = document.getElementById(id);
    return node ? node.value : "";
  }

  function formatPrice(price) {
    return Number(price).toLocaleString("th-TH");
  }

  /* ------------------------------------------------------------------------
     1) product.html — product cards + mood filter
     ------------------------------------------------------------------------ */
  function initProductPage() {
    var filterBar = document.getElementById("filter-bar");
    var list = document.getElementById("product-list");
    if (!filterBar || !list) return;

    var products = [];
    var currentMood = "all";

    function isValidMood(mood) {
      return MOODS.some(function (m) {
        return m.key === mood;
      });
    }

    function buildItemName(product) {
      return product.size ? product.name + " " + product.size : product.name;
    }

    function buildOrderUrl(product) {
      return (
        "order.html?item=" +
        encodeURIComponent(buildItemName(product)) +
        "&price=" +
        encodeURIComponent(product.price)
      );
    }

    function buildCard(product) {
      var card = el("article", "product-card");
      card.setAttribute("data-mood", product.mood);

      var media = el("div", "product-card__media");
      var img = el("img");
      img.src = product.image;
      img.alt = product.name;
      img.loading = "lazy";
      media.appendChild(img);

      var body = el("div", "product-card__body");

      var moodRow = el("div", "product-card__mood");
      moodRow.appendChild(el("span", "mood-dot"));
      moodRow.appendChild(
        document.createTextNode(MOOD_LABELS[product.mood] || product.mood)
      );

      var name = el("h3", "product-card__name", product.name);

      var typeLabel = TYPE_LABELS[product.type] || product.type || "";
      var metaText = product.size ? typeLabel + " " + product.size : typeLabel;
      var meta = el("p", "product-card__meta", metaText);

      var footer = el("div", "product-card__footer");
      var price = el("span", "price", formatPrice(product.price));
      price.appendChild(el("small", null, "บาท"));

      var buy = el("a", "btn btn--bronze", "สั่งซื้อ");
      buy.href = buildOrderUrl(product);

      footer.appendChild(price);
      footer.appendChild(buy);

      body.appendChild(moodRow);
      body.appendChild(name);
      body.appendChild(meta);
      body.appendChild(footer);

      card.appendChild(media);
      card.appendChild(body);
      return card;
    }

    function renderProducts() {
      list.innerHTML = "";

      var visible = products.filter(function (p) {
        return currentMood === "all" || p.mood === currentMood;
      });

      if (visible.length === 0) {
        list.appendChild(el("p", null, "ยังไม่มีสินค้าในหมวดนี้"));
        return;
      }

      visible.forEach(function (p) {
        list.appendChild(buildCard(p));
      });
    }

    function updateFilterButtons() {
      var buttons = filterBar.querySelectorAll(".filter-btn");
      Array.prototype.forEach.call(buttons, function (btn) {
        var active = btn.getAttribute("data-mood") === currentMood;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }

    function setMood(mood) {
      currentMood = isValidMood(mood) ? mood : "all";
      updateFilterButtons();
      renderProducts();

      // keep the URL in sync so the filtered view can be shared
      if (window.history && window.history.replaceState) {
        var url = new URL(window.location.href);
        if (currentMood === "all") {
          url.searchParams.delete("mood");
        } else {
          url.searchParams.set("mood", currentMood);
        }
        window.history.replaceState(null, "", url);
      }
    }

    function buildFilterBar() {
      filterBar.innerHTML = "";
      MOODS.forEach(function (m) {
        var btn = el("button", "filter-btn", m.label);
        btn.type = "button";
        btn.setAttribute("data-mood", m.key);
        btn.addEventListener("click", function () {
          setMood(m.key);
        });
        filterBar.appendChild(btn);
      });
    }

    buildFilterBar();

    // read ?mood=xxx before loading so the first render is already filtered
    var params = new URLSearchParams(window.location.search);
    var moodParam = (params.get("mood") || "").toLowerCase();
    currentMood = isValidMood(moodParam) ? moodParam : "all";
    updateFilterButtons();

    fetch(PRODUCTS_URL)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        products = data;
        renderProducts();
      })
      .catch(function (error) {
        console.error(error);
        list.innerHTML = "";
        list.appendChild(
          el("p", null, "ไม่สามารถโหลดรายการสินค้าได้ กรุณารีเฟรชหน้านี้อีกครั้ง")
        );
      });
  }

  /* ------------------------------------------------------------------------
     2) order.html — prefill from URL + submit to Apps Script
     ------------------------------------------------------------------------ */
  function initOrderPage() {
    var form = document.getElementById("orderForm");
    if (!form) return;

    // Prefill: ?item=...&price=... -> #items and #total
    var params = new URLSearchParams(window.location.search);
    var item = params.get("item");
    var price = params.get("price");

    if (item) setFieldValue(document.getElementById("items"), item);
    if (price) setFieldValue(document.getElementById("total"), price);

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      var payload = {
        customerName: getFieldValue("customerName"),
        contact: getFieldValue("contact"),
        items: getFieldValue("items"),
        total: getFieldValue("total"),
        note: getFieldValue("note")
      };

      fetch(APPS_SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify(payload)
      })
        .then(() => {
          window.location.href = "thankyou.html";
        })
        .catch((error) => {
          console.error(error);
          alert("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  /* ------------------------------------------------------------------------
     3) admin.html — load CSV from Google Sheets and show as a table
     ------------------------------------------------------------------------ */

  // Minimal CSV parser (no external library).
  // Handles quoted fields, commas and line breaks inside quotes,
  // escaped quotes (""), and both \n and \r\n line endings.
  function parseCSV(text) {
    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;
    var i = 0;

    // strip BOM if present
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

    while (i < text.length) {
      var ch = text[i];

      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i++;
          continue;
        }
        field += ch;
        i++;
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
        i++;
      } else if (ch === ",") {
        row.push(field);
        field = "";
        i++;
      } else if (ch === "\r") {
        if (text[i + 1] === "\n") i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else {
        field += ch;
        i++;
      }
    }

    // last field / row (file without trailing newline)
    if (field !== "" || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    // drop completely empty rows
    return rows.filter(function (r) {
      return r.some(function (cell) {
        return String(cell).trim() !== "";
      });
    });
  }

  function initAdminPage() {
    var tbody = document.querySelector("#ordersTable tbody");
    if (!tbody) return;

    var COLUMN_COUNT = 6;

    function showMessage(message) {
      tbody.innerHTML = "";
      var tr = el("tr");
      var td = el("td", null, message);
      td.colSpan = COLUMN_COUNT;
      tr.appendChild(td);
      tbody.appendChild(tr);
    }

    showMessage("กำลังโหลดข้อมูล...");

    // timestamp query avoids a stale cached copy in the browser
    var url =
      ORDERS_CSV_URL +
      (ORDERS_CSV_URL.indexOf("?") === -1 ? "?" : "&") +
      "t=" +
      Date.now();

    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (text) {
        var rows = parseCSV(text);

        // first row = header
        var dataRows = rows.slice(1);

        if (dataRows.length === 0) {
          showMessage("ยังไม่มีรายการสั่งซื้อ");
          return;
        }

        // newest first (the sheet appends new orders at the bottom)
        dataRows.reverse();

        tbody.innerHTML = "";
        dataRows.forEach(function (cells) {
          var tr = el("tr");
          // columns: วันเวลา, ชื่อลูกค้า, เบอร์โทร/Line, รายการสินค้า, จำนวนเงินรวม, หมายเหตุ
          for (var c = 0; c < COLUMN_COUNT; c++) {
            // textContent keeps customer-entered text from being run as HTML
            tr.appendChild(el("td", null, cells[c] !== undefined ? cells[c] : ""));
          }
          tbody.appendChild(tr);
        });
      })
      .catch(function (error) {
        console.error(error);
        showMessage("ไม่สามารถโหลดข้อมูลได้ กรุณารีเฟรชหน้านี้อีกครั้ง");
      });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initProductPage();
    initOrderPage();
    initAdminPage();
  });
})();
