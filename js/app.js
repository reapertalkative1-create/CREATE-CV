(function () {
  "use strict";

  const DATA = window.APP_DATA;
  const PROVINCES = window.PROVINCES || [];
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const CHEVRON = '<svg class="ico sm" viewBox="0 0 14 14" fill="none" aria-hidden="true"><use href="#i-chevron"></use></svg>';

  const state = {
    hobbies: [{ name: "hobby1", value: "" }],
    purposes: [{ name: "purpose1", value: "" }],
    experiences: [],
    languages: [],
    avatar: ""
  };
  let expSeq = 0;

  /* ---------------- toast ---------------- */
  const toastEl = $("#toast");
  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* ---------------- custom select ---------------- */
  function createSelect(host, options, opts) {
    opts = opts || {};
    const placeholder = host.dataset.placeholder || "Chọn";
    const clearable = host.dataset.clearable === "true";
    host.classList.toggle("clearable", clearable);

    host.innerHTML = "";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "select-trigger";
    trigger.innerHTML = '<span class="select-value placeholder"></span>' +
      '<span class="select-dropdown-wrap">' +
      (clearable ? '<span class="select-clear" title="Xoá lựa chọn">&times;</span>' : "") +
      CHEVRON + "</span>";
    host.appendChild(trigger);

    const panel = document.createElement("div");
    panel.className = "select-panel";
    host.appendChild(panel);

    const searchable = options.length > 12;
    let searchInput = null;
    if (searchable) {
      const sw = document.createElement("div");
      sw.className = "select-search";
      searchInput = document.createElement("input");
      searchInput.type = "text";
      searchInput.placeholder = "Tìm kiếm...";
      sw.appendChild(searchInput);
      panel.appendChild(sw);
    }
    const listWrap = document.createElement("div");
    panel.appendChild(listWrap);

    let value = "";
    const api = {};

    function renderOptions(filter) {
      listWrap.innerHTML = "";
      const q = (filter || "").trim().toLowerCase();
      const items = q ? options.filter(o => o.toLowerCase().indexOf(q) !== -1) : options;
      if (!items.length) {
        const empty = document.createElement("div");
        empty.className = "select-empty";
        empty.textContent = "Không có kết quả";
        listWrap.appendChild(empty);
        return;
      }
      items.forEach(opt => {
        const el = document.createElement("div");
        el.className = "select-option" + (opt === value ? " selected" : "");
        el.textContent = opt;
        el.addEventListener("click", () => {
          api.setValue(opt);
          close();
        });
        listWrap.appendChild(el);
      });
    }

    function syncTrigger() {
      const lbl = trigger.querySelector(".select-value");
      if (value) {
        lbl.textContent = value;
        lbl.classList.remove("placeholder");
        host.classList.add("has-value");
      } else {
        lbl.textContent = placeholder;
        lbl.classList.add("placeholder");
        host.classList.remove("has-value");
      }
    }

    function open() {
      closeAllSelects(host);
      host.classList.add("open");
      if (searchInput) {
        searchInput.value = "";
        renderOptions("");
        setTimeout(() => searchInput.focus(), 20);
      }
      const sel = panel.querySelector(".select-option.selected");
      if (sel) sel.scrollIntoView({ block: "nearest" });
    }
    function close() { host.classList.remove("open"); }

    trigger.addEventListener("click", () => {
      if (host.classList.contains("disabled")) return;
      if (host.classList.contains("open")) close(); else open();
    });

    const clearBtn = trigger.querySelector(".select-clear");
    if (clearBtn) {
      clearBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        api.setValue("");
        close();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => renderOptions(searchInput.value));
      searchInput.addEventListener("click", (e) => e.stopPropagation());
    }

    api.setValue = function (val, silent) {
      value = val || "";
      syncTrigger();
      if (!silent && typeof opts.onChange === "function") opts.onChange(value);
      renderOptions(searchInput ? searchInput.value : "");
    };
    api.setOptions = function (newOptions) {
      options = newOptions || [];
      if (value && options.indexOf(value) === -1) {
        value = "";
        syncTrigger();
      }
      renderOptions(searchInput ? searchInput.value : "");
    };
    api.clear = function () { api.setValue("", true); };
    api.enable = function () { host.classList.remove("disabled"); };
    api.disable = function () {
      host.classList.add("disabled");
      api.clear();
      close();
    };
    Object.defineProperty(api, "value", { get: function () { return value; } });

    syncTrigger();
    renderOptions("");
    host._api = api;
    return api;
  }

  function closeAllSelects(except) {
    $$(".select-host.open, .multiselect-host.open").forEach(h => {
      if (h !== except) h.classList.remove("open");
    });
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".select-host") && !e.target.closest(".multiselect-host")) closeAllSelects();
    if (!e.target.closest(".datepicker")) closeAllDatepickers();
  });

  /* ---------------- datepicker ---------------- */
  function closeAllDatepickers() {
    $$(".datepicker.open").forEach(el => el.classList.remove("open"));
  }
  function pad2(n) { return String(n).padStart(2, "0"); }

  function initDatepicker(input) {
    const wrap = input.closest(".datepicker");
    const panel = document.createElement("div");
    panel.className = "dp-panel";
    wrap.appendChild(panel);

    let viewYear, viewMonth;
    const today = new Date();

    function parse() {
      const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(input.value.trim());
      if (!m) return null;
      const d = +m[1], mo = +m[2], y = +m[3];
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
      const dt = new Date(y, mo - 1, d);
      if (dt.getDate() !== d || dt.getMonth() !== mo - 1) return null;
      return dt;
    }

    function render() {
      const sel = parse();
      if (viewYear === undefined) {
        const cur = sel || today;
        viewYear = cur.getFullYear();
        viewMonth = cur.getMonth();
      }
      const first = new Date(viewYear, viewMonth, 1);
      const startDow = (first.getDay() + 6) % 7;
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const prevDays = new Date(viewYear, viewMonth, 0).getDate();

      let html = '<div class="dp-head">' +
        '<button type="button" data-nav="-1" aria-label="Trước">&#8249;</button>' +
        '<span class="dp-title">Tháng ' + (viewMonth + 1) + ' ' + viewYear + '</span>' +
        '<button type="button" data-nav="1" aria-label="Sau">&#8250;</button></div>' +
        '<div class="dp-grid">';
      ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].forEach(d => { html += '<div class="dp-dow">' + d + "</div>"; });

      for (let i = startDow - 1; i >= 0; i--) {
        html += '<div class="dp-day other">' + (prevDays - i) + "</div>";
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const isToday = d === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear();
        const isSel = sel && d === sel.getDate() && viewMonth === sel.getMonth() && viewYear === sel.getFullYear();
        let cls = "dp-day";
        if (isToday) cls += " today";
        if (isSel) cls += " selected";
        html += '<div class="' + cls + '" data-day="' + d + '">' + d + "</div>";
      }
      const total = startDow + daysInMonth;
      const trail = (7 - (total % 7)) % 7;
      for (let d = 1; d <= trail; d++) { html += '<div class="dp-day other">' + d + "</div>"; }
      html += "</div>";
      panel.innerHTML = html;

      panel.querySelectorAll("[data-nav]").forEach(btn => {
        btn.addEventListener("click", () => {
          viewMonth += +btn.dataset.nav;
          if (viewMonth < 0) { viewMonth = 11; viewYear--; }
          if (viewMonth > 11) { viewMonth = 0; viewYear++; }
          render();
        });
      });
      panel.querySelectorAll(".dp-day[data-day]").forEach(day => {
        day.addEventListener("click", () => {
          input.value = pad2(+day.dataset.day) + "/" + pad2(viewMonth + 1) + "/" + viewYear;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          wrap.classList.remove("open");
        });
      });
    }

    function openPanel() {
      closeAllDatepickers();
      wrap.classList.add("open");
      render();
    }

    input.addEventListener("focus", () => { if (!wrap.classList.contains("open")) openPanel(); });
    input.addEventListener("click", (e) => { e.stopPropagation(); openPanel(); });
    wrap.querySelector(".datepicker-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      if (wrap.classList.contains("open")) wrap.classList.remove("open");
      else openPanel();
    });
    input.addEventListener("input", () => {
      let v = input.value.replace(/[^\d]/g, "").slice(0, 8);
      if (v.length >= 5) v = v.slice(0, 2) + "/" + v.slice(2, 4) + "/" + v.slice(4);
      else if (v.length >= 3) v = v.slice(0, 2) + "/" + v.slice(2);
      input.value = v;
    });
    input.addEventListener("blur", () => {
      const d = parse();
      if (d) input.value = pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear();
      setTimeout(() => wrap.classList.remove("open"), 150);
    });
  }

  /* ---------------- multiselect ---------------- */
  function createMultiselect(host, options, onChange) {
    const placeholder = host.dataset.placeholder || "Chọn";
    let selected = [];

    host.innerHTML = "";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "multiselect-trigger";
    host.appendChild(trigger);

    const panel = document.createElement("div");
    panel.className = "select-panel";
    host.appendChild(panel);

    function renderTrigger() {
      if (!selected.length) {
        trigger.innerHTML = '<span class="placeholder">' + placeholder + "</span>" +
          '<span class="select-dropdown-wrap">' + CHEVRON + "</span>";
        return;
      }
      trigger.innerHTML = '<span class="chips"></span><span class="select-dropdown-wrap">' + CHEVRON + "</span>";
      const chips = trigger.querySelector(".chips");
      selected.forEach(v => {
        const chip = document.createElement("span");
        chip.className = "chip";
        chip.innerHTML = "<span></span> <button type=\"button\" aria-label=\"Xoá\">&times;</button>";
        chip.firstChild.textContent = v;
        chip.querySelector("button").addEventListener("click", (e) => {
          e.stopPropagation();
          selected = selected.filter(x => x !== v);
          renderTrigger();
          renderPanel();
          if (onChange) onChange(selected.slice());
        });
        chips.appendChild(chip);
      });
    }

    function renderPanel() {
      panel.innerHTML = "";
      options.forEach(opt => {
        const el = document.createElement("div");
        const checked = selected.indexOf(opt) !== -1;
        el.className = "multi-option" + (checked ? " checked" : "");
        el.innerHTML = '<span class="multi-box"></span><span></span>';
        el.lastChild.textContent = opt;
        el.addEventListener("click", () => {
          if (selected.indexOf(opt) !== -1) selected = selected.filter(x => x !== opt);
          else selected.push(opt);
          renderTrigger();
          renderPanel();
          if (onChange) onChange(selected.slice());
        });
        panel.appendChild(el);
      });
    }

    trigger.addEventListener("click", () => {
      const isOpen = host.classList.contains("open");
      closeAllSelects(host);
      host.classList.toggle("open", !isOpen);
    });

    renderTrigger();
    renderPanel();

    return {
      get value() { return selected.slice(); },
      set value(v) {
        selected = (v || []).slice();
        renderTrigger();
        renderPanel();
        if (onChange) onChange(selected.slice());
      }
    };
  }

  /* ---------------- selects init ---------------- */
  const YEAR_OPTIONS = DATA.years;
  const selects = {};

  selects.position = createSelect($('[data-select="position"]'), DATA.positions);
  selects.martialStatus = createSelect($('[data-select="martialStatus"]'), DATA.martialStatus);
  selects.country = createSelect($('[data-select="country"]'), DATA.countries);
  selects.folk = createSelect($('[data-select="folk"]'), DATA.folks);
  selects.word = createSelect($('[data-select="word"]'), DATA.skills);
  selects.excel = createSelect($('[data-select="excel"]'), DATA.skills);
  selects.classification = createSelect($('[data-select="classification"]'), DATA.classifications);

  selects.fromYear = createSelect($('[data-select="fromYear"]'), YEAR_OPTIONS, {
    onChange: function (v) {
      const list = v ? YEAR_OPTIONS.filter(y => +y >= +v) : YEAR_OPTIONS;
      selects.toYear.setOptions(list);
      selects.toYear.enable();
    }
  });
  selects.toYear = createSelect($('[data-select="toYear"]'), YEAR_OPTIONS);
  selects.toYear.disable();

  selects.city = createSelect($('[data-select="city"]'), PROVINCES.map(p => p.name), {
    onChange: function (name) {
      const p = PROVINCES.find(x => x.name === name);
      const districts = p ? p.districts : [];
      selects.district.setOptions(districts.map(d => d.name));
      selects.ward.setOptions([]);
      if (districts.length) selects.district.enable(); else selects.district.disable();
      selects.ward.disable();
    }
  });
  selects.district = createSelect($('[data-select="district"]'), []);
  selects.ward = createSelect($('[data-select="ward"]'), []);
  selects.district.disable();
  selects.ward.disable();

  const baseDistrictSet = selects.district.setValue;
  selects.district.setValue = function (val, silent) {
    baseDistrictSet.call(selects.district, val, silent);
    const p = PROVINCES.find(x => x.name === selects.city.value);
    const d = p ? p.districts.find(x => x.name === val) : null;
    const wards = d ? d.wards : [];
    selects.ward.setOptions(wards.map(w => w.name));
    if (wards.length) selects.ward.enable(); else selects.ward.disable();
    if (!silent) sync();
  };

  createMultiselect($('[data-multi="languages"]'), DATA.languages, function (vals) {
    state.languages = vals;
    renderLanguages();
  });

  initDatepicker($("#birthdate"));

  /* ---------------- avatar ---------------- */
  const avatarInput = $("#avatarInput");
  const previewAvatar = $("#previewAvatar");
  const avatarEmpty = $("#avatarEmpty");
  const avatarPreviewWrap = $("#avatarPreviewWrap");
  const avatarPreview = $("#avatarPreview");
  const DEFAULT_AVATAR = "assets/avatar_default.jpg";

  function openFileDialog() { avatarInput.click(); }
  $("#addAvatarBtn").addEventListener("click", openFileDialog);
  $("#changeAvatarBtn").addEventListener("click", openFileDialog);

  avatarInput.addEventListener("change", () => {
    const file = avatarInput.files && avatarInput.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast("Vui lòng chọn file ảnh."); return; }
    if (file.size > 5 * 1024 * 1024) { toast("Ảnh tối đa 5MB."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      state.avatar = reader.result;
      previewAvatar.src = reader.result;
      avatarPreview.src = reader.result;
      avatarEmpty.classList.add("hidden");
      avatarPreviewWrap.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  $("#removeAvatarBtn").addEventListener("click", () => {
    state.avatar = "";
    avatarInput.value = "";
    previewAvatar.src = DEFAULT_AVATAR;
    avatarPreview.removeAttribute("src");
    avatarEmpty.classList.remove("hidden");
    avatarPreviewWrap.classList.add("hidden");
  });

  /* ---------------- dynamic rows ---------------- */
  function renumber(list, prefix) {
    list.forEach((item, i) => { item.name = prefix + (i + 1); });
  }

  function buildRow(item, prefix, container, placeholder, list, onChange) {
    const wrap = document.createElement("div");
    wrap.className = "w-full";
    const row = document.createElement("div");
    row.className = "row-input";

    const input = document.createElement("input");
    input.type = "text";
    input.className = "cv-input";
    input.name = item.name;
    input.placeholder = placeholder + " " + (list.indexOf(item) + 1);
    input.value = item.value || "";
    input.addEventListener("input", () => {
      item.value = input.value;
      if (onChange) onChange();
    });
    row.appendChild(input);

    if (list.length > 1) {
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn-remove";
      rm.title = "Xoá";
      rm.innerHTML = '<svg class="ico"><use href="#i-trash"></use></svg>';
      rm.addEventListener("click", () => {
        list.splice(list.indexOf(item), 1);
        renumber(list, prefix);
        reflow(container, list, prefix, placeholder, onChange);
      });
      row.appendChild(rm);
    }
    wrap.appendChild(row);
    container.appendChild(wrap);
    return wrap;
  }

  function reflow(container, list, prefix, placeholder, onChange) {
    container.innerHTML = "";
    list.forEach(item => buildRow(item, prefix, container, placeholder, list, onChange));
    if (onChange) onChange();
  }

  const hobbyList = $("#hobbyList");
  const purposeList = $("#purposeList");

  function renderHobbies() { reflow(hobbyList, state.hobbies, "hobby", "Nhập sở thích", sync); }
  function renderPurposes() { reflow(purposeList, state.purposes, "purpose", "Mục tiêu", sync); }

  $("#addHobbyBtn").addEventListener("click", () => {
    state.hobbies.push({ name: "", value: "" });
    renumber(state.hobbies, "hobby");
    renderHobbies();
  });
  $("#addPurposeBtn").addEventListener("click", () => {
    state.purposes.push({ name: "", value: "" });
    renumber(state.purposes, "purpose");
    renderPurposes();
  });
  renderHobbies();
  renderPurposes();

  /* ---------------- experience ---------------- */
  const experienceList = $("#experienceList");

  function addExperience() {
    state.experiences.push({
      id: expSeq++,
      fromMonth: "", fromYear: "",
      toMonth: "", toYear: "",
      companyName: "", positionAgo: "", desPositionAgo: ""
    });
    renderExperiences();
    sync();
  }

  function renderExperiences() {
    experienceList.innerHTML = "";
    state.experiences.forEach(item => {
      const box = document.createElement("div");
      box.className = "stack exp-item";
      box.dataset.id = item.id;
      box.innerHTML =
        '<div class="exp-dates">' +
          '<label class="label full">Từ năm:</label>' +
          '<div data-slot="fromMonth"></div>' +
          '<div data-slot="fromYear"></div>' +
          '<label class="label full">Đến năm:</label>' +
          '<div data-slot="toMonth"></div>' +
          '<div data-slot="toYear"></div>' +
        "</div>" +
        '<div><label class="label">Tên công ty:</label>' +
          '<input type="text" class="cv-input" data-field="companyName" placeholder="Tên công ty"><p class="err"></p></div>' +
        '<div><label class="label">Vị trí công việc:</label>' +
          '<input type="text" class="cv-input" data-field="positionAgo" placeholder="Bạn từng làm chức vụ gì?"><p class="err"></p></div>' +
        '<div><label class="label">Mô tả công việc:</label>' +
          '<textarea class="cv-input" data-field="desPositionAgo" placeholder="Bạn đã làm gì tại công ty này?"></textarea><p class="err"></p></div>' +
        '<div><button type="button" class="btn-trash">' +
          '<svg class="ico"><use href="#i-trash"></use></svg> Xoá công ty</button></div>';

      box.querySelectorAll("[data-slot]").forEach(slot => {
        createSelect(slot, slot.dataset.slot.indexOf("Month") !== -1 ? DATA.months : YEAR_OPTIONS, {
          onChange: function (v) {
            item[slot.dataset.slot] = v;
            sync();
          }
        });
        slot._api.setValue(item[slot.dataset.slot], true);
      });

      box.querySelectorAll("[data-field]").forEach(inp => {
        const field = inp.dataset.field;
        inp.value = item[field] || "";
        inp.addEventListener("input", () => {
          item[field] = inp.value;
          sync();
        });
      });

      box.querySelector(".btn-trash").addEventListener("click", () => {
        state.experiences = state.experiences.filter(x => x.id !== item.id);
        renderExperiences();
        sync();
      });

      experienceList.appendChild(box);
    });
  }

  $("#addExpBtn").addEventListener("click", addExperience);
  addExperience();

  /* ---------------- preview sync ---------------- */
  function setTextBind(key, value) {
    $$('[data-bind="' + key + '"]').forEach(el => {
      el.textContent = value || "";
      const row = el.closest(".cv-side-list > li, .cv-edu > li");
      if (row && row.children.length === 2) {
        const filled = [...row.querySelectorAll("[data-bind]")].some(n => n.textContent.trim());
        row.classList.toggle("is-empty", !filled);
      }
    });
  }

  function esc(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br>");
  }

  function getFormValues() {
    const val = id => { const el = $("#" + id); return el ? el.value.trim() : ""; };
    const genderEl = $('input[name="gender"]:checked');
    const parts = [val("street"), selects.ward.value, selects.district.value, selects.city.value].filter(Boolean);
    return {
      fullname: val("fullname"),
      position: selects.position.value,
      birthdate: val("birthdate"),
      gender: genderEl ? genderEl.value : "",
      identify: val("identify"),
      martialStatus: selects.martialStatus.value,
      country: selects.country.value,
      folk: selects.folk.value,
      phone: val("phone"),
      email: val("email"),
      address: parts.join(", "),word: selects.word.value,
      excel: selects.excel.value,
      degree: val("degree"),
      fromYear: selects.fromYear.value,
      toYear: selects.toYear.value,
      school: val("school"),
      major: val("major"),
      classification: selects.classification.value,
      introducer: val("introducer")
    };
  }

  function renderLanguages() {
    const wrap = $("#previewLanguages");
    wrap.innerHTML = "";
    state.languages.forEach(l => {
      const span = document.createElement("span");
      span.textContent = l;
      wrap.appendChild(span);
    });
  }

  function renderHobbyPreview() {
    const wrap = $("#previewHobbies");
    const items = state.hobbies.map(h => h.value.trim()).filter(Boolean);
    wrap.innerHTML = "";
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "Chưa nhập sở thích";
      wrap.appendChild(li);
      return;
    }
    items.forEach(v => {
      const li = document.createElement("li");
      li.textContent = v;
      wrap.appendChild(li);
    });
  }

  function renderPurposePreview() {
    const wrap = $("#previewPurposes");
    const items = state.purposes.map(p => p.value.trim()).filter(Boolean);
    wrap.innerHTML = "";
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "py-2 break-words";
      wrap.appendChild(li);
      return;
    }
    items.forEach(v => {
      const li = document.createElement("li");
      li.className = "py-2 break-words";
      li.textContent = v;
      wrap.appendChild(li);
    });
  }

  function renderExperiencePreview() {
    const wrap = $("#previewExperiences");
    wrap.innerHTML = "";
    const items = state.experiences.filter(e =>
      e.companyName || e.positionAgo || e.desPositionAgo || e.fromYear || e.toYear || e.fromMonth || e.toMonth
    );
    if (!items.length) {
      const p = document.createElement("p");
      p.className = "cv-empty muted";
      p.textContent = "Chưa cập nhật";
      wrap.appendChild(p);
      return;
    }
    items.forEach(e => {
      const ul = document.createElement("ul");
      ul.className = "exp-list";

      const from = [e.fromMonth, e.fromYear].filter(Boolean).join("/");
      const to = [e.toMonth, e.toYear].filter(Boolean).join("/");
      const time = from && to ? "Từ " + from + " đến " + to : from ? "Từ " + from : to ? "Đến " + to : "";

      const rows = [];
      if (time) rows.push(time);
      if (e.companyName) rows.push(e.companyName);
      if (e.positionAgo) rows.push(e.positionAgo);
      if (e.desPositionAgo) rows.push(e.desPositionAgo);

      rows.forEach((text, i) => {
        const li = document.createElement("li");
        li.className = i === 0 && time ? "exp-time" : "exp-body";
        li.textContent = text;
        ul.appendChild(li);
      });
      wrap.appendChild(ul);
    });
  }

  function sync() {
    const v = getFormValues();
    ["fullname", "position", "birthdate", "gender", "identify", "martialStatus", "country", "folk",
      "phone", "email", "address", "word", "excel", "degree", "fromYear", "toYear", "school",
      "major", "classification", "introducer"].forEach(k => setTextBind(k, v[k]));
    renderHobbyPreview();
    renderPurposePreview();
    renderExperiencePreview();
  }

  $("#cvForm").addEventListener("input", (e) => {
    if (e.target.matches('input[type="text"], textarea')) sync();
  });
  $("#cvForm").addEventListener("change", (e) => {
    if (e.target.matches('input[type="radio"]')) sync();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest(".select-option") || e.target.closest(".multi-option")) sync();
  });

  /* ---------------- submit ---------------- */
  function validate() {
    const errs = [];
    if (!$("#fullname").value.trim()) errs.push("Họ tên");
    if (!selects.position.value) errs.push("Vị trí ứng tuyển");
    if (!$("#phone").value.trim()) errs.push("Số điện thoại");
    if (!selects.city.value) errs.push("Tỉnh/Thành phố");
    if (errs.length) {
      toast("Vui lòng nhập: " + errs.join(", "));
      return false;
    }
    return true;
  }

  function doExportPDF() {
    if (typeof window.exportCVPDF !== "function") { toast("Thiếu module xuất PDF."); return; }
    if (!validate()) return;
    sync();
    window.exportCVPDF().then(function () {
      toast("Đã xuất file PDF, kiểm tra thư mục tải xuống.");
    }).catch(function (err) {
      console.error(err);
      toast("Không thể xuất PDF: " + err.message);
    });
  }

  $("#submitBtn").addEventListener("click", doExportPDF);
  var headerBtn = $("#headerPdfBtn");
  if (headerBtn) headerBtn.addEventListener("click", doExportPDF);

  /* ---------------- fit A4 paper to column ---------------- */
  (function initPaperFit() {
    const wrap = $("#paperWrap");
    const paper = $("#capture-cv");
    if (!wrap || !paper) return;
    const BASE_W = 794, BASE_H = 1123;
    let lastScale = 0;

    function fit() {
      const avail = wrap.clientWidth;
      if (!avail) return;
      const MIN_SCALE = 0.62;
      let scale = Math.min(1, avail / BASE_W);
      if (window.innerWidth < 768) scale = Math.min(1, Math.max(scale, MIN_SCALE));
      if (Math.abs(scale - lastScale) < 0.001) return;
      lastScale = scale;
      const overflow = scale > avail / BASE_W;
      paper.style.width = BASE_W + "px";
      paper.style.minHeight = BASE_H + "px";
      paper.style.transformOrigin = overflow ? "top left" : "top center";
      paper.style.transform = "scale(" + scale + ")";
      paper.style.marginLeft = overflow ? "0" : "auto";
      paper.style.marginRight = overflow ? "0" : "auto";
      wrap.style.justifyContent = overflow ? "flex-start" : "center";
      wrap.style.height = Math.round(paper.offsetHeight * scale) + "px";
    }

    fit();
    window.addEventListener("resize", fit);
    if (typeof ResizeObserver !== "undefined") {
      try { new ResizeObserver(fit).observe(wrap); } catch (e) { /* noop */ }
    }
  })();

  /* ---------------- splitter drag ---------------- */
  (function initSplitter() {
    const splitter = $("#splitter");
    const left = $("#panelLeft");
    const right = $("#panelRight");
    const gutter = $("#gutter");
    if (!splitter || !gutter) return;

    let dragging = false;

    function onDown(e) {
      if (window.innerWidth < 1024) return;
      dragging = true;
      document.body.style.userSelect = "none";
      e.preventDefault();
    }
    function onMove(e) {
      if (!dragging) return;
      const rect = splitter.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const min = 320;
      let x = clientX - rect.left;
      x = Math.max(min, Math.min(rect.width - min, x));
      const pct = (x / rect.width) * 100;
      left.style.width = pct.toFixed(2) + "%";
      right.style.width = (100 - pct).toFixed(2) + "%";
    }
    function onUp() {
      if (!dragging) return;
      dragging = false;
      document.body.style.userSelect = "";
    }

    gutter.addEventListener("mousedown", onDown);
    gutter.addEventListener("touchstart", onDown, { passive: false });
    document.addEventListener("mousemove", onMove);
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("mouseup", onUp);
    document.addEventListener("touchend", onUp);
  })();

  sync();
  renderLanguages();
})();
