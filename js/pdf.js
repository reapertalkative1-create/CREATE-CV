/* PU88 - vector PDF export (jsPDF + embedded Roboto) */
(function () {
  "use strict";

  var FONT = "Roboto";
  var fontsLoaded = null;

  function loadFonts(doc) {
    if (fontsLoaded) return fontsLoaded;
    var files = [
      ["assets/vendor/Roboto-Regular.ttf", "normal", "normal"],
      ["assets/vendor/Roboto-Medium.ttf", "medium", "normal"],
      ["assets/vendor/Roboto-Bold.ttf", "bold", "normal"],
      ["assets/vendor/Roboto-Black.ttf", "black", "normal"]
    ];
    fontsLoaded = Promise.all(files.map(function (f) {
      return fetch(f[0])
        .then(function (r) {
          if (!r.ok) throw new Error("Không tải được font " + f[0]);
          return r.arrayBuffer();
        })
        .then(function (buf) {
          var b64 = b64FromBuffer(buf);
          doc.addFileToVFS(fileName(f[0]), b64);
          doc.addFont(fileName(f[0]), FONT, f[1]);
        });
    }));
    return fontsLoaded;
  }

  function fileName(path) { return path.split("/").pop(); }

  function b64FromBuffer(buf) {
    var bytes = new Uint8Array(buf);
    var chunk = 0x8000, out = "";
    for (var i = 0; i < bytes.length; i += chunk) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(out);
  }

  function txt(el) {
    if (!el) return "";
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }

  function num(v) { return typeof v === "number" && isFinite(v) ? v : 0; }

  window.exportCVPDF = async function () {
    if (typeof window.jspdf === "undefined" && typeof window.jsPDF === "undefined") {
      throw new Error("Thiếu thư viện jsPDF");
    }
    var jsPDFCtor = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    var doc = new jsPDFCtor({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
    doc.setProperties({ title: "CV PU88", creator: "PU88", subject: "CV ứng tuyển PU88" });

    await loadFonts(doc);

    var PW = 210, PH = 297;
    var SIDE_W = 68;
    var PAD = 16;
    var mainX = SIDE_W + 12;
    var mainW = PW - mainX - PAD;
    var sideX = 12;
    var sideW = SIDE_W - 24;

    var navy = [13, 43, 68];
    var navyDeep = [10, 30, 51];
    var pu = [48, 176, 248];
    var puDark = [24, 151, 224];
    var ink = [30, 41, 59];
    var soft = [71, 85, 105];
    var muted = [100, 116, 139];
    var line = [226, 232, 240];

    /* ---- sidebar background ---- */
    doc.setFillColor(navyDeep[0], navyDeep[1], navyDeep[2]);
    doc.rect(0, 0, SIDE_W, PH, "F");
    doc.setFillColor(navy[0], navy[1], navy[2]);
    doc.rect(0, 0, SIDE_W, PH * 0.55, "F");

    var y = 18;

    /* ---- avatar ---- */
    var avatar = document.querySelector("#previewAvatar");
    if (avatar && avatar.src) {
      try {
        var frameW = 40, frameH = 53;
        var ax = sideX + (sideW - frameW) / 2;
        doc.setFillColor(6, 20, 35);
        doc.roundedRect(ax, y, frameW, frameH, 1.6, 1.6, "F");
        doc.addImage(imageToDataURL(avatar), "JPEG", ax + 0.7, y + 0.7, frameW - 1.4, frameH - 1.4);
        y += frameH + 9;
      } catch (e) { y += 4; }
    } else {
      y += 4;
    }

    /* ---- sidebar blocks ---- */
    function sideTitle(label) {
      doc.setFont(FONT, "black");
      doc.setFontSize(7);
      doc.setTextColor(pu[0], pu[1], pu[2]);
      tracked(doc, label, sideX, y);
      y += 2.6;
      doc.setDrawColor(50, 78, 104);
      doc.setLineWidth(0.3);
      doc.line(sideX, y, sideX + sideW, y);
      y += 4.2;
    }

    function sideRows(title, pairs) {
      var rows = pairs.filter(function (p) { return txt(p[1]); });
      if (!rows.length) return;
      if (y > 12) y += 2;
      sideTitle(title);
      rows.forEach(function (p) {
        var k = txt(p[0]), v = txt(p[1]);
        if (y > PH - 14) return;
        doc.setFont(FONT, "medium");
        doc.setFontSize(6.2);
        doc.setTextColor(140, 178, 205);
        tracked(doc, k.toUpperCase(), sideX, y);
        y += 3.1;
        doc.setFont(FONT, "bold");
        doc.setFontSize(8.2);
        doc.setTextColor(238, 248, 255);
        var lines = doc.splitTextToSize(v, sideW);
        doc.text(lines, sideX, y);
        y += lines.length * 3.7 + 2.2;
      });
    }

    sideRows("Thông tin cá nhân", [
      ["Ngày sinh", document.querySelector('[data-bind="birthdate"]')],
      ["Giới tính", document.querySelector('[data-bind="gender"]')],
      ["CCCD", document.querySelector('[data-bind="identify"]')],
      ["Hôn nhân", document.querySelector('[data-bind="martialStatus"]')],
      ["Quốc tịch", document.querySelector('[data-bind="country"]')],
      ["Dân tộc", document.querySelector('[data-bind="folk"]')]
    ]);

    sideRows("Liên lạc", [
      ["Điện thoại", document.querySelector('[data-bind="phone"]')],
      ["Email", document.querySelector('[data-bind="email"]')],
      ["Địa chỉ", document.querySelector('[data-bind="address"]')]
    ]);

    sideRows("Tin học", [
      ["Word", document.querySelector('[data-bind="word"]')],
      ["Excel", document.querySelector('[data-bind="excel"]')]
    ]);

    /* tags: languages + hobbies */
    function sideTags(title, sel) {
      var items = [];
      document.querySelectorAll(sel).forEach(function (el) {
        var t = txt(el);
        if (t && !el.classList.contains("muted")) items.push(t);
      });
      if (!items.length) return;
      y += 2;
      sideTitle(title);
      doc.setFont(FONT, "bold");
      doc.setFontSize(7.4);
      var cx = sideX;
      items.forEach(function (t) {
        var w = doc.getTextWidth(t) + 5.2;
        if (cx + w > sideX + sideW) { cx = sideX; y += 6.2; }
        if (y > PH - 16) return;
        doc.setFillColor(24, 62, 92);
        doc.setDrawColor(50, 88, 120);
        doc.setLineWidth(0.2);
        doc.roundedRect(cx, y - 3.1, w, 5.2, 2.6, 2.6, "FD");
        doc.setTextColor(185, 231, 254);
        doc.text(t, cx + 2.6, y + 0.35);
        cx += w + 2.2;
      });
      y += 6.2;
    }

    sideTags("Ngoại ngữ", "#previewLanguages > *");
    sideTags("Sở thích", "#previewHobbies > *");

    /* ================= main column ================= */
    var mY = 18;

    /* name + role + logo */
    var nameEl = document.querySelector(".cv-main .cv-name");
    var roleEl = document.querySelector(".cv-main .cv-role");
    var name = txt(nameEl) || "HỌ VÀ TÊN";
    var role = txt(roleEl);
    var logoImg = document.querySelector(".cv-brand");

    doc.setFont(FONT, "black");
    doc.setFontSize(19);
    doc.setTextColor(navyDeep[0], navyDeep[1], navyDeep[2]);
    var nameMaxW = mainW;
    if (logoImg) nameMaxW = mainW - 34;
    var nameLines = doc.splitTextToSize(name.toUpperCase(), nameMaxW);
    doc.text(nameLines.slice(0, 2), mainX, mY + 5);
    mY += nameLines.slice(0, 2).length * 7.4;

    if (role) {
      doc.setFont(FONT, "bold");
      doc.setFontSize(9);
      doc.setTextColor(puDark[0], puDark[1], puDark[2]);
      tracked(doc, role.toUpperCase(), mainX, mY + 3.4);
      mY += 6.4;
    }

    if (logoImg && logoImg.complete && logoImg.naturalWidth) {
      try {
        var lw = 26, lh = lw * (logoImg.naturalHeight / logoImg.naturalWidth);
        doc.addImage(imageToDataURL(logoImg), "PNG", PW - PAD - lw, 16, lw, lh);
      } catch (e) { /* ignore */ }
    }

    mY += 3;
    doc.setDrawColor(pu[0], pu[1], pu[2]);
    doc.setLineWidth(0.8);
    doc.line(mainX, mY, mainX + mainW, mY);
    mY += 8;

    function sectionTitle(label) {
      if (mY > PH - 30) { doc.addPage(); mY = 18; }
      doc.setDrawColor(pu[0], pu[1], pu[2]);
      doc.setLineWidth(0.9);
      doc.line(mainX, mY - 2.4, mainX + 5, mY - 2.4);
      doc.setFont(FONT, "black");
      doc.setFontSize(9.4);
      doc.setTextColor(navyDeep[0], navyDeep[1], navyDeep[2]);
      tracked(doc, label.toUpperCase(), mainX + 7, mY);
      var tw = trackedWidth(doc, label.toUpperCase()) + 10;
      doc.setDrawColor(line[0], line[1], line[2]);
      doc.setLineWidth(0.25);
      doc.line(mainX + tw, mY - 0.9, mainX + mainW, mY - 0.9);
      mY += 5.4;
    }

    function bullets(sel) {
      var items = [];
      document.querySelectorAll(sel + " > li").forEach(function (li) {
        var t = txt(li);
        if (t) items.push(t);
      });
      if (!items.length) return false;
      doc.setFont(FONT, "normal");
      doc.setFontSize(9);
      doc.setTextColor(soft[0], soft[1], soft[2]);
      items.forEach(function (t) {
        var lines = doc.splitTextToSize(t, mainW - 5);
        if (mY + lines.length * 4.2 > PH - 18) { doc.addPage(); mY = 18; }
        doc.setFillColor(pu[0], pu[1], pu[2]);
        doc.circle(mainX + 1.1, mY - 1.05, 0.72, "F");
        doc.setTextColor(soft[0], soft[1], soft[2]);
        doc.text(lines, mainX + 4.6, mY);
        mY += lines.length * 4.2 + 1.1;
      });
      return true;
    }

    /* ---- mục tiêu ---- */
    sectionTitle("Mục tiêu nghề nghiệp");
    if (!bullets("#previewPurposes")) {
      doc.setFont(FONT, "normal");
      doc.setFontSize(8.6);
      doc.setTextColor(muted[0], muted[1], muted[2]);
      doc.text("Chưa cập nhật", mainX, mY);
      mY += 5;
    }
    mY += 4;

    /* ---- học vấn ---- */
    var eduRows = [
      ["Trình độ", document.querySelector('[data-bind="degree"]')],
      ["Trường", document.querySelector('[data-bind="school"]')],
      ["Chuyên ngành", document.querySelector('[data-bind="major"]')],
      ["Xếp loại", document.querySelector('[data-bind="classification"]')]
    ];
    var fromY = txt(document.querySelector('[data-bind="fromYear"]'));
    var toY = txt(document.querySelector('[data-bind="toYear"]'));
    var eduTime = [fromY, toY].filter(Boolean).join(" - ");
    var eduList = eduRows.filter(function (r) { return txt(r[1]); });
    if (eduTime) eduList.splice(1, 0, ["Thời gian", null]);
    sectionTitle("Học vấn");
    if (eduList.length) {
      eduList.forEach(function (r) {
        var v = r[1] ? txt(r[1]) : eduTime;
        if (!v) return;
        if (mY > PH - 20) { doc.addPage(); mY = 18; }
        doc.setFont(FONT, "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(148, 163, 184);
        tracked(doc, r[0].toUpperCase(), mainX, mY);
        doc.setFont(FONT, "bold");
        doc.setFontSize(8.8);
        doc.setTextColor(soft[0], soft[1], soft[2]);
        var lines = doc.splitTextToSize(v, mainW - 30);
        doc.text(lines, mainX + 30, mY);
        mY += Math.max(lines.length * 4.1, 4.6) + 1.3;
      });
    } else {
      doc.setFont(FONT, "normal");
      doc.setFontSize(8.6);
      doc.setTextColor(muted[0], muted[1], muted[2]);
      doc.text("Chưa cập nhật", mainX, mY);
      mY += 5;
    }
    mY += 4;

    /* ---- kinh nghiệm ---- */
    sectionTitle("Kinh nghiệm làm việc");
    var expLists = document.querySelectorAll("#previewExperiences .exp-list");
    var expCount = 0;
    expLists.forEach(function (ul) {
      var timeTxt = txt(ul.querySelector(".exp-time"));
      var bodies = [];
      ul.querySelectorAll(".exp-body").forEach(function (li) { var t = txt(li); if (t) bodies.push(t); });
      if (!timeTxt && !bodies.length) return;
      expCount++;
      if (mY > PH - 26) { doc.addPage(); mY = 18; }

      if (timeTxt) {
        doc.setFont(FONT, "black");
        doc.setFontSize(7.8);
        doc.setTextColor(puDark[0], puDark[1], puDark[2]);
        tracked(doc, timeTxt.toUpperCase(), mainX, mY);
        mY += 4.4;
      }

      if (bodies[0]) {
        doc.setFont(FONT, "bold");
        doc.setFontSize(9.2);
        doc.setTextColor(navyDeep[0], navyDeep[1], navyDeep[2]);
        var tl = doc.splitTextToSize(bodies[0], mainW);
        if (mY + tl.length * 4.2 > PH - 18) { doc.addPage(); mY = 18; }
        doc.text(tl, mainX, mY);
        mY += tl.length * 4.2 + 0.6;
      }

      for (var i = 1; i < bodies.length; i++) {
        doc.setFont(FONT, "normal");
        doc.setFontSize(8.8);
        doc.setTextColor(soft[0], soft[1], soft[2]);
        var lines = doc.splitTextToSize(bodies[i], mainW);
        if (mY + lines.length * 4.1 > PH - 18) { doc.addPage(); mY = 18; }
        doc.text(lines, mainX, mY);
        mY += lines.length * 4.1 + 0.9;
      }
      mY += 3.4;
    });
    if (!expCount) {
      doc.setFont(FONT, "normal");
      doc.setFontSize(8.6);
      doc.setTextColor(muted[0], muted[1], muted[2]);
      doc.text("Chưa cập nhật", mainX, mY);
      mY += 5;
    }
    mY += 4;

    /* ---- tự đánh giá ---- */
    if (mY > PH - 40) { doc.addPage(); mY = 18; }
    sectionTitle("Tự đánh giá bản thân");
    doc.setFont(FONT, "normal");
    doc.setFontSize(8.4);
    doc.setTextColor(muted[0], muted[1], muted[2]);
    var commit = "Tất cả thông tin trên đều là sự thật. Nếu thông tin bị sai lệch hoặc giả mạo, tôi xin chịu hoàn toàn trách nhiệm trước pháp luật.";
    var cLines = doc.splitTextToSize(commit, mainW);
    doc.text(cLines, mainX, mY, { lineHeightFactor: 1.45 });
    mY += cLines.length * 3.9;

    /* ---- footer on last page ---- */
    var footerY = PH - 14;
    doc.setDrawColor(line[0], line[1], line[2]);
    doc.setLineWidth(0.3);
    doc.line(mainX, footerY - 5, PW - PAD, footerY - 5);
    doc.setFont(FONT, "medium");
    doc.setFontSize(7.4);
    doc.setTextColor(148, 163, 184);
    var introducer = txt(document.querySelector('[data-bind="introducer"]'));
    doc.text("Người giới thiệu: " + (introducer || "—"), mainX, footerY);
    doc.setFont(FONT, "black");
    doc.setFontSize(8.4);
    doc.setTextColor(pu[0], pu[1], pu[2]);
    doc.text("PU88", PW - PAD, footerY, { align: "right" });

    /* page numbers */
    var total = doc.getNumberOfPages();
    for (var p = 1; p <= total; p++) {
      doc.setPage(p);
      if (p > 1) {
        doc.setFillColor(navyDeep[0], navyDeep[1], navyDeep[2]);
        doc.rect(0, 0, SIDE_W, PH, "F");
        doc.setFillColor(navy[0], navy[1], navy[2]);
        doc.rect(0, 0, SIDE_W, PH * 0.55, "F");
        doc.setFont(FONT, "bold");
        doc.setFontSize(8);
        doc.setTextColor(pu[0], pu[1], pu[2]);
        doc.text("PU88", 12, 16);
      }
      doc.setFont(FONT, "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(148, 163, 184);
      doc.text(p + " / " + total, PW - PAD, PH - 7, { align: "right" });
    }

    var safe = (name || "CV").replace(/[\\/:*?"<>|]/g, "-").replace(/\s+/g, " ").trim();
    doc.save("CV-PU88-" + safe + ".pdf");
  };

  /* helpers */
  var TRACK_RATIO = 0.025;

  function trackAmount(doc) {
    var fs = 0;
    try { fs = doc.getFontSize(); } catch (e) { fs = 0; }
    if (typeof fs !== "number" || !isFinite(fs) || fs <= 0) fs = 9;
    return fs * TRACK_RATIO;
  }

  function tracked(doc, str, x, y, opts) {
    var o = opts || {};
    o.charSpace = trackAmount(doc);
    doc.text(String(str), x, y, o);
  }

  function trackedWidth(doc, str) {
    if (!str) return 0;
    var s = String(str);
    return doc.getTextWidth(s) + trackAmount(doc) * Math.max(0, s.length - 1);
  }

  function imageToDataURL(img) {
    var c = document.createElement("canvas");
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var max = 900;
    var scale = Math.min(1, max / Math.max(w, h));
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    var x = c.getContext("2d");
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.92);
  }
})();
