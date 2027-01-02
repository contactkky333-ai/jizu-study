/* v101 单一数据源：题目只存一份——章节里的 .ex DOM 就是源头。
         二级界面直接显示它，刷题/弹层/原题出处都引用同一条记录、
         渲染时现克隆，改一处全同步，不再各存一份 HTML 副本。
         索引只存元素引用 + 一次缓存的纯文本，省内存。
         名词索引同理：名词只指向名词卡/部件/章节本体，不复制定义。 */
      (function () {
        "use strict";
        var records = null, byId = {}, nounIndex = null, partsList = [];
        /* 名词 → 所在章节（只存指针，讲解现从章节 DOM 取） */
        var ALIAS = {
          "SRAM": "ch6-s1", "DRAM": "ch6-s1", "ROM": "ch6-s1",
          "易失性": "ch6-s1", "非易失性": "ch6-s1",
          "片选": "ch6-s2", "位扩展": "ch6-s2", "字扩展": "ch6-s2",
          "译码器": "ch6-s3", "74LS138": "ch6-s3",
          "命中": "ch6-s4", "局部性": "ch6-s4",
          "原码": "ch2-s1", "反码": "ch2-s1", "补码": "ch2-s2",
          "移位": "ch2-s3", "浮点": "ch2-s4", "定点": "ch2-s4",
          "CRC": "ch2-s5", "校验码": "ch2-s5",
          "操作码": "ch4-s1", "指令格式": "ch4-s1", "寻址方式": "ch4-s2",
          "接口": "ch7-s1", "端口": "ch7-s1", "总线仲裁": "ch7-s2",
          "屏蔽字": "ch7-s3", "DMA": "ch7-s4", "通道": "ch7-s4",
          "微命令": "ch3-micro", "微操作": "ch3-micro", "控存": "ch3-micro",
          "微周期": "ch3-cycle", "三态门": "ch3-parts",
          "冯·诺依曼": "ch1-s1", "存储程序": "ch1-s1",
          "进程": "os3-s1", "PCB": "os3-s1", "就绪": "os3-s2",
          "原语": "os3-s3", "线程": "os3-s4", "调度": "os4-s2",
          "时间片": "os4-s4", "临界区": "os5-s1", "互斥": "os5-s1",
          "信号量": "os5-s2", "生产者消费者": "os5-s3", "管程": "os5-s4",
          "死锁": "os6-s1", "银行家": "os6-s3", "重定位": "os7-s1",
          "分区分配": "os7-s2", "分页": "os7-s3", "页表": "os7-s3",
          "分段": "os7-s4", "缺页": "os8-s2", "页面置换": "os8-s3",
          "抖动": "os8-s4", "SPOOLing": "os9-s2", "缓冲": "os9-s3",
          "磁盘调度": "os9-s4", "FCB": "os10-s1", "位示图": "os10-s3",
          "并发": "os1-s3", "分时": "os1-s2",
          "二分搜索": "al2-s1", "快速排序": "al2-s2",
          "合并排序": "al2-s3", "逆序对": "al2-s3", "矩阵链": "al3-s1",
          "最长公共子序列": "al3-s2", "数字三角形": "al3-s3",
          "会议安排": "al4-s1", "贪心": "al4-s1", "程序存储": "al4-s3",
          "回溯": "al5-s1", "分支限界": "al6-s1", "复杂度": "al1-s3"
        };
        function cleanText(el) {
          var c = el.cloneNode(true);
          c.querySelectorAll(".badge,.reveal").forEach(function (n) { n.remove(); });
          return c.textContent;
        }
        function build() {
          if (records) return records;
          records = [];
          document.querySelectorAll(".ex").forEach(function (ex) {
            if (ex.closest("#partSheet,#qSheet")) return;
            var q = ex.querySelector(".q"), a = ex.querySelector(".a");
            if (!q || !a) return;
            var id = ex.getAttribute("data-qid");
            if (!id) { id = "q" + (records.length + 1); ex.setAttribute("data-qid", id); }
            var rec = { id: id, ex: ex, qEl: q, aEl: a, _qt: null, _qc: null, _at: null, _ac: null };
            rec.qText = function () { if (rec._qt === null) rec._qt = q.textContent; return rec._qt; };
            rec.qClean = function () { if (rec._qc === null) rec._qc = cleanText(q); return rec._qc; };
            rec.aText = function () { if (rec._at === null) rec._at = a.textContent; return rec._at; };
            rec.aClean = function () { if (rec._ac === null) rec._ac = cleanText(a); return rec._ac; };
            byId[id] = rec;
            records.push(rec);
          });
          return records;
        }
        var cloneSeq = 0;
        /* 弹层/原题渲染：现从源题目克隆，永远和章节里那道一致 */
        function cloneParts(ex, stripBadge) {
          var q = ex.querySelector(".q"), a = ex.querySelector(".a");
          var wrap = document.createElement("div");
          var qBox = document.createElement("div");
          var aBox = document.createElement("div");
          qBox.className = "sheet-ex-q";
          aBox.className = "sheet-ex-a";
          aBox.hidden = true;
          if (q) {
            qBox.innerHTML = q.innerHTML;
            var node = q.nextSibling;
            while (node && node !== a &&
                   !(node.classList && node.classList.contains("reveal"))) {
              qBox.appendChild(node.cloneNode(true));
              node = node.nextSibling;
            }
          }
          if (stripBadge) {
            var badge = qBox.querySelector(":scope > .badge");
            if (badge) badge.remove();
          }
          if (a) aBox.innerHTML = a.innerHTML;
          wrap.appendChild(qBox);
          wrap.appendChild(aBox);
          wrap.querySelectorAll(".svg-node,.term,mark.kw,.scene-st").forEach(function (el) {
            el.removeAttribute("tabindex");
            el.removeAttribute("role");
            el.removeAttribute("aria-haspopup");
          });
          var suffix = "-c" + (++cloneSeq), idSeq = 0;
          Array.prototype.slice.call(wrap.querySelectorAll("[id]")).forEach(function (el) {
            var oldId = el.getAttribute("id");
            if (!oldId) return;
            var newId = oldId + suffix + "-" + (++idSeq);
            var scope = el.closest("figure,svg") || wrap;
            el.setAttribute("id", newId);
            scope.querySelectorAll("*").forEach(function (n) {
              Array.prototype.slice.call(n.attributes || []).forEach(function (attr) {
                var v = attr.value;
                if (v.indexOf("url(#" + oldId + ")") >= 0) {
                  n.setAttribute(attr.name, v.split("url(#" + oldId + ")").join("url(#" + newId + ")"));
                } else if ((attr.name === "href" || attr.name === "xlink:href") && v === "#" + oldId) {
                  n.setAttribute(attr.name, "#" + newId);
                } else if (attr.name === "for" && v === oldId) {
                  n.setAttribute(attr.name, newId);
                } else if (attr.name === "aria-labelledby" || attr.name === "aria-describedby") {
                  n.setAttribute(attr.name, v.split(/\s+/).map(function (t) {
                    return t === oldId ? newId : t;
                  }).join(" "));
                }
              });
            });
          });
          return { q: qBox.innerHTML, a: aBox.innerHTML };
        }
        function buildNouns() {
          if (nounIndex) return nounIndex;
          nounIndex = {};
          function put(name, entry) {
            name = (name || "").trim();
            if (name.length < 2 || nounIndex[name]) return;
            nounIndex[name] = entry;
          }
          /* 1) 名词卡本体（范文只存这一份） */
          document.querySelectorAll(".term").forEach(function (term) {
            var h = term.querySelector("h3");
            if (!h) return;
            var title = h.textContent.trim();
            var entry = { type: "term", el: term, title: title };
            put(title, entry);
            title.split(/[（）()·、\/\s]+/).forEach(function (p) {
              if (/^(骨架|名词|评分词|四部分|循环|六周期|三级时序|SUB|R2|R3)/.test(p)) return;
              put(p, entry);
            });
          });
          /* 2) CPU 部件本体 */
          partsList.forEach(function (p) {
            var entry = { type: "part", part: p, title: p.name };
            put(p.name, entry);
            p.name.split(/\s+/).forEach(function (w) { put(w, entry); });
          });
          /* 3) 其余名词只存章节指针 */
          Object.keys(ALIAS).forEach(function (name) {
            put(name, { type: "section", secId: ALIAS[name], title: name });
          });
          return nounIndex;
        }
        window.QBank = {
          all: build,
          get: function (id) { build(); return byId[id] || null; },
          cloneParts: cloneParts,
          addParts: function (list) { partsList = list || []; nounIndex = null; },
          nouns: buildNouns,
          noun: function (name) { return buildNouns()[(name || "").trim()] || null; }
        };
      })();
;
"use strict";
      var $ = function (id) { return document.getElementById(id); };
      var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
      var SUP_REV = {};
      Object.keys(SUP).forEach(function (k) { SUP_REV[SUP[k]] = k; });

      function sup(n) {
        return String(n).split("").map(function (c) { return SUP[c]; }).join("");
      }
      function esc(s) {
        return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      }
      function bitsToPoly(bits) {
        var deg = bits.length - 1, terms = [];
        for (var i = 0; i < bits.length; i++) {
          if (bits[i] !== "1") continue;
          var p = deg - i;
          terms.push(p === 0 ? "1" : p === 1 ? "x" : "x" + sup(p));
        }
        return terms.join("+");
      }

      /* ================= 输入解析 ================= */
      function parseGen(raw) {
        var s = String(raw).trim().replace(/\s+/g, "").toLowerCase();
        if (!s) return { error: "生成多项式 G 还没填。" };
        if (/^[01]+$/.test(s)) {
          if (s[0] !== "1") return { error: "G 的二进制写法最高位必须是 1，比如 1011。" };
          if (s.length < 2) return { error: "G 至少要有两位，比如 11（x+1）。" };
          if (s[s.length - 1] !== "1") return { error: "G 的最后一位应该是 1（式子里要有常数项 1），比如 1011。" };
          if (s.length > 13) return { error: "G 太长了，控制在 13 位以内看得清。" };
          return { bits: s };
        }
        // 式子写法：x³+x+1 / x^3+x+1 / x3+x+1
        var t = s.split("").map(function (c) { return SUP_REV[c] !== undefined ? "^" + SUP_REV[c] : c; }).join("");
        t = t.replace(/\^\^+/g, "^");
        var parts = t.split("+"), powers = {}, max = -1;
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i], pow = null;
          if (p === "1") pow = 0;
          else if (p === "x") pow = 1;
          else if (/^x\^\d+$/.test(p)) pow = parseInt(p.slice(2), 10);
          else if (/^x\d+$/.test(p)) pow = parseInt(p.slice(1), 10);
          else return { error: "G 没看懂。可以写 x³+x+1、x^3+x+1，或者直接写二进制 1011。" };
          powers[pow] = true;
          if (pow > max) max = pow;
        }
        if (max < 1) return { error: "G 里至少要有一项带 x，比如 x+1。" };
        if (!powers[0]) return { error: "G 的式子里要有常数项 1，比如 x³+x+1。" };
        if (max > 12) return { error: "G 的次数太高了，控制在 x¹² 以内看得清。" };
        var bits = "";
        for (var e = max; e >= 0; e--) bits += powers[e] ? "1" : "0";
        return { bits: bits };
      }

      /* ================= 除法模拟 ================= */
      function xorBits(a, b) {
        var out = "";
        for (var i = 0; i < a.length; i++) out += a[i] === b[i] ? "0" : "1";
        return out;
      }
      function subBits(a, b) {
        var v = parseInt(a, 2) - parseInt(b, 2);
        var s = v.toString(2);
        while (s.length < a.length) s = "0" + s;
        return s;
      }

      // mode: "crc" 模2异或 / "normal" 普通借位减法
      function simulate(dividend, divisor, mode) {
        var n = dividend.length, m = divisor.length;
        var steps = [], quotient = "";
        if (mode === "crc") {
          var window = dividend.slice(0, m);
          for (var i = 0; i <= n - m; i++) {
            var q = window[0] === "1" ? 1 : 0;
            var action = q === 1;
            quotient += q;
            var result = action ? xorBits(window, divisor) : window;
            var isLast = i === n - m;
            var nextBit = isLast ? null : dividend[i + m];
            var nextWindow = isLast ? null : result.slice(1) + nextBit;
            steps.push({
              i: i, window: window, divisorDisplay: divisor, q: q, action: action,
              result: result, isLast: isLast, nextBit: nextBit, nextWindow: nextWindow,
              rowBits: !isLast ? nextWindow : (action || i === 0 ? result : null),
              rowOffset: !isLast ? i + 1 : i,
              dashOffset: i, dashLen: m,
              remainder: isLast ? result.slice(1) : null
            });
            window = nextWindow;
          }
        } else {
          // 普通除法：余数递推。窗口可能比除数宽一位
          // （如 1000 < 1011 商0，落下一位变成 10000 再比），不能截断。
          var dVal = parseInt(divisor, 2);
          var cur = parseInt(dividend.slice(0, m), 2);
          for (var j = 0; j <= n - m; j++) {
            var act = cur >= dVal;
            var qq = act ? 1 : 0;
            quotient += qq;
            var resVal = act ? cur - dVal : cur;
            var last = j === n - m;
            var nb = last ? null : +dividend[j + m];
            var nextCur = last ? null : resVal * 2 + nb;
            var w = Math.max(m, cur.toString(2).length);
            var winBits = cur.toString(2).padStart(w, "0");
            var resBits = resVal.toString(2).padStart(w, "0");
            var nextBits = last ? null
              : nextCur.toString(2).padStart(Math.max(m, nextCur.toString(2).length), "0");
            steps.push({
              i: j, window: winBits,
              divisorDisplay: divisor.padStart(w, "0"),
              q: qq, action: act, result: resBits,
              isLast: last, nextBit: nb === null ? null : String(nb),
              nextWindow: nextBits,
              rowBits: !last ? nextBits : (act || j === 0 ? resBits : null),
              rowOffset: !last ? (j + m + 1 - nextBits.length) : (j + m - w),
              dashOffset: j + m - w, dashLen: w,
              remainder: last ? resVal.toString(2) : null
            });
            cur = nextCur;
          }
        }
        return { steps: steps, quotient: quotient, remainder: steps[steps.length - 1].remainder };
      }

      function divStepExplain(step, divisor, mode) {
        var m = divisor.length;
        var dd = step.divisorDisplay || divisor;
        var tail = step.isLast
          ? (mode === "crc"
              ? "，剩下最后 " + (m - 1) + " 位就是余数 → " + step.remainder
              : "，余数 " + step.remainder + " 比除数小，停")
          : "，落下 " + step.nextBit + " → " + step.nextWindow;
        if (mode === "crc") {
          if (step.action) {
            var smaller = parseInt(step.window, 2) < parseInt(divisor, 2);
            return {
              title: "最高位是 1 → 商 1，异或",
              eq: step.window + " ⊕ " + divisor + " = " + step.result + tail,
              text: "逐位异或：<b>相同得 0，不同得 1</b>。不借位，也不比大小" +
                (smaller
                  ? "——哪怕 " + step.window + " 看着比 " + divisor + " 小，最高位是 1 就照样异或，这就是它和普通除法最不一样的地方。"
                  : "。")
            };
          }
          return {
            title: step.isLast ? "最高位是 0 → 商 0，收尾" : "最高位是 0 → 商 0，不异或",
            eq: (step.isLast ? step.window + " 不再异或" : step.window + " 不异或") + tail,
            text: step.isLast
              ? "位数不够再除一轮了，<b>最后 " + (m - 1) + " 位就是余数</b>，把它拼回信息码后面就是要发送的码。"
              : "没有 1 打头就不用异或，商 0，直接落下下一位，凑成新的 " + m + " 位再看最高位。"
          };
        }
        // normal
        if (step.action) {
          return {
            title: "够减 → 商 1，借位减",
            eq: step.window + " − " + dd + " = " + step.result +
              "（十进制 " + parseInt(step.window, 2) + " − " + parseInt(divisor, 2) + " = " + parseInt(step.result, 2) + "）" + tail,
            text: "普通二进制减法：哪一位不够减，<b>向高位借 1 当 2</b>。这一步和 CRC 的异或完全是两回事。"
          };
        }
        return {
          title: step.isLast ? "不够减 → 商 0，收尾" : "不够减 → 商 0，落下一位",
          eq: step.window + " < " + divisor + "（十进制 " + parseInt(step.window, 2) +
            " < " + parseInt(divisor, 2) + "），商 0" + tail,
          text: step.isLast
            ? "余数已经比除数小，除完了。普通除法的余数就是这么来的，和 CRC 的余数不是一个数。"
            : "普通除法<b>先比大小</b>：不够减不能硬减，商 0，再落下下一位凑大一点。"
        };
      }

      /* ================= BCD 模拟 ================= */
      var PLACES = ["个", "十", "百", "千", "万", "十万", "百万", "千万", "亿"];
      function bcd4(d) {
        var s = d.toString(2);
        while (s.length < 4) s = "0" + s;
        return s;
      }
      function simulateBCD(aStr, bStr) {
        var L = Math.max(aStr.length, bStr.length);
        var a = aStr.padStart(L, "0"), b = bStr.padStart(L, "0");
        var cols = [], carry = 0, fixes = 0;
        for (var idx = L - 1; idx >= 0; idx--) {
          var da = +a[idx], db = +b[idx];
          var sum = da + db + carry;
          var needFix = sum > 9;
          if (needFix) fixes++;
          var digit = needFix ? sum - 10 : sum;
          var carryOut = needFix ? 1 : 0;
          cols[idx] = {
            idx: idx, place: PLACES[L - 1 - idx] || "",
            da: da, db: db, carryIn: carry, sum: sum,
            raw: sum.toString(2).padStart(4, "0"),
            needFix: needFix, digit: digit, carryOut: carryOut,
            order: L - 1 - idx
          };
          carry = carryOut;
        }
        var resultDigits = cols.map(function (c) { return c.digit; }).join("");
        if (carry) resultDigits = "1" + resultDigits;
        resultDigits = resultDigits.replace(/^0+(?=\d)/, "");
        return {
          a: aStr, b: bStr, L: L, cols: cols, extraCarry: carry,
          result: resultDigits, fixes: fixes
        };
      }
      function bcdStepExplain(col) {
        var carryPart = col.carryIn ? " + 进位1" : "";
        var head = col.place + "位：" + col.da + " + " + col.db + carryPart + " = " + col.sum;
        var addEq = bcd4(col.da) + " + " + bcd4(col.db) + (col.carryIn ? " + 1" : "") + " = " + col.raw;
        if (col.needFix) {
          var corrected = (col.sum + 6).toString(2).padStart(5, "0");
          return {
            title: head + "，超过 9，要校正",
            eq: addEq + " → " + col.raw + " + 0110 = " + corrected.slice(0, -4) + " " + corrected.slice(-4),
            text: col.raw + " 是 " + col.sum + "，但 BCD 一位只能是 0~9（0000~1001），1010~1111 这 6 个是无效码。" +
              "<b>加 0110（也就是加 6）跳过它们</b>：本位变成 " + bcd4(col.digit) + "（" + col.digit + "），前面多出的 1 是进位，带到高一位。"
          };
        }
        return {
          title: head + "，不超过 9，不用校正",
          eq: addEq + " = " + col.digit,
          text: col.raw + " 就是 " + col.digit + "，在 0~9 里面，是合法的 BCD 码，<b>不用加 0110</b>，本位 " + col.digit + "，不进位。"
        };
      }

      /* ================= 状态 ================= */
      var state = {
        mode: "home",
        step: { crc: 0, normal: 0, bcd: 0 },
        div: null,   // {info, genBits, degree, dividend, crc, normal}
        bcd: null
      };

      function computeDiv() {
        var info = $("infoInput").value.trim().replace(/\s+/g, "");
        var err = $("divError");
        function fail(msg) { err.textContent = msg; err.classList.add("show"); return false; }
        if (!/^[01]+$/.test(info)) return fail("信息码只能写 0 和 1，比如 1100。");
        if (info.length > 24) return fail("信息码太长了，控制在 24 位以内看得清。");
        var g = parseGen($("genInput").value);
        if (g.error) return fail(g.error);
        err.classList.remove("show");
        var degree = g.bits.length - 1;
        var dividend = info + "0".repeat(degree);
        state.div = {
          info: info, genBits: g.bits, degree: degree, dividend: dividend,
          crc: simulate(dividend, g.bits, "crc"),
          normal: simulate(dividend, g.bits, "normal")
        };
        state.step.crc = 0;
        state.step.normal = 0;
        return true;
      }

      function computeBCD() {
        var a = $("bcdA").value.trim(), b = $("bcdB").value.trim();
        var err = $("bcdError");
        function fail(msg) { err.textContent = msg; err.classList.add("show"); return false; }
        if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return fail("两个数都写十进制数字，比如 4678 和 2556。");
        if (a.length > 9 || b.length > 9) return fail("位数太多了，控制在 9 位以内看得清。");
        err.classList.remove("show");
        state.bcd = simulateBCD(a.replace(/^0+(?=\d)/, ""), b.replace(/^0+(?=\d)/, ""));
        state.step.bcd = 0;
        return true;
      }

      /* ================= 渲染：除法竖式 ================= */
      function renderDivBoard() {
        var d = state.div, mode = state.mode;
        var sim = mode === "crc" ? d.crc : d.normal;
        var stepIdx = state.step[mode];
        var divisor = d.genBits, dividend = d.dividend;
        var m = divisor.length, n = dividend.length;
        var P = m + 3; // 除数 + " ) " 的宽度
        var lines = []; // 每行是 html
        var maxUnits = 0;
        function units(s) {
          var u = 0;
          for (var i = 0; i < s.length; i++) u += s.charCodeAt(i) > 255 ? 2 : 1;
          return u;
        }
        function push(html, plain) {
          lines.push(html);
          maxUnits = Math.max(maxUnits, units(plain));
        }
        function spaces(k) { return " ".repeat(k); }

        // 商行
        var qHtml = spaces(P), qPlain = spaces(P);
        for (var qi = 0; qi < sim.quotient.length; qi++) {
          var qc = sim.quotient[qi];
          if (qi < stepIdx) { qHtml += '<span class="dim">' + qc + "</span>"; qPlain += qc; }
          else if (qi === stepIdx) { qHtml += '<span class="hl">' + qc + "</span>"; qPlain += qc; }
          else { qHtml += '<span class="dim">·</span>'; qPlain += "·"; }
        }
        qHtml += '  <span class="note">← 商</span>'; qPlain += "  ← 商";
        push(qHtml, qPlain);
        push(spaces(P) + '<span class="dim">' + "-".repeat(n) + "</span>", spaces(P + n));

        // 被除数行
        var cur = sim.steps[stepIdx];
        var dHtml = '<span class="cyan">' + divisor + "</span>" + '<span class="dim"> ) </span>';
        var dPlain = divisor + " ) ";
        for (var di = 0; di < n; di++) {
          var cls = di >= d.info.length ? "amber" : "";
          if (stepIdx === 0 && di < m) cls = "hl-soft";
          dHtml += cls ? '<span class="' + cls + '">' + dividend[di] + "</span>" : dividend[di];
          dPlain += dividend[di];
        }
        if (d.degree > 0) {
          dHtml += '  <span class="note">← 后面 ' + d.degree + " 个 0 是补的</span>";
          dPlain += "  ← 后面 " + d.degree + " 个 0 是补的";
        }
        push(dHtml, dPlain);

        // 余数高亮位置（最后一步时，落在最后一行结果上）
        var atEnd = stepIdx === sim.steps.length - 1;
        var remLen = mode === "crc" ? m - 1 : sim.remainder.length;
        var lastRowStep = -1;
        for (var s0 = 0; s0 <= stepIdx; s0++) if (sim.steps[s0].rowBits) lastRowStep = s0;

        for (var s = 0; s <= stepIdx; s++) {
          var st = sim.steps[s];
          var isCur = s === stepIdx;
          if (st.action) {
            var note = isCur
              ? (mode === "crc" ? "  ← 与 G 异或" : "  ← 借位减")
              : "";
            push(
              spaces(P + st.i) + '<span class="' + (isCur ? "cyan" : "dim") + '">' + divisor + "</span>" +
                (note ? '<span class="note">' + note + "</span>" : ""),
              spaces(P + st.i) + divisor + note
            );
            push(
              spaces(P + st.dashOffset) + '<span class="dim">' + "-".repeat(st.dashLen) + "</span>",
              spaces(P + st.dashOffset + st.dashLen)
            );
          }
          if (st.rowBits) {
            var bits = st.rowBits, html = spaces(P + st.rowOffset), plain = spaces(P + st.rowOffset);
            for (var bi = 0; bi < bits.length; bi++) {
              var bcls = "";
              if (atEnd && s === lastRowStep && bi >= bits.length - remLen) bcls = "rem";
              else if (isCur) bcls = "hl";
              else if (atEnd && s === lastRowStep) bcls = "dim";
              html += bcls ? '<span class="' + bcls + '">' + bits[bi] + "</span>" : bits[bi];
              plain += bits[bi];
            }
            var rnote = "";
            if (atEnd && s === lastRowStep) rnote = "  ← 余数 " + sim.remainder;
            else if (isCur && !st.isLast) rnote = "  ← 落下 " + st.nextBit;
            if (rnote) { html += '<span class="note">' + rnote + "</span>"; plain += rnote; }
            push(html, plain);
          }
        }
        // 单步且不动作时余数就在被除数里（极少见），结果条会说明
        $("board").innerHTML = '<div class="lines" id="boardLines">' + lines.join("\n") + "</div>";
        fitBoard(maxUnits);
      }

      function fitBoard(maxUnits) {
        var el = $("boardLines");
        if (!el) return;
        var avail = $("board").clientWidth - 36;
        var size = Math.min(30, avail / (maxUnits * 0.62));
        el.style.fontSize = Math.max(13, size) + "px";
        el.dataset.units = maxUnits;
      }

      /* ================= 渲染：BCD ================= */
      function renderBCDBoard() {
        var d = state.bcd, stepIdx = state.step.bcd;
        var cols = d.cols.slice();
        var hasExtra = d.extraCarry === 1;
        var totalCols = d.L + (hasExtra ? 1 : 0);
        var html = "";
        html += '<div class="bcd-decimal">' + esc(d.a) + " + " + esc(d.b) +
          ' = <span class="amber">' + esc(d.result) + "</span></div>";
        html += '<div class="bcd-grid" style="grid-template-columns: 86px repeat(' + totalCols + ', minmax(0,1fr))">';

        function cell(content, cls) {
          return '<div class="cell ' + (cls || "") + '">' + content + "</div>";
        }
        function colState(col) {
          if (!col) return "future";
          if (col.order < stepIdx) return "done";
          if (col.order === stepIdx) return "current";
          return "future";
        }
        // 位名行
        html += '<div class="rowlabel"></div>';
        if (hasExtra) html += cell(PLACES[d.L] || "", "place");
        cols.forEach(function (col) {
          var carryBadge = col.carryIn && col.order <= stepIdx ? '<span class="carry">进1</span>' : "";
          html += cell(col.place + "位" + carryBadge, "place");
        });
        // A / B 行
        [["第一个数", "da"], ["第二个数", "db"]].forEach(function (row) {
          html += '<div class="rowlabel">' + row[0] + "</div>";
          if (hasExtra) html += cell("····", "future");
          cols.forEach(function (col) {
            var st = colState(col);
            html += cell(bcd4(col[row[1]]), st === "current" ? "current" : st === "future" ? "future" : "");
          });
        });
        html += '<div class="rowlabel"></div><div class="sep" style="grid-column: 2 / -1"></div>';
        // 第一次相加
        html += '<div class="rowlabel">第一次相加</div>';
        if (hasExtra) html += cell("····", "future");
        cols.forEach(function (col) {
          var st = colState(col);
          if (st === "future") html += cell("····", "future");
          else html += cell(col.raw, st === "current" ? "current" : "");
        });
        // 校正行
        html += '<div class="rowlabel">校正</div>';
        if (hasExtra) html += cell("····", "future");
        cols.forEach(function (col) {
          var st = colState(col);
          if (st === "future") html += cell("····", "future");
          else if (col.needFix) html += cell("+0110", "fix" + (st === "current" ? " current" : ""));
          else html += cell("不校正", "nofix" + (st === "current" ? " current" : ""));
        });
        html += '<div class="rowlabel"></div><div class="sep" style="grid-column: 2 / -1"></div>';
        // 结果行
        html += '<div class="rowlabel">结果<br>进位 本位</div>';
        if (hasExtra) {
          var extraShown = stepIdx >= d.L - 1;
          html += cell(extraShown ? "0 0001" : "····", extraShown ? "res" : "future");
        }
        cols.forEach(function (col) {
          var st = colState(col);
          if (st === "future") html += cell("····", "future");
          else html += cell(col.carryOut + " " + bcd4(col.digit),
            "res" + (st === "current" ? " current" : ""));
        });
        html += "</div>";
        $("board").innerHTML = html;
      }

      /* ================= 渲染：其余部分 ================= */
      var RULES = {
        crc: "<b>CRC 模2除法：</b>只看最高位——是 1 就商 1 并异或，是 0 就商 0 落下一位。异或相同得 0、不同得 1，<b>不借位、不比大小</b>。",
        normal: "<b>正常二进制除法：</b>先比大小——够减商 1 并借位减，不够减商 0 落下一位。同一个算式，余数和 CRC 完全不同。",
        bcd: "<b>BCD 加法：</b>每 4 位二进制表示一位十进制数。哪一位加出来<b>超过 9（或有进位），就给那 4 位加 0110</b> 校正。"
      };

      function renderPrep() {
        var d = state.div;
        if (!d) return;
        var powers = [];
        for (var e = d.degree; e >= 0; e--) powers.push(e === 0 ? "常数" : e === 1 ? "x" : "x" + sup(e));
        var poly = bitsToPoly(d.genBits);
        var html = "G = <span class=\"mono\">" + esc(poly) + "</span> → 按 " + powers.join("、") +
          " 逐位看：<b>有这一项写 1，没这一项写 0</b> → <span class=\"bits\">" + d.genBits + "</span>。" +
          "信息码后面补 " + d.degree + " 个 0：<span class=\"bits\">" + d.info +
          "<span class=\"zeros\">" + "0".repeat(d.degree) + "</span></span>，拿它去除以 " + d.genBits + "。";
        if (state.mode === "normal") {
          html += "（十进制就是 " + BigInt("0b" + d.dividend).toString() + " ÷ " +
            BigInt("0b" + d.genBits).toString() + "）";
        }
        $("prep").innerHTML = html;
      }

      function renderResult() {
        var el = $("resultStrip");
        if (state.mode === "bcd") {
          var d = state.bcd;
          el.innerHTML = '<span class="big">' + esc(d.a) + " + " + esc(d.b) + " = " + esc(d.result) + "</span>" +
            '<div class="sub">一共校正了 ' + d.fixes + " 位。记住判据：哪 4 位超过 9（1001），哪 4 位就加 0110。</div>";
          return;
        }
        var dv = state.div;
        if (state.mode === "crc") {
          var code = dv.info + dv.crc.remainder;
          var check = simulate(code, dv.genBits, "crc").remainder;
          el.innerHTML = "余数 <span class=\"big\">" + dv.crc.remainder + "</span>　拼回信息码：" +
            '<span class="big">' + dv.info + " + " + dv.crc.remainder + " = " + code + "</span>" +
            '<div class="sub">验算：把 ' + code + " 再除以 " + dv.genBits + "，余数 " + check +
            ' <span class="ok">✓ 没出错</span>。商是 ' + dv.crc.quotient + "，商不用管，要的只是余数。</div>";
        } else {
          var dec = function (bits) { return BigInt("0b" + bits).toString(); };
          el.innerHTML = "商 <span class=\"big\">" + dv.normal.quotient + "</span>　余数 <span class=\"big\">" +
            dv.normal.remainder + "</span>" +
            '<div class="sub">十进制对照：' + dec(dv.dividend) + " ÷ " + dec(dv.genBits) + " = " +
            dec(dv.normal.quotient) + " 余 " + dec(dv.normal.remainder) +
            "。和 CRC 的余数 " + dv.crc.remainder + " 不是一回事。</div>";
        }
      }

      function renderCompare() {
        var el = $("compare");
        if (state.mode === "bcd") {
          el.innerHTML = "<h2>为什么偏偏加 0110？</h2>" +
            "<p>4 位二进制能表示 16 个数（0000~1111），但一位十进制只用 10 个（0~9），多出 6 个无效码 1010~1111。" +
            "加 <b>0110 就是加 6</b>，正好把这 6 个无效码跳过去，还顺带产生该有的进位。</p>";
          return;
        }
        var d = state.div;
        el.innerHTML = "<h2>同一个算式，两种除法对照</h2>" +
          '<div class="row' + (state.mode === "crc" ? " on" : "") + '"><span>CRC 模2除法（异或）</span>' +
          '<span class="mono">商 ' + d.crc.quotient + " · 余 " + d.crc.remainder + "</span></div>" +
          '<div class="row' + (state.mode === "normal" ? " on" : "") + '"><span>正常除法（借位）</span>' +
          '<span class="mono">商 ' + d.normal.quotient + " · 余 " + d.normal.remainder + "</span></div>" +
          "<p style=\"margin-top:10px\">差别就两条：CRC <b>只看最高位</b>、异或不借位；正常除法<b>先比大小</b>、不够商 0、减法要借位。</p>";
      }

      function currentSteps() {
        if (state.mode === "bcd") {
          return state.bcd.cols.slice().sort(function (x, y) { return x.order - y.order; })
            .map(function (col) { return bcdStepExplain(col); });
        }
        var sim = state.mode === "crc" ? state.div.crc : state.div.normal;
        return sim.steps.map(function (st) { return divStepExplain(st, state.div.genBits, state.mode); });
      }

      var MODE_NAMES = { drill: "刷题", halfJizu: "计组-考前半天", halfOs: "OS-考前半天", jizu: "计组", os: "操作系统", algo: "算法", ch1: "计组第1章", ch2: "计组第2章", ch3: "计组第3章", ch4: "计组第4章", ch6: "计组第6章", ch7: "计组第7章", os1: "OS第1章", os3: "OS第3章", os4: "OS第4章", os5: "OS第5章", os6: "OS第6章", os7: "OS第7章", os8: "OS第8章", os9: "OS第9章", os10: "OS第10章", os11: "OS论述题", al1: "算法第1章", al2: "算法第2章", al3: "算法第3章", al4: "算法第4章", al5: "算法第5章", al6: "算法第6章", tools: "算式工具", osTool: "OS 工具", algoTool: "算法工具", crc: "CRC 模2除法", normal: "正常二进制除法", bcd: "BCD 加法校正", shift: "移位" };
      function render() {
        var mode = state.mode;
        /* v118: 按 DOM 里所有 *Wrap 通用切换，新加子界面不用再改名单，
           避免名单漏写时点了进空白页（考前半天进不去就是这么来的） */
        document.querySelectorAll('[id$="Wrap"]').forEach(function (el) {
          if (el.id === "shiftWrap" || el.id === "calcWrap" || el.id === "mascotWrap") return;
          el.hidden = el.id !== mode + "Wrap";
        });
        var inTool = mode === "crc" || mode === "normal" || mode === "bcd" || mode === "shift";
        $("crumb").hidden = mode === "home";
        var parent = inTool ? ["tools", "算式工具"]
          : mode === "tools" ? ["jizu", "计组"]
          : /^ch\d$/.test(mode) ? ["jizu", "计组"]
          : /^os\d+$/.test(mode) || mode === "osTool" ? ["os", "操作系统"]
          : /^al\d$/.test(mode) || mode === "algoTool" ? ["algo", "算法"] : null;
        $("crumbMid").hidden = !parent;
        $("crumbSep1").hidden = !parent;
        if (parent) { $("crumbMid").textContent = parent[1]; $("crumbMid").dataset.go = parent[0]; }
        $("crumbNow").textContent = MODE_NAMES[mode] || "";
        $("ch3Wrap").hidden = mode !== "ch3";
        ["ch1","ch2","ch4","ch6","ch7"].forEach(function (c) { $(c + "Wrap").hidden = mode !== c; });
        $("shiftWrap").hidden = mode !== "shift";
        $("calcWrap").hidden = !(mode === "crc" || mode === "normal" || mode === "bcd");
        if (!(mode === "crc" || mode === "normal" || mode === "bcd")) return;
        $("divPanel").hidden = mode === "bcd";
        $("bcdPanel").hidden = mode !== "bcd";
        $("rule").innerHTML = RULES[mode];

        var steps = currentSteps();
        var idx = Math.min(state.step[mode], steps.length - 1);
        state.step[mode] = idx;

        if (mode === "bcd") renderBCDBoard();
        else { renderPrep(); renderDivBoard(); }
        renderResult();
        renderCompare();

        $("stepTitle").textContent = steps[idx].title;
        $("stepCount").textContent = "第 " + (idx + 1) + " / " + steps.length + " 步";
        $("stepEq").textContent = steps[idx].eq;
        $("stepText").innerHTML = steps[idx].text;
        $("prevBtn").disabled = idx === 0;
        $("nextBtn").disabled = idx === steps.length - 1;
        $("nextBtn").textContent = idx === steps.length - 1 ? "算完了 ✓" : "下一步 →";
        $("allBtn").disabled = idx === steps.length - 1;

        var dots = $("dots");
        dots.innerHTML = "";
        steps.forEach(function (_, i) {
          var b = document.createElement("button");
          b.textContent = i + 1;
          b.setAttribute("aria-label", "跳到第 " + (i + 1) + " 步");
          b.className = i === idx ? "now" : i < idx ? "done" : "";
          b.addEventListener("click", function () { state.step[mode] = i; render(); });
          dots.appendChild(b);
        });
      }

      /* ================= 事件 ================= */
      $("divGo").addEventListener("click", function () { if (computeDiv()) render(); });
      $("bcdGo").addEventListener("click", function () { if (computeBCD()) render(); });
      ["infoInput", "genInput"].forEach(function (id) {
        $(id).addEventListener("keydown", function (e) {
          if (e.key === "Enter" && computeDiv()) render();
        });
      });
      ["bcdA", "bcdB"].forEach(function (id) {
        $(id).addEventListener("keydown", function (e) {
          if (e.key === "Enter" && computeBCD()) render();
        });
      });
      document.querySelectorAll("[data-preset-div]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var parts = btn.dataset.presetDiv.split("|");
          $("infoInput").value = parts[0];
          $("genInput").value = parts[1];
          if (computeDiv()) render();
        });
      });
      document.querySelectorAll("[data-preset-bcd]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var parts = btn.dataset.presetBcd.split("|");
          $("bcdA").value = parts[0];
          $("bcdB").value = parts[1];
          if (computeBCD()) render();
        });
      });
      $("prevBtn").addEventListener("click", function () {
        state.step[state.mode] = Math.max(0, state.step[state.mode] - 1); render();
      });
      $("nextBtn").addEventListener("click", function () {
        state.step[state.mode] += 1; render();
      });
      $("allBtn").addEventListener("click", function () {
        state.step[state.mode] = currentSteps().length - 1; render();
      });
      document.addEventListener("keydown", function (e) {
        if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
        if (!(state.mode === "crc" || state.mode === "normal" || state.mode === "bcd")) return;
        if (e.key === "ArrowRight") { state.step[state.mode] += 1; render(); }
        if (e.key === "ArrowLeft") {
          state.step[state.mode] = Math.max(0, state.step[state.mode] - 1); render();
        }
      });
      window.addEventListener("resize", function () {
        var el = $("boardLines");
        if (el && el.dataset.units) fitBoard(+el.dataset.units);
      });

      /* ================= 第3章：CPU部件点选 ================= */
      var PARTS = [
        { id: "regs", name: "寄存器组", verb: "暂存 · 货架格子", badges: [["b-orig","可能考 · 原题"],["b-write","要写"]],
          text: "暂存指令、指令地址、操作数及运算结果，是 CPU 内部特别快速的存储单元。PC、IR、MAR、MDR、ACC 和通用寄存器 R0、R1…都是寄存器、归在寄存器组名下（PC/IR 是控制类、MAR/MDR 是访存接口），需要送上总线的输出端接三态门。寄存器只暂存、不运算；运算是 ALU 的活。",
          analogy: "小店的货架格子：手边随放随取，比去楼外仓库（主存）快得多。",
          exam: [["题型", "问答 + 选择。问答是四部分的第一部分；选择认动词。"], ["原题出处", "作业第3章第1题问答；可能考题。"], ["认词 · 套路", "看到<mark class=\"kw\">暂存</mark>指令 / 地址 / 操作数 / 结果 → 寄存器组；「特别快速的存储单元」也是它。"], ["怎么答拿分", "四部分答题第一行写：「寄存器组——<b>暂存</b>指令、指令地址、操作数及运算结果」，再补输出端接三态门。"], ["易错点", "别把寄存器组写成主存：它在 CPU 内部、暂存手边数据；主存在 CPU 外。"]] },
        { id: "alu", name: "ALU", verb: "算 · 加工台", badges: [["b-orig","可能考 · 原题"],["b-write","要写"]],
          text: "算术逻辑单元，执行算术、逻辑和移位操作。它是组合电路、只算不存：操作数和结果都要靠寄存器暂存，所以运算器＝ALU＋服务运算的寄存器，不是只有 ALU。单总线里 A 暂存器直连 ALU 的 A 输入端，运算结果先落暂存器 C。",
          analogy: "加工台：只负责切配加工，不存货、不发号令。",
          exam: [["题型", "问答 + 选择。问答是四部分的第二部分；微操作序列里认它干活的那一步。"], ["原题出处", "作业第3章第1题问答、第5题 SUB 序列；可能考题。"], ["认词 · 套路", "看到<mark class=\"kw\">算</mark> / 算术、逻辑、移位操作 → ALU；序列里 (A)−(R3)→C 这一步就是它在算。"], ["怎么答拿分", "四部分第二行写：「ALU——执行<b>算术、逻辑和移位</b>操作」，三个词写全。"], ["易错点", "ALU 只算不存、不指挥；结果先落暂存器 C，不是 ALU 自己存结果。"]] },
        { id: "cu", name: "控制器 CU", verb: "指挥 · 店长", badges: [["b-orig","可能考 · 原题"],["b-write","要写"]],
          text: "产生微命令序列，控制各部件取指、译码、执行。指令译码器就在控制器里面，认 IR 中的操作码——它不是寄存器组的一部分，也不暂存。实现方式两种：组合逻辑（硬连线）或微程序，见第⑤节对比。",
          analogy: "店长：自己不加工、不搬货，只照外卖单喊口令——口令就是微命令。",
          exam: [["题型", "问答 + 选择。问答是四部分的第三部分；选择考两种控制器的别名与优缺点（⑤）。"], ["原题出处", "作业第3章第1题问答；小测别名题（④可能考），对比在变式组。"], ["认词 · 套路", "看到<mark class=\"kw\">指挥 / 产生微命令序列</mark> → 控制器；<mark class=\"kw\">硬连线 = 组合逻辑</mark>、<mark class=\"kw\">存储逻辑型 = 微程序</mark>。"], ["怎么答拿分", "四部分第三行写：「控制器 CU——产生<b>微命令序列</b>，控制取指、译码、执行」。"], ["易错点", "控制器自己不算、不存数据；指令译码器在控制器里面，不是第五部分、更不属于寄存器组；优缺点别安反：组合逻辑快但不灵活，微程序规整易改但较慢。"]] },
        { id: "bus", name: "内部总线", verb: "传送 · 传送带", badges: [["b-orig","可能考 · 原题"]],
          text: "在 CPU 内部连接寄存器组、ALU 和 CU，它只是传送通路、不是运算器或控制器的一部分。单总线同一时刻只允许一个发送者上总线，靠三态门防冲突。别和系统总线（地址/数据/控制三组）混：那是 CPU 与主存、I/O 之间的。",
          analogy: "店里的传送带走廊：一次只能放一件货，所以两个操作数必须分两拍上带。",
          exam: [["题型", "问答 + 选择。问答是四部分的第四部分；选择考三态门和系统总线三组。"], ["原题出处", "作业第3章第1题问答；小测原题三态门、系统总线，可能考题。"], ["认词 · 套路", "看到<mark class=\"kw\">传送</mark>、CPU 内部连接 → 内部总线；<mark class=\"kw\">高阻态 / 避免冲突</mark> → 三态门；<mark class=\"kw\">地址 / 数据 / 控制</mark>三组 → 系统总线。"], ["怎么答拿分", "四部分第四行写：「内部总线——<b>传送</b>，连接寄存器组、ALU 和 CU」，补「寄存器输出端接三态门、每拍只开一个」。"], ["易错点", "<mark class=\"kw\">内部总线 ≠ 系统总线</mark>：前者在 CPU 内，后者连主存 / I/O；三态门是输出端开关、由控制器控制信号开哪个；指令译码器在控制器内认操作码，选寄存器/芯片的是选择译码器。"]] },
        { id: "pc", name: "PC", verb: "下一条 · 书签", badges: [["b-orig","可能考 · 原题"],["b-write","要写"]],
          text: "程序计数器，存放下一条指令的地址，每取完一条指令自动递增（模型机 +1），保证程序顺序执行。取指第一步 (PC)→MAR。",
          analogy: "书签：永远夹在「下一页」，不是正在读的这一页。",
          exam: [["题型", "问答为主，与 IR 成对考；取指序列里是第一步的出发点。"], ["原题出处", "作业第3章第3题问答、第5题序列；可能考题。"], ["认词 · 套路", "看到<mark class=\"kw\">下一条</mark>指令地址、自动递增 → PC；取指第一步 (PC)→MAR。"], ["怎么答拿分", "写全两句：「PC 存放<b>下一条</b>指令的地址，每取完一条自动递增，保证顺序执行」。"], ["易错点", "PC 管下一条、IR 管当前条，写反即错；PC+1 先落 C、下一拍才回 PC。"]] },
        { id: "ir", name: "IR", verb: "当前条 · 外卖单", badges: [["b-orig","可能考 · 原题"],["b-write","要写"]],
          text: "指令寄存器，存放当前正在执行的指令，供控制器内的指令译码器译码、发出控制信号。取指第三步 (MDR)→IR 后开始译码。",
          analogy: "店长手里正看着的这张外卖单：看清点了什么菜，才知道喊哪些口令。",
          exam: [["题型", "问答为主，与 PC 成对考；取指序列里是最后一步的落点。"], ["原题出处", "作业第3章第3题问答、第5题序列；可能考题。"], ["认词 · 套路", "看到<mark class=\"kw\">当前</mark>正在执行的指令、供译码 → IR；取指第三步 (MDR)→IR 后开始译码。"], ["怎么答拿分", "写全两句：「IR 存放<b>当前</b>正在执行的指令，供控制器译码、发出控制信号」。"], ["易错点", "IR 存的是指令本身不是地址；别和 PC 对调。"]] },
        { id: "mar", name: "MAR", verb: "存地址 · 地址单", badges: [["b-var","变式"]],
          text: "地址寄存器，存放访存地址。取指时装指令地址，取操作数时装操作数地址。MAR 存地址、MDR 存数据，别写反。",
          analogy: "快递地址单：写的是去哪取，不是包裹本身。",
          exam: [["题型", "选择为主，与 MDR 成对出现；取指序列第一步的落点。"], ["原题出处", "变式折叠 MAR / MDR 选择；作业第5题序列（②可能考）。"], ["认词 · 套路", "看到存<mark class=\"kw\">地址</mark>、访存地址 → MAR；取指 (PC)→MAR，取操作数时装操作数地址。"], ["怎么答拿分", "选择题先对位：MAR = 地址、MDR = 数据，成对选项里先排除写反的那组。"], ["易错点", "MAR 存地址不存数据；地址单不是包裹本身。"]] },
        { id: "mdr", name: "MDR", verb: "存数据 · 包裹台", badges: [["b-var","变式"]],
          text: "数据寄存器，存放读写数据：从主存读出的指令/操作数先到 MDR，要写入主存的数据也经 MDR。",
          analogy: "包裹暂存台：仓库送来的货先放这，再分发到店里各处。",
          exam: [["题型", "选择为主，与 MAR 成对出现；取指第二、三步经过它。"], ["原题出处", "变式折叠 MAR / MDR 选择；作业第5题序列（②可能考）。"], ["认词 · 套路", "看到存<mark class=\"kw\">数据</mark>、读写数据 → MDR；序列 M[MAR]→MDR→IR，主存读出的先到 MDR。"], ["怎么答拿分", "选择题先对位：MDR = 数据、MAR = 地址；写序列时指令 / 数据进 CPU 先落 MDR 再分发。"], ["易错点", "MDR 存数据不存地址；别跳过 MDR 直接写 M[MAR]→IR。"]] },
        { id: "mem", name: "主存", verb: "楼外仓库", badges: [["b-var","认读"]],
          text: "主存储器在 CPU 外面。主机＝CPU＋主存。机器指令和数据都存主存：取指周期按 PC 取指令，取操作数周期按有效地址取数据。",
          analogy: "楼外大仓库：什么都存，但跑一趟慢，所以店里才要货架格子（寄存器）。",
          exam: [["题型", "认读选择：指令与数据怎么区分、主机由什么组成。"], ["原题出处", "第1章主机组成题；变式折叠数据通路题的干扰项也拿它混。"], ["认词 · 套路", "看到<mark class=\"kw\">同存主存、时间上分周期取</mark>：取指按 PC 取指令，取操作数按有效地址取数据；<mark class=\"kw\">主机 = CPU + 主存</mark>。"], ["怎么答拿分", "认读题答两句：空间上同存主存分开存放，时间上取指 / 取数分周期。"], ["易错点", "主存在 CPU 外面，别写进 CPU 四部分；机器指令存主存、微指令存控存，别混。"]] },
        { id: "cs", name: "控制存储器", verb: "菜谱柜 · 存微程序", badges: [["b-write","要写"],["b-orig","可能考 · 原题"]],
          text: "控制存储器在微程序控制器里面（在 CPU 内、不是主存），存放微程序，运行中只读，μPC 指向当前微指令。微指令从控存取、机器指令从主存取，两个存储器不要混。",
          analogy: "店长专用的菜谱柜：客人点的菜（机器指令）在仓库，做法（微程序）锁在这个柜子里。",
          exam: [["题型", "名词解释 + 选择：微指令 / 微程序范文里都要写它；选择直接问微程序存哪。"], ["原题出处", "微指令、微程序两个名词要会写；小测也考微程序存哪。"], ["认词 · 套路", "看到<mark class=\"kw\">存放微程序</mark>、只读、μPC 指向当前微指令 → 控制存储器（控存）。"], ["怎么答拿分", "名词范文里写全：「以二进制编码形式<b>存放在控制存储器</b>一个单元中」/「微程序<b>存放在控制存储器</b>中」，这句是评分点。"], ["易错点", "微指令从控存取、机器指令从主存取，两个存储器写混就丢分；「只读」指运行中只读不写。"]] }
      ];
      if (window.QBank) QBank.addParts(PARTS);
      function badgeHTML(list) {
        return list.map(function (b) { return '<span class="badge ' + b[0] + '">' + b[1] + "</span>"; }).join("");
      }
      /* v29 概念弹层：先把弹层搬到 body 末尾——原来它嵌在章节卡片里，
         fixed 定位会被祖先的层叠/滚动困住，手机上看起来就像没弹出来；
         触发也不再只认图块 click：图块、名词卡、文中概念词、动画站点
         统一走委托，touchend 兜底（防 iOS 对 SVG 的 click 吞掉），去重防双开。 */
      document.body.appendChild($("partSheetBackdrop"));
      document.body.appendChild($("partSheet"));
      var sheetOpen = false, lastTrigger = null, lastOpenAt = 0, lastOpenKey = "";
      function esc(t){return String(t).replace(/[&<>"']/g,function(c){
        return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
      function focusNoScroll(el){
        if(!el||!el.focus)return;
        try{el.focus({preventScroll:true});}catch(e){el.focus();}
      }
      /* v41 稳定展开：点答案/低优先级等二级按钮前，先把弹层顶边钉在
         当前位置，只向下长高占满下方——概念和按钮不被重新居中顶上去。
         收起不缩回（免得来回弹），关掉或重开时 unpin 恢复居中。 */
      function pinSheet(sheet){
        if(!sheet) return;
        if(window.__sheetExpandDown && window.__sheetExpandDown(sheet)) return;
        if(sheet.classList.contains("sheet-pinned")) return;
        var r = sheet.getBoundingClientRect();
        sheet.style.top = r.top + "px";
        sheet.style.height = r.height + "px";
        sheet.classList.add("sheet-pinned");
        void sheet.offsetHeight; /* 先落定当前高度，向下长高才有过渡 */
        sheet.style.height = "calc(100dvh - " + Math.round(r.top) +
          "px - max(12px, var(--bottom-padding, 0px)))";
      }
      function unpinSheet(sheet){
        if(!sheet) return;
        if(window.__sheetReset) window.__sheetReset(sheet);
        sheet.classList.remove("sheet-pinned");
        sheet.style.top = ""; sheet.style.height = ""; sheet.style.transform = "";
      }
      function revealInSheet(sheet, el){
        /* 平时零滚动：展开内容就在按钮下方。只在长高后仍几乎看不见时，
           才在弹层内轻轻滚一点点，不把概念一把推走。 */
        if(!sheet || !el) return;
        setTimeout(function(){
          if(sheet.hidden || el.hidden) return;
          var sr = sheet.getBoundingClientRect(), er = el.getBoundingClientRect();
          var visible = sr.bottom - er.top;
          if(visible >= 150) return;
          var reduce = window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          sheet.scrollBy({ top: 230 - visible, behavior: reduce ? "auto" : "smooth" });
        }, 440);
      }
      var partLeaveTimer = 0;
      function closePartSheet() {
        if (!sheetOpen) return;
        sheetOpen = false;
        var sheet = $("partSheet"), bd = $("partSheetBackdrop");
        var reduce = window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        function finish() {
          sheet.hidden = true; bd.hidden = true;
          sheet.classList.remove("sheet-leaving");
          bd.classList.remove("sheet-leaving");
          unpinSheet(sheet);
          document.body.classList.remove("sheet-lock");
          document.documentElement.style.overflow = "";
        }
        focusNoScroll(lastTrigger);
        if (reduce || sheet.hidden) { finish(); return; }
        /* iOS 式关闭：先缩回淡出，播完才真正隐藏 */
        sheet.classList.add("sheet-leaving");
        bd.classList.add("sheet-leaving");
        clearTimeout(partLeaveTimer);
        partLeaveTimer = setTimeout(finish, 270);
      }
      function openSheetHTML(html, trigger, key) {
        var now = Date.now();
        if (sheetOpen && key === lastOpenKey && now - lastOpenAt < 500) return;
        lastOpenAt = now; lastOpenKey = key || "";
        lastTrigger = trigger || null;
        $("partDetail").innerHTML = html;
        sheetOpen = true;
        clearTimeout(partLeaveTimer);
        if ($("partSheet").classList.contains("sheet-leaving")) {
          $("partSheet").classList.remove("sheet-leaving");
          $("partSheetBackdrop").classList.remove("sheet-leaving");
          $("partSheet").style.animation = "none";
          void $("partSheet").offsetWidth;
          $("partSheet").style.animation = "";
        }
        unpinSheet($("partSheet")); /* 新概念重新居中，不继承上一个的钉位 */
        $("partSheetBackdrop").hidden = false;
        $("partSheet").hidden = false;
        $("partSheet").scrollTop = 0;
        document.body.classList.add("sheet-lock");
        document.documentElement.style.overflow = "hidden";
        var pb = $("beatPlay");
        if (pb && pb.textContent.indexOf("暂停") >= 0) pb.click();
        focusNoScroll($("partSheetClose"));
      }
      $("partSheetClose").addEventListener("click", closePartSheet);
      $("partSheetBackdrop").addEventListener("click", closePartSheet);
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closePartSheet();
      });
      /* 下滑把手关弹层 */
      (function(){
        var grip = document.querySelector(".sheet-grip"), y0 = null;
        if (!grip) return;
        grip.addEventListener("pointerdown", function(e){ y0 = e.clientY; $("partSheet")._sheetDragging = true; $("partSheet").style.transition = "none"; grip.setPointerCapture(e.pointerId); });
        grip.addEventListener("pointermove", function(e){
          if (y0 === null) return;
          var dy = Math.max(0, e.clientY - y0);
          var sh = $("partSheet");
          sh.style.transform = sh.classList.contains("sheet-pinned")
            ? "translate(-50%," + dy + "px)"
            : "translate(-50%, calc(" + (sh._sheetTy != null ? sh._sheetTy + "px" : "-50%") + " + " + dy + "px))";
        });
        function end(e){
          if (y0 === null) return;
          var dy = e.clientY - y0; y0 = null;
          var sheet = $("partSheet"); sheet._sheetDragging = false;
          if (dy > 72) {
            sheet.style.transition = ""; sheet.style.transform = "";
            closePartSheet(); return;
          }
          /* 没拖够：弹簧弹回原位，像 iOS 弹层松手回弹 */
          sheet.style.transition = "transform .42s cubic-bezier(.3,1.28,.36,1)";
          sheet.style.transform = sheet._sheetTy != null
            ? "translate(-50%," + sheet._sheetTy + "px)" : "";
          setTimeout(function(){ sheet.style.transition = ""; }, 520);
        }
        grip.addEventListener("pointerup", end);
        grip.addEventListener("pointercancel", end);
      })();
      /* v42 概念讲解直接摊开「怎么考」：不再设折叠按钮，打开讲解就看到
         站内现成例题——按概念词匹配、按优先级排序，可能考题在最上、
         考法五格紧跟；只有低优先级题和答案留二级按钮折叠。
         题目全部取自页面已有练习，不新编。 */
      var examFoldSeq = 0;
      function examTokens(name) {
        return String(name).split(/[\s\/、·≠=+＋（）()：:，,；;「」【】与]+/)
          .filter(function (t) { return t.length >= 2; });
      }
      function pickExamQuestions(name, ctxEl) {
        var toks = examTokens(name);
        var card = ctxEl && ctxEl.closest ? ctxEl.closest(".card,section") : null;
        var scored = [];
        QBank.all().forEach(function (rec) {
          var ex = rec.ex;
          var qt = rec.qText(), at = rec.aText(), hit = 0, score = 0;
          toks.forEach(function (t) {
            if (qt.indexOf(t) >= 0) hit += 10 + Math.min(t.length, 6);
            else if (at.indexOf(t) >= 0) hit += 4;
          });
          if (!hit) return; /* 例题必须真的出现这个概念词，不拿同节任意题冒充 */
          score = hit;
          if (card && card.contains(ex)) score += 7;
          if (/可能考|必做|★/.test(qt)) score += 4;
          else if (/练思想|变式/.test(qt)) score += 1;
          if (/保险/.test(qt)) score -= 3;
          scored.push({ ex: ex, score: score });
        });
        scored.sort(function (x, y) { return y.score - x.score; });
        var seenQ = {}, deduped = [];
        scored.forEach(function (x) {
          var key = x.ex.querySelector(".q").textContent
            .replace(/★\s*必做\s*\d+|可能考|练思想·变式|变式\s*\d+|保险\s*\d+|【[^】]*】|练：|题\d+（小练）|作业问答|小测选择|名词/g, "")
            .replace(/\s+/g, "");
          var colonAt = key.indexOf("：");
          if (colonAt >= 0 && colonAt < 20 && key.length - colonAt > 12) key = key.slice(colonAt + 1);
          key = key.slice(0, 16);
          if (seenQ[key]) return;
          seenQ[key] = 1; deduped.push(x);
        });
        var pool = deduped.slice(0, 6).map(function (x) { return x.ex; });
        if (pool.length) return { pool: pool, label: "例题" };
        /* 没对上词：给同一步的题并标「本节相关题」；速记卡没题时扩到本章 */
        var scopes = [[card, "本节相关题"],
          [ctxEl && ctxEl.closest ? ctxEl.closest(".ch3,.ch-wrap") : null, "本章相关题"]];
        for (var si = 0; si < scopes.length; si++) {
          var scope = scopes[si][0];
          if (!scope) continue;
          var local = [];
          QBank.all().forEach(function (rec) {
            if (!scope.contains(rec.ex)) return;
            local.push({ ex: rec.ex, score: /可能考|必做|★/.test(rec.qText()) ? 1 : 0 });
          });
          if (!local.length) continue;
          local.sort(function (x, y) { return y.score - x.score; });
          return { pool: local.slice(0, 3).map(function (x) { return x.ex; }), label: scopes[si][1] };
        }
        return { pool: [], label: "例题" };
      }
      /* 克隆逻辑只在 QBank 一份，弹层/原题/刷题共用 */
      function cloneExParts(ex, stripBadge) {
        return QBank.cloneParts(ex, stripBadge);
      }
      function sheetExHTML(ex) {
        var parts = cloneExParts(ex, false);
        return '<div class="sheet-ex-q">' + parts.q + "</div>" +
          '<div class="sheet-ex-a" hidden>' + parts.a + "</div>";
      }
      function examDirectHTML(name, ctxEl, rowsHTML) {
        var picked = pickExamQuestions(name, ctxEl), pool = picked.pool;
        if (!pool.length && !rowsHTML) return "";
        var id = "ed" + (++examFoldSeq);
        /* 按优先级排序：可能考/必做直接显示，变式/保险折叠，不再换一题 */
        var ranked = pool.map(function (ex, i) {
          var bd = exBadge(ex);
          return { ex: ex, rank: bd ? bd.rank : 1, i: i };
        }).sort(function (x, y) { return x.rank - y.rank || x.i - y.i; });
        var hi = ranked.filter(function (r) { return r.rank === 0; });
        var lo = ranked.filter(function (r) { return r.rank > 0; });
        if (!hi.length && lo.length) { hi = [lo[0]]; lo = lo.slice(1); }
        function exBlock(r) {
          return '<div class="sheet-ex"><div class="sheet-ex-head"><b>' + picked.label +
            '</b><span>先自己做，再点答案</span></div>' +
            '<div class="sheet-ex-body">' + sheetExHTML(r.ex) + "</div>" +
            '<div class="sheet-ex-btns">' +
            '<button type="button" class="sheet-ex-reveal" aria-expanded="false">做完点开答案＋为什么 ▾</button>' +
            "</div></div>";
        }
        var lowHTML = "";
        if (lo.length) {
          var lid = id + "low";
          lowHTML = '<div class="qpop-low"><button type="button" class="qpop-low-btn" data-qlow="' + lid +
            '" aria-expanded="false" aria-controls="' + lid + '">低优先级 ' + lo.length +
            ' 道（变式/保险）▾</button><div class="qpop-low-panel" id="' + lid + '" hidden>' +
            lo.map(exBlock).join("") + "</div></div>";
        }
        /* 重要的放上面、直接显示：可能考例题最重要，先做题；考法五格
           紧跟其后（认词/怎么答/易错对完题再看）；低优先级折叠垫底。
           只有例题时给一行小标题；只有五格时五格自带标题，不重复。 */
        var head = hi.length
          ? '<div class="exam-direct-head"><b>★ 怎么考</b>' +
            '<span>先做可能考题，再看考法</span></div>'
          : "";
        return '<div class="exam-direct">' + head +
          hi.map(exBlock).join("") +
          (rowsHTML || "") + lowHTML +
          "</div>";
      }
      document.addEventListener("click", function (e) {
        if (!e.target.closest) return;
        var rb = e.target.closest(".sheet-ex-reveal");
        if (rb) {
          var ans = rb.closest(".sheet-ex").querySelector(".sheet-ex-a");
          var show = ans.hidden;
          var rSheet = rb.closest(".part-sheet");
          if (show) pinSheet(rSheet); /* 答案展开同样只占下方，不顶走题目 */
          ans.hidden = !show;
          rb.setAttribute("aria-expanded", show ? "true" : "false");
          rb.textContent = show ? "收起答案＋为什么 ▴" : "做完点开答案＋为什么 ▾";
          if (show) revealInSheet(rSheet, ans);
          return;
        }
      });

      /* v38 原题弹题：原题出处不再写「练习必做13、14」让人去翻编号——
         直接给按钮，点开弹原题（站内已有题，不新编），按钮和弹层都标优先级；
         按优先级排序：可能考/必做直接显示，变式/保险折叠。 */
      var QREFS = {
        "part-regs": { qs: [["作业第3章第1题 · CPU四部分", "典型CPU包括哪几部分"]] },
        "part-alu": { qs: [["作业第3章第1题 · CPU四部分", "典型CPU包括哪几部分"],
                           ["作业第3章第5题 · SUB微操作序列", "SUB R2,R3指令取指阶段"]] },
        "part-cu": { qs: [["作业第3章第1题 · CPU四部分", "典型CPU包括哪几部分"],
                          ["小测原题 · 微程序存哪＋硬连线别名", "微程序存放在哪里？硬连线控制器又称什么"]] },
        "part-bus": { qs: [["作业第3章第1题 · CPU四部分", "典型CPU包括哪几部分"],
                           ["小测原题 · 三态门", "寄存器输出端接"],
                           ["小测原题 · 系统总线三组", "系统总线分为"]] },
        "part-pc": { qs: [["作业第3章第3题 · 循环过程＋PC/IR", "计算机运行程序遵循什么样的循环过程"],
                          ["作业第3章第5题 · SUB微操作序列", "SUB R2,R3指令取指阶段"]] },
        "part-ir": { qs: [["作业第3章第3题 · 循环过程＋PC/IR", "计算机运行程序遵循什么样的循环过程"],
                          ["作业第3章第5题 · SUB微操作序列", "SUB R2,R3指令取指阶段"]] },
        "part-mar": { qs: [["作业第3章第5题 · SUB微操作序列", "SUB R2,R3指令取指阶段"],
                           ["MAR/MDR分别存什么", "MAR与MDR分别存放什么", "b-var", "练思想·变式"]] },
        "part-mdr": { qs: [["作业第3章第5题 · SUB微操作序列", "SUB R2,R3指令取指阶段"],
                           ["MAR/MDR分别存什么", "MAR与MDR分别存放什么", "b-var", "练思想·变式"]] },
        "part-mem": { qs: [["指令和数据怎么区分", "指令和数据都存主存"],
                           ["数据通路是指", "数据通路是指", "b-var", "练思想·变式"]] },
        "part-cs": { qs: [["小测原题 · 微程序存哪＋硬连线别名", "微程序存放在哪里？硬连线控制器又称什么"],
                          ["名词 · 微指令", "微指令是什么"],
                          ["名词 · 微程序", "微程序是什么？下列对应关系"]] },
        "ch3-parts": { qs: [["作业第3章第1题 · CPU四部分", "典型CPU包括哪几部分"],
                            ["作业第3章第3题 · 循环过程＋PC/IR", "计算机运行程序遵循什么样的循环过程"],
                            ["小测原题 · 三态门", "寄存器输出端接"],
                            ["小测原题 · 系统总线三组", "系统总线分为"],
                            ["MAR/MDR分别存什么", "MAR与MDR分别存放什么", "b-var", "练思想·变式"]] },
        "ch3-dp": { qs: [["作业第3章第5题 · SUB微操作序列", "SUB R2,R3指令取指阶段"],
                         ["作业第3章第3题 · 循环过程＋PC/IR", "计算机运行程序遵循什么样的循环过程"],
                         ["MOV对照SUB", "写出单总线MOV R1,R2的微操作", "b-var", "练思想·变式"],
                         ["数据通路是指", "数据通路是指", "b-var", "练思想·变式"]] },
        "ch3-cycle": { qs: [["作业第3章第10题 · 六工作周期", "将指令周期分为哪几个工作周期"],
                            ["作业第3章第11题 · 三级时序", "三级时序中的三级"],
                            ["小测原题 · 节拍＝时钟周期", "一节拍脉冲持续"],
                            ["小测原题 · 指令周期定义", "指令周期是指"],
                            ["作业第3章第12题 · MIPS计算", "作业第3章第12题（暂缓题）", "b-ins", "保险"]] },
        "ch3-micro": { note: "这三个名词要会写，老师点名。", qs: [
                            ["名词 · 微命令与微操作", "微命令与微操作各是什么"],
                            ["名词 · 微指令", "微指令是什么"],
                            ["名词 · 微程序", "微程序是什么？下列对应关系"],
                            ["小测原题 · 机器指令与微指令关系", "机器指令和微指令的关系是"]] },
        "ch3-ctrl": { qs: [["小测原题 · 微程序存哪＋硬连线别名", "微程序存放在哪里？硬连线控制器又称什么"],
                           ["两种控制器对比", "微程序控制器与组合逻辑控制器相比", "b-var", "练思想·变式"],
                           ["字段编码位数", "字段直接编码中，7个互斥微命令", "b-var", "练思想·变式"],
                           ["微周期是指", "微周期是指", "b-var", "练思想·变式"],
                           ["流水线计算", "指令流水线分4段", "b-ins", "保险"]] },
        "ch1-s1": { note: "层次按教材图 1.1 的 1–5 级答。", qs: [
                            ["作业第1章第5题 · 冯·诺依曼特点", "冯·诺依曼计算机的主要特点"],
                            ["小测 · 基本原理", "遵循哪位科学家提出的基本原理"],
                            ["指令和数据怎么区分", "指令和数据都存主存"]] },
        "ch1-s2": { qs: [["作业第1章习题1 · 完整计算机系统", "一个完整的计算机系统包括哪些"],
                         ["小测 · 不属于CPU的部件", "不属于CPU的部件是"],
                         ["哪个不属于主机", "下列哪个不属于主机"]] },
        "ch1-s3": { note: "第5章整章不考，但层次顺序照样要会排。", qs: [
                            ["作业第1章第4题 · 层次结构划分", "计算机的层次结构如何划分"],
                            ["层次第四级是什么", "计算机层次结构第四级是什么"],
                            ["透明是什么意思", "看不见机器指令格式"]] },
        "ch1-s4": { note: "这三个名词要会写。", qs: [
                            ["名词 · 机器字长", "机器字长是什么"],
                            ["名词 · 主频", "主频是什么？主频2GHz"],
                            ["名词 · 运算速度", "运算速度是什么"]] },
        "ch2-s1": { qs: [["教材例2.1 · 8位各码真值范围", "例2.1：设机器数字长为8位"],
                         ["作业 · 8位各码表示范围", "8位无符号数、原码"]] },
        "ch2-s2": { note: "必考句：减法＝补码二进制加法。", qs: [
                            ["减法如何实现", "计算机中减法运算如何实现"],
                            ["作业第2章第5题(4) · 补码求A−B", "用补码运算求A−B并判断是否溢出"]] },
        "ch2-s3": { qs: [["教材例2.7型 · 算术移位具体数", "例2.7型"],
                         ["补码算术右移2位", "补码 10110100 算术右移2位"],
                         ["小测原题 · 逻辑左移1位", "二进制1001 1100逻辑左移1位"]] },
        "ch2-s4": { note: "IEEE 754 可略看，但不是完全不考。", qs: [
                            ["作业第2章第6题 · 32位浮点范围", "字长32位浮点数"],
                            ["IEEE754阶码与偏置", "IEEE754 单精度阶码几位", "b-ins", "保险"]] },
        "ch2-s5": { qs: [["小测原题 · CRC信息码1100", "原始信息码1100"],
                         ["作业第27题 · CRC编码", "作业第27题"]] },
        "ch4-s1": { note: "不考任何具体指令，只认格式与寻址。", qs: [
                            ["操作码6位有多少种操作", "操作码6位，最多能表示多少种操作"]] },
        "ch4-s2": { qs: [["教材例4.2 · 物理地址计算", "教材例4.2"],
                         ["小测 · 寄存器间接寻址", "操作数存储地址存放在寄存器中"],
                         ["小测 · 相对寻址有效地址", "4E3CH"],
                         ["小测原题 · 立即寻址", "操作数直接由指令给出"]] },
        "ch4-s3": { note: "寄存器只认读，不考指令用法。", qs: [
                            ["教材例4.2 · 物理地址计算", "教材例4.2"],
                            ["教材例4.1 · 各段物理地址", "教材例4.1"]] },
        "ch6-s1": { note: "ROM 是非易失存储器，断电后信息还在。", qs: [
                            ["作业第6章第5题 · 易失/非易失", "哪些是易失性的"],
                            ["小测原题 · SRAM与DRAM", "关于 SRAM 和 DRAM"]] },
        "ch6-s2": { note: "往年卷第14题前面几届都考；课后题1/3/5/7/8/9必做。", qs: [
                            ["往年卷第14题 · 1K×4组成2K×8", "1K×4 位 DRAM 芯片组成 2K×8"],
                            ["作业第6章第7题 · 寻址范围", "字长 32 位，其存储容量为 4MB"],
                            ["作业第6章第8题 · 芯片数与地址位", "24 位地址和 8 位字长"]] },
        "ch6-s3": { note: "课件例6.1是连接大题，重点练地址范围、片选和使能。", qs: [
                            ["课件例6.1 · 连接大题", "0000H–5FFFH，其中"],
                            ["作业第6章第12题 · 连接大题", "作业第6章第12题"]] },
        "ch6-s4": { note: "高速缓存、虚拟存储器两个名词要会写；Cache 一致性六种只认读。", qs: [
                            ["名词 · 高速缓存Cache", "解释 Cache 的概念"],
                            ["名词 · 虚拟存储器", "名词解释：虚拟存储器"],
                            ["名词 · 随机存储器", "名词解释：随机存储器"]] },
        "ch6-s5": { qs: [["作业第6章第3题 · 存储器带宽", "什么是存储器的带宽"]] },
        "ch7-s1": { note: "I/O 接口、I/O 端口两个名词要会写。", qs: [
                            ["名词 · I/O接口", "名词解释：IO接口"],
                            ["名词 · I/O端口", "名词解释：IO端口"]] },
        "ch7-s2": { note: "总线定义与用途必背、总线仲裁一定会考。", qs: [
                            ["问答 · 总线定义与用途", "什么是总线？总线有什么用途？三种总线"],
                            ["仲裁 · 链式查询", "链式查询方式中，设备 0、1、2 同时发出总线请求（设备 0 离仲裁部件最近），最先获得总线控制权的是谁"],
                            ["仲裁 · 计数器定时查询", "计数器定时查询方式中，若每次都从上次中止点"]] },
        "ch7-s3": { qs: [["教材例7.1 · 屏蔽字大题", "题7.11-1"],
                         ["作业第17题 · 中断轨迹图", "题7.11-2"],
                         ["作业第21题 · 改处理优先级", "题7.11-3"]] },
        "ch7-s4": { note: "DMA 例题与交替访问过程明确不考，只认判据。", qs: [
                            ["DMA传送经过CPU吗", "DMA 数据传送经过 CPU 吗"]] }
      };
      function qNorm(t) { return String(t).replace(/\s+/g, ""); }
      function priRank(text) {
        if (/可能考|必做|必看|老师|点名|要写/.test(text)) return 0;
        if (/保险/.test(text)) return 2;
        return 1;
      }
      function exBadge(ex) {
        var q = ex && ex.querySelector(".q"), b = q && q.querySelector(".badge");
        if (!b) return null;
        var text = b.textContent.trim().replace(/\s*\d+$/, "");
        if (text === "变式") text = "练思想·变式";
        return { cls: b.className.replace(/^badge\s*/, ""), text: text, rank: priRank(text) };
      }
      function findEx(find) {
        var needle = qNorm(find), best = null, bestScore = -1;
        QBank.all().forEach(function (rec) {
          var ex = rec.ex;
          if (qNorm(rec.qText()).indexOf(needle) < 0) return;
          var bd = exBadge(ex), score = bd ? (2 - bd.rank) * 10 : 0;
          if (/可能考/.test(rec.qText())) score += 3;
          if (score > bestScore) { bestScore = score; best = ex; }
        });
        return best;
      }
      function qpopBtnHTML(ref) {
        var ex = findEx(ref[1]), bd = ex && exBadge(ex);
        var cls = bd ? bd.cls : (ref[2] || "b-star");
        var text = bd ? bd.text : (ref[3] || "可能考");
        return '<button type="button" class="qpop-btn" data-qfind="' + esc(ref[1]) +
          '" data-qlabel="' + esc(ref[0]) + '"><span class="badge ' + cls + '">' + esc(text) +
          "</span>" + esc(ref[0]) + '<span class="qpop-arrow">弹题 ▸</span></button>';
      }
      var qpopSeq = 0;
      function qpopHTML(key) {
        var entry = QREFS[key];
        if (!entry) return null;
        var refs = entry.qs.map(function (ref, i) {
          var ex = findEx(ref[1]), bd = ex && exBadge(ex);
          var rank = bd ? bd.rank : priRank(ref[3] || "可能考");
          return { ref: ref, rank: rank, i: i };
        }).sort(function (x, y) { return x.rank - y.rank || x.i - y.i; });
        var hi = refs.filter(function (r) { return r.rank === 0; });
        var lo = refs.filter(function (r) { return r.rank > 0; });
        if (!hi.length && lo.length) { hi = [lo[0]]; lo = lo.slice(1); }
        var html = (entry.note ? '<p class="qpop-note">' + esc(entry.note) + "</p>" : "") +
          '<div class="qpop-btns">' + hi.map(function (r) { return qpopBtnHTML(r.ref); }).join("") + "</div>";
        if (lo.length) {
          var id = "qlow" + (++qpopSeq);
          html += '<div class="qpop-low"><button type="button" class="qpop-low-btn" data-qlow="' + id +
            '" aria-expanded="false" aria-controls="' + id + '">低优先级 ' + lo.length +
            ' 道（变式/保险）▾</button><div class="qpop-low-panel" id="' + id + '" hidden>' +
            '<div class="qpop-btns">' + lo.map(function (r) { return qpopBtnHTML(r.ref); }).join("") +
            "</div></div></div>";
        }
        return html;
      }
      var qOpen = false, qTrigger = null;
      var qLeaveTimer = 0;
      function closeQPop() {
        if (!qOpen) return;
        qOpen = false;
        var sheet = $("qSheet"), bd = $("qSheetBackdrop");
        var reduce = window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        function finish() {
          sheet.hidden = true; bd.hidden = true;
          sheet.classList.remove("sheet-leaving");
          bd.classList.remove("sheet-leaving");
          unpinSheet(sheet);
          if ($("partSheet").hidden) {
            document.body.classList.remove("sheet-lock");
            document.documentElement.style.overflow = "";
          }
        }
        focusNoScroll(qTrigger);
        if (reduce || sheet.hidden) { finish(); return; }
        sheet.classList.add("sheet-leaving");
        bd.classList.add("sheet-leaving");
        clearTimeout(qLeaveTimer);
        qLeaveTimer = setTimeout(finish, 270);
      }
      function openQPop(label, find, trigger) {
        var ex = findEx(find);
        qTrigger = trigger || null;
        var body;
        if (ex) {
          var bd = exBadge(ex);
          var parts = cloneExParts(ex, true), qHTML = parts.q, aHTML = parts.a;
          body = '<div class="sheet-ex"><div class="sheet-ex-head">' +
            (bd ? '<span class="badge ' + bd.cls + '">' + esc(bd.text) + "</span>" : "") +
            "<span>先自己做，再点答案</span></div>" +
            '<div class="sheet-ex-q">' + qHTML + "</div>" +
            '<div class="sheet-ex-a" hidden>' + aHTML + "</div>" +
            '<div class="sheet-ex-btns"><button type="button" class="sheet-ex-reveal" aria-expanded="false">做完点开答案＋为什么 ▾</button></div></div>';
        } else {
          body = '<div class="sheet-ex"><div class="sheet-ex-q">' + esc(label) + "</div></div>";
        }
        $("qDetail").innerHTML = '<div class="sheet-kicker">原题 · 点开就做</div>' +
          '<h3 class="sheet-title">' + esc(label) + "</h3>" + body;
        qOpen = true;
        clearTimeout(qLeaveTimer);
        if ($("qSheet").classList.contains("sheet-leaving")) {
          $("qSheet").classList.remove("sheet-leaving");
          $("qSheetBackdrop").classList.remove("sheet-leaving");
          $("qSheet").style.animation = "none";
          void $("qSheet").offsetWidth;
          $("qSheet").style.animation = "";
        }
        unpinSheet($("qSheet")); /* 新题重新居中 */
        $("qSheetBackdrop").hidden = false;
        $("qSheet").hidden = false;
        $("qSheet").scrollTop = 0;
        document.body.classList.add("sheet-lock");
        document.documentElement.style.overflow = "hidden";
        focusNoScroll($("qSheetClose"));
      }
      document.body.appendChild($("qSheetBackdrop"));
      document.body.appendChild($("qSheet"));
      $("qSheetClose").addEventListener("click", closeQPop);
      $("qSheetBackdrop").addEventListener("click", closeQPop);
      document.addEventListener("keydown", function (e) {
        if (qOpen && e.key === "Escape") { e.stopPropagation(); closeQPop(); }
      }, true);
      document.addEventListener("click", function (e) {
        if (!e.target.closest) return;
        var qb = e.target.closest(".qpop-btn");
        if (qb) { openQPop(qb.dataset.qlabel, qb.dataset.qfind, qb); return; }
        var lb = e.target.closest(".qpop-low-btn");
        if (lb) {
          var panel = document.getElementById(lb.dataset.qlow);
          if (!panel) return;
          var open = panel.hidden;
          var lSheet = lb.closest(".part-sheet");
          if (open) pinSheet(lSheet); /* 弹层内展开只占下方；页面里无弹层则无事 */
          panel.hidden = !open;
          lb.setAttribute("aria-expanded", open ? "true" : "false");
          lb.textContent = lb.textContent.replace(open ? "▾" : "▴", open ? "▴" : "▾");
          if (open) revealInSheet(lSheet, panel);
        }
      });
      /* 章节里的原题出处行：换成弹题按钮（等练习题都渲染完再找题标优先级） */
      function enhanceQPopRows() {
        document.querySelectorAll(".exam-row").forEach(function (row) {
          if (row.closest("#partSheet,#qSheet") || row.dataset.qpop) return;
          var k = row.querySelector(".exam-k");
          if (!k || k.textContent.trim() !== "原题出处") return;
          var card = row.closest("section.card");
          var html = card && qpopHTML(card.id);
          if (!html) return;
          var p = row.querySelector("p");
          if (!p) return;
          var div = document.createElement("div");
          div.className = "exam-v";
          div.innerHTML = html;
          p.replaceWith(div);
          row.dataset.qpop = "1";
        });
      }
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", enhanceQPopRows);
      } else { enhanceQPopRows(); }

      function partHTML(p, ctxEl) {
        var rows = '<div class="pd-exam"><div class="exam-head"><b>★ 考试怎么考</b><span>' + esc(p.name) + '</span></div><div class="exam-rows">' +
          p.exam.map(function (r) {
            if (r[0] === "原题出处") {
              var qh = qpopHTML("part-" + p.id);
              if (qh) return '<div class="exam-row"><span class="exam-k">' + r[0] +
                '</span><div class="exam-v">' + qh + "</div></div>";
            }
            return '<div class="exam-row' + (r[0] === "易错点" ? " trap" : "") + '"><span class="exam-k">' + r[0] + "</span><p>" + r[1] + "</p></div>";
          }).join("") + "</div></div>";
        return '<div class="sheet-kicker">概念讲解</div>' +
          '<h3 class="sheet-title">' + esc(p.name) + '</h3>' +
          '<p class="sheet-sub">' + esc(p.verb) + '</p>' +
          "<div>" + p.text + "</div>" +
          '<div class="pd-row"><span class="pd-k">像什么：</span>' + p.analogy + "</div>" +
          examDirectHTML(p.name, ctxEl, rows);
      }
      function showPart(p, trigger) {
        document.querySelectorAll(".svg-node").forEach(function (g) {
          g.classList.toggle("on", g.dataset.part === p.id);
        });
        openSheetHTML(partHTML(p, trigger), trigger, "part:" + p.id);
      }
      function termHTML(term) {
        var h = term.querySelector("h3");
        var title = h ? h.textContent.trim() : "名词讲解";
        var body = Array.prototype.slice.call(term.children).filter(function(c){return c!==h;})
          .map(function(c){return c.outerHTML;}).join("");
        return '<div class="sheet-kicker">名词讲解</div><h3 class="sheet-title">' +
          esc(title) + "</h3>" + (body || "<p>" + esc(term.textContent.trim()) + "</p>") +
          examDirectHTML(title, term);
      }
      function sectionNounHTML(name, sec) {
        var h2 = sec.querySelector("h2");
        var title = h2 ? h2.textContent.replace(/\s+/g, " ").trim()
          .replace(/^[①-⑩]\s*/, "") : "";
        var trunk = sec.querySelector(".teach-trunk"), point = "";
        if (trunk) {
          var c = trunk.cloneNode(true), sp = c.querySelector("span");
          if (sp) sp.remove();
          point = c.textContent.replace(/\s+/g, " ").trim();
        }
        if (!point) {
          var one = sec.querySelector(".oneline");
          if (one) point = one.textContent.replace(/\s+/g, " ").trim();
        }
        return '<div class="sheet-kicker">名词讲解</div>' +
          '<h3 class="sheet-title">' + esc(name) + "</h3>" +
          (title ? '<p class="sheet-sub">在本节讲：' + esc(title) + "</p>" : "") +
          (point ? '<div class="sheet-context"><b>point：</b>' + esc(point) + "</div>" : "") +
          examDirectHTML(name, sec);
      }
      function nounEntryHTML(hit, name, kw) {
        if (!hit) return null;
        if (hit.type === "term") return termHTML(hit.el);
        if (hit.type === "part") return partHTML(hit.part, kw);
        var sec = document.getElementById(hit.secId);
        return sec ? sectionNounHTML(name, sec) : null;
      }
      function kwHTML(kw) {
        var text = kw.textContent.trim();
        /* 名词走 QBank 索引：名词卡/部件/章节同一来源，不再逐个扫 DOM */
        if (window.QBank) {
          var direct = kw.getAttribute && kw.getAttribute("data-noun");
          var cands = [direct || text].concat(text.split(/[\s\/、·]+/));
          for (var ci = 0; ci < cands.length; ci++) {
            var html = nounEntryHTML(QBank.noun(cands[ci]), cands[ci], kw);
            if (html) return html;
          }
        }
        /* 其余概念词：把原句整句弹出来，不用上下滑找上下文 */
        var ctx = kw.closest("p,li,td,.oneline,.must,.exam-row,.goal,.mnemonic");
        var ctxHTML = ctx ? ctx.innerHTML : esc(text);
        var trap = kw.closest(".exam-row.trap");
        return '<div class="sheet-kicker">' + (trap ? "易错点" : "概念讲解") + '</div>' +
          '<h3 class="sheet-title">' + esc(text) + '</h3>' +
          '<div class="sheet-context">' + ctxHTML + "</div>" +
          examDirectHTML(text, kw);
      }
      function stationHTML(st) {
        var b = st.querySelector("b"), sm = st.querySelector("small");
        var scene = st.closest(".scene");
        var cap = scene ? scene.querySelector(".scene-cap") : null;
        var stName = b ? b.textContent.trim() : st.textContent.trim();
        return '<div class="sheet-kicker">概念讲解</div><h3 class="sheet-title">' +
          esc(stName) + "</h3>" +
          (sm ? '<p class="sheet-sub">' + esc(sm.textContent.trim()) + "</p>" : "") +
          (cap && cap.textContent.trim() ? '<div class="sheet-context">' + cap.innerHTML + "</div>" : "") +
          examDirectHTML(stName, st);
      }
      function conceptTarget(node) {
        if (!node || !node.closest) return null;
        if (node.closest("#partSheet,#qSheet,button,a,summary,input,textarea,select,.beat-ctrl")) return null;
        return node.closest(".svg-node") || node.closest(".term") ||
               node.closest("mark.kw") || node.closest(".scene-st");
      }
      function openConcept(el) {
        if (el.classList.contains("svg-node")) {
          var p = PARTS.filter(function (x) { return x.id === el.dataset.part; })[0];
          if (p) showPart(p, el);
        } else if (el.classList.contains("term")) {
          openSheetHTML(termHTML(el), el, "term:" + el.textContent.slice(0, 24));
        } else if (el.classList.contains("scene-st")) {
          openSheetHTML(stationHTML(el), el, "st:" + el.textContent.slice(0, 24));
        } else {
          openSheetHTML(kwHTML(el), el, "kw:" + el.textContent.trim());
        }
      }
      document.addEventListener("click", function (e) {
        var el = conceptTarget(e.target);
        if (el) openConcept(el);
      });
      /* 手机兜底：轻点（没滑动）就弹，不等 click；preventDefault 防合成 click 双开 */
      var touch0 = null;
      document.addEventListener("touchstart", function (e) {
        var t = e.changedTouches[0];
        touch0 = { x: t.clientX, y: t.clientY, at: Date.now() };
      }, { passive: true });
      document.addEventListener("touchend", function (e) {
        if (!touch0 || Date.now() - touch0.at > 600) return;
        var t = e.changedTouches[0];
        var moved = Math.hypot(t.clientX - touch0.x, t.clientY - touch0.y);
        touch0 = null;
        if (moved > 14) return;
        var el = conceptTarget(e.target);
        if (el) { e.preventDefault(); openConcept(el); }
      }, { passive: false });
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var el = conceptTarget(e.target);
        if (el && el === e.target) { e.preventDefault(); openConcept(el); }
      });
      /* 可点概念给键盘/读屏入口 */
      document.querySelectorAll(".svg-node,.term,mark.kw,.scene-st").forEach(function (el) {
        if (!conceptTarget(el)) return;
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
        el.setAttribute("aria-haspopup", "dialog");
        if (el.classList.contains("svg-node")) {
          var p0 = PARTS.filter(function (x) { return x.id === el.dataset.part; })[0];
          if (p0) el.setAttribute("aria-label", p0.name + "，点开讲解");
        }
      });

      /* 小楼流程动画：外卖单进楼 → 店长看 → 加工台做 → 货架放，一拍一条。
         路线走专用通道（寄存器组上方 y=64、分组标题下方 y=260，不压标签），圆角拐弯，落点在目标盒顶边、到达后圆牌淡出不挡字；
         每拍 = 移动 + 按说明长度留的阅读停顿；滚出屏幕自动暂停。 */
      (function () {
        var BEATS = [
          { nodes: ["mem", "mdr", "ir", "pc", "mar"], tok: "单",
            path: [[478, 64], [326, 64], [326, 100], [326, 64], [150, 64], [150, 100]],
            cap: "<b>第 1 拍 · 取指 FT</b>：PC 的地址经 MAR 去主存，指令经 MDR 落到 IR。取指每条指令必有、步骤固定。",
            judge: "<b>考场判据</b>：PC 存<b>下一条</b>指令地址，IR 存<b>当前</b>指令；MAR 存<b>地址</b>，MDR 存<b>数据</b>——两对写反即错。" },
          { nodes: ["ir", "bus", "cu"], tok: "令",
            path: [[150, 170], [150, 176], [309, 176], [309, 276]],
            cap: "<b>第 2 拍 · 译码 · 微命令</b>：控制器内的指令译码器认清 IR 里的操作码，控制器发出一串微命令指挥各部件——指挥是控制器的活，不是运算器的；只有 ALU 负责算。",
            judge: "<b>考场判据</b>：能对指令<b>译码</b>的器件是<b>控制器</b>；微命令是控制器发出的最小控制信号。" },
          { nodes: ["cu", "bus", "alu"], tok: "算",
            path: [[309, 276], [309, 260], [186, 260], [186, 276]],
            cap: "<b>第 3 拍 · 执行 ET · 三态门</b>：数据经内部总线送 ALU 动手算。这一拍总线上只有一个发送者——其余寄存器的三态门全关着，呈高阻态。",
            judge: "<b>考场判据</b>：单总线<b>一拍只传一个数据、每拍只开一个三态门</b>；不送时呈<b>高阻态</b>（相当于断开），避免总线冲突。" },
          { nodes: ["alu", "bus", "regs"], tok: "果",
            path: [[186, 276], [186, 260], [74, 260], [74, 276]],
            cap: "<b>第 4 拍 · 暂存 · 存算指传</b>：结果放回寄存器组暂存，PC 早已指向下一条，回到取指循环。四部分各管一个动词。",
            judge: "<b>考场判据</b>：典型 CPU 四部分——寄存器组<b>暂存</b>、ALU <b>算</b>、控制器<b>指挥</b>、内部总线<b>传送</b>。问答就按这四个动词展开。" }
        ];
        var token = $("beatToken"), tokenText = $("beatTokenText"),
            pathEl = $("beatPath"), capEl = $("beatCap"), judgeEl = $("beatJudge"), playBtn = $("beatPlay"),
            progEl = $("beatProg"), wrap = pathEl.closest(".svg-wrap"),
            chips = Array.prototype.slice.call(document.querySelectorAll(".beat-chip")),
            reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            cur = -1, playing = false, raf = 0, timer = 0, touched = false, finished = false;

        function place(x, y) { token.setAttribute("transform", "translate(" + x + "," + y + ")"); }
        /* 折线 → 圆角路径，拐弯不硬折 */
        function roundedD(pts, r) {
          var d = "M" + pts[0][0] + " " + pts[0][1];
          for (var i = 1; i < pts.length - 1; i++) {
            var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
            var d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
            var d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
            var rr = Math.min(r, d1 / 2, d2 / 2);
            var ax = p1[0] - (p1[0] - p0[0]) / d1 * rr, ay = p1[1] - (p1[1] - p0[1]) / d1 * rr;
            var bx = p1[0] + (p2[0] - p1[0]) / d2 * rr, by = p1[1] + (p2[1] - p1[1]) / d2 * rr;
            d += "L" + ax.toFixed(1) + " " + ay.toFixed(1) +
                 "Q" + p1[0] + " " + p1[1] + " " + bx.toFixed(1) + " " + by.toFixed(1);
          }
          var last = pts[pts.length - 1];
          return d + "L" + last[0] + " " + last[1];
        }
        function dwell(cap) { /* 说明越长停越久，留够读完的时间 */
          var n = cap.replace(/<[^>]+>/g, "").length;
          return Math.max(1350, Math.min(n * 30, 2100));
        }
        function showBeat(i) {
          cur = i;
          var b = BEATS[i];
          wrap.classList.add("beating");
          document.querySelectorAll(".svg-node").forEach(function (g) {
            g.classList.toggle("beat", b.nodes.indexOf(g.dataset.part) >= 0);
          });
          chips.forEach(function (c, j) {
            c.classList.toggle("on", j === i);
            c.classList.toggle("done", j < i);
          });
          capEl.innerHTML = b.cap;
          if (judgeEl) { judgeEl.innerHTML = b.judge || ""; judgeEl.classList.toggle("show", !!b.judge); }
          capEl.classList.remove("cap-in"); void capEl.offsetWidth; capEl.classList.add("cap-in");
          if (progEl) progEl.style.width = ((i + 1) / BEATS.length * 100) + "%";
          tokenText.textContent = b.tok;
          token.classList.remove("arrive");
          pathEl.setAttribute("d", roundedD(b.path, 15));
          pathEl.classList.add("show");
          token.classList.add("show");
        }
        function arrive() {
          token.classList.remove("arrive"); void token.getBoundingClientRect();
          token.classList.add("arrive");
        }
        function stopAnim() { cancelAnimationFrame(raf); clearTimeout(timer); }
        function runBeat(i, done) {
          stopAnim();
          showBeat(i);
          var pts = BEATS[i].path, end = pts[pts.length - 1];
          if (reduce) {
            place(end[0], end[1]);
            token.classList.remove("show");
            if (done) timer = setTimeout(done, 2000);
            return;
          }
          var len = pathEl.getTotalLength();
          var dur = Math.max(760, Math.min(len * 3.1, 1300)), t0 = null;
          var p0 = pathEl.getPointAtLength(0); place(p0.x, p0.y);
          function frame(ts) {
            if (t0 === null) t0 = ts;
            var t = Math.min((ts - t0) / dur, 1);
            var ease = 1 - Math.pow(1 - t, 4); /* iOS 滑行：快起步、长减速落定 */
            var p = pathEl.getPointAtLength(ease * len);
            place(p.x, p.y);
            if (t < 1) { raf = requestAnimationFrame(frame); }
            else { arrive(); if (done) timer = setTimeout(done, dwell(BEATS[i].cap + (BEATS[i].judge || ""))); }
          }
          raf = requestAnimationFrame(frame);
        }
        function setPlaying(on) {
          playing = on;
          playBtn.textContent = on ? "⏸ 暂停" : (cur >= 0 && cur < BEATS.length - 1 ? "▶ 继续播放" : "▶ 播放一遍");
        }
        function playFrom(i) {
          if (i === 0) finished = false;
          setPlaying(true);
          runBeat(i, function () {
            if (!playing) return;
            if (i < BEATS.length - 1) playFrom(i + 1);
            else { finished = true; setPlaying(false); playBtn.textContent = "↻ 再看一遍"; }
          });
        }
        playBtn.addEventListener("click", function () {
          touched = true;
          if (playing) { stopAnim(); setPlaying(false); return; }
          playFrom(cur >= 0 && cur < BEATS.length - 1 && playBtn.textContent.indexOf("继续") >= 0 ? cur : 0);
        });
        /* 手动点部件看讲解时退出动画聚焦，整图恢复正常 */
        document.querySelectorAll(".svg-node").forEach(function (g) {
          g.addEventListener("click", function () {
            if (!playing) wrap.classList.remove("beating");
          });
        });
        chips.forEach(function (c) {
          c.addEventListener("click", function () {
            touched = true;
            setPlaying(false);
            runBeat(+c.dataset.beat, null);
            playBtn.textContent = "▶ 播放一遍";
          });
        });
        /* 滚到小楼图时自动走一遍，只走一次；滚走就暂停，别在屏外播完 */
        if ("IntersectionObserver" in window) {
          if (!reduce) {
            var io = new IntersectionObserver(function (entries) {
              entries.forEach(function (e) {
                if (e.isIntersecting && !touched && !finished && !playing) {
                  playFrom(cur < 0 ? 0 : cur);
                }
              });
            }, { threshold: 0.18 });
            io.observe(wrap);
          }
          var ioPause = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
              if (!e.isIntersecting && playing) { stopAnim(); setPlaying(false); }
            });
          }, { threshold: 0.08 });
          ioPause.observe(wrap);
        }
      })();


      /* 通用场景动画：外卖店场景，一拍一条。站点高亮 + 小圆牌移动 + 一句说明 */
      (function () {
        var SCENES = {
          osProc: { title: "进程状态 · 每拍一个考点",
            st: [["就绪","只差 CPU"],["运行","占用 CPU"],["阻塞","等事件"]],
            beats: [
              { chip: "调度上 CPU", to: 1, on: [0, 1], tok: "跑", st2: {1: "被调度选中"},
                cap: "<b>第 1 拍 · 就绪→运行</b>：调度程序从就绪队列挑一个上 CPU——就绪是万事俱备只差 CPU。",
                judge: "<b>考场判据</b>：就绪→运行靠<b>调度</b>；单 CPU 任一时刻至多一个运行。" },
              { chip: "等 I/O 阻塞", to: 2, on: [1, 2], tok: "等", st2: {2: "主动阻塞"},
                cap: "<b>第 2 拍 · 运行→阻塞</b>：进程要等磁盘，主动调用阻塞原语让出 CPU。",
                judge: "<b>考场判据</b>：阻塞是<b>主动</b>行为；阻塞进程给 CPU 也跑不了。" },
              { chip: "事件发生唤醒", to: 0, on: [2, 0], tok: "醒", st2: {0: "回就绪排队"},
                cap: "<b>第 3 拍 · 阻塞→就绪</b>：磁盘读完发中断，OS 唤醒进程回就绪队列排队。",
                judge: "<b>考场判据</b>：唤醒只能回<b>就绪</b>，阻塞→运行这条边不存在。" },
              { chip: "判一题", to: 0, on: [0], st2: {0: "就绪最多 9"},
                cap: "<b>第 4 拍 · 判一题</b>：「10 个进程最多 10 个就绪。」——<b>错</b>。有就绪必有运行，最多 9 个就绪。",
                judge: "<b>考场判据</b>：<b>有就绪必有运行（单 CPU）</b>；就绪最少 0、最多 n−1。" }
            ] },
          osSched: { title: "调度排队 · 每拍一个考点",
            st: [["P1 到0服4","先来"],["P2 到1服3",""],["P3 到2服1","最短"],["P4 到3服2",""]],
            beats: [
              { chip: "FCFS 排队", to: 0, on: [0, 1, 2, 3], tok: "序", st2: {0: "0–4 先跑"},
                cap: "<b>第 1 拍 · FCFS</b>：按到达排 P1→P2→P3→P4，平均周转 5.75。短作业 P3 被堵，周转 6。",
                judge: "<b>考场判据</b>：周转 = 完成 − 到达；FCFS 对短作业不利。" },
              { chip: "SJF 挑最短", to: 2, on: [0, 2], tok: "短", st2: {2: "4–5 先跑"},
                cap: "<b>第 2 拍 · SJF</b>：P1 跑完 t=4，已到达中 P3 服务最短先跑，平均周转降到 5.0。",
                judge: "<b>考场判据</b>：SJF 非剥夺，只在 CPU 空闲时从已到达中挑最短。" },
              { chip: "HRRN 算响应比", to: 2, on: [1, 2, 3], tok: "比", st2: {2: "响应比 3.0 最高"},
                cap: "<b>第 3 拍 · HRRN</b>：t=4 响应比 P2=2.0、P3=3.0、P4=1.5，选 P3；等得越久响应比越高防饥饿。",
                judge: "<b>考场判据</b>：响应比 = (等待+服务)/服务，现算比大小，平局先来先服务。" }
            ] },
          osPV: { title: "信号量 PV · 每拍一个考点",
            st: [["生产者","放产品"],["empty/full","数空位产品"],["缓冲区","mutex 锁"],["消费者","取产品"]],
            beats: [
              { chip: "P(empty) 等空位", to: 1, on: [0, 1], tok: "P", st2: {1: "empty−1"},
                cap: "<b>第 1 拍 · 先 P 同步</b>：生产者先 P(empty) 确认有空位，再 P(mutex) 上锁放产品。",
                judge: "<b>考场判据</b>：<b>先 P 同步、后 P 互斥</b>，写反可能死锁。" },
              { chip: "放产品 V(full)", to: 2, on: [0, 2], tok: "放", st2: {2: "产品+1"},
                cap: "<b>第 2 拍 · 放后释放</b>：V(mutex) 开锁、V(full) 通知消费者有产品了。",
                judge: "<b>考场判据</b>：V 操作 S+1，S≤0 时唤醒一个等待者。" },
              { chip: "消费者 P(full)", to: 3, on: [1, 3], tok: "取", st2: {3: "取走消费"},
                cap: "<b>第 3 拍 · 消费者对称</b>：P(full) 等产品、P(mutex) 上锁取、V(mutex)、V(empty) 还空位。",
                judge: "<b>考场判据</b>：empty=n、full=0、mutex=1，母版三信号量。" },
              { chip: "判一题", to: 2, on: [2], st2: {2: "攥锁等空位=死锁"},
                cap: "<b>第 4 拍 · 判一题</b>：「P(mutex) 与 P(empty) 顺序无所谓。」——<b>错</b>。先锁后等会攥着锁等空位，消费者进不来，死锁。",
                judge: "<b>考场判据</b>：P 顺序是 PV 大题第一扣分点，先同步后互斥。" }
            ] },
          osBanker: { title: "银行家算法 · 每拍一个考点",
            st: [["Available 3 3 2","可用资源"],["P1 Need 1 2 2","先做完"],["P3 P4","依次做完"],["P0 P2","最后完成"]],
            beats: [
              { chip: "算 Need", to: 0, on: [0], tok: "差", st2: {0: "Work 起点"},
                cap: "<b>第 1 拍 · 先算 Need</b>：Need = Max − Allocation，Work 从 Available (3,3,2) 起步。",
                judge: "<b>考场判据</b>：先列表算 Need，再找安全序列。" },
              { chip: "P1 先行归还", to: 1, on: [0, 1], tok: "还", st2: {1: "做完归还"},
                cap: "<b>第 2 拍 · 找可行者</b>：P1 Need(1,2,2)≤Work，先做完归还 Allocation，Work 变 (5,3,2)。",
                judge: "<b>考场判据</b>：谁 Need≤Work 谁先做，做完 Work += 其 Allocation。" },
              { chip: "依次完成", to: 3, on: [2, 3], tok: "序", st2: {3: "安全序列成立"},
                cap: "<b>第 3 拍 · 安全序列</b>：P1→P3→P4→P0→P2 全部完成，当前状态安全。",
                judge: "<b>考场判据</b>：安全序列不唯一，写一条并展示 Work 变化。" },
              { chip: "判一题", to: 0, on: [0], st2: {0: "不安全≠死锁"},
                cap: "<b>第 4 拍 · 判一题</b>：「不安全状态就是死锁。」——<b>错</b>。不安全只是可能死锁，请求判定还要试分配后查安全。",
                judge: "<b>考场判据</b>：请求三步 ≤Need、≤Available、试分配后仍安全。" }
            ] },
          osPage: { title: "分页地址转换 · 每拍一个考点",
            st: [["逻辑地址 2500","页号+偏移"],["页表","2号页→5号框"],["物理地址 5572","5×1024+452"]],
            beats: [
              { chip: "拆页号偏移", to: 0, on: [0], tok: "拆", st2: {0: "页号2 偏移452"},
                cap: "<b>第 1 拍 · 拆</b>：页大小 1KB，2500÷1024 得页号 2、余偏移 452。",
                judge: "<b>考场判据</b>：页号整除、偏移取余，三步第一步。" },
              { chip: "查页表", to: 1, on: [0, 1], tok: "查", st2: {1: "页框 5"},
                cap: "<b>第 2 拍 · 查</b>：2 号页在 5 号页框。偏移不查表、原样照抄。",
                judge: "<b>考场判据</b>：只翻译页号，页内偏移不变。" },
              { chip: "拼物理地址", to: 2, on: [1, 2], tok: "拼", st2: {2: "5572"},
                cap: "<b>第 3 拍 · 拼</b>：物理地址 = 5×1024+452 = 5572。",
                judge: "<b>考场判据</b>：物理 = 页框号×页大小 + 偏移。" },
              { chip: "判一题", to: 1, on: [1], st2: {1: "快表命中一次访存"},
                cap: "<b>第 4 拍 · 判一题</b>：「分页有外碎片。」——<b>错</b>。分页无外碎片，只有最后一页的内碎片。",
                judge: "<b>考场判据</b>：分页内碎片、分段外碎片，别对调。" }
            ] },
          osReplace: { title: "页面置换 · 每拍一个考点",
            st: [["FIFO","踢最早进"],["LRU","踢最久未用"],["OPT","踢最晚再用"]],
            beats: [
              { chip: "FIFO 10 次", to: 0, on: [0], tok: "先", st2: {0: "缺页 10"},
                cap: "<b>第 1 拍 · FIFO</b>：例串 3 框缺页 10 次，可能踢掉常用页，还有 Belady 异常。",
                judge: "<b>考场判据</b>：Belady 异常只发生在 FIFO。" },
              { chip: "LRU 9 次", to: 1, on: [1], tok: "久", st2: {1: "缺页 9"},
                cap: "<b>第 2 拍 · LRU</b>：0 被反复访问保住，缺页 9 次，利用时间局部性。",
                judge: "<b>考场判据</b>：命中要更新 LRU 使用顺序。" },
              { chip: "OPT 7 次", to: 2, on: [2], tok: "晚", st2: {2: "缺页 7 理想"},
                cap: "<b>第 3 拍 · OPT</b>：踢未来最晚用的，缺页最少 7 次，但要预知未来不可实现。",
                judge: "<b>考场判据</b>：OPT 是衡量标准，不是可实现算法。" },
              { chip: "判一题", to: 0, on: [0], st2: {0: "抖动非 FIFO 特有"},
                cap: "<b>第 4 拍 · 判一题</b>：「抖动是 FIFO 特有的。」——<b>错</b>。抖动是页框太少的普遍现象。",
                judge: "<b>考场判据</b>：Belady 是 FIFO 特有，抖动不是。" }
            ] },
          alBinary: { title: "二分查找 · 每拍一个考点",
            st: [["l 左界","闭区间"],["mid 中间","先比它"],["r 右界","闭区间"]],
            beats: [
              { chip: "取 mid 比较", to: 1, on: [0, 1, 2], tok: "中", st2: {1: "a[mid] 比 x"},
                cap: "<b>第 1 拍 · 取中</b>：l≤r 时 mid=(l+r)/2，先拿 a[mid] 与 x 比。",
                judge: "<b>考场判据</b>：前提有序；书版变量 left/right/middle。" },
              { chip: "x 大去右半", to: 2, on: [1, 2], tok: "右", st2: {2: "l=mid+1"},
                cap: "<b>第 2 拍 · 去右半</b>：x&gt;a[mid] 说明目标在右边，l=mid+1 跳过 mid。",
                judge: "<b>考场判据</b>：更新必须 ±1，写 l=mid 会死循环。" },
              { chip: "x 小去左半", to: 0, on: [0, 1], tok: "左", st2: {0: "r=mid−1"},
                cap: "<b>第 3 拍 · 去左半</b>：x&lt;a[mid] 去左半 r=mid−1；相等直接返回 mid。",
                judge: "<b>考场判据</b>：闭区间一套，不混记 l&lt;r 边界版。" },
              { chip: "判一题", to: 1, on: [1], st2: {1: "O(log n)"},
                cap: "<b>第 4 拍 · 判一题</b>：「二分查找复杂度 O(n)。」——<b>错</b>。每步扔一半，O(log n)。",
                judge: "<b>考场判据</b>：1024 个元素最多比约 10 次。" }
            ] },

          ch1parts: { title: "五大部件 · 每拍一个考点",
            st: [["输入设备","接单口"],["主存","仓库"],["控制器","店长"],["运算器","加工台"],["输出设备","出餐口"]],
            beats: [
              { chip: "存储程序", to: 1, on: [0, 1], tok: "存", st2: {1: "程序+数据都在这"},
                cap: "<b>第 1 拍 · 存储程序</b>：键盘送进来的程序和数据，先一起存进主存，店长按顺序来取。",
                judge: "<b>考场判据</b>：冯·诺依曼<b>存储程序</b>——指令和数据以<b>二进制</b>同等地位存放在存储器中。" },
              { chip: "控制器译码", to: 2, on: [2, 1], tok: "令", st2: {2: "取指·译码·发微命令"},
                cap: "<b>第 2 拍 · 控制器译码</b>：控制器从主存取指令、译码、发微命令，指挥各部件协调工作。",
                judge: "<b>考场判据</b>：<b>译码</b>和指挥是<b>控制器</b>的活；运算器只管算，不发号令。" },
              { chip: "运算器算", to: 3, on: [3, 2], tok: "算", st2: {3: "3+4=7"},
                cap: "<b>第 3 拍 · 运算器算</b>：加工台做加法 3+4=7，算术和逻辑运算都归它。",
                judge: "<b>考场判据</b>：<b>控制器＋运算器＝CPU</b>，这是必背的等式。" },
              { chip: "主机=CPU+主存", to: 1, on: [1, 2, 3], tok: "主", st2: {1: "主机里", 2: "主机里", 3: "主机里", 0: "外设·不在主机", 4: "外设·不在主机"},
                cap: "<b>第 4 拍 · 主机＝CPU＋主存</b>：亮着的三块是主机；输入、输出设备是外设，不在主机里。",
                judge: "<b>考场判据</b>：<b>主机＝CPU＋主存</b>；外设＝输入＋输出设备（＋外存）。" },
              { chip: "判一题", to: 4, on: [4], st2: {4: "外设"},
                cap: "<b>第 5 拍 · 判一题</b>：「主机包括 CPU 和输入输出设备。」——<b>错</b>。主机只有 CPU＋主存，输入输出是外设。",
                judge: "<b>考场判据</b>：看到「主机」先想 <b>CPU＋主存</b>，把外设算进去的选项直接划掉。" }
            ] },
          ch2sub: { title: "减法变加法 · 每拍一个考点",
            st: [["减法单","25 − 45"],["取反＋1","−45 变补码"],["加法器","只做加法"],["结果","读真值"]],
            beats: [
              { chip: "只有加法器", to: 0, on: [0, 2], tok: "减", st2: {2: "没有减法器"},
                cap: "<b>第 1 拍 · 只有加法器</b>：店里没有减法器，25−45 不能直接做——减数必须先变身。",
                judge: "<b>考场判据</b>：<b>减法＝补码二进制加法</b>，必考句，问答直接写。" },
              { chip: "取反＋1连符号位", to: 1, on: [1], tok: "变", st2: {1: "11010011"},
                cap: "<b>第 2 拍 · 取反＋1连符号位</b>：−45 连同符号位一起取反再＋1，得补码 11010011。",
                judge: "<b>考场判据</b>：求补码是<b>连符号位取反＋1</b>；只反数值位是原码求反码，差一位就错。" },
              { chip: "符号位参加运算", to: 2, on: [2], tok: "加", st2: {2: "00011001＋11010011"},
                cap: "<b>第 3 拍 · 符号位参加运算</b>：00011001＋11010011＝11101100，最高位的符号位和数值位一起加，不用单独处理。",
                judge: "<b>考场判据</b>：补码加法<b>符号位参加运算</b>，结果的符号位就是真值的符号。" },
              { chip: "异号不溢出", to: 3, on: [3], tok: "果", st2: {3: "11101100 → −20"},
                cap: "<b>第 4 拍 · 异号不溢出</b>：结果符号位 1 是负数，数值取反＋1 得 20，真值 −20。25 和 −45 异号相加，永远不会溢出。",
                judge: "<b>考场判据</b>：<b>异号相加永不溢出</b>；溢出只发生在同号相加、结果符号变反时。" },
              { chip: "判一题", to: 2, on: [2], st2: {2: "符号位一起加"},
                cap: "<b>第 5 拍 · 判一题</b>：「补码加法中符号位不参加运算。」——<b>错</b>。符号位参加运算正是补码好用的原因。",
                judge: "<b>考场判据</b>：补码的优势就是<b>符号位参加运算、加减统一用加法器</b>。" }
            ] },
          ch4addr: { title: "寻址 [BX] · 每拍一个考点",
            st: [["指令","[BX] 这张单"],["BX 寄存器","写着地址 1000H"],["主存 1000H","格子里是操作数"],["操作数","拿到手"]],
            beats: [
              { chip: "方括号=去主存", to: 0, on: [0], tok: "单", st2: {0: "[ ] 表示访存"},
                cap: "<b>第 1 拍 · 方括号＝去主存</b>：单上写 [BX]，方括号表示操作数在存储器里，但地址不在单上，在 BX 里。",
                judge: "<b>考场判据</b>：带方括号的是<b>存储器寻址</b>，答题写全称「存储器寻址的××寻址」。" },
              { chip: "EA=(BX)", to: 1, on: [1], tok: "址", st2: {1: "EA＝1000H"},
                cap: "<b>第 2 拍 · EA＝(BX)</b>：BX 里存的 1000H 是地址，不是操作数本身。有效地址 EA＝(BX)＝1000H。",
                judge: "<b>考场判据</b>：寄存器<b>间接</b>寻址 <b>EA＝(寄存器)</b>；寄存器寻址 EA 就是寄存器本身，别混。" },
              { chip: "访存1次", to: 2, on: [2], tok: "找", st2: {2: "取操作数·访存1次"},
                cap: "<b>第 3 拍 · 访存 1 次</b>：按地址到 1000H 格子取操作数——取数只跑一趟主存。",
                judge: "<b>考场判据</b>：寄存器间接寻址取操作数<b>访存 1 次</b>；间接寻址（地址的地址）要访存 2 次。" },
              { chip: "对照不访存", to: 3, on: [3, 0], tok: "果", st2: {0: "立即=单上是数", 3: "寄存器=数在寄存器"},
                cap: "<b>第 4 拍 · 对照不访存</b>：立即寻址单上就是数本身，寄存器寻址数就在寄存器里——这两种都不访存取数。",
                judge: "<b>考场判据</b>：<b>立即寻址、寄存器寻址不访存</b>（取指不算）；带方括号的才访存。" },
              { chip: "判一题", to: 1, on: [1], st2: {1: "存的是地址"},
                cap: "<b>第 5 拍 · 判一题</b>：「[BX] 中 BX 里存的是操作数。」——<b>错</b>。BX 里存的是操作数的<b>地址</b>，操作数在主存 1000H 里。",
                judge: "<b>考场判据</b>：间接寻址的寄存器里存<b>地址</b>；存操作数本身的是寄存器寻址。" }
            ] },
          ch6cache: { title: "Cache · 每拍一个考点",
            st: [["CPU","店长要料"],["Cache","手边小架"],["主存","楼外仓库"]],
            beats: [
              { chip: "先查Cache", to: 1, on: [0, 1], tok: "找", st2: {1: "CPU与主存之间"},
                cap: "<b>第 1 拍 · 先查 Cache</b>：CPU 要一个数据，先翻手边小架——Cache 在 CPU 与主存之间，速度快、容量小。",
                judge: "<b>考场判据</b>：<b>高速缓存</b>是 CPU 与主存之间的高速小容量存储器，名词解释这样写。" },
              { chip: "不命中去主存", to: 2, on: [2], tok: "拿", st2: {1: "不命中 ✗", 2: "跑一趟仓库"},
                cap: "<b>第 2 拍 · 不命中去主存</b>：小架上没有（不命中），只好跑一趟慢仓库把数据拿回来。",
                judge: "<b>考场判据</b>：查到叫<b>命中</b>、没查到叫<b>不命中</b>；不命中才去主存，命中不用等主存。" },
              { chip: "整块调入·局部性", to: 1, on: [1, 2], tok: "放", st2: {1: "整块放一份"},
                cap: "<b>第 3 拍 · 整块调入 · 局部性</b>：拿回时把整块放一份到小架——刚用过的、附近的数据很快还会用。",
                judge: "<b>考场判据</b>：Cache 靠<b>局部性原理</b>（时间局部性＋空间局部性），所以按<b>块</b>调入。" },
              { chip: "命中不跑主存", to: 1, on: [0, 1], tok: "中", st2: {1: "命中 ✓"},
                cap: "<b>第 4 拍 · 命中不跑主存</b>：再要这个数据，小架上就有，直接拿，不用等慢主存。",
                judge: "<b>考场判据</b>：Cache 补的是 CPU 与主存的<b>速度差</b>，不是容量。" },
              { chip: "判一题", to: 1, on: [1], st2: {1: "补速度·不扩容"},
                cap: "<b>第 5 拍 · 判一题</b>：「Cache 用来扩大主存容量。」——<b>错</b>。扩容量是虚拟存储器的事，Cache 只补速度差。",
                judge: "<b>考场判据</b>：<b>Cache 补速度差，虚拟存储器扩容量</b>——这对最爱考。" }
            ] },
          ch7arb: { title: "总线仲裁（必考）· 每拍一种",
            st: [["设备 A","离仲裁器近"],["设备 B","离仲裁器远"],["仲裁器","交警"],["总线","一条马路"]],
            beats: [
              { chip: "共享必冲突", to: 3, on: [0, 1, 3], tok: "抢", st2: {3: "同一时刻一个发送"},
                cap: "<b>第 1 拍 · 共享必冲突</b>：总线是多个部件共享的一条马路，同一时刻只能一个发送，A、B 同时想用就必须裁决。",
                judge: "<b>考场判据</b>：<b>总线仲裁</b>解决多个部件同时申请总线时<b>谁先用</b>；仲裁一定会考。" },
              { chip: "链式查询", to: 0, on: [0, 2, 3], tok: "近", st2: {0: "近·总是先得", 1: "远·可能饿死"},
                cap: "<b>第 2 拍 · 链式查询</b>：授权信号顺着链传，离仲裁器近的 A 总是先拿到，远的 B 可能长期等不到。",
                judge: "<b>考场判据</b>：链式查询<b>简单、线少，但优先级固定</b>，靠前设备占便宜。" },
              { chip: "计数器定时查询", to: 1, on: [1, 2, 3], tok: "数", st2: {1: "计数器指到谁谁先", 2: "计数器可预置"},
                cap: "<b>第 3 拍 · 计数器定时查询</b>：仲裁器里的计数器轮流报号，指到谁谁先用，这次轮到 B——先后可以改。",
                judge: "<b>考场判据</b>：计数器定时查询<b>优先级可变</b>（计数器初值可预置），这是它区别于链式的点。" },
              { chip: "独立请求", to: 2, on: [0, 1, 2], tok: "快", st2: {0: "一对请求/授权线", 1: "一对请求/授权线", 2: "判得最快"},
                cap: "<b>第 4 拍 · 独立请求</b>：每个设备一对专属的请求/授权线直达仲裁器，交警一眼判完，不用顺链传。",
                judge: "<b>考场判据</b>：独立请求<b>响应最快，但线最多</b>；三种仲裁优缺点成组记。" },
              { chip: "判一题", to: 2, on: [2], st2: {2: "链式=固定"},
                cap: "<b>第 5 拍 · 判一题</b>：「链式查询的优先级可以改变。」——<b>错</b>。链式优先级固定；可变的是计数器定时查询。",
                judge: "<b>考场判据</b>：<b>链式固定、计数器可变、独立请求最快线最多</b>，一句话判完三种。" }
            ] },
          ch7int: { title: "中断 · 每拍一个考点",
            st: [["当前程序","正在炒菜"],["外设","门口按铃"],["断点","记事本"],["服务程序","先处理门口"]],
            beats: [
              { chip: "不用干等", to: 0, on: [0], tok: "炒", st2: {0: "外设没就绪也先做别的"},
                cap: "<b>第 1 拍 · 不用干等</b>：CPU 执行当前程序，外设慢慢准备，不用停下来等它——这是中断省时间的地方。",
                judge: "<b>考场判据</b>：中断让 CPU 与外设<b>并行工作</b>，不用查询等待。" },
              { chip: "做完当前指令才响应", to: 1, on: [0, 1], tok: "铃", st2: {0: "先做完这一条", 1: "发中断请求"},
                cap: "<b>第 2 拍 · 做完当前指令才响应</b>：门铃响了，CPU 不立刻停——先把手头这条指令做完，才转去响应。",
                judge: "<b>考场判据</b>：CPU 在<b>当前指令执行完</b>后才响应中断，不是请求一到就停。" },
              { chip: "关中断·存断点", to: 2, on: [2], tok: "记", st2: {2: "存 PC/PSW"},
                cap: "<b>第 3 拍 · 关中断 · 存断点</b>：响应时先关中断、把断点（PC/PSW）记进记事本，免得回来找不到炒到哪。",
                judge: "<b>考场判据</b>：中断响应要<b>关中断、保存断点</b>（PC 和 PSW），顺序别漏。" },
              { chip: "屏蔽字", to: 3, on: [3], tok: "处", st2: {3: "屏蔽字决定理不理"},
                cap: "<b>第 4 拍 · 屏蔽字</b>：转去执行服务程序；这期间再有铃响，屏蔽字决定哪些暂时不理、哪些能打断进来。",
                judge: "<b>考场判据</b>：<b>屏蔽字</b>决定哪些中断请求暂时不响应；优先级高的可屏蔽低的。" },
              { chip: "返回断点", to: 0, on: [0], tok: "续", st2: {0: "接着原来的做"},
                cap: "<b>第 5 拍 · 返回断点</b>：处理完按记事本返回断点，接着原来的程序做，像没被打断一样。",
                judge: "<b>考场判据</b>：中断处理完<b>返回断点</b>继续原程序；断点存的是下一条指令地址。" },
              { chip: "判一题", to: 1, on: [1], st2: {1: "请求≠立刻停"},
                cap: "<b>第 6 拍 · 判一题</b>：「中断请求一到，CPU 立刻停止当前指令。」——<b>错</b>。要等当前指令执行完才响应。",
                judge: "<b>考场判据</b>：响应时机是<b>指令结束时</b>；DMA 周期挪用才是抢总线，别混。" }
            ] },
          ch7dma: { title: "DMA · 每拍一个考点",
            st: [["CPU","店长"],["DMA","搬运工"],["外设（磁盘）","一大批货"],["主存","仓库"]],
            beats: [
              { chip: "预处理", to: 1, on: [0, 1], tok: "令", st2: {0: "只下单", 1: "接源/目的/个数"},
                cap: "<b>第 1 拍 · 预处理</b>：CPU 只告诉 DMA 源地址、目的地址、搬多少，然后去干别的——只参与开头。",
                judge: "<b>考场判据</b>：DMA 三阶段<b>预处理→数据传送→后处理</b>，CPU 只参与头尾。" },
              { chip: "周期挪用", to: 2, on: [1, 2], tok: "搬", st2: {0: "让一拍·照常做事", 1: "接管总线"},
                cap: "<b>第 2 拍 · 周期挪用</b>：DMA 接管总线搬货；和 CPU 争主存时 DMA 优先，CPU 让出一个存取周期，照样做自己的事。",
                judge: "<b>考场判据</b>：争主存时 <b>DMA 优先</b>，CPU 让一拍叫<b>周期挪用</b>。" },
              { chip: "直达主存不经CPU", to: 3, on: [2, 3], tok: "达", st2: {3: "数据直达", 0: "不逐字搬运"},
                cap: "<b>第 3 拍 · 直达主存不经 CPU</b>：磁盘数据直达仓库，整批搬完 CPU 一次都没插手——这正是 DMA 快的原因。",
                judge: "<b>考场判据</b>：DMA 数据<b>外设↔主存直达，不经过 CPU</b>；中断方式才要 CPU 逐字搬。" },
              { chip: "后处理", to: 0, on: [1, 0], tok: "报", st2: {1: "发中断通知", 0: "检查结果"},
                cap: "<b>第 4 拍 · 后处理</b>：搬完 DMA 发中断通知 CPU，CPU 检查结果——只参与结尾。",
                judge: "<b>考场判据</b>：DMA 结束靠<b>中断</b>通知 CPU 做后处理，DMA 和中断配合使用。" },
              { chip: "判一题", to: 1, on: [1], st2: {1: "CPU不逐字搬"},
                cap: "<b>第 5 拍 · 判一题</b>：「DMA 传送中 CPU 逐字搬运数据。」——<b>错</b>。逐字搬运的是中断方式；DMA 里 CPU 只管头尾。",
                judge: "<b>考场判据</b>：<b>DMA 整批直达、中断逐字经 CPU</b>，这对对照最爱考。" }
            ] }
        };
        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.querySelectorAll(".scene[data-scene]").forEach(function (root) {
          var cfg = SCENES[root.dataset.scene];
          if (!cfg) return;
          /* 判题不属于流程：从动画拍子里拿出来，单独放在动画下面，不播、不飞问号 */
          var quiz = null;
          cfg.beats = cfg.beats.filter(function (b) {
            if (b.chip === "判一题") { quiz = b; return false; }
            return true;
          });
          root.innerHTML =
            '<div class="scene-head"><b>动画看一遍</b><span>' + cfg.title + "</span></div>" +
            '<div class="scene-stage">' +
              cfg.st.map(function (s) { return '<div class="scene-st" tabindex="0" role="button" aria-haspopup="dialog" aria-label="' + esc(s[0] + "，点开讲解") + '"><b>' + s[0] + "</b><small>" + s[1] + "</small></div>"; }).join("") +
              '<svg class="scene-route" aria-hidden="true"><path d=""/></svg>' +
              '<div class="scene-tok"><span class="tok-in"></span></div></div>' +
            '<div class="scene-cap" aria-live="polite">每拍一步，拍名就是考场要认的词。</div>' +
            '<div class="anim-judge" aria-live="polite"></div>' +
            '<div class="anim-prog" aria-hidden="true"><i></i></div>' +
            '<div class="beat-ctrl"><button class="beat-play" type="button">▶ 播放一遍</button>' +
              cfg.beats.map(function (b, i) { return '<button class="beat-chip" type="button" data-beat="' + i + '">' + (i + 1) + " " + b.chip + "</button>"; }).join("") +
            "</div>" +
            (quiz ? '<div class="anim-quiz"><span class="anim-quiz-k">易错判断</span><p>' +
              quiz.cap.replace(/^<b>第 \d+ 拍 · 判一题<\/b>：/, "") + "</p>" +
              (quiz.judge ? '<div class="anim-judge show">' + quiz.judge + "</div>" : "") + "</div>" : "");
          var stage = root.querySelector(".scene-stage"),
              sts = Array.prototype.slice.call(root.querySelectorAll(".scene-st")),
              tok = root.querySelector(".scene-tok"), tokIn = root.querySelector(".tok-in"),
              route = root.querySelector(".scene-route path"),
              cap = root.querySelector(".scene-cap"), judge = root.querySelector(".anim-judge"), prog = root.querySelector(".anim-prog i"),
              playBtn = root.querySelector(".beat-play"),
              chips = Array.prototype.slice.call(root.querySelectorAll(".beat-chip")),
              cur = -1, playing = false, timer = 0, raf = 0, touched = false, pos = null, finished = false;

          /* 落点：站点右上角徽章位，不压站名 */
          function badge(i) {
            var el = sts[cfg.beats[i].to];
            return { x: el.offsetLeft + el.offsetWidth - 6, y: el.offsetTop + 4 };
          }
          function setPos(p) { pos = p; tok.style.left = p.x + "px"; tok.style.top = p.y + "px"; }
          function dwell(c) {
            var n = c.replace(/<[^>]+>/g, "").length;
            return Math.max(1350, Math.min(n * 30, 2100));
          }
          /* 路线画成弧线：同排向上拱，换行斜着弓过去，不穿过中间站名 */
          function arcCtrl(a, b) {
            var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            var dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
            if (dist < 4) return { x: mx, y: my - 36, dist: 0 };
            var lift = Math.max(20, Math.min(dist * 0.22, 46));
            var px = -dy / dist, py = dx / dist;
            if (py > 0) { px = -px; py = -py; } /* 弓朝上 */
            return { x: mx + px * lift, y: my + py * lift, dist: dist };
          }
          function drawRoute(a, b, c) {
            route.setAttribute("viewBox", "0 0 " + stage.clientWidth + " " + stage.clientHeight);
            route.setAttribute("d", "M" + a.x + " " + a.y + " Q" + c.x + " " + c.y + " " + b.x + " " + b.y);
            route.classList.remove("show");
            void route.getBoundingClientRect();
            route.classList.add("show");
          }
          function arrive(i) {
            tok.classList.remove("arrive"); void tok.offsetWidth; tok.classList.add("arrive");
            var el = sts[cfg.beats[i].to];
            el.classList.remove("arrive"); void el.offsetWidth; el.classList.add("arrive");
          }
          /* 返回这一拍移动耗时，播放节奏 = 移动 + 阅读停顿 */
          function show(i) {
            cur = i;
            var b = cfg.beats[i];
            stage.classList.add("has-on");
            sts.forEach(function (el, j) { el.classList.toggle("on", b.on.indexOf(j) >= 0); });
            chips.forEach(function (c, j) {
              c.classList.toggle("on", j === i);
              c.classList.toggle("done", j < i);
            });
            cap.innerHTML = b.cap;
            judge.innerHTML = b.judge || "";
            judge.classList.toggle("show", !!b.judge);
            sts.forEach(function (el, j) {
              var sm = el.querySelector("small"), ov = b.st2 && b.st2[j];
              sm.textContent = ov || cfg.st[j][1];
              sm.classList.toggle("state", !!ov);
            });
            cap.classList.remove("cap-in"); void cap.offsetWidth; cap.classList.add("cap-in");
            prog.style.width = ((i + 1) / cfg.beats.length * 100) + "%";
            tokIn.textContent = b.tok;
            tok.classList.remove("arrive");
            cancelAnimationFrame(raf);
            var dest = badge(i);
            if (reduce || !pos) { /* 首拍原地淡入，不从角落飞进来 */
              route.classList.remove("show");
              setPos(dest);
              tok.classList.add("show");
              if (!reduce) arrive(i);
              return 0;
            }
            var from = { x: pos.x, y: pos.y }, ctrl = arcCtrl(from, dest);
            drawRoute(from, dest, ctrl);
            tok.classList.add("show");
            var dur = ctrl.dist < 4 ? 520 : Math.max(500, Math.min(ctrl.dist * 2.2, 880));
            var t0 = null;
            function frame(ts) {
              if (t0 === null) t0 = ts;
              var t = Math.min((ts - t0) / dur, 1);
              var e = 1 - Math.pow(1 - t, 4), u = 1 - e; /* iOS 滑行：快起步、长减速落定 */
              setPos({
                x: u * u * from.x + 2 * u * e * ctrl.x + e * e * dest.x,
                y: u * u * from.y + 2 * u * e * ctrl.y + e * e * dest.y
              });
              if (t < 1) raf = requestAnimationFrame(frame);
              else arrive(i);
            }
            raf = requestAnimationFrame(frame);
            return dur;
          }
          function setPlaying(on) {
            playing = on;
            playBtn.textContent = on ? "⏸ 暂停" :
              (cur >= 0 && cur < cfg.beats.length - 1 ? "▶ 继续播放" : "▶ 播放一遍");
          }
          function stopPlay() { clearTimeout(timer); cancelAnimationFrame(raf); }
          function playFrom(i) {
            if (i === 0) finished = false;
            setPlaying(true);
            var travel = show(i);
            clearTimeout(timer);
            timer = setTimeout(function () {
              if (!playing) return;
              if (i < cfg.beats.length - 1) playFrom(i + 1);
              else { finished = true; setPlaying(false); playBtn.textContent = "↻ 再看一遍"; }
            }, reduce ? 2400 : travel + dwell(cfg.beats[i].cap + (cfg.beats[i].judge || "")));
          }
          playBtn.addEventListener("click", function () {
            touched = true;
            if (playing) { stopPlay(); setPlaying(false); return; }
            playFrom(cur >= 0 && cur < cfg.beats.length - 1 && playBtn.textContent.indexOf("继续") >= 0 ? cur : 0);
          });
          chips.forEach(function (c) {
            c.addEventListener("click", function () {
              touched = true;
              stopPlay(); setPlaying(false);
              show(+c.dataset.beat);
              playBtn.textContent = "▶ 播放一遍";
            });
          });
          window.addEventListener("resize", function () {
            if (cur >= 0) { cancelAnimationFrame(raf); route.classList.remove("show"); setPos(badge(cur)); }
          });
          if ("IntersectionObserver" in window) {
            if (!reduce) {
              var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                  if (e.isIntersecting && !touched && !finished && !playing) {
                    playFrom(cur < 0 ? 0 : cur);
                  }
                });
              }, { threshold: 0.18 });
              io.observe(root);
            }
            var ioPause = new IntersectionObserver(function (entries) {
              entries.forEach(function (e) {
                if (!e.isIntersecting && playing) { stopPlay(); setPlaying(false); }
              });
            }, { threshold: 0.08 });
            ioPause.observe(root);
          }
        });
      })();

      /* 学习路线进度导航 */
      (function () {
        var links = document.querySelectorAll("#routeNav a[data-sec]");
        var order = ["ch3-parts","ch3-dp","ch3-cycle","ch3-micro","ch3-ctrl","ch3-memo"];
        function setOn(id) {
          links.forEach(function (a) { a.classList.toggle("on", a.dataset.sec === id); });
          var names = ["① 认识组件","② 指令怎么跑","③ 周期时序","④ 微程序","⑤ 对比编码","⑥ 自测汇总","⑦ 考前速记"];
          var i = order.indexOf(id);
          $("rnProg").textContent = "第 " + (i + 1) + " / 6 步";
          $("rnBar").style.width = ((i + 1) / 7 * 100) + "%";
          $("rnNext").innerHTML = "现在：" + names[i] + (i < 6 ? "　<span>下一步 → " + names[i + 1] + "</span>" : "　<span>最后一步，扫完就过关</span>");
        }
        setOn("ch3-parts");
        if ("IntersectionObserver" in window) {
          var obs = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) { if (e.isIntersecting) setOn(e.target.id); });
          }, { rootMargin: "-30% 0px -55% 0px" });
          order.forEach(function (id) { var el = $(id); if (el) obs.observe(el); });
        }
      })();

      /* ================= 第3章：数据通路分步聚焦 SUB R2,R3 =================
         一拍只看一条数据流：谁送出 → 经过哪 → 谁收下；其余寄存器淡化。
         具体数：指令在 2000H，R2=9，R3=4，结果 R2=5。六拍顺序即考试微操作序列。 */
      var REG_DEFS = [
        ["PC", "下一条地址"], ["MAR", "访存地址"], ["MDR", "读写数据"], ["IR", "当前指令"],
        ["R2", "被减数→结果"], ["R3", "减数"], ["A", "暂存"], ["C", "暂存结果"]
      ];
      var SIG_MEAN = {
        "PC_OUT": "打开 PC 的三态门，把地址送上内部总线",
        "CP_MAR": "让 MAR 把总线上的地址收下",
        "E_MAR": "MAR 把地址送上地址总线",
        "RD": "控制总线告诉主存：按 MAR 的地址读",
        "+1 / C=B": "ALU 做 PC+1（B 端直通加 1）",
        "CP_C": "让暂存器 C 把 ALU 的结果收下",
        "C_OUT": "打开 C 的三态门，把值送上内部总线",
        "CP_PC": "让 PC 把新地址收下",
        "S_MDR": "主存读出的指令经数据总线打入 MDR",
        "MDR_OUT": "打开 MDR 的三态门，把指令送上内部总线",
        "CP_IR": "让 IR 把指令收下，准备译码",
        "R2_OUT": "打开 R2 的三态门，把 9 送上内部总线",
        "CP_A": "让暂存器 A 把 9 收下",
        "R3_OUT": "打开 R3 的三态门，把 4 送上内部总线、进 ALU 的 B 端",
        "SUB": "让 ALU 做减法：A 里的 9 减总线上的 4",
        "CP_R2": "让 R2 把结果 5 收下"
      };
      var DP_STEPS = [
        { phase: "取指 ①", plain: "先把「去哪取指令」的地址抄好，顺手算好下一条的地址。",
          eq: "(PC) → MAR，(PC)+1 → C",
          sigs: ["PC_OUT", "CP_MAR", "E_MAR", "RD", "+1 / C=B", "CP_C"],
          regs: { PC: "2000H", MAR: "2000H", MDR: "—", IR: "—", R2: "9", R3: "4", A: "—", C: "2001H" },
          changed: ["MAR", "C"],
          text: "PC 里是这条指令的地址 2000H，经内部总线送进 MAR，再由 E_MAR 送上地址总线去主存取指令；同时 ALU 把 2000H 加 1 得 2001H，<b>先暂存 C</b>。为什么不一步写回 PC？这一拍 PC 的旧值正经总线送 MAR，新值只能先放 C，下一拍再送回。" },
        { phase: "取指 ②", plain: "下一条地址写回 PC，指令从主存送到 MDR。",
          eq: "(C) → PC，M[MAR] → MDR",
          sigs: ["C_OUT", "CP_PC", "S_MDR"],
          regs: { PC: "2001H", MAR: "2000H", MDR: "SUB R2,R3", IR: "—", R2: "9", R3: "4", A: "—", C: "2001H" },
          changed: ["PC", "MDR"],
          text: "C 里的 2001H 经内部总线送回 PC：PC 现在指向<b>下一条</b>指令，这条还没执行完，书签先夹到下一页。同时主存按 MAR 的 2000H 读出指令 SUB R2,R3，经数据总线送进 MDR。" },
        { phase: "取指 ③", plain: "指令交到 IR 手里，店长看清外卖单，取指结束。",
          eq: "(MDR) → IR",
          sigs: ["MDR_OUT", "CP_IR"],
          regs: { PC: "2001H", MAR: "2000H", MDR: "SUB R2,R3", IR: "SUB R2,R3", R2: "9", R3: "4", A: "—", C: "2001H" },
          changed: ["IR"],
          text: "指令经内部总线送 IR，取指完成。IR 的操作码送控制器内的指令译码器：认出是 SUB、两个操作数都在寄存器里，控制信号发生器准备发执行口令。<b>取指三步每条指令都一样，背死。</b>" },
        { phase: "执行 ④", plain: "先把被减数 9 搬到加工台边上的暂存器 A。",
          eq: "(R2) → A",
          sigs: ["R2_OUT", "CP_A"],
          regs: { PC: "2001H", MAR: "2000H", MDR: "SUB R2,R3", IR: "SUB R2,R3", R2: "9", R3: "4", A: "9", C: "2001H" },
          changed: ["A"],
          text: "单总线一拍只能传一个数据，两个操作数必须分拍：<b>被减数 R2=9 先入暂存器 A</b>（A 直连 ALU 的一个输入端）。漏写这一步、或先入减数 R3，都是主要丢分点。" },
        { phase: "执行 ⑤", plain: "减数 4 上总线，ALU 算 9−4=5，结果先放 C。",
          eq: "(A) − (R3) → C",
          sigs: ["R3_OUT", "SUB", "CP_C"],
          regs: { PC: "2001H", MAR: "2000H", MDR: "SUB R2,R3", IR: "SUB R2,R3", R2: "9", R3: "4", A: "9", C: "5" },
          changed: ["C"],
          text: "A 里的 9 直下 ALU 的 A 端，R3=4 经内部总线送 ALU 的 B 端，ALU 做 9−4=5，结果从 C 端<b>落暂存器 C</b>。结果不能直接写回 R2，因为这一拍总线被 R3 占着。" },
        { phase: "执行 ⑥", plain: "结果 5 写回 R2，这条指令做完，回到取指。",
          eq: "(C) → R2",
          sigs: ["C_OUT", "CP_R2"],
          regs: { PC: "2001H", MAR: "2000H", MDR: "SUB R2,R3", IR: "SUB R2,R3", R2: "5", R3: "4", A: "9", C: "5" },
          changed: ["R2"],
          text: "5 经 C_OUT 上内部总线、写回 R2，SUB R2,R3 执行完。PC 早已指向 2001H，回到取指取下一条，循环继续。<b>每拍只开一个三态门</b>——这就是单总线微操作序列的全部逻辑。" }
      ];
      /* 每拍的数据流：一行一条，考试够用，不画整机连线图 */
      var DP_VIS = [
        [ { from: "PC", fv: "2000H", via: "内部总线", to: "MAR", tv: "收下 2000H" },
          { from: "PC", fv: "2000H", via: "ALU 算 +1", to: "C", tv: "先放 2001H" } ],
        [ { from: "C", fv: "2001H", via: "内部总线", to: "PC", tv: "指向下一条" },
          { from: "主存 [2000H]", fv: "SUB R2,R3", via: "数据总线", to: "MDR", tv: "收下指令" } ],
        [ { from: "MDR", fv: "SUB R2,R3", via: "内部总线", to: "IR", tv: "当前指令" } ],
        [ { from: "R2", fv: "9（被减数）", via: "内部总线", to: "A", tv: "先入 A" } ],
        [ { from: "A 里 9 ＋ R3 里 4", fv: "两个操作数", via: "ALU 做减法 9−4", to: "C", tv: "结果 5" } ],
        [ { from: "C", fv: "5", via: "内部总线", to: "R2", tv: "写回 5 ✓" } ]
      ];
      var dpIdx = 0, dpTimer = null;
      function renderDP() {
        var st = DP_STEPS[dpIdx];
        $("dpPhase").textContent = st.phase + (dpIdx < 3 ? " · 取指（每条指令都一样）" : " · 执行 SUB");
        $("dpCount").textContent = "第 " + (dpIdx + 1) + " / " + DP_STEPS.length + " 拍";
        $("dpPlain").textContent = st.plain;
        $("dpEq").textContent = st.eq;
        $("dpStage").innerHTML = DP_VIS[dpIdx].map(function (r) {
          return '<div class="f-row">' +
            '<div class="f-box src"><div class="f-n">' + r.from + '</div><div class="f-v">' + r.fv + "</div></div>" +
            '<div class="f-track"><div class="f-via">经过' + r.via + '</div><div class="f-line"><span class="f-packet"></span></div></div>' +
            '<div class="f-box dst"><div class="f-n">' + r.to + '</div><div class="f-v">' + r.tv + "</div></div></div>";
        }).join("");
        $("dpText").innerHTML = st.text;
        $("regPanel").innerHTML = REG_DEFS.map(function (r) {
          var chg = st.changed.indexOf(r[0]) >= 0;
          return '<div class="reg-chip' + (chg ? " changed" : "") + '" title="' + r[1] + '">' +
            '<div class="r-n">' + r[0] + (chg ? " · 刚变" : "") + '</div><div class="r-v">' + st.regs[r[0]] + "</div></div>";
        }).join("");
        $("sigPanel").innerHTML = st.sigs.map(function (sg) {
          return '<div class="sig-item"><span class="sig">' + sg + "</span><span>" + (SIG_MEAN[sg] || "") + "</span></div>";
        }).join("");
        var prog = $("dpProgress");
        prog.innerHTML = "";
        DP_STEPS.forEach(function (s2, i) {
          var b = document.createElement("button");
          b.className = "dp-event" + (i === dpIdx ? " now" : i < dpIdx ? " done" : "");
          b.innerHTML = '<span class="ev-n">' + (i < dpIdx ? "✓ " : "") + s2.phase +
            '</span><span class="ev-eq">' + s2.eq + "</span>";
          b.setAttribute("aria-label", "跳到" + s2.phase + "：" + s2.eq);
          b.addEventListener("click", function () { stopDPPlay(); dpIdx = i; renderDP(); });
          prog.appendChild(b);
        });
        $("dpPrev").disabled = dpIdx === 0;
        $("dpNext").disabled = dpIdx === DP_STEPS.length - 1;
        $("dpNext").textContent = dpIdx === DP_STEPS.length - 1 ? "走完了 ✓" : "下一步 →";
      }
      function stopDPPlay() {
        if (dpTimer) { clearInterval(dpTimer); dpTimer = null; $("dpPlay").textContent = "▶ 自动走一遍"; }
      }
      $("dpPrev").addEventListener("click", function () { stopDPPlay(); dpIdx = Math.max(0, dpIdx - 1); renderDP(); });
      $("dpNext").addEventListener("click", function () { stopDPPlay(); dpIdx = Math.min(DP_STEPS.length - 1, dpIdx + 1); renderDP(); });
      $("dpPlay").addEventListener("click", function () {
        if (dpTimer) { stopDPPlay(); return; }
        dpIdx = 0; renderDP();
        this.textContent = "⏸ 停";
        dpTimer = setInterval(function () {
          if (dpIdx >= DP_STEPS.length - 1) { stopDPPlay(); return; }
          dpIdx++; renderDP();
        }, 2900);
      });
      renderDP();

      /* ================= 第3章：六周期情形 ================= */
      var CYCLES = [["FT", "取指", true], ["ST", "取源操作数", false], ["DT", "取目的操作数", false], ["ET", "执行", true], ["IT", "中断响应", false], ["DMAT", "DMA传送", false]];
      var cycRow = $("cycRow");
      CYCLES.forEach(function (c) {
        var d = document.createElement("div");
        d.className = "cyc"; d.id = "cyc-" + c[0];
        d.innerHTML = "<b>" + c[0] + "</b><small>" + c[1] + (c[2] ? " · 必有" : " · 按需") + "</small>";
        cycRow.appendChild(d);
      });
      var SCENS = [
        { name: "寄存器双操作数 SUB R2,R3", on: ["FT", "ET"], text: "操作数都在寄存器里，不用访存取数：<b>只有 FT＋ET</b>，不需要 ST、DT。取指后直接执行。" },
        { name: "一个操作数在主存", on: ["FT", "ST", "ET"], text: "源操作数在主存，要多一个 <b>ST 取源操作数周期</b>去访存。取几个存储器操作数，就有几个取数周期。" },
        { name: "两个操作数都在主存", on: ["FT", "ST", "DT", "ET"], text: "源、目的都在主存：<b>ST 和 DT 都出现</b>，再进 ET 执行。" },
        { name: "执行完有中断请求", on: ["FT", "ET", "IT"], text: "指令结束时响应中断，进入 <b>IT 中断响应周期</b>；IT 结束后进 FT，取中断服务程序的第一条指令——<b>不是进 DMAT</b>，名单里 DMAT 排在 IT 后只是书上列序。不是每条指令都含 IT。" },
        { name: "DMA 传送数据", on: ["DMAT"], text: "<b>DMAT</b> 中 CPU 只管头尾：先初始化 DMA 控制器，传送时交出总线，由 DMA 控制器控制数据在外设 ↔ 主存之间直达，传完发中断让 CPU 收尾；对 CPU 是空操作周期。<b>DMAT 由 DMA 请求触发、偷周期插入，一般不接在 IT 后面</b>；两者同时等着时通常 DMA 优先。CPU 亲自逐字搬运的是中断方式，不是 DMA。" }
      ];
      var scenRow = $("scenRow");
      function renderScen(i) {
        scenRow.querySelectorAll("button").forEach(function (b, j) { b.className = j === i ? "on" : ""; });
        CYCLES.forEach(function (c) {
          $("cyc-" + c[0]).className = "cyc" + (SCENS[i].on.indexOf(c[0]) >= 0 ? " on" : " off");
        });
        $("scenText").innerHTML = SCENS[i].text;
      }
      SCENS.forEach(function (s, i) {
        var b = document.createElement("button");
        b.textContent = s.name;
        b.addEventListener("click", function () { renderScen(i); });
        scenRow.appendChild(b);
      });
      renderScen(0);
      document.querySelectorAll(".nest .lvl").forEach(function (b) {
        b.addEventListener("click", function () {
          document.querySelectorAll(".nest .lvl").forEach(function (x) { x.classList.remove("on"); });
          b.classList.add("on");
        });
      });

      /* MIPS / 字段编码小计算器 */
      function calcMIPS() {
        var fRaw = $("freqIn").value.trim(), cRaw = $("cpiIn").value.trim();
        var f = Number(fRaw), c = Number(cRaw);
        if (!fRaw || !cRaw || !isFinite(f) || !isFinite(c) ||
            f < 0.001 || f > 100000 || c < 0.01 || c > 100000) {
          $("mipsOut").textContent = "主频和每指令时钟数都要填正数，别填太夸张：主频按 MHz 填，比如 8、16、4000。";
          return;
        }
        function fmt(n) { return Number(n.toPrecision(6)).toString(); }
        var t = 1 / f, ic = c * t, mips = f / c;
        $("mipsOut").textContent = "时钟周期 T = 1/" + fmt(f) + "MHz = " + fmt(t) +
          "μs；指令周期 = " + fmt(c) + "×T = " + fmt(ic) +
          "μs；速度 = " + fmt(mips) + " MIPS";
      }
      $("mipsGo").addEventListener("click", calcMIPS);
      calcMIPS();
      function calcSig() {
        var raw = $("sigIn").value.trim(), n = Number(raw);
        if (!raw || !isFinite(n) || Math.floor(n) !== n || n < 1 || n > 1000000) {
          $("sigOut").textContent = "填 1–1000000 的整数，比如 7、8、10。";
          return;
        }
        var bits = Math.ceil(Math.log2(n + 1));
        $("sigOut").textContent = n + " 个互斥信号 + 1 种「不发信号」= " + (n + 1) + " 种状态 → 字段 " + bits +
          " 位（2^" + bits + " = " + Math.pow(2, bits) + " 种状态" + (Math.pow(2, bits - 1) < n + 1 ? "，2^" + (bits - 1) + " = " + Math.pow(2, bits - 1) + " 不够" : "") + "）";
      }
      $("sigGo").addEventListener("click", calcSig);
      calcSig();

      /* ================= 第3章：微程序流程 ================= */
      var HIER = [
        ["机器指令", "存在主存，程序员写的那条，如 SUB R2,R3"],
        ["微程序", "有序的微指令序列，存在控存，解释执行一条机器指令"],
        ["微指令", "控存里的一串二进制控制代码，实现某一步，一个微周期发一组微命令"],
        ["微命令", "控制器发出的控制信号，如 R2out、Ain"],
        ["微操作", "微命令控制实现的最基本动作，如 (R2)→A"]
      ];
      var hierBox = $("hierBox");
      HIER.forEach(function (h, i) {
        if (i > 0) { var a = document.createElement("div"); a.className = "arrow"; a.textContent = "↓ 由它组成 / 发出"; hierBox.appendChild(a); }
        var d = document.createElement("div");
        d.className = "hrow"; d.id = "hier-" + i;
        d.innerHTML = "<b>" + h[0] + "</b><span>" + h[1] + "</span>";
        hierBox.appendChild(d);
      });
      var MF_STEPS = [
        { on: 0, text: "<b>第1步：取指。</b>取指微程序首地址送 μPC，逐条从控存取微指令、发微命令，把机器指令从主存取进 IR（就是上面数据通路的取指三拍）。" },
        { on: 1, text: "<b>第2步：找微程序。</b>取指的最后一条微指令按操作码映像，形成这条指令的微程序首地址，送 μPC。一条机器指令对应一段微程序——关系必考，别写反成一条微指令对应一条机器指令。" },
        { on: 2, text: "<b>第3步：逐条取微指令。</b>从控存取出一条微指令送入微指令寄存器。它是二进制编码的控制字：控制信号字段决定发哪些微命令，分支字段决定下一条去哪。" },
        { on: 3, text: "<b>第4步：发一组微命令。</b>这条微指令在一个微周期内同时发出一组微命令，如 R2out＋Ain。微命令是信号。" },
        { on: 4, text: "<b>第5步：完成微操作。</b>微命令让部件做最基本动作，如 (R2)→A。微操作是动作，与微命令一一对应。" },
        { on: 1, text: "<b>第6步：下一条，直到做完。</b>顺序取下一条微指令（有分支时由判别字段与状态条件决定地址），微程序全部走完，这条机器指令才执行完；然后指回取指微程序首地址，取下一条机器指令。" }
      ];
      var mfIdx = 0, mfTimer = null;
      function renderMF() {
        HIER.forEach(function (_, i) { $("hier-" + i).className = "hrow" + (i === MF_STEPS[mfIdx].on ? " on" : ""); });
        $("mfText").innerHTML = MF_STEPS[mfIdx].text + " <span style='color:var(--muted)'>（" + (mfIdx + 1) + "/" + MF_STEPS.length + "）</span>";
        $("mfPrev").disabled = mfIdx === 0;
        $("mfNext").disabled = mfIdx === MF_STEPS.length - 1;
        $("mfNext").textContent = mfIdx === MF_STEPS.length - 1 ? "走完了 ✓" : "下一步 →";
      }
      function stopMFPlay() {
        if (mfTimer) {
          clearInterval(mfTimer);
          mfTimer = null;
          $("mfPlay").textContent = "▶ 自动走一遍";
        }
      }
      $("mfPrev").addEventListener("click", function () { stopMFPlay(); mfIdx = Math.max(0, mfIdx - 1); renderMF(); });
      $("mfNext").addEventListener("click", function () { stopMFPlay(); mfIdx = Math.min(MF_STEPS.length - 1, mfIdx + 1); renderMF(); });
      $("mfPlay").addEventListener("click", function () {
        if (mfTimer) { stopMFPlay(); return; }
        mfIdx = 0; renderMF();
        this.textContent = "⏸ 停";
        mfTimer = setInterval(function () {
          if (mfIdx >= MF_STEPS.length - 1) { stopMFPlay(); return; }
          mfIdx++; renderMF();
        }, 1800);
      });
      renderMF();

      /* ================= 移位工作区 ================= */
      var shiftKind = "arithR", shiftBits = "10011100", shiftOrig = "10011100", shiftCF = null, shiftCount = 0, shiftHistory = [];
      var SHIFT_INFO = {
        logicL: { name: "逻辑左移", rule: "<b>逻辑左移：</b>不管符号，所有位左移一位，最高位移出进 CF，最低位补 0。" },
        logicR: { name: "逻辑右移", rule: "<b>逻辑右移：</b>不管符号，所有位右移一位，最低位移出进 CF，最高位补 0。" },
        arithL: { name: "算术左移", rule: "<b>算术左移：不保留符号位。</b>符号位跟着左移、最低位补 0，移出的位进 CF。结果和逻辑左移一样；移完变号就是溢出。" },
        arithR: { name: "算术右移", rule: "<b>算术右移：保留符号位。</b>所有位右移一位，最高位补符号位本身（负数补 1、正数补 0），最低位移出进 CF。相当于有符号数除以 2。" }
      };
      function signedVal(bits) { var v = parseInt(bits, 2); return bits[0] === "1" ? v - 256 : v; }
      function renderShift() {
        var info = SHIFT_INFO[shiftKind];
        $("shiftRule").innerHTML = info.rule;
        var html = "";
        if (shiftKind === "logicL" || shiftKind === "arithL") {
          html += '<div class="bit cf"><span>' + (shiftCF === null ? "·" : shiftCF) + "</span><small>CF</small></div>";
        }
        for (var i = 0; i < 8; i++) {
          var cls = "bit" + (i === 0 ? " sign" : "");
          if (shiftCount > 0 && ((shiftKind.indexOf("R") > 0 && i === 0) || (shiftKind.indexOf("L") > 0 && i === 7))) cls += " fill";
          html += '<div class="' + cls + '"><span>' + shiftBits[i] + "</span><small>" + (i === 0 ? "符号位" : "b" + (7 - i)) + "</small></div>";
        }
        if (shiftKind === "logicR" || shiftKind === "arithR") {
          html += '<div class="bit cf"><span>' + (shiftCF === null ? "·" : shiftCF) + "</span><small>CF</small></div>";
        }
        $("shiftBits").innerHTML = html;
        $("shiftCaption").textContent = info.name + " · 已移 " + shiftCount + " 位" + (shiftCF === null ? "" : " · 移出的位进 CF=" + shiftCF);
        var signNote = shiftBits[0] === "1" ? "负数" : "正数";
        $("shiftPrev").disabled = shiftHistory.length === 0;
        $("shiftResult").innerHTML = '<span class="big">' + shiftBits.slice(0, 4) + " " + shiftBits.slice(4) + "</span>" +
          '<div class="sub">按有符号数读：' + signedVal(shiftBits) + "（" + signNote + "）；按无符号读：" + parseInt(shiftBits, 2) +
          "。原数 " + shiftOrig + " 有符号 " + signedVal(shiftOrig) + "。</div>";
        var t = "";
        if (shiftCount === 0) t = "点「移 1 位」看每一位往哪走、空位补什么、移出的位去哪。先猜：<b>" + shiftOrig + "</b> " + info.name + " 1 位结果是什么？";
        else if (shiftKind === "arithR") t = "最高位补的是<b>符号位本身 " + shiftOrig[0] + "</b>，所以符号不变（还是" + signNote + "）。这就是算术右移保留符号位；逻辑右移这里补 0，负数会变正数。";
        else if (shiftKind === "logicR") t = "最高位<b>补 0</b>，不管原来符号位是几。若原数是负数，逻辑右移后最高位变 0、读成正数——逻辑移位不管符号。";
        else t = "最低位<b>补 0</b>，最高位移出进 CF。" + (shiftKind === "arithL" ? "算术左移<b>不保留</b>符号位：符号位跟着移走，若移完最高位和原来不同，就是溢出了。" : "逻辑左移不管符号，和算术左移结果一样。");
        $("shiftText").innerHTML = t;
      }
      function resetShift() {
        var v = $("shiftIn").value.trim().replace(/\s+/g, "");
        var err = $("shiftError");
        if (!/^[01]{8}$/.test(v)) { err.textContent = "写正好 8 位 0/1，比如 10011100。"; err.classList.add("show"); return false; }
        err.classList.remove("show");
        shiftOrig = v; shiftBits = v; shiftCF = null; shiftCount = 0; shiftHistory = [];
        renderShift();
        return true;
      }
      $("shiftGo").addEventListener("click", resetShift);
      $("shiftIn").addEventListener("keydown", function (e) { if (e.key === "Enter") resetShift(); });
      document.querySelectorAll("#shiftKinds button").forEach(function (b) {
        b.addEventListener("click", function () {
          document.querySelectorAll("#shiftKinds button").forEach(function (x) { x.classList.remove("on"); });
          b.classList.add("on");
          shiftKind = b.dataset.kind;
          resetShift();
        });
      });
      $("shiftNext").addEventListener("click", function () {
        shiftHistory.push({ bits: shiftBits, cf: shiftCF, count: shiftCount });
        if (shiftKind === "logicL" || shiftKind === "arithL") {
          shiftCF = shiftBits[0]; shiftBits = shiftBits.slice(1) + "0";
        } else if (shiftKind === "logicR") {
          shiftCF = shiftBits[7]; shiftBits = "0" + shiftBits.slice(0, 7);
        } else {
          shiftCF = shiftBits[7]; shiftBits = shiftBits[0] + shiftBits.slice(0, 7);
        }
        shiftCount++;
        renderShift();
      });
      $("shiftPrev").addEventListener("click", function () {
        var prev = shiftHistory.pop();
        if (!prev) return;
        shiftBits = prev.bits;
        shiftCF = prev.cf;
        shiftCount = prev.count;
        renderShift();
      });
      $("shiftReset").addEventListener("click", resetShift);
      renderShift();

      /* ================= 对话首页：问一句，跳到对应分界面 ================= */
      /* 返回上一页：记下每次换页前的界面和滚动位置，右下角小按钮按栈往回走 */
      var navStack = [];
      function syncBackBtn() {
        var b = $("backFab");
        if (b) b.hidden = navStack.length === 0 || state.mode === "home";
        document.body.classList.toggle("in-subpage", state.mode !== "home");
      }
      function goTo(mode, anchor) {
        if (mode !== state.mode) {
          navStack.push({ mode: state.mode, y: window.scrollY || 0 });
          if (navStack.length > 30) navStack.shift();
        }
        state.mode = mode;
        render();
        syncBackBtn();
        setTimeout(function () {
          var el = anchor ? $(anchor) : null;
          if (el) el.scrollIntoView({ block: "start" });
          else window.scrollTo({ top: 0 });
        }, 60);
      }
      function goBack() {
        var prev = navStack.pop();
        if (!prev) return;
        state.mode = prev.mode;
        render();
        syncBackBtn();
        setTimeout(function () {
          window.scrollTo({ top: prev.y || 0, behavior: "instant" });
        }, 60);
      }
      $("backFab").addEventListener("click", goBack);
      syncBackBtn();
      $("crumbHome").addEventListener("click", function () { goTo("home"); });
      $("crumbMid").addEventListener("click", function () { goTo($("crumbMid").dataset.go || "tools"); });
      document.querySelectorAll("[data-go]").forEach(function (card) {
        card.addEventListener("click", function () { goTo(card.dataset.go, card.dataset.anchor); });
      });
      window.__goTo = goTo;
      (function () {
        var now = new Date(), h = now.getHours();
        var g = (now.getMonth() === 0 && now.getDate() <= 3) ? "新年快乐"
          : h < 6 ? "夜深了" : h < 12 ? "早上好" : h < 18 ? "下午好" : "晚上好";
        $("homeTitle").textContent = g + "，今天想弄懂哪一块？";
        var prompts = ["银行家算法怎么算？", "页面置换 LRU 怎么换？", "二分查找模板怎么写？", "补码怎么算减法？", "PV 操作顺序为什么不能反？", "1K×4 怎么拼 2K×8？"];
        var inp = $("chatInput"), pi = 0;
        inp.placeholder = "问一句：" + prompts[0];
        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduce) setInterval(function () {
          if (document.activeElement === inp || inp.value) return;
          pi = (pi + 1) % prompts.length;
          inp.placeholder = "问一句：" + prompts[pi];
        }, 3600);
      })();
      var INTENTS = [
        { keys: ["刷题", "做题", "题库", "练题", "刷一轮"], mode: "drill", name: "刷题", say: "好，进刷题：题库就是作业、小测、复习课原题加上站内改编变式，按科目、章节、优先级、来源、题型自己选。先刷可能考和必做，错题最后再刷一轮。" },
        { keys: ["游戏", "闯关", "边玩边", "玩一局", "打游戏", "打怪", "boss", "Boss"], mode: "drill", name: "刷题", say: "游戏入口删了，时间留给做题：进刷题按科目、章节、优先级选着刷，先刷可能考和必做，错题最后再刷一轮。" },
        { keys: ["先背", "主干", "速背", "必背", "拿分", "要背"], mode: "jizu", name: "计组（要背点在各节蓝框里）", say: "要背的点都穿插在各知识点里了：进任意一章，每节一句话下面的蓝框就是要背的范文、骨架或模板，框头标了题型。学到哪节背哪节，再做可能考题验证。" },
        { keys: ["计组虚拟存储器", "计组虚存"], mode: "ch6", anchor: "ch6-s4", name: "计组第6章 · Cache 与虚拟存储器", say: "计组这里考名词：虚拟存储器是主存与辅存构成的逻辑地址空间，扩容量。带你去第6章④。" },
        { keys: ["os虚拟存储器", "操作系统虚拟存储器", "os虚存"], mode: "os8", name: "OS 第8章 · 虚拟存储", say: "OS 这里考页面置换和缺页处理：FIFO、LRU、OPT 三种换法。带你去第8章。" },
        { keys: ["计组中断", "计组屏蔽字"], mode: "ch7", anchor: "ch7-s3", name: "计组第7章 · 中断与屏蔽字", say: "计组这里考屏蔽字和中断轨迹：先分响应优先级与处理优先级。带你去第7章③。" },
        { keys: ["os中断", "操作系统中断"], mode: "os4", name: "OS 第4章 · 中断和处理机调度", say: "OS 这里考中断分类和调度算法；访管是自愿性异常，缺页是强迫性异常。带你去第4章。" },
        { keys: ["计组分段", "计组段基址"], mode: "ch4", anchor: "ch4-s2", name: "计组第4章 · 寻址与分段", say: "计组这里算有效地址和分段物理地址，不考具体指令。带你去第4章②。" },
        { keys: ["os分段", "操作系统分段"], mode: "os7", name: "OS 第7章 · 内存管理", say: "OS 这里考分页、分段和地址转换：拆页号偏移、查页框、拼物理地址。带你去第7章。" },
        { keys: ["计组通道", "io通道", "i/o通道"], mode: "ch7", anchor: "ch7-s4", name: "计组第7章 · DMA 与通道", say: "计组通道有自己的通道指令，能多设备并行；DMA 没有通道指令。带你去第7章④。" },
        { keys: ["os通道", "操作系统通道"], mode: "os9", name: "OS 第9章 · 设备管理", say: "OS 这里把通道放在设备管理里看：缓冲、SPOOLing、磁盘调度一起认。带你去第9章。" },
        { keys: ["运算器", "alu只有", "只有alu", "粗分", "四个部分", "四部分", "cpu由什么", "cpu包括", "cpu组成", "暂存器", "三态门", "高阻态", "内部总线", "地址总线", "数据总线", "控制总线", "系统总线分为", "系统总线三组", "总线长什么样", "总线是什么样"], mode: "ch3", anchor: "ch3-parts", name: "① 认识组件", say: "先分清：粗分 CPU＝运算器＋控制器（ALU 只算、寄存器暂存）；细分四部分是寄存器组、ALU、控制器、内部总线。三态门和总线长什么样都在①，带你去看图。" },
        { keys: ["主存和外存", "主存外存", "内存和外存", "存储器分", "还有存储器", "cpu和存储器", "主机由什么", "主机包括"], mode: "ch1", anchor: "ch1-s2", name: "第1章② 五大部件", say: "存储器在 CPU 外面：主存＋外存（辅存）；主机＝CPU＋主存，硬盘等外存不在主机内。带你去第1章②。" },
        { keys: ["鸿蒙", "论述", "云计算", "微内核"], mode: "os11", name: "OS 论述题", say: "论述二选一首选鸿蒙：分布式软总线、微内核、分布式任务调度、一次开发多端部署。" },
        { keys: ["银行家", "安全序列", "死锁"], mode: "os6", name: "OS 第6章 · 死锁", say: "银行家大题：先算 Need，再找安全序列，请求判定三步。带你去第6章③。" },
        { keys: ["信号量", "pv", "生产者", "消费者", "读者写者", "哲学家", "独木桥"], mode: "os5", name: "OS 第5章 · 同步互斥", say: "PV 大题母版：empty=n、full=0、mutex=1，先 P 同步后 P 互斥。" },
        { keys: ["页面置换", "缺页", "lru", "fifo", "opt", "belady", "抖动", "虚拟存储", "虚存"], mode: "os8", name: "OS 第8章 · 虚拟存储", say: "置换大题：FIFO 踢最早、LRU 踢最久未用、OPT 踢最晚再用。工具页还能步进模拟。" },
        { keys: ["调度", "fcfs", "sjf", "hrrn", "响应比", "周转时间", "时间片", "多级反馈"], mode: "os4", name: "OS 第4章 · 调度", say: "调度大题四算法：FCFS、SJF、HRRN、剥夺优先级，例表手算全套在③。" },
        { keys: ["进程状态", "就绪", "阻塞", "pcb", "线程", "进程"], mode: "os3", name: "OS 第3章 · 进程管理", say: "三态四边背死：阻塞→运行不存在；有就绪必有运行。" },
        { keys: ["分区分配", "地址转换", "分页", "分段", "页表", "重定位", "内存管理"], mode: "os7", name: "OS 第7章 · 内存管理", say: "地址转换三步：拆页号偏移、查页框、拼物理地址；分区分配三算法也在本章。" },
        { keys: ["spooling", "磁盘调度", "缓冲", "设备管理", "固态"], mode: "os9", name: "OS 第9章 · 设备管理", say: "磁盘调度小题算寻道距离，SPOOLing 把独占设备变共享。" },
        { keys: ["文件管理", "位示图", "目录", "索引分配", "硬链接", "符号链接"], mode: "os10", name: "OS 第10章 · 文件管理", say: "物理结构三对比：连续快有外碎片、链接只能顺序、索引兼得费空间。" },
        { keys: ["操作系统", "并发", "并行", "分时", "批处理", "宏内核", "微内核"], mode: "os1", name: "OS 第1章 · 概述", say: "OS 是管家：三特征并发、共享、异步；第2章不考。" },
        { keys: ["二分", "binarysearch"], mode: "al2", anchor: "al2-s1", name: "算法 · 二分搜索", say: "闭区间一套：l≤r 取 mid，不是答案就跳过它。工具页可步进演示。" },
        { keys: ["快排", "快速排序", "partition", "合并排序", "归并", "逆序对"], mode: "al2", name: "算法 · 递归与分治", say: "快排划分枢轴落位，归并合并时数逆序对加 mid−i+1。" },
        { keys: ["矩阵链", "lcs", "最长公共", "数字三角形", "动态规划"], mode: "al3", name: "算法 · 动态规划", say: "DP 三步：定义状态、转移方程、填表顺序。矩阵链、LCS、数字三角形各一节。" },
        { keys: ["会议安排", "活动选择", "程序存储", "贪心", "分数背包"], mode: "al4", name: "算法 · 贪心", say: "会议按结束排、背包按性价比、存储短的先——排序键选对就赢一半。" },
        { keys: ["0-1背包", "01背包", "回溯", "旅行售货员", "tsp", "n后", "皇后"], mode: "al5", name: "算法 · 回溯法", say: "回溯试探判约束不行就退；0-1 背包上界剪枝、n 后判对角。" },
        { keys: ["分支限界", "活结点"], mode: "al6", name: "算法 · 分支限界", say: "分支限界广搜找最优，回溯深搜找全部解；只考 6.1/6.2。" },
        { keys: ["复杂度", "大o", "哈夫曼", "算法特性"], mode: "al1", name: "算法 · 概述", say: "四特性输入输出确定有限；复杂度排序链背死，哈夫曼在第2章④。" },
        { keys: ["os工具", "置换模拟", "调度速算"], mode: "osTool", name: "OS 工具", say: "打开 OS 工具：页面置换步进 + 调度速算，数字可改。" },
        { keys: ["算法工具", "二分演示"], mode: "algoTool", name: "算法工具", say: "打开二分步进演示，l/r/mid 每步怎么缩看得清清楚楚。" },

        { keys: ["第1章", "第一章", "存储程序", "冯诺依曼", "冯·诺依曼", "机器字长", "主频", "运算速度", "层次结构", "五大部件"], mode: "ch1", name: "第1章 · 概论", say: "第1章：存储程序、五大部件、层次结构、指标三词，五步走完。" },
        { keys: ["第2章", "第二章", "补码", "原码", "反码", "移码", "溢出", "浮点", "ieee", "乘法", "真值", "奇偶", "ascii"], mode: "ch2", name: "第2章 · 信息表示", say: "第2章是大题章：负数用补码、减法变加法，六步含移位乘除与 CRC。" },
        { keys: ["第4章", "第四章", "寻址", "指令格式", "有效地址", "物理地址", "分段", "段基址", "ea"], mode: "ch4", name: "第4章 · 指令系统", say: "第4章不考具体指令，考寻址方式算 EA 和分段物理地址。" },
        { keys: ["第6章", "第六章", "存储器", "芯片", "片选", "cache", "高速缓存", "虚拟存储器", "带宽", "往年卷第14题", "扩展", "拼", "1k×4", "1kx4"], mode: "ch6", name: "第6章 · 存储系统", say: "第6章连接大题：位扩拼宽、字扩拼深，往年卷第14题 在②。" },
        { keys: ["第7章", "第七章", "中断", "屏蔽", "dma", "通道", "仲裁", "总线定义", "总线用途", "系统总线", "接口", "端口", "io", "i/o"], mode: "ch7", name: "第7章 · I/O 系统", say: "第7章：总线必背、仲裁必考、屏蔽字大题，六步走完。" },
        { keys: ["第5章", "第五章", "汇编"], mode: "home", name: "第5章不考", say: "第5章汇编语言层老师明确整章不考，直接跳过，把时间给其他六章。" },
        { keys: ["crc", "模2", "模二", "异或", "循环冗余", "生成多项式"], mode: "crc", name: "CRC 模2除法", say: "CRC 就记一条：只看最高位，是 1 就异或。竖式一步步算给你看，数字还能改。" },
        { keys: ["bcd", "校正", "0110", "十进制加"], mode: "bcd", name: "BCD 加法校正", say: "BCD 判据：哪一位超过 9，哪一位加 0110。打开一步步加给你看。" },
        { keys: ["移位", "左移", "右移", "逻辑移", "符号位"], mode: "shift", name: "移位", say: "移位最容易混的是补什么：算术右移补符号位、左移不保留符号位。打开一位一位移给你看。" },
        { keys: ["除法", "借位", "二进制除"], mode: "normal", name: "正常二进制除法", say: "正常除法先比大小、不够商 0、减法要借位，和 CRC 对照着看最清楚。" },
        { keys: ["微程序", "微指令", "微命令", "微操作是什么", "控存", "控制存储器"], mode: "ch3", anchor: "ch3-micro", name: "④ 微程序", say: "微程序就是店长的菜谱：一层套一层，我带你从机器指令看到微操作，三个名词解释都在那。" },
        { keys: ["sub", "数据通路", "指令怎么跑", "取指", "微操作序列", "mov", "怎么执行", "执行过程"], mode: "ch3", anchor: "ch3-dp", name: "② 指令怎么跑", say: "好，打开分步动画：SUB R2,R3 一拍一拍走，一拍只看一条数据流，其余淡化。" },
        { keys: ["周期", "时序", "节拍", "脉冲", "ft", "et", "机器周期", "时钟周期", "mips", "主频"], mode: "ch3", anchor: "ch3-cycle", name: "③ 周期与三级时序", say: "六个工作周期和三级时序在这一节，点不同情形看哪几个周期会出现。" },
        { keys: ["硬连线", "组合逻辑", "字段编码", "流水线", "控制器区别", "两种控制器"], mode: "ch3", anchor: "ch3-ctrl", name: "⑤ 对比编码", say: "两种控制器对比和字段编码位数计算在这一节，8 个信号为什么要 4 位那里说清了。" },
        { keys: ["计组第3章例题", "计组第3章必做", "计组第3章刷题", "计组第3章练习", "计组第3章做题", "计组第3章原题", "第3章例题", "第3章必做", "第3章刷题", "第3章练习", "第3章做题", "第3章原题"], mode: "ch3", anchor: "ch3-memo", name: "计组第3章⑥ 考前速记", say: "计组第3章的题按优先级穿插在①到⑤每步末尾，⑥速记末尾有综合默写；先做可能考。" },
        { keys: ["计组第3章速记", "第3章速记"], mode: "ch3", anchor: "ch3-memo", name: "计组第3章⑥ 考前速记", say: "计组第3章考前最后一遍扫这里：九条清单，能逐条说出为什么就算过关。" },
        { keys: ["计组例题", "计组必做", "计组刷题", "计组练习", "计组做题", "计组原题", "计组速记", "计组考前清单"], mode: "jizu", name: "计组菜单", say: "先选计组哪一章：每章里面都有可能考题和速记，点进去就能做。" },
        { keys: ["os例题", "os必做", "os刷题", "os练习", "os做题", "os原题", "os速记", "os考前清单", "操作系统例题", "操作系统练习", "操作系统速记"], mode: "os", name: "OS 菜单", say: "先选 OS 哪一章：调度、PV、银行家、地址转换和页面置换都有大题练法。" },
        { keys: ["算法例题", "算法必做", "算法刷题", "算法练习", "算法做题", "算法原题", "算法速记", "算法考前清单"], mode: "algo", name: "算法菜单", say: "先选算法哪一章：12 题骨架和单选判据都在对应章里。" },
        { keys: ["第3章", "第三章"], mode: "ch3", name: "进入第3章", say: "好，进第3章：CPU 怎么工作。六步按顺序走，先从①认识组件开始。" },
        { keys: ["组件", "寄存器", "pc", "ir", "mar", "mdr", "alu", "控制器", "cpu", "总线", "构成"], mode: "ch3", anchor: "ch3-parts", name: "① 认识组件", say: "先把 CPU 想成一家小店：寄存器组暂存、ALU 算、控制器指挥、内部总线传送。" }
      ];
      function addBubble(text, who, jump) {
        var log = $("chatLog");
        var d = document.createElement("div");
        d.className = "bubble " + who;
        d.textContent = text;
        if (jump) {
          var b = document.createElement("button");
          b.className = "jump";
          b.textContent = "打开：" + jump.name + " →";
          b.addEventListener("click", function () { goTo(jump.mode, jump.anchor); });
          d.appendChild(document.createElement("br"));
          d.appendChild(b);
        }
        log.appendChild(d);
        d.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return d;
      }
      function askQuestion(q) {
        var text = q.trim();
        if (!text) return;
        addBubble(text, "me");
        var low = text.toLowerCase().replace(/\s+/g, "");
        var ambiguous = [
          ["虚拟存储器", "你问的是计组第6章的名词，还是 OS 第8章的虚拟存储？补一句「计组虚拟存储器」或「OS 虚拟存储器」。"],
          ["中断", "你问的是计组第7章的中断屏蔽字，还是 OS 第4章的中断与调度？补一句科目我再带你去。"],
          ["分段", "你问的是计组第4章的分段寻址，还是 OS 第7章的分段存储管理？补一句科目我再带你去。"],
          ["通道", "你问的是计组第7章的 I/O 通道，还是 OS 第9章设备管理里的通道？补一句科目我再带你去。"]
        ];
        if (!/计组|os|操作系统|算法/.test(low)) {
          for (var ai = 0; ai < ambiguous.length; ai++) {
            if (low.indexOf(ambiguous[ai][0]) >= 0 && low.length <= ambiguous[ai][0].length + 6) {
              addBubble(ambiguous[ai][1], "bot");
              return;
            }
          }
        }
        var hit = null;
        for (var i = 0; i < INTENTS.length && !hit; i++) {
          for (var j = 0; j < INTENTS[i].keys.length; j++) {
            if (low.indexOf(INTENTS[i].keys[j]) >= 0) { hit = INTENTS[i]; break; }
          }
        }
        if (hit) {
          addBubble(hit.say, "bot", hit);
          setTimeout(function () { goTo(hit.mode, hit.anchor); }, 900);
        } else if (/例题|必做|刷题|练习|做题|原题|速记|考前|清单|总结/.test(text)) {
          addBubble("先告诉我科目和章，比如「计组第3章例题」「OS 调度例题」「算法二分练习」，我再带你去对应位置。", "bot");
        } else {
          addBubble("这个我还没收进工作区。你可以问我：计组运算器/三态门/总线/补码/片选/屏蔽字，OS 调度/PV/银行家/页面置换，算法二分/快排/矩阵链/背包。", "bot");
        }
      }
      $("chatForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var v = $("chatInput").value;
        $("chatInput").value = "";
        askQuestion(v);
      });

      document.addEventListener("click", function (e) {
        if (!e.target.closest) return;
        var btn = e.target.closest(".ex button.reveal");
        if (!btn || btn.closest("#partSheet,#qSheet")) return;
        var ex = btn.closest(".ex");
        if (!ex) return;
        var open = ex.classList.toggle("open");
        btn.textContent = open ? "收起答案＋为什么 ▴" : "做完点开答案＋为什么 ▾";
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      computeDiv();
      computeBCD();
      render();
;
/* v16：考试五格直接摊开，不再折叠。顶栏：下滑隐藏、上滑出现、回顶部出现、鼠标贴顶出现 */
      (function () {
        var lastY = window.scrollY || 0, ticking = false;
        function onScroll() {
          var y = window.scrollY || 0, dy = y - lastY;
          if (y < 90) document.body.classList.remove("nav-hidden");
          else if (dy > 8 && y > 160) document.body.classList.add("nav-hidden");
          else if (dy < -8) document.body.classList.remove("nav-hidden");
          lastY = y; ticking = false;
        }
        window.addEventListener("scroll", function () {
          if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
        }, { passive: true });
        document.addEventListener("mousemove", function (e) {
          if (e.clientY < 16) document.body.classList.remove("nav-hidden");
        }, { passive: true });
      })();
;
/* v31：点 Happy 2027 放烟花——全屏画布只画粒子，不挡点击，连点连放 */
      (function () {
        var btn = document.getElementById("nyFire");
        if (!btn) return;
        var COLORS = ["#d9a441", "#f2c14e", "#e4573d", "#b93a2b", "#5fd4de", "#7ee2a8", "#ffffff", "#b9a7f5"];
        var canvas = null, ctx = null, particles = [], raf = null, last = 0;
        var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        function ensureCanvas() {
          if (canvas) return;
          canvas = document.createElement("canvas");
          canvas.className = "fireworks-canvas";
          canvas.setAttribute("aria-hidden", "true");
          document.body.appendChild(canvas);
          ctx = canvas.getContext("2d");
          resize();
          window.addEventListener("resize", resize, { passive: true });
        }
        function resize() {
          if (!canvas) return;
          var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.round(window.innerWidth * dpr);
          canvas.height = Math.round(window.innerHeight * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function burst(x, y, scale) {
          var n = Math.round((reduced ? 36 : 90) * scale);
          var base = COLORS[Math.floor(Math.random() * COLORS.length)];
          for (var i = 0; i < n; i++) {
            var a = (Math.PI * 2 * i) / n + Math.random() * 0.12;
            var sp = (1.6 + Math.random() * 4.6) * scale * (0.55 + Math.random() * 0.7);
            particles.push({
              x: x, y: y,
              vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6,
              life: 0, ttl: 55 + Math.random() * 55,
              r: 1.4 + Math.random() * 2.1,
              color: Math.random() < 0.62 ? base : COLORS[Math.floor(Math.random() * COLORS.length)],
              trail: []
            });
          }
          /* 中心闪光 */
          particles.push({ x: x, y: y, vx: 0, vy: 0, life: 0, ttl: 14, r: 26 * scale, color: "#fff6dd", flash: true, trail: [] });
        }
        function frame(t) {
          var dt = Math.min(32, t - last || 16) / 16.7;
          last = t;
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          particles = particles.filter(function (p) { return p.life < p.ttl; });
          for (var i = 0; i < particles.length; i++) {
            var p = particles[i];
            p.life += dt;
            var k = 1 - p.life / p.ttl;
            if (p.flash) {
              ctx.globalAlpha = k * 0.75;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r * (1.6 - k), 0, Math.PI * 2);
              ctx.fill();
              continue;
            }
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 7) p.trail.shift();
            p.vx *= Math.pow(0.985, dt);
            p.vy = p.vy * Math.pow(0.99, dt) + 0.055 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            ctx.globalAlpha = Math.max(0, k) * 0.55;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.r * 0.8;
            ctx.lineCap = "round";
            ctx.beginPath();
            for (var j = 0; j < p.trail.length; j++) {
              if (j === 0) ctx.moveTo(p.trail[j].x, p.trail[j].y);
              else ctx.lineTo(p.trail[j].x, p.trail[j].y);
            }
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            ctx.globalAlpha = Math.max(0, k);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * (0.5 + k * 0.6), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          if (particles.length) {
            raf = window.requestAnimationFrame(frame);
          } else {
            raf = null;
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          }
        }
        function launch() {
          ensureCanvas();
          var rect = btn.getBoundingClientRect();
          var cx = rect.left + rect.width / 2;
          var cy = Math.max(70, rect.top + rect.height / 2);
          var W = window.innerWidth;
          burst(cx, cy, 1.15);
          var shots = reduced ? 1 : 4;
          for (var i = 0; i < shots; i++) {
            (function (i) {
              window.setTimeout(function () {
                burst(W * (0.14 + Math.random() * 0.72), 70 + Math.random() * window.innerHeight * 0.38, 0.75 + Math.random() * 0.55);
                if (!raf) { last = 0; raf = window.requestAnimationFrame(frame); }
              }, 160 + i * 210 + Math.random() * 120);
            })(i);
          }
          if (!raf) { last = 0; raf = window.requestAnimationFrame(frame); }
          btn.classList.remove("pop");
          void btn.offsetWidth;
          btn.classList.add("pop");
        }
        btn.addEventListener("click", launch);
      })();
;
(function(){
  /* v32 独立优化：点图放大 / 回顶部 / 字号三档 / 打印自动展开 */
  var light=document.createElement("div");
  light.className="fig-light"; light.hidden=true;
  light.setAttribute("role","dialog"); light.setAttribute("aria-modal","true"); light.setAttribute("aria-label","放大看图");
  light.innerHTML='<div class="fig-light-card"><button type="button" class="fig-light-close">✕ 关闭</button><div class="fig-light-body"></div><div class="fig-light-cap"></div></div>';
  document.body.appendChild(light);
  var lastFocus=null;
  function closeLight(){ light.hidden=true; document.body.style.overflow=""; document.body.classList.remove("fig-open");
    if(lastFocus&&lastFocus.focus) lastFocus.focus(); }
  light.addEventListener("click",function(e){ if(e.target===light||e.target.closest(".fig-light-close")) closeLight(); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&!light.hidden) closeLight(); });
  document.addEventListener("click",function(e){
    var btn=e.target.closest?e.target.closest(".fig-zoom"):null;
    if(!btn) return;
    (function(){
      var fig=btn.closest(".fig"), svg=btn.querySelector("svg,img"), cap=fig?fig.querySelector("figcaption"):null;
      light.querySelector(".fig-light-body").innerHTML=svg?svg.outerHTML:"";
      light.querySelector(".fig-light-cap").innerHTML=cap?cap.innerHTML.replace(/<span class="fig-hint">[\s\S]*?<\/span>/,""):"";
      lastFocus=btn; light.hidden=false; document.body.style.overflow="hidden"; document.body.classList.add("fig-open");
      light.querySelector(".fig-light-close").focus();
    })();
  });

  /* v34：右下角只留返回按钮，阅读工具浮条已撤 */

  var printState=null;
  window.addEventListener("beforeprint",function(){
    printState=Array.prototype.map.call(document.querySelectorAll("details"),function(d){return d.open;});
    document.querySelectorAll("details").forEach(function(d){ d.open=true; }); });
  window.addEventListener("afterprint",function(){ if(!printState) return;
    document.querySelectorAll("details").forEach(function(d,i){ d.open=!!printState[i]; }); printState=null; });
})();
;
/* v34 工具：OS 页面置换步进 + 调度速算 + 算法二分步进（经典脚本，无存储） */
      (function () {
        function $(id) { return document.getElementById(id); }
        function esc(t) { return String(t).replace(/[&<>"]/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

        /* ---- 页面置换 ---- */
        var pfKind = "fifo", pfSteps = [], pfIdx = 0, pfFrameCount = 3;
        function pfSimulate(ref, frames, kind) {
          var slots = [], order = [], steps = [], faults = 0;
          ref.forEach(function (p, i) {
            var hit = slots.indexOf(p) >= 0, victim = null;
            if (hit) {
              if (kind === "lru") { order.splice(order.indexOf(p), 1); order.push(p); }
            } else {
              faults++;
              if (slots.length < frames) { slots.push(p); order.push(p); }
              else {
                if (kind === "fifo" || kind === "lru") victim = order.shift();
                else {
                  var bestNext = -1;
                  slots.forEach(function (q) {
                    var nx = ref.indexOf(q, i + 1); if (nx < 0) nx = 1e9;
                    if (nx > bestNext) { bestNext = nx; victim = q; }
                  });
                  order.splice(order.indexOf(victim), 1);
                }
                slots[slots.indexOf(victim)] = p; order.push(p);
              }
            }
            steps.push({ p: p, hit: hit, victim: victim, slots: slots.slice(), faults: faults });
          });
          return steps;
        }
        function pfRender() {
          if (!pfSteps.length) return;
          var st = pfSteps[pfIdx];
          var cells = "";
          for (var fi = 0; fi < pfFrameCount; fi++) {
            var q = st.slots[fi];
            if (q === undefined) {
              cells += '<div class="pf-cell"><b>空</b><small>页框</small></div>';
            } else {
              var cls = "pf-cell" + (q === st.p ? (st.hit ? " hit" : " fault") : "");
              cells += '<div class="' + cls + '"><b>' + q + "</b><small>页框</small></div>";
            }
          }
          $("pfRow").innerHTML = cells;
          var kindName = { fifo: "FIFO", lru: "LRU", opt: "OPT" }[pfKind];
          $("pfText").innerHTML = "<b>" + kindName + " · 第 " + (pfIdx + 1) + " / " + pfSteps.length +
            " 步</b>：访问页 <b>" + st.p + "</b>，" +
            (st.hit ? "已在内存，<b>命中</b>不缺页。" :
              st.victim === null ? "不在内存，<b>缺页</b>，调入空闲页框。" :
              "不在内存，<b>缺页</b>，踢出页 <b>" + st.victim + "</b> 后调入。") +
            " 累计缺页 <b>" + st.faults + "</b> 次" +
            (pfIdx === pfSteps.length - 1 ? "，总缺页 <b>" + st.faults + "</b> 次。" : "。");
          $("pfPrev").disabled = pfIdx === 0;
          $("pfNext").disabled = pfIdx === pfSteps.length - 1;
          $("pfAll").disabled = pfIdx === pfSteps.length - 1;
        }
        function pfStart() {
          var refText = $("pfRef").value.trim();
          var ref = refText ? refText.split(/[\s,，]+/).filter(Boolean).map(Number) : [];
          var framesText = $("pfFrames").value.trim();
          var frames = Number(framesText);
          var err = $("pfError");
          if (!ref.length || ref.length > 60 ||
              ref.some(function (v) { return !isFinite(v) || Math.floor(v) !== v || v < 0 || v > 999; }) ||
              !framesText || !isFinite(frames) || Math.floor(frames) !== frames ||
              frames < 1 || frames > 10) {
            err.textContent = "引用串写 0–999 的整数页号（空格分隔，最多 60 个），页框数写 1–10 的整数。";
            err.classList.add("show"); return;
          }
          err.classList.remove("show");
          pfFrameCount = frames;
          pfSteps = pfSimulate(ref, frames, pfKind); pfIdx = 0; pfRender();
        }
        if ($("pfGo")) {
          $("pfGo").addEventListener("click", pfStart);
          document.querySelectorAll("#pfKinds button").forEach(function (b) {
            b.addEventListener("click", function () {
              document.querySelectorAll("#pfKinds button").forEach(function (x) { x.classList.remove("on"); });
              b.classList.add("on"); pfKind = b.dataset.kind; pfStart();
            });
          });
          $("pfNext").addEventListener("click", function () { pfIdx = Math.min(pfIdx + 1, pfSteps.length - 1); pfRender(); });
          $("pfPrev").addEventListener("click", function () { pfIdx = Math.max(pfIdx - 1, 0); pfRender(); });
          $("pfAll").addEventListener("click", function () { pfIdx = pfSteps.length - 1; pfRender(); });
          pfStart();
        }

        /* ---- 调度速算 ---- */
        function scRun(arr, serv, pick) {
          var left = arr.map(function (a, i) { return { n: "P" + (i + 1), a: a, s: serv[i] }; });
          var t = 0, done = [];
          while (left.length) {
            var ready = left.filter(function (p) { return p.a <= t; });
            if (!ready.length) { t = Math.min.apply(null, left.map(function (p) { return p.a; })); continue; }
            var p = pick(ready, t);
            t = Math.max(t, p.a) + p.s;
            done.push({ n: p.n, finish: t, turn: t - p.a });
            left.splice(left.indexOf(p), 1);
          }
          return done;
        }
        function scCalc() {
          var arrText = $("scArr").value.trim(), servText = $("scServ").value.trim();
          var arr = arrText ? arrText.split(/[,，\s]+/).filter(Boolean).map(Number) : [];
          var serv = servText ? servText.split(/[,，\s]+/).filter(Boolean).map(Number) : [];
          var err = $("scError");
          if (!arr.length || arr.length > 20 || arr.length !== serv.length ||
              arr.some(function (v) { return !isFinite(v) || v < 0 || v > 100000; }) ||
              serv.some(function (v) { return !isFinite(v) || v <= 0 || v > 100000; })) {
            err.textContent = "到达时间写 0 或正数，服务时间写正数；两行个数要相等，最多 20 个进程。";
            err.classList.add("show"); return;
          }
          err.classList.remove("show");
          var algos = [
            ["FCFS 先来先服务", function (r) { return r.slice().sort(function (x, y) { return x.a - y.a; })[0]; }],
            ["SJF 短作业优先", function (r) { return r.slice().sort(function (x, y) { return x.s - y.s || x.a - y.a; })[0]; }],
            ["HRRN 高响应比", function (r, t) {
              return r.slice().sort(function (x, y) {
                var rx = (t - x.a + x.s) / x.s, ry = (t - y.a + y.s) / y.s;
                return ry - rx || x.a - y.a;
              })[0];
            }]
          ];
          var html = '<div class="tbl-wrap"><table class="cmp"><tr><th>算法</th><th>完成顺序</th><th>周转时间</th><th>平均周转</th></tr>';
          algos.forEach(function (al) {
            var done = scRun(arr, serv, al[1]);
            var avg = done.reduce(function (s, d) { return s + d.turn; }, 0) / done.length;
            html += "<tr><td>" + al[0] + "</td><td>" + done.map(function (d) { return d.n; }).join(" → ") +
              "</td><td>" + done.map(function (d) { return d.n + "=" + d.turn; }).join("，") +
              "</td><td><b>" + (Math.round(avg * 100) / 100) + "</b></td></tr>";
          });
          html += "</table></div><p class='code-cap'>周转时间 = 完成 − 到达；HRRN 响应比 = (等待+服务)/服务，平局先来先服务。剥夺式优先级逐时刻排，手算见第4章③。</p>";
          $("scOut").innerHTML = html;
        }
        if ($("scGo")) { $("scGo").addEventListener("click", scCalc); scCalc(); }

        /* ---- 二分步进 ---- */
        var bsSteps = [], bsIdx = 0, bsArr = [], bsX = 23;
        function bsSimulate(a, x) {
          var l = 0, r = a.length - 1, steps = [];
          while (l <= r) {
            var m = (l + r) >> 1;
            steps.push({ l: l, r: r, m: m, found: a[m] === x });
            if (a[m] === x) return steps;
            if (x > a[m]) l = m + 1; else r = m - 1;
          }
          steps.push({ l: l, r: r, m: -1, found: false });
          return steps;
        }
        function bsRender() {
          if (!bsSteps.length) return;
          var st = bsSteps[bsIdx];
          $("bsRow").innerHTML = bsArr.map(function (v, i) {
            var cls = "arr-cell" + (i === st.m ? " mid" : (i >= st.l && i <= st.r ? " in" : " out"));
            var tag = i === st.m ? "mid" : i === st.l ? "l" : i === st.r ? "r" : "[" + i + "]";
            return '<div class="' + cls + '"><b>' + v + "</b><small>" + tag + "</small></div>";
          }).join("");
          var x = bsX;
          $("bsText").innerHTML = st.m < 0
            ? "<b>结束</b>：l=" + st.l + " &gt; r=" + st.r + "，区间为空，<b>没找到</b> " + esc(x) + "，返回 −1。"
            : "<b>第 " + (bsIdx + 1) + " 步</b>：l=" + st.l + "，r=" + st.r + "，mid=" + st.m +
              "，a[mid]=" + bsArr[st.m] + (st.found ? "，<b>命中</b>，返回下标 " + st.m + "。"
              : (Number(x) > bsArr[st.m] ? " &lt; " + esc(x) + "，去右半 <b>l=mid+1</b>。"
                                         : " &gt; " + esc(x) + "，去左半 <b>r=mid−1</b>。"));
          $("bsPrev").disabled = bsIdx === 0;
          $("bsNext").disabled = bsIdx === bsSteps.length - 1;
          $("bsAll").disabled = bsIdx === bsSteps.length - 1;
        }
        function bsStart() {
          var arrText = $("bsArr").value.trim();
          bsArr = arrText ? arrText.split(/[\s,，]+/).filter(Boolean).map(Number) : [];
          var xText = $("bsX").value.trim();
          var x = Number(xText), err = $("bsError");
          var sorted = bsArr.every(function (v, i) { return i === 0 || bsArr[i - 1] <= v; });
          if (!bsArr.length || bsArr.length > 60 ||
              bsArr.some(function (v) { return !isFinite(v) || Math.floor(v) !== v || Math.abs(v) > 1000000; }) ||
              !xText || !isFinite(x) || Math.floor(x) !== x || Math.abs(x) > 1000000 || !sorted) {
            err.textContent = "数组要写成升序整数（空格分隔，最多 60 个），x 写一个整数。二分前提是有序。";
            err.classList.add("show"); return;
          }
          err.classList.remove("show");
          bsX = x;
          bsSteps = bsSimulate(bsArr, x); bsIdx = 0; bsRender();
        }
        if ($("bsGo")) {
          $("bsGo").addEventListener("click", bsStart);
          $("bsNext").addEventListener("click", function () { bsIdx = Math.min(bsIdx + 1, bsSteps.length - 1); bsRender(); });
          $("bsPrev").addEventListener("click", function () { bsIdx = Math.max(bsIdx - 1, 0); bsRender(); });
          $("bsAll").addEventListener("click", function () { bsIdx = bsSteps.length - 1; bsRender(); });
          bsStart();
        }
      })();
;
/* v43 主干严格检查（逻辑 / 覆盖 / 折叠）：
         查出的问题——①深讲 80 处默认摊开且 summary 被锁死不能折，
         还挡在判据和题之间；②考试盒五格全摊开，认词/怎么答/易错/
         依据与判据重复占主干；③变式/保险题与必做题同级直接显示，
         个别节直达题里只有保险/变式、可能考题全埋在题库折叠里；
         ④题库折叠标题没把「可能考先练」说在前面，打开后变式也摊开。
         修法——主干只留：一句话 → 题型/原题弹题 → 图与判据 →
         必做/可能考题（按优先级排序、直接显示）；其余全部二级折叠，
         内容一条不删。概念弹层（v42 直接摊开）不在本次范围，不动。 */
      (function () {
        function badgeText(ex) {
          var b = ex.querySelector(".q .badge");
          return b ? b.textContent.trim() : "";
        }
        function rank(ex) {
          var t = badgeText(ex);
          if (/可能考|必做|必看|要写/.test(t)) return 0;
          if (/保险/.test(t)) return 2;
          return 1;
        }
        function directEx(box) {
          return Array.prototype.filter.call(box.children, function (c) {
            return c.classList && c.classList.contains("ex");
          });
        }
        function foldLow(box, foldAll) {
          var exs = directEx(box).map(function (ex, i) {
            return { ex: ex, r: rank(ex), i: i };
          }).sort(function (a, b) { return a.r - b.r || a.i - b.i; });
          exs.forEach(function (x) { box.appendChild(x.ex); });
          var hi = exs.filter(function (x) { return x.r === 0; });
          var lo = exs.filter(function (x) { return x.r > 0; });
          if (!hi.length && lo.length && !foldAll) lo = lo.slice(1);
          if (!lo.length) return;
          var d = document.createElement("details");
          d.className = "trunk-low";
          var s = document.createElement("summary");
          s.textContent = "低优先级 " + lo.length + " 道（变式/保险）· 可能考做完再练";
          d.appendChild(s);
          box.insertBefore(d, lo[0].ex);
          lo.forEach(function (x) { d.appendChild(x.ex); });
        }

        /* ③ 覆盖：直达题里没有高优先级、题库里却有可能考的节，
           把第一道可能考提到直达区——重要题不能全埋在折叠里。 */
        document.querySelectorAll("section.card").forEach(function (sec) {
          var drill = sec.querySelector(":scope > .drill");
          var bank = sec.querySelector(":scope > .bank-fold");
          if (!drill || !bank) return;
          var drillEx = directEx(drill);
          if (!drillEx.length) return;
          if (drillEx.some(function (ex) { return rank(ex) === 0; })) return;
          var cand = directEx(bank).filter(function (ex) {
            return rank(ex) === 0;
          })[0];
          if (cand) drill.appendChild(cand);
        });

        /* ③ 排序 + 低优先级折叠：必做/可能考直接显示在上，
           变式/保险折成二级；加练节与保险练整组都是低优先级，全折。 */
        document.querySelectorAll("section.card > .drill").forEach(function (drill) {
          var sec = drill.closest("section.card");
          var h = sec && sec.querySelector("h2");
          var secHasHi = !!(sec && sec.querySelector(":scope > .bank-open .ex"));
          foldLow(drill, !!((h && /加练/.test(h.textContent)) || secHasHi));
        });
        /* ③续 超纲审计：可能考直显区（bank-open）里降为变式/保险的题
           同样折成二级，不和可能考同级摊开；考点小标题位置不动。 */
        document.querySelectorAll("section.card > .bank-open").forEach(function (box) {
          var lo = directEx(box).filter(function (ex) { return rank(ex) > 0; });
          if (!lo.length) return;
          var d = document.createElement("details");
          d.className = "trunk-low";
          var s = document.createElement("summary");
          s.textContent = "低优先级 " + lo.length + " 道（变式/保险）· 可能考做完再练";
          d.appendChild(s);
          box.insertBefore(d, lo[0]);
          lo.forEach(function (ex) { d.appendChild(ex); });
        });
        /* ① 深讲：默认折叠，并从判据与题之间挪到题后面——
           先学主干、马上做题，卡住再展开为什么/例子/易混。 */
        document.querySelectorAll("section.card > details.deep").forEach(function (deep) {
          deep.removeAttribute("open");
          var sum = deep.querySelector("summary");
          if (sum) sum.textContent = "深讲：为什么 · 例子 · 易混对照（卡住再看）";
          var sec = deep.parentElement;
          var bank = sec.querySelector(":scope > .bank-fold");
          if (bank) { sec.insertBefore(deep, bank); return; }
          var drills = sec.querySelectorAll(":scope > .drill, :scope > .practice");
          var last = drills[drills.length - 1];
          if (last && last.nextSibling) sec.insertBefore(deep, last.nextSibling);
          else if (last) sec.appendChild(deep);
        });

        /* ④ 题库：标题先说可能考道数；打开后可能考直接显示，
           变式/保险整段再折一层，不和可能考同级摊开。 */
        document.querySelectorAll("details.bank-fold").forEach(function (bank) {
          var exs = directEx(bank);
          var hi = exs.filter(function (ex) { return rank(ex) === 0; }).length;
          var lo = exs.length - hi;
          var sum = bank.querySelector("summary");
          if (sum) {
            sum.textContent = hi
              ? "★ 题库可能考 " + hi + " 道 · 先练这批" +
                (lo ? "（变式/保险 " + lo + " 道折在里面）" : "")
              : "题库题 " + exs.length + " 道（变式/保险 · 可能考做完再练）";
          }
          var kids = Array.prototype.slice.call(bank.children);
          var group = null;
          kids.forEach(function (kid) {
            if (kid.classList && kid.classList.contains("bank-phase")) {
              group = /变式|保险/.test(kid.textContent) ? [] : null;
              if (group) {
                var d = document.createElement("details");
                d.className = "trunk-low";
                var s = document.createElement("summary");
                s.textContent = kid.textContent.trim();
                d.appendChild(s);
                bank.insertBefore(d, kid);
                group.push(d);
                kid.remove();
              }
              return;
            }
            if (group && kid.tagName !== "SUMMARY") group[0].appendChild(kid);
          });
        });
      })();
;
/* v44 续：章节导语段与一句话、考试地图重复占主干，折成二级；
         主干只留旁白（一句话）→ 口诀气泡 → 考试地图。 */
      (function () {
        document.querySelectorAll("section.card > .lead").forEach(function (lead) {
          var d = document.createElement("details");
          d.className = "trunk-low";
          var s = document.createElement("summary");
          s.textContent = "本章讲什么（展开）";
          d.appendChild(s);
          lead.parentElement.insertBefore(d, lead);
          d.appendChild(lead);
        });
      })();
;
/* v55 重点主干上色 + 速背主干链（什么+什么+什么）
         加粗按词义分四色；要背蓝框与名词卡的范文里抽主干词串成速背链。 */
      (function () {
        var LABELS = ["要写", "要背", "判据", "主干", "速记", "口诀", "标准答案",
          "必背范文", "背这副骨架", "关键行", "过关标准", "答题顺序", "填空认书版",
          "说人话", "说清楚版", "先背", "速背主干"];
        var TRAP = /(不是|不能|不要|别把|别混|别写|别叠|不考|没有|不等于|禁止|切勿|不对应|不属于|不可|不得|不会|不选|不写|不混|不叠|不占|不超|不借|不比|不保留|不直接|不要写反|写反|易错|坑)/;
        var REL = /(→|⇒|对应|组成|构成|顺序|导致|决定|相连|连接|传送|传递|先.+后)/;
        var NUM = /([0-9０-９]|＝|=|≤|≥|×|÷|%|必须|必有|必考|必背|至少|最多|最少|每条|每个|每步|只|仅|全部|所有|恰好|固定|一组|一个|一条)/;
        function classify(t) {
          if (TRAP.test(t)) return "trap";
          if (REL.test(t)) return "rel";
          if (NUM.test(t)) return "num";
          return "main";
        }
        function clean(t) {
          return (t || "").replace(/\s+/g, " ").trim()
            .replace(/^[「『（(【\s]+/, "").replace(/[」』）)】。；;，,：:\s]+$/, "");
        }
        function isLabel(t) {
          var c = clean(t).replace(/[：:]$/, "");
          return LABELS.indexOf(c) >= 0 || (/^[^\s]{1,8}[：:]$/.test(t.trim()) && c.length <= 8);
        }
        /* 1) 全站学习区加粗按语义上色；「主干：…」这类把标签拆出来单独金色 */
        var scope = ".card b,.mem b,.term b,.oneline b,.must b,.exam-row b,.ex .a b," +
          ".tk-std b,.tk-noun b,.goal b,.mnemonic b,.judge b,.vs-cell b,figcaption b,table.cmp td b";
        document.querySelectorAll(scope).forEach(function (b) {
          if (b.closest("h2,h3,h4,button,.mem-head,.exam-head,.sec-head,.tk-tpl,.source-code,pre,code")) return;
          var t = b.textContent.trim();
          if (!t) return;
          var m = t.match(/^([^：:]{1,10}[：:])([\s\S]+)$/);
          if (m && LABELS.indexOf(clean(m[1]).replace(/[：:]$/, "")) >= 0 && b.children.length === 0) {
            var lab = document.createElement("span");
            lab.className = "k-label"; lab.textContent = m[1];
            b.textContent = m[2];
            b.parentNode.insertBefore(lab, b);
            t = m[2].trim();
            if (!t) { b.remove(); return; }
          } else if (isLabel(t)) {
            b.classList.add("k-label"); return;
          }
          b.classList.add("k-" + classify(t));
        });
        /* 2) 从范文/骨架的加粗里抽主干词，串成速背链 */
        function chipsFrom(root) {
          var out = [], seen = {};
          root.querySelectorAll("b").forEach(function (b) {
            if (b.closest(".mem-head,.tk-tpl,.source-code,pre,code,button,h3")) return;
            var t = clean(b.textContent);
            if (!t || isLabel(t) || t.length < 2) return;
            var pieces = t.length > 22 ? t.split(/[、，；;]/) : [t];
            pieces.forEach(function (pc) {
              pc = clean(pc);
              if (pc.length < 2 || pc.length > 26 || isLabel(pc)) return;
              if (/^(例|坑|注意|其中|即|也就是)$/.test(pc)) return;
              if (seen[pc]) return;
              seen[pc] = 1; out.push(pc);
            });
          });
          return out.slice(0, 8);
        }
        function makeChain(chips) {
          var box = document.createElement("div");
          box.className = "backbone";
          box.setAttribute("aria-label", "速背主干：" + chips.join("加"));
          var k = document.createElement("span");
          k.className = "bb-k"; k.textContent = "速背主干";
          box.appendChild(k);
          chips.forEach(function (c, i) {
            if (i > 0) {
              var plus = document.createElement("span");
              plus.className = "bb-plus"; plus.textContent = "+";
              plus.setAttribute("aria-hidden", "true");
              box.appendChild(plus);
            }
            var chip = document.createElement("span");
            chip.className = "bb-chip bb-" + classify(c);
            chip.textContent = c;
            box.appendChild(chip);
          });
          return box;
        }
        /* 要背蓝框：先详细介绍讲懂，速背主干链放最后收尾 */
        document.querySelectorAll(".mem").forEach(function (mem) {
          if (mem.querySelector(":scope > .backbone")) return;
          var chips = chipsFrom(mem);
          if (chips.length < 3) return;
          mem.appendChild(makeChain(chips));
        });
        /* 名词卡（微命令/微指令/微程序这类）：链放在「要写」范文前面 */
        document.querySelectorAll(".term").forEach(function (term) {
          if (term.querySelector(".backbone")) return;
          var say = term.querySelector(".say");
          if (!say) return;
          var chips = chipsFrom(say);
          if (chips.length < 2) return;
          term.insertBefore(makeChain(chips), say);
        });
      })();
;
/* 名词卡 / 问答骨架卡：标题旁直接标题型（名词解释 / 问答题） */
      (function () {
        document.querySelectorAll(".term").forEach(function (term) {
          var h = term.querySelector("h3");
          if (!h || h.querySelector(".qt-tag")) return;
          var t = h.textContent.trim();
          var label = /^骨架/.test(t) ? "问答题" :
            t === "控存与微周期" ? "选择 / 问答" : "名词解释";
          var tag = document.createElement("span");
          tag.className = "qt-tag";
          tag.textContent = label;
          h.appendChild(tag);
        });
      })();
;
/* ===== v68 小例题：82节每节一道同题型小例题（相关考点+分步+易错），
         插在先说人话之后；数据同时供刷题模块按节调出。 ===== */
      window.__miniExamples = {"ch3-parts": ["CPU四部分与指令译码器", "选择题", "下列关于指令译码器的说法，正确的是（　）A. 在寄存器组里暂存操作码　B. 在控制器里认操作码　C. 是CPU的第五部分　D. 负责算加法", ["先分工：寄存器组负责<b>暂存数</b>，ALU负责<b>算</b>，控制器负责<b>指挥</b>，内部总线负责<b>搬运</b>。", "译码就是把操作码认出来、决定下一步发什么控制信号，这是控制器的活。", "所以选 <b>B</b>；它不暂存操作码，也不是第五部分。"], "易错：选寄存器/芯片的是<b>选择译码器</b>（如74LS138）；指令译码器只认操作码。"], "ch3-dp": ["循环过程与 PC/IR 分工", "问答题", "计算机运行程序遵循什么样的循环过程？PC 和 IR 在这个过程中各起什么作用？", ["先写循环：<b>取指→译码→执行</b>，周而复始。", "取指：照 PC 里的地址去主存把指令取进 IR，PC 指向再下一条。", "译码：控制器内的指令译码器认操作码；执行：按指令干活，干完回到取指。", "分工一句：<b>PC 管下一条</b>（存下一条指令地址、自动递增），<b>IR 管当前条</b>（存当前正在执行的指令）。"], "易错：PC / IR 写反最丢分；第1章「分析阶段」就是译码，同一步别答成两步。一条指令的微操作细节条件可略，在本节保险折叠里。"], "ch3-cycle": ["六工作周期与三级时序", "选择/问答", "ADD R1,[2000H] 执行完正好有中断请求，它依次经历哪些工作周期？", ["先抓必有：每条指令都有<b>FT取指</b>和<b>ET执行</b>。", "源操作数带方括号在主存里，要多一个<b>ST取源操作数</b>。", "执行完响应中断，再进<b>IT中断周期</b>；IT后回FT取中断服务程序第一条。", "顺序：<b>FT → ST → ET → IT → FT</b>。"], "易错：六周期名单顺序不是每条都走一遍；没存储器操作数就没有ST/DT。"], "ch3-micro": ["微命令/微操作/微指令/微程序", "名词解释", "解释「微指令」，并说清它和微程序、微命令的关系。", ["先定位层级：机器指令是菜名，<b>微程序是整张菜谱</b>。", "<b>微指令是菜谱的每一步</b>，由若干微命令组成。", "<b>微命令</b>是控制器发出的控制信号，<b>微操作</b>是部件照信号做的动作。", "答题骨架：微指令＝一步＋含微命令＋一串微指令组成微程序。"], "易错：四个词别混层级——程序（一串）＞指令（一步）＞命令（信号）→操作（动作）。"], "ch3-ctrl": ["微指令字段编码", "计算选择", "某微指令字段要控制9个互斥的微命令，该字段至少需要几位？", ["互斥就是同一时刻最多发一个，再加上<b>「都不发」</b>这一种状态。", "状态总数＝9+1＝10种。", "3位只能编8种不够，4位能编16种，所以至少<b>4位</b>。"], "公式：位数＝对（信号数+1）取log₂向上取整；最容易漏掉「都不发」。"], "ch1-s1": ["存储程序与冯·诺依曼思想", "选择题", "存储程序计算机中，指令和数据都存放在主存里，CPU靠什么区分它们？（　）A. 存放位置不同　B. 取指周期取的是指令、执行时取的是数据　C. 数据带特殊标记　D. 指令存在ROM里", ["先想流程：CPU先按PC去主存<b>取指</b>，这时取回的按指令解释。", "执行指令需要操作数时，再去主存取，这时取回的按<b>数据</b>用。", "同一块主存、靠<b>取的时机</b>区分，所以选 <b>B</b>。"], "易错：指令和数据形式上都是二进制串，没有特殊标记；PC指向哪，哪就是下一条指令。"], "ch1-s2": ["五大部件与主机组成", "选择题", "下列哪一组是「主机」的组成部分？（　）A. CPU＋主存　B. CPU＋显示器　C. 主存＋键盘　D. CPU＋硬盘", ["先划范围：五大部件是运算器、控制器、存储器、输入、输出。", "<b>主机＝CPU（运算器+控制器）＋主存</b>。", "显示器、键盘是外设，硬盘是辅存，都不算主机，选 <b>A</b>。"], "易错：硬盘是辅存不是主存；「整台电脑」不等于主机。"], "ch1-s3": ["MAR/MDR与主存容量", "计算选择", "MAR为20位、MDR为16位，主存容量是多少？", ["MAR管地址：20位能编 <b>2²⁰＝1M</b> 个单元。", "MDR管一次读写的数据宽度：每单元<b>16位＝2字节</b>。", "容量＝1M×2B＝<b>2MB</b>（也可写1M×16位）。"], "易错：MAR决定单元个数，MDR决定每单元位数，别把两个数乘反了对象。"], "ch1-s4": ["主频/CPI/MIPS", "计算选择", "主频3GHz、CPI＝1.5，MIPS是多少？", ["主频3GHz＝每秒30亿个时钟周期，写成<b>3000MHz</b>。", "每条指令平均耗1.5个时钟，所以每秒指令数＝3000÷1.5。", "MIPS＝<b>2000</b>（每秒20亿条）。"], "公式：MIPS＝主频(MHz)÷CPI；主频高但CPI也大，照样可能慢。"], "ch2-s1": ["原码/反码/补码", "计算题", "8位写出 −13 的原码、反码、补码。", ["先写+13的二进制：00001101。", "原码：符号位改1 → <b>10001101</b>。", "反码：符号位不动、数值位取反 → <b>11110010</b>。", "补码：反码加1 → <b>11110011</b>。"], "易错：取反时符号位不参与；8位补码范围−128~+127，−128只有补码有。"], "ch2-s2": ["补码加减与判溢出 ★大题", "计算大题", "8位补码计算 (−45) − 13，写出过程并判溢出。", ["减法变加法：(−45)＋(−13)，机器只做补码加法。", "写补码：[−45]补＝11010011，[−13]补＝11110011。", "逐位相加（符号位一起加、最高进位舍去）：得 <b>11000110</b>。", "读结果：11000110是−58；两负数相加结果仍为负，<b>不溢出</b>。"], "判溢出只看：同号相加结果变号才溢出；异号相加永不溢出。"], "ch2-s3": ["算术移位与逻辑移位", "计算选择", "10110100 分别算术右移1位、逻辑右移1位，结果是？", ["先看符号位：最高位是1，表示负数。", "算术右移：右边移出1位，左边<b>补符号位1</b> → <b>11011010</b>。", "逻辑右移：左边一律<b>补0</b> → <b>01011010</b>，正负都变了。"], "易错：算术右移保符号；算术左移符号跟着移、变号就是溢出，不能笼统说移位保符号。"], "ch2-s4": ["浮点规格化表示", "计算选择", "二进制数 101.1 规格化表示时，阶码和尾数各是什么？", ["规格化就是把小数点挪到第一个1后面：101.1＝<b>1.011×2²</b>。", "小数点左移了2位，所以<b>阶码＝2</b>。", "尾数是小数点后面的 <b>011</b>（整数位的1默认有、不用存）。"], "易错：阶码符号看挪动方向——数变小了阶码为正；尾数别把默认的1重复写。"], "ch2-s5": ["CRC校验编码", "计算题", "数据1101，生成多项式G(x)＝1011，求CRC校验码。", ["G是4位，余数3位：数据后面先补3个0 → 1101000。", "做模2除法（异或、不借位）：1101000÷1011，余数＝<b>001</b>。", "校验码＝数据＋余数＝<b>1101001</b>。"], "易错：补0个数＝G位数−1；接收方用同一个G去除，余数为0才算没错。"], "ch4-s1": ["指令格式与操作码位数", "选择题", "操作码占5位，最多能表示多少种操作？ADD R1,R2 是几地址指令？", ["5位二进制共有 2⁵＝<b>32</b> 种组合，所以最多32种操作。", "ADD R1,R2 写了两个地址、结果存回R1，是<b>二地址指令</b>。"], "变式：地址写得越少指令越短，但要多走几步；零地址默认取栈顶。"], "ch4-s2": ["寻址方式与EA计算", "填空/计算", "(BX)＝0100H、(SI)＝0002H，MOV AX,[BX+SI+10H] 的寻址方式和EA是？", ["先看方括号：带括号＝去主存取数，名字前加「存储器寻址的」。", "括号里两个寄存器＋位移量 → <b>存储器寻址的相对基址变址寻址</b>。", "EA＝(BX)+(SI)+10H＝0100H+0002H+10H＝<b>0112H</b>。"], "名字规律：有位移加「相对」，两个寄存器叫「基址变址」，拼起来就是全名。"], "ch4-s3": ["默认段与物理地址", "计算题", "(SS)＝3000H、(DS)＝2000H、(BP)＝0100H，求 [BP] 的物理地址。", ["先认默认段：括号里有BP，默认用<b>SS</b>，题面给的DS是陷阱。", "EA＝(BP)＝0100H。", "物理地址＝SS×16＋EA＝30000H＋0100H＝<b>30100H</b>。"], "记搭配：BX/SI/DI配DS，BP/SP配SS；段×16就是末尾添0。"], "ch6-s1": ["RAM/ROM与易失性", "选择题", "开机程序断电后仍要保留，应存放在（　）A. RAM　B. ROM　C. Cache　D. 寄存器", ["先抓关键词：断电保留＝<b>非易失</b>。", "RAM、Cache、寄存器断电都丢数据（易失）。", "ROM断电不丢，所以选 <b>B</b>。"], "易错：ROM是非易失；SRAM不需刷新、DRAM靠电容要刷新。"], "ch6-s2": ["字位扩展与片选位 ★大题", "连接大题", "用2K×4位芯片组成8K×8位存储器，需要几片？地址线怎么分工？", ["先拼宽：每组要8位，2片4位并排 → 每组2片（位扩展）。", "再拼深：8K÷2K＝4组（字扩展），总片数＝2×4＝<b>8片</b>。", "片内：2K＝2¹¹，低11位<b>A0–A10</b>各片共用。", "选组：4组需要2位，<b>A11、A12</b>做片选。"], "四步：算片数→分组→低位片内高位片选→逐组写地址范围。"], "ch6-s3": ["例6.1连接框架与地址范围", "连接大题", "某连接题两组地址范围为2000H–3FFFH、4000H–5FFFH，A0–A12片内。访问4000H时选哪组？哪根CS为0？", ["4000H落在4000H–5FFFH里，所以选<b>RAM组1</b>。", "看高位：4000H的A14A13＝10，进译码器选组。", "A14A13＝10 时 CS3#＝0，CS为0的那组才选中（低有效）。"], "读图先看两件事：同组拼宽、哪根高位线选组；范围题逐组写首尾。", "<figure class=\"fig\"><button type=\"button\" class=\"fig-zoom\" aria-label=\"放大看图：例6.1 地址拆分，访问4000H选RAM组1\"><svg viewBox=\"0 0 560 308\" role=\"img\" aria-label=\"例6.1 地址拆分：A14A13等于10，CS3为0选RAM组1，A12到A0片内选单元\"><text class=\"f-t\" x=\"280\" y=\"34\" text-anchor=\"middle\" style=\"font-size:16.5px;\">访问 4000H = 0100 0000 0000 0000</text><rect class=\"f-box f-warm\" x=\"24\" y=\"56\" width=\"96\" height=\"62\" rx=\"10\"/><text class=\"f-t\" x=\"72\" y=\"84\" text-anchor=\"middle\" style=\"font-size:16px;\">CS3# = 0</text><text class=\"f-s\" x=\"72\" y=\"106\" text-anchor=\"middle\" style=\"font-size:12.5px;\">选 RAM 组1</text><rect class=\"f-box f-acc\" x=\"132\" y=\"56\" width=\"150\" height=\"62\" rx=\"10\"/><text class=\"f-t\" x=\"207\" y=\"84\" text-anchor=\"middle\" style=\"font-size:16px;\">A14 A13 = 10</text><text class=\"f-s\" x=\"207\" y=\"106\" text-anchor=\"middle\" style=\"font-size:12.5px;\">选组（进译码器）</text><rect class=\"f-box\" x=\"294\" y=\"56\" width=\"242\" height=\"62\" rx=\"10\"/><text class=\"f-t\" x=\"415\" y=\"84\" text-anchor=\"middle\" style=\"font-size:16px;\">A12–A0 = 全 0</text><text class=\"f-s\" x=\"415\" y=\"106\" text-anchor=\"middle\" style=\"font-size:12.5px;\">片内：选组里第 0 个单元</text><rect class=\"f-box\" x=\"24\" y=\"168\" width=\"246\" height=\"66\" rx=\"10\"/><text class=\"f-t\" x=\"147\" y=\"196\" text-anchor=\"middle\" style=\"font-size:15.5px;\">RAM组0 2000H–3FFFH</text><text class=\"f-s\" x=\"147\" y=\"219\" text-anchor=\"middle\" style=\"font-size:12.5px;\">A14A13 = 01，CS2# = 0</text><rect class=\"f-box f-acc\" x=\"290\" y=\"168\" width=\"246\" height=\"66\" rx=\"10\"/><text class=\"f-t\" x=\"413\" y=\"196\" text-anchor=\"middle\" style=\"font-size:15.5px;\">RAM组1 4000H–5FFFH ✓</text><text class=\"f-s\" x=\"413\" y=\"219\" text-anchor=\"middle\" style=\"font-size:12.5px;\">A14A13 = 10，CS3# = 0，这次选它</text><path class=\"f-arr\" d=\"M207 122 L360 162\"/><path d=\"M360 162 L348 160\" style=\"stroke:var(--accent);stroke-width:2.6;stroke-linecap:round;fill:none\"/><path d=\"M360 162 L352 151\" style=\"stroke:var(--accent);stroke-width:2.6;stroke-linecap:round;fill:none\"/><text class=\"f-lab\" x=\"280\" y=\"272\" text-anchor=\"middle\">A14A13 = 10 → CS3# = 0</text><text class=\"f-s\" x=\"280\" y=\"296\" text-anchor=\"middle\" style=\"font-size:13px;\">CS为0的那组才选中（低有效）</text></svg></button><figcaption><b>看图记：</b>高位先选组、低位再选单元；4000H 的 A14A13=10，CS3#=0，所以选<b>RAM组1</b>。</figcaption></figure>"], "ch6-s4": ["Cache平均访存时间", "计算选择", "命中时间2ns、缺失率5%、缺失开销40ns，平均访存时间是多少？", ["套公式：平均＝命中时间＋缺失率×缺失开销。", "代数：2＋0.05×40＝2＋2＝<b>4ns</b>。"], "降低三要素：降缺失率、减缺失开销、减命中时间；换大光盘三项都不改变。"], "ch6-s5": ["存储器带宽", "名词/计算", "一次传4字节、存取周期50ns，存储器带宽是多少？", ["带宽＝每秒能搬多少字节。", "50ns搬4B，1秒有 1÷50ns＝2000万个周期。", "带宽＝4B×2000万＝<b>80MB/s</b>。"], "名词答法：单位时间内传送的字节数；计算先统一到「每秒」。"], "ch7-s1": ["I/O接口与端口", "选择题", "CPU读键盘字符前，先查状态端口是为了（　）A. 取字符　B. 确认数据已准备好　C. 清除中断　D. 改变波特率", ["先分端口：<b>数据端口</b>放字符本身，<b>状态端口</b>汇报准备好没有。", "没准备好就去读，只能读到垃圾数据。", "所以先查状态、就绪后再读数据，选 <b>B</b>。"], "易错：接口是整块电路，端口是接口里能被CPU访问的寄存器格子。"], "ch7-s2": ["总线仲裁 ★必考", "选择/问答", "链式查询仲裁中，3个设备串在同一条BG线上，谁的优先级最高？", ["链式查询的BG信号从仲裁器出发，<b>逐个设备往下传</b>。", "离仲裁器最近的设备先收到BG，先占用总线。", "所以<b>离仲裁器最近者优先级最高</b>，越远越低。"], "对照：计数器定时查询看计数起点；独立请求各有BR/BG线、判优最灵活。"], "ch7-s3": ["屏蔽字填法 ★大题", "大题", "4个中断源处理次序为2、4、1、3（屏蔽字从左到右对应源1~4），写源1的屏蔽字。", ["规则：排在它前面的填0（能打断它），自己和后面的填1（拦住）。", "源1前面是2、4 → 这两位填0；源1自己和源3填1。", "按源1、2、3、4排：1、0、1、0 → 屏蔽字 <b>1010</b>。"], "易错：屏蔽字改的是处理优先级；硬件排队的响应优先级改不了。"], "ch7-s4": ["DMA传送方式", "选择题", "磁盘整块数据读入主存、CPU几乎不参与，应采用（　）A. 查询　B. 中断　C. DMA　D. 通道程序逐字搬", ["先看数据量：整块搬运、量大。", "查询要CPU盯着，中断要逐字打断，都太占CPU。", "DMA由控制器成块直达主存，CPU只管头尾，选 <b>C</b>。"], "易错：DMA周期挪用时CPU让出总线；传完发中断收尾。"], "ch7-s5": ["四种传送方式对比", "选择题", "键盘每敲一个字符就通知CPU取走，这属于哪种方式？", ["数据是一个一个来的、间隔不定。", "CPU不用一直盯着（那是查询），等通知再处理。", "这是<b>中断方式</b>；整块搬运才轮到DMA。"], "对照记：查询=盯着等，中断=按铃叫，DMA=整箱直达。"], "os1-s1": ["OS功能与系统调用", "选择题", "用户程序想读磁盘文件，必须通过什么进入内核？（　）A. 直接写磁盘端口　B. 系统调用　C. 函数调用　D. 中断向量表", ["先分态：用户态不能直接碰硬件，内核态才能。", "系统调用是用户程序请求OS服务的<b>唯一正规入口</b>，会陷入内核。", "所以选 <b>B</b>；普通函数调用不切换特权级。"], "易错：访管/系统调用是自愿陷入；缺页是强迫性异常，别混。"], "os1-s2": ["批处理/分时/实时分类", "选择题", "导弹控制系统要求信号必须在规定时间内处理完，属于（　）A. 批处理　B. 分时　C. 实时　D. 网络OS", ["先抓关键词：「必须在规定时间内」＝有严格时限。", "分时管多人轮流用、响应快；批处理管吞吐量。", "有时限保证的是<b>实时系统</b>，选 C。"], "判题口诀：多人交互看分时，时限保证看实时，成批作业看批处理。"], "os1-s3": ["并发/共享/异步三特征", "判断题", "单CPU上两个进程「同时」运行，说明它们是并行的。（　）", ["先分词：<b>并行</b>是同一瞬间真的一起跑，需要多核。", "单CPU只能交替推进：宏观同时、微观串行，这叫<b>并发</b>。", "所以这句话<b>错</b>。"], "易错：并发是同一时间间隔内交替推进；某一瞬间全阻塞只是停顿，不矛盾。"], "os3-s1": ["进程与PCB", "选择题", "同一程序打开两个窗口，是几个进程？PCB有几份？", ["程序是静态文件，进程是运行起来的实例。", "开两个窗口＝两个运行实例＝<b>2个进程</b>。", "每个进程一份PCB（身份证），所以<b>PCB也是2份</b>，数据各一份。"], "易错：进程＝程序段＋数据段＋PCB；没有PCB就没有进程身份。"], "os3-s2": ["状态转换与就绪计数", "选择题", "单CPU、10个进程，就绪进程最多几个？最少几个？", ["先想：只要有就绪进程，CPU就不会闲着，必有1个在运行。", "所以就绪最多＝10−1＝<b>9个</b>，不能选10。", "最少<b>0个</b>：1个运行其余全阻塞，或10个全阻塞、CPU空闲。"], "判据一句：有就绪必有运行（单CPU），无运行只因无就绪全阻塞。"], "os3-s3": ["进程控制原语", "选择题", "进程读磁盘时主动让出CPU、等数据回来再继续，它经历的状态变化是（　）", ["读磁盘要等I/O，进程自己<b>阻塞</b>：运行→阻塞，让出CPU。", "磁盘读完发中断，系统把它<b>唤醒</b>：阻塞→就绪。", "等调度选中后：就绪→运行。"], "易错：阻塞是进程主动的，唤醒只能由别的进程/系统做；创建、撤销、阻塞、唤醒都是原语。"], "os3-s4": ["线程与进程共享", "选择题", "同一进程的两个线程，下列哪项不共享？（　）A. 代码段　B. 全局变量　C. 栈　D. 打开的文件", ["线程共享进程的地址空间：代码、全局数据、文件都共享。", "但每个线程有自己的执行现场：<b>栈和寄存器不共享</b>。", "所以选 <b>C</b>。"], "易错：纯用户级线程对内核透明，一个线程阻塞系统调用会连带整个进程。"], "os4-s1": ["中断与调度时机", "选择题", "时间片用完时，靠什么打断正在运行的进程？", ["进程不会自己停下，需要外部事件打断。", "时钟每隔一段时间发<b>时钟中断</b>，系统检查时间片是否用完。", "用完就调度下一个进程上CPU。"], "对照：缺页是内中断（异常），时钟/键盘是外中断。"], "os4-s2": ["三级调度", "选择题", "把暂时不用的进程换出到外存、腾出内存，属于哪一级调度？", ["先分三级：高级管作业进不进系统，中级管换入换出，低级管CPU分给谁。", "换出腾内存是内存与外存之间的对换。", "所以是<b>中级调度</b>。"], "易错：低级调度才决定哪个进程占用CPU；中级不碰CPU分配。"], "os4-s3": ["FCFS/SJF周转时间 ★大题", "计算大题", "P1到达0服务4，P2到达1服务2，P3到达2服务1。SJF（非剥夺）平均周转时间是多少？", ["0时刻只有P1到达，先跑P1：0–4，周转＝4−0＝4。", "4时刻P2、P3都已到达，SJF挑服务最短的P3：4–5，周转＝5−2＝3。", "再跑P2：5–7，周转＝7−1＝6。", "平均周转＝(4+3+6)÷3≈<b>4.33</b>。"], "大题先画甘特图排顺序，再套周转＝完成−到达；SJF只在已到达里挑。"], "os4-s4": ["时间片轮转RR", "计算题", "P1、P2同时到达，服务时间5和3，时间片2，RR下谁先完成？完成时刻？", ["轮流跑：P1跑0–2，P2跑2–4，P1跑4–6。", "P2还剩1：6–7跑完，<b>P2先完成，完成时刻7</b>。", "P1还剩1：7–8跑完，完成时刻8。"], "易错：时间片大到一次跑完就退化为FCFS；太小则切换开销大。"], "os5-s1": ["临界区与互斥", "选择题", "两个进程同时对共享变量x加1，结果只加了1次，原因是（　）", ["加1分三步：读x、加1、写回。", "两进程都读到旧值、都写回同一个新值，一次加法被覆盖。", "这是没做<b>互斥</b>保护的与时间有关的错误。"], "易错：临界资源是被访问的对象，临界区是访问它的那段代码。"], "os5-s2": ["信号量PV与S值含义", "选择题", "信号量S＝−2，此时做一次V操作后，S和等待队列怎么变？", ["S为负，绝对值就是排队等待的进程数：有2个在等。", "V操作：S加1变成<b>−1</b>，同时唤醒其中<b>1个</b>进程。", "还剩1个继续等。"], "记法：P是申请（S−1，不够就等），V是释放（S+1，有人等就唤醒）。"], "os5-s3": ["生产者消费者母版 ★大题", "伪代码大题", "缓冲区大小2，写出生产者的PV顺序并标初值。", ["先定初值：empty＝2（空位）、full＝0（产品）、mutex＝1（锁）。", "生产者：<b>P(empty)</b>等空位 → <b>P(mutex)</b>上锁 → 放产品 → <b>V(mutex)</b>解锁 → <b>V(full)</b>通知。", "消费者对称：P(full)→P(mutex)→取→V(mutex)→V(empty)。"], "铁律：先P同步（等条件）再P互斥（上锁），顺序反了会死锁。"], "os5-s4": ["管程与进程通信", "选择题", "进程通信中速度最快的方式是（　）A. 消息缓冲　B. 信箱　C. 共享存储　D. 管道", ["消息类要把数据拷贝进出内核，有拷贝开销。", "共享存储是直接读写同一块内存，不拷贝。", "所以选 <b>C</b>；代价是要自己做同步。"], "易错：快不等于省心；管程把上锁解锁交给编译器，防P/V写反。"], "os6-s1": ["死锁四条件", "判断题", "四个死锁条件都满足，就一定发生死锁。（　）", ["四条件是：互斥、占有等待、不可剥夺、循环等待。", "它们是死锁的<b>必要条件</b>：缺一不可，但全中只是「可能」。", "所以这句话<b>错</b>：全中才可能死锁，不是必然。"], "对照：饥饿是长期等不到、可能仍在运行；死锁必然饥饿不成立。"], "os6-s2": ["预防/避免/检测解除", "选择题", "按序分配资源、要求进程递增申请，属于（　）A. 死锁预防　B. 死锁避免　C. 死锁检测　D. 死锁解除", ["先分时机：预防是事先定规则破坏条件；避免是分配前算安全性；检测是发生后查。", "按序申请破坏的是<b>循环等待</b>条件，事先定好规则。", "所以选 <b>A 预防</b>。"], "对照：银行家算法是避免；检测允许死锁发生、查到再解除。"], "os6-s3": ["银行家算法安全序列 ★大题", "计算大题", "可用资源3。P1还差2、已占5；P2还差6、已占2。给出安全序列。", ["先找还差≤可用的：P1还差2≤3，能先跑完。", "P1跑完归还已占5：可用＝3＋5＝8。", "P2还差6≤8，也能跑完。安全序列：<b>P1 → P2</b>。"], "套路：每轮找Need≤Work的进程，跑完把Allocation加回Work，重复。"], "os7-s1": ["重定位", "选择题", "程序装入内存后还能移动位置，靠的是（　）A. 静态重定位　B. 动态重定位　C. 链接　D. 覆盖", ["静态重定位在装入时一次改完地址，之后不能动。", "动态重定位每次访问都加重定位寄存器的基址，程序以为自己从0开始。", "能移动靠<b>动态重定位</b>，选 B。"], "例子：基址10000，程序访问500，实际物理地址10500，程序毫无察觉。"], "os7-s2": ["分区分配三算法", "计算选择", "空闲分区依次200K、90K、150K，来120K作业，首次/最佳/最坏适应各选哪块？", ["首次适应：从头找第一块够大的 → <b>200K</b>。", "最佳适应：够大里面最小的 → <b>150K</b>（90K不够）。", "最坏适应：选最大的 → <b>200K</b>。"], "易错：最佳适应留下的碎片最小但最碎；伙伴系统只能与等大伙伴合并。"], "os7-s3": ["分页地址转换 ★大题", "计算大题", "页大小2KB，逻辑地址5000，2号页在7号页框，求物理地址。", ["先拆地址：页号＝5000÷2048＝<b>2</b>，页内偏移＝5000−4096＝<b>904</b>。", "查页表：2号页→7号页框。", "物理地址＝7×2048＋904＝<b>15240</b>。"], "套路：逻辑地址拆页号+偏移，偏移不变，只把页号换成页框号。"], "os7-s4": ["分段地址转换与越界", "计算选择", "段表：数据段基址5000、段长400。访问数据段偏移500，会怎样？", ["分段先查段长：偏移500＞段长400。", "超了直接<b>越界中断</b>，根本不拼物理地址。", "若偏移300：物理地址＝5000＋300＝5300。"], "对照分页：分页偏移不会越界（页大小固定）；分段必须先判段长。"], "os8-s1": ["虚拟存储器原理", "选择题", "1GB程序能在256MB内存上运行，靠的是（　）A. 压缩　B. 局部性原理、只装当前需要的页　C. 把程序切碎丢弃　D. 提高主频", ["程序同一时刻真正用到的页只有一小部分，这叫<b>局部性</b>。", "只把当前需要的页装入主存，其余留在外存，需要时再调。", "所以选 <b>B</b>，逻辑空间可以大于物理空间。"], "易错：虚存扩的是容量，Cache补的是速度，别安反。"], "os8-s2": ["缺页中断处理", "选择题", "页框全满时缺页，被换出的页被修改过，必须先（　）A. 直接覆盖　B. 写回外存再覆盖　C. 丢弃　D. 复制到Cache", ["被改过的页叫脏页，主存里的是最新数据。", "直接覆盖会丢数据，必须先<b>写回外存</b>。", "写回后腾出页框，再调入缺的页，选 B。"], "流程：缺页→选牺牲页→脏则写回→调入新页→改页表→重执行指令。"], "os8-s3": ["FIFO/LRU页面置换 ★大题", "计算大题", "3个页框，引用串1,2,3,1,4,1。FIFO和LRU各缺页几次？", ["前三个1,2,3填满框：缺页3次；引用1命中。", "引用4缺页：FIFO换最早进的1，LRU换最久没用的2。", "再引用1：FIFO下1已被换出→缺页（共<b>5次</b>）；LRU下1还在→命中（共<b>4次</b>）。"], "手算套路：逐个引用画框内页表，命中打勾、缺页标换谁。"], "os8-s4": ["抖动与工作集", "选择题", "进程频繁缺页、CPU忙于换页却几乎不推进，这种现象叫（　）", ["当前阶段反复用的页集合叫工作集。", "分到的页框比工作集小得多，刚换入又被换出。", "这叫<b>抖动</b>；解法是给够页框或减少多道程序度。"], "易错：抖动不是FIFO特有，框太少哪种算法都抖。"], "os9-s1": ["I/O控制方式", "选择题", "DMA方式下CPU的参与程度是（　）A. 逐字搬运　B. 只在开始和结束时介入　C. 全程盯着　D. 完全不参与", ["DMA开始时CPU设好地址和字数，传送由控制器成块完成。", "传完发中断，CPU收尾处理。", "所以选 <b>B</b>：只管头尾。"], "对照：查询=全程盯，中断=逐字打断，DMA=整块直达。"], "os9-s2": ["SPOOLing", "选择题", "三人同时打印互不等待，靠SPOOLing把独占设备改造成（　）", ["打印内容先写进输出井（磁盘上的队列），用户程序直接返回。", "打印机按队列顺序一份份打。", "独占设备被改造成<b>共享设备</b>（虚拟设备）。"], "记结构：输入井/输出井＋输入/输出进程；本质是空间换时间。"], "os9-s3": ["缓冲技术", "选择题", "双缓冲的主要作用是（　）A. 完全消除等待　B. 设备传送一块时CPU处理另一块、提高并行　C. 取消中断　D. 扩大磁盘", ["单缓冲时CPU和设备轮流用同一块，要互相等。", "双缓冲：一块给设备传、一块给CPU处理，交替进行。", "选 <b>B</b>；「完全消除」太绝对，一般不选。"], "易错：缓冲缓解速度差，不能让慢设备变快。"], "os9-s4": ["磁盘调度SSTF", "计算小题", "磁头在50，请求82、37、65，SSTF的访问顺序和总寻道距离？", ["先算距离：到82是32，到37是13，到65是15。", "SSTF挑最近的：先37（13），再65（28），最后82（17）。", "总距离＝13＋28＋17＝<b>58</b>。"], "对照：FCFS按到达顺序；SCAN像电梯来回扫，C-SCAN单向扫到头跳回。"], "os10-s1": ["FCB与文件目录", "选择题", "按文件名打开文件时，系统先查什么找到文件在磁盘的位置？", ["目录里存的是文件名到<b>FCB</b>的对应。", "FCB（文件控制块）记录大小、位置、权限等属性。", "查到FCB才知道去磁盘哪几块读数据。"], "记法：FCB是文件的身份证，目录是按名字查身份证的索引。"], "os10-s2": ["文件物理结构", "选择题", "视频要快进到中间，下列哪种结构最慢？（　）A. 连续　B. 索引　C. 链接　D. 都一样", ["连续和索引都能直接算出中间块的位置，随机访问快。", "链接结构要从头一块块顺着指针数过去。", "所以选 <b>C 链接</b>。"], "对照：连续快但有外部碎片，索引多占一块索引块，链接无碎片但只能顺序读。"], "os10-s3": ["位示图", "计算小题", "磁盘2000个盘块，位示图每字32位，需要多少个字？", ["位示图一位对应一个盘块：共需2000位。", "每字32位：2000÷32＝62.5，向上取整。", "需要<b>63个字</b>。"], "判读：位为0表示空闲、1表示占用（以题面约定为准）。"], "os10-s4": ["硬链接与符号链接", "选择题", "删掉原文件后，下列哪种链接还能打开文件？（　）A. 符号链接　B. 硬链接　C. 都不能　D. 都能", ["硬链接的两个名字地位平等，都指向同一个inode。", "删掉一个名字，另一个还在，文件不消失。", "符号链接存的是路径，原文件没了就断链。选 <b>B</b>。"], "易错：硬链接不能跨文件系统、一般不能链目录；符号链接可以。"], "os11-s1": ["鸿蒙论述四论点", "论述题", "论述题问鸿蒙的优势，先写哪四个论点句？", ["论点一：<b>分布式软总线</b>让多设备像一台设备。", "论点二：<b>分布式数据管理</b>跨设备共享数据。", "论点三：<b>分布式任务调度</b>把任务搬到合适设备执行。", "论点四：<b>一次开发、多端部署</b>。每点后跟一个生活例子。"], "答法：先论点句、再例子、最后扣回OS的资源管理与抽象。"], "os11-s3": ["AI与云计算备选论述", "论述题", "备选论述问云计算与OS的关系，怎么搭骨架？", ["先点题：云的本质是把计算资源虚拟化、按需分配。", "再展开：虚拟化隔离多租户，调度分配CPU/内存，存储与网络统一管理。", "最后收尾：这正是OS资源管理思想在数据中心尺度的延伸。"], "二选一优先鸿蒙；备选只记骨架，别平均用力。"], "al1-s1": ["算法四特性", "选择题", "下列哪项不是算法的特性？（　）A. 输入　B. 输出　C. 可行性　D. 有限性", ["四特性背全：<b>输入、输出、确定性、有限性</b>。", "输入可以为零，输出至少一个。", "可行性不在四特性里，选 <b>C</b>。"], "易错：程序可以不满足有限性（如操作系统常驻），算法必须有限步结束。"], "al1-s2": ["渐近记号与增长排序", "选择题", "n³ 与 n²·log n 谁增长更快？用Θ记号表示两者之和的量级。", ["先比阶：n³比n²多乘一个n，log n涨得比n慢得多。", "所以n³增长更快，是主导项。", "和的量级扔掉低阶项：<b>Θ(n³)</b>。"], "排序链：常数＜log n＜n＜n log n＜n²＜n³＜2ⁿ＜n!。"], "al1-s3": ["循环复杂度分析", "选择题", "for(i=1;i<n;i*=2) 循环体O(1)，时间复杂度是？", ["i每次翻倍：1,2,4,8,…，到n需要log₂n次。", "n＝1024时只循环10次。", "复杂度 <b>O(log n)</b>，不是O(n)。"], "判法：变量乘除变化看log，加减变化看n；嵌套循环层数决定幂次。"], "al2-s1": ["二分搜索闭区间 ★填空/编程", "程序填空", "数组[3,7,11,18,25,31,42]找25，写出每步l、r、mid（0下标闭区间）。", ["l＝0、r＝6，mid＝3，a[3]＝18＜25，去右半：l＝4。", "l＝4、r＝6，mid＝5，a[5]＝31＞25，去左半：r＝4。", "l＝r＝4，mid＝4，a[4]＝25，<b>找到，下标4</b>。"], "只记一套：闭区间l≤r，mid不是答案时l＝mid+1或r＝mid−1。"], "al2-s2": ["快速排序划分", "选择/填空", "枢轴为5，划分完成后5的位置由什么决定？数组[6,2,8,3,5]中5最终在第几个位置？", ["划分后：5左边全≤5，右边全≥5，5的位置从此定死。", "比5小的有2、3共2个，所以5前面有2个数。", "5在<b>第3个位置</b>（0下标为2），只剩左右两段递归排。"], "易错：快排不稳定；划分是灵魂，递归只管左右两段。"], "al2-s3": ["合并排序与逆序对", "计算/编程", "数组[4,1,3,2]有几对逆序对？", ["逐个找前面大、后面小的对：4和1、3、2都是逆序（3对）。", "3和2是逆序（1对）；1后面没有比它小的。", "共 <b>4对</b>。合并时右半元素先取出，左半剩余个数就是新增逆序对。"], "套路：合并时取右半元素，逆序对加左半还没取走的个数。"], "al2-s4": ["哈夫曼树与WPL", "选择题", "权值4、5、6、7建哈夫曼树，WPL是多少？", ["每次合并最小的两个：4＋5＝9。", "剩下6、7、9：合并6＋7＝13。", "剩下9、13：合并＝22。WPL＝合并和累加＝9＋13＋22＝<b>44</b>。"], "易错：WPL是每次合并和的总和，别只算最后一次。"], "al3-s1": ["矩阵链乘区间DP ★编程/填空", "编程/填空", "A1是5×10、A2是10×3、A3是3×12，两种括号化各多少次乘法？", ["(A1A2)A3：5×10×3＋5×3×12＝150＋180＝<b>330</b>。", "A1(A2A3)：10×3×12＋5×10×12＝360＋600＝<b>960</b>。", "DP枚举断点取最小，所以选先乘A1A2。"], "填表按区间长度从小到大；状态m[i][j]、枚举断点k、复杂度O(n³)。"], "al3-s2": ["最长公共子序列LCS", "编程/填空", "X＝ABCB，Y＝BDCB，LCS长度是多少？", ["子序列可以跳过字符、但顺序不能乱。", "在X里依次找B→C→B，Y里也能依次找到B→C→B。", "LCS是BCB，长度 <b>3</b>。DP转移：末字符相同就+1，不同取上/左较大者。"], "易错：子序列≠子串，子串必须连续；填空认c[i][j]的转移方向。"], "al3-s3": ["数字三角形自底向上", "编程题", "三角形：2 / 3 4 / 6 5 7，最大路径和是多少？", ["从底层往上算：3下面选max(6,5)＝6，3这格变9。", "4下面选max(5,7)＝7，4这格变11。", "塔顶2＋max(9,11)＝<b>13</b>，路径2→4→7。"], "易错：只看眼前选大数会错；自底向上每格存「从这格到底的最大和」。"], "al4-s1": ["会议安排贪心", "编程/选择", "会议(1,3)、(2,5)、(4,6)、(6,8)，最多安排几场？", ["先按<b>结束时间</b>排序：(1,3)、(2,5)、(4,6)、(6,8)。", "选(1,3)；(2,5)开始2＜3冲突跳过；选(4,6)；选(6,8)。", "共 <b>3场</b>。"], "贪心选择：结束越早，给后面留的时间越多；按开始时间排是错法。"], "al4-s2": ["分数背包贪心", "计算/编程", "容量12，物品A重10价值60、B重6价值30，分数背包最大价值？", ["先算单位价值：A是6，B是5，先装A。", "装完A剩容量2，再装B的2/6，价值加10。", "总价值＝60＋10＝<b>70</b>。"], "对照：0-1背包不能切，按单位价值贪心会错，要用DP/回溯。"], "al4-s3": ["程序存储贪心", "计算题", "程序长8、3、5，按什么顺序存平均检索时间最短？", ["短的先存：顺序3、5、8。", "完成时刻依次3、8、16，平均＝(3+8+16)÷3＝<b>9</b>。", "长程序排前面，后面全要陪它等。"], "套路：最短处理时间优先；算平均先列完成时刻再除以个数。"], "al5-s1": ["0-1背包回溯上界剪枝", "编程/选择", "已找到价值100的装法，某分支当前60、剩余乐观上界再加30，这分支还要搜吗？", ["算上界：60＋30＝90，这是这条路最多能到的价值。", "90≤已有最优100，再搜也不可能更好。", "<b>直接剪枝</b>，退回上一层换分支。"], "回溯三件套：子集树选/不选、上界剪枝、记录最优解。"], "al5-s2": ["旅行售货员排列树", "编程/选择", "已找到总长100的路线，某试探路线走一半已达105，还继续吗？", ["还没走完就已经105，超过已知最优100。", "继续走只会更长，不可能变最优。", "<b>剪枝退回</b>，换下一个城市顺序。"], "对照：TSP是排列树（排顺序，n!）；0-1背包是子集树（选不选，2ⁿ）。"], "al5-s3": ["n后冲突判定", "填空/编程", "已放皇后(行1,列2)、(行2,列4)，第3行放列1冲突吗？放列3呢？", ["冲突三条件：同列、行差＝列差（同对角线）。", "列1：与列2行差2列差1、与列4行差1列差3，都不等 → <b>不冲突</b>。", "列3：与(行2,列4)行差1列差1 → 同对角线，<b>冲突</b>。"], "填空常挖：abs(行差)==abs(列差) 或列相等就判冲突。"], "al6-s1": ["分支限界vs回溯", "选择题", "只求价值最大的装法（不要全部装法），更适合（　）A. 回溯枚举全部　B. 分支限界加限界剪枝　C. 贪心　D. 分治", ["先看目标：只要最优解，不要全部解。", "分支限界用队列/优先队列广搜，限界剪掉不可能更优的分支。", "选 <b>B</b>；回溯适合求全部满足条件的解。"], "对照：回溯深度优先求全部，分支限界广度优先求最优。"], "al6-s2": ["分支限界下界剪枝", "选择题", "求最短路，某结点下界估计10，已知最优8，这个结点怎么处理？", ["下界是这条路最乐观的估计：再怎么走至少10。", "10＞已知最优8，不可能刷新最优。", "<b>剪掉不扩展</b>。不可达时按题面约定输出（书上例题默认-1）。"], "易错：下界剪枝方向别反——求最小值时下界≥最优就剪。"], "al6-s3": ["五方法总对照", "选择题", "子问题重复出现、每步选当前最好能证明最优、要枚举全部解，分别想哪种方法？", ["子问题重复出现 → 存表复用，想<b>动态规划</b>。", "每步选当前最好且能证明最优 → 想<b>贪心</b>。", "要枚举全部满足条件的解 → 想<b>回溯</b>；只求最优可想分支限界。"], "判题先看问题特征，再对方法；DP两要素是最优子结构+重叠子问题。"]};
      window.__miniFallback = {"ch1-noun":"ch1-s4","ch3-noun":"ch3-micro","ch3-memo":"ch3-cycle",
        "ch6-noun":"ch6-s4","ch7-noun":"ch7-s1","os1-judge":"os1-s3","os3-judge":"os3-s2",
        "os4-judge":"os4-s3","os5-judge":"os5-s2","os6-judge":"os6-s1","os7-judge":"os7-s3",
        "os8-judge":"os8-s3","os9-judge":"os9-s4","os10-judge":"os10-s2","al2-fill":"al2-s1",
        "os11-s2":"os11-s1"};
      window.__miniHTML = function (d) {
        return '<div class="mini-head"><span class="mini-k">小例题 · 先看我做一遍</span>' +
          '<span class="mini-type">' + d[1] + '</span></div>' +
          '<p class="mini-kp">相关考点：<b>' + d[0] + '</b>。考试就这么问，看懂这道再做下面的题。</p>' +
          '<p class="mini-q">' + d[2] + '</p>' + (d[5] || '') +
          '<ol class="mini-steps">' + d[3].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
          '<p class="mini-trap"><b>易错 / 变式：</b>' + d[4] + '</p>';
      };
      (function () {
        Object.keys(window.__miniExamples).forEach(function (id) {
          var sec = document.getElementById(id);
          if (!sec || sec.querySelector('.mini-ex')) return;
          var box = document.createElement('div');
          box.className = 'mini-ex';
          box.innerHTML = window.__miniHTML(window.__miniExamples[id]) +
            '<p class="mini-next">看懂后马上做下面的题，先必做、再可能考；换数字、换问法，步骤不变。</p>';
          var intro = sec.querySelector('.teach') || sec.querySelector('.intro-plain');
          if (intro && intro.parentNode) intro.parentNode.insertBefore(box, intro.nextSibling);
          else sec.appendChild(box);
        });
      })();
;
/* ===== 刷题模块：题库 = 全站 .ex（作业/小测/复习课原题/改编变式/保险），
         按科目/章节（多选）/优先级/来源/题型筛选，一题一屏；
         选择判断点选判对错，其余先想再看答案自评。本轮进度只记在本页内。 */
      (function () {
        var wrap = document.getElementById("drillWrap");
        if (!wrap) return;
        function $(id) { return document.getElementById(id); }
        function esc(t) { return String(t).replace(/[&<>"]/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
        function norm(t) { return (t || "").replace(/\s+/g, " ").trim(); }

        var SUBJS = [["all", "全部三科"], ["jizu", "计组"], ["os", "操作系统"], ["algo", "算法"]];
        var CHAPTERS = [
          ["ch1", "jizu", "计组第1章 · 概论"], ["ch2", "jizu", "计组第2章 · 信息表示与运算"],
          ["ch3", "jizu", "计组第3章 · CPU"], ["ch4", "jizu", "计组第4章 · 指令系统"],
          ["ch6", "jizu", "计组第6章 · 存储系统"], ["ch7", "jizu", "计组第7章 · I/O 系统"],
          ["os1", "os", "OS第1章 · 概述"], ["os3", "os", "OS第3章 · 进程管理"],
          ["os4", "os", "OS第4章 · 调度"], ["os5", "os", "OS第5章 · 同步与 PV"],
          ["os6", "os", "OS第6章 · 死锁与银行家"], ["os7", "os", "OS第7章 · 内存管理"],
          ["os8", "os", "OS第8章 · 虚拟存储"], ["os9", "os", "OS第9章 · 设备管理"],
          ["os10", "os", "OS第10章 · 文件管理"], ["os11", "os", "OS论述题"],
          ["al1", "algo", "算法第1章 · 概述"], ["al2", "algo", "算法第2章 · 递归与分治"],
          ["al3", "algo", "算法第3章 · 动态规划"], ["al4", "algo", "算法第4章 · 贪心"],
          ["al5", "algo", "算法第5章 · 回溯法"], ["al6", "algo", "算法第6章 · 分支限界"]
        ];
        var CH = {}, CH_IDX = {};
        CHAPTERS.forEach(function (c, i) { CH[c[0]] = { subj: c[1], label: c[2] }; CH_IDX[c[0]] = i; });
        var SUBJ_NAME = { jizu: "计组", os: "操作系统", algo: "算法" };

        var PRIS = [["all", "全部优先级"], ["high", "高优先 · 必做+可能考"],
          ["must", "★ 必做"], ["maybe", "可能考"], ["var", "练思想·变式"], ["ins", "保险"]];
        var PRI_RANK = { must: 0, maybe: 1, var: 2, ins: 3 };
        var SRCS = [["all", "全部来源"], ["hw", "作业"], ["quiz", "小测"],
          ["teacher", "复习课原题·点名"], ["example", "课件·教材例题"],
          ["past", "往年题"], ["adapt", "站内自编·改编"]];
        var SRC_NAME = { hw: "作业", quiz: "小测", teacher: "复习课原题·点名",
          example: "课件·教材例题", past: "往年题", adapt: "站内自编·改编", other: "" };
        var TYPES = [["all", "全部题型"], ["choice", "选择·判断"],
          ["short", "名词·简答·问答"], ["calc", "计算大题·小题"],
          ["code", "程序填空·编程·伪代码"], ["essay", "论述"]];
        function typeGroup(t) {
          if (/选择题|单选题|判断题/.test(t)) return "choice";
          if (/计算/.test(t)) return "calc";
          if (/程序填空|编程题|伪代码/.test(t)) return "code";
          if (/论述/.test(t)) return "essay";
          return "short";
        }
        function srcOf(qText) {
          /* 一题一个主来源（最具体的出处优先），来源计数才能加总对齐 */
          if (/复习课|老师点名|复习重点/.test(qText)) return ["teacher"];
          if (/往年卷|往年题/.test(qText)) return ["past"];
          if (/小测/.test(qText)) return ["quiz"];
          if (/作业原题|作业第|【作业|\[作业|作业·|作业题|作业\s+\d+\.\d+|作业选填/.test(qText)) return ["hw"];
          if (/(课件|教材)(例题|例\d|题)|例题(?!\s*\d)|例\d+\.\d+/.test(qText)) return ["example"];
          /* 改编/无来源标注的判据/默写/小练题是站内自编，不冒充原题 */
          return ["adapt"];
        }
        function cleanClone(el) {
          var c = el.cloneNode(true);
          c.querySelectorAll(".badge,.reveal").forEach(function (n) { n.remove(); });
          c.querySelectorAll("[id]").forEach(function (n) { n.removeAttribute("id"); });
          return c;
        }
        function parseAnswer(aText) {
          /* 答案字母只认明确写法；双题/多问/讨论选项时宁可不判，退回自评 */
          var head = aText.slice(0, 260);
          if (/[甲乙]选/.test(head)) return null;
          var cands = {}, m, re;
          re = /(?:^|[。；;])\s*(?:答|答案)\s*[:：]?\s*(?:选\s*)?([A-D])(?=[。．：:、，,；;（(]|\s*[对错])/g;
          while ((m = re.exec(head))) cands[m[1]] = 1;
          re = /选\s*([A-D])(?=[。．、，,；;（(])/g;
          var head2 = aText.slice(0, 120);
          while ((m = re.exec(head2))) cands[m[1]] = 1;
          m = aText.match(/^\s*([A-D])[。．、，,；;：:（(]/);
          if (m) cands[m[1]] = 1;
          m = aText.match(/^\s*([A-D])\s+(?=\S)/);
          if (m) {
            var marks = {}, mm, mre = /(?:^|[。；;，,])\s*([A-D])\s*对[，。；;]/g;
            var mhead = head.slice(0, 160);
            while ((mm = mre.exec(mhead))) marks[mm[1]] = 1;
            var mk = Object.keys(marks);
            if (!mk.length || (mk.length === 1 && mk[0] === m[1])) cands[m[1]] = 1;
          }
          re = /答案\s*[:：]\s*([A-D])(?=[。．、，,；;\s])/g;
          while ((m = re.exec(aText))) cands[m[1]] = 1;
          re = /(?:^|[。；;])\s*答\s+([A-D])[。．]/g;
          while ((m = re.exec(head))) cands[m[1]] = 1;
          re = /(?:^|[。；;])\s*答([A-D])[:：]/g;
          while ((m = re.exec(head))) cands[m[1]] = 1;
          var keys = Object.keys(cands);
          return keys.length === 1 ? keys[0] : null;
        }
        function parseMcq(qEl, qText, aText) {
          if (qEl.querySelector("table,pre")) return null;
          var m = qText.match(/(?:^|[^A-Za-z0-9])A[.．、]\s*(.+?)\s*B[.．、]\s*(.+?)\s*C[.．、]\s*(.+?)(?:\s*D[.．、]\s*(.+))?$/);
          var stem, opts;
          if (m) {
            stem = qText.slice(0, m.index + (m[0].charAt(0) === "A" ? 0 : 1)).trim();
            opts = [m[1], m[2], m[3], m[4]].filter(function (o) { return o && o.trim(); })
              .map(function (o) { return o.trim(); });
          } else {
            /* 两选项题（如 A.0 B.1）：选项须短，避免把正文里的 A./B. 当选项 */
            m = qText.match(/(?:^|[^A-Za-z0-9])A[.．、]\s*(.+?)\s*B[.．、]\s*(.+)$/);
            if (!m || m[1].trim().length > 30 || m[2].trim().length > 30) return null;
            stem = qText.slice(0, m.index + (m[0].charAt(0) === "A" ? 0 : 1)).trim();
            opts = [m[1].trim(), m[2].trim()];
          }
          if (stem.length < 4 || opts.length < 2) return null;
          var ans = parseAnswer(aText);
          if (!ans || ans.charCodeAt(0) - 65 >= opts.length) return null;
          return { stem: stem, opts: opts, ans: ans.charCodeAt(0) - 65 };
        }
        function parseJudge(qtype, aText) {
          if (qtype.indexOf("判断题") < 0) return null;
          var m = aText.match(/^(?:答案|答|解)?\s*[:：]?\s*(对|错)[。．]/);
          if (!m) return null;
          return { stem: null, opts: ["对", "错"], ans: m[1] === "对" ? 0 : 1, judge: true };
        }

        /* ---------- 建题库：引用 QBank 同一份题目，不复制 HTML ---------- */
        var bank = [], seen = {};
        QBank.all().forEach(function (rec, domIdx) {
          var ex = rec.ex, qEl = rec.qEl, aEl = rec.aEl;
          var holder = ex.closest('[id$="Wrap"]');
          if (!qEl || !aEl || !holder) return;
          var mode = holder.id.replace(/Wrap$/, "");
          if (!CH[mode]) return;
          var badge = qEl.querySelector(".badge");
          var priLabel = badge ? norm(badge.textContent) : "练思想·变式";
          var pri = /必做/.test(priLabel) ? "must" : /可能考/.test(priLabel) ? "maybe"
            : /保险/.test(priLabel) ? "ins" : "var";
          var qText = norm(rec.qClean()), aText = norm(rec.aClean());
          if (qText.length < 6 || aText.length < 2 || seen[qText]) return;
          seen[qText] = 1;
          var qtype = ex.getAttribute("data-qtype") || "";
          var secEl = ex.closest("section.card");
          var secH = secEl ? secEl.querySelector("h2") : null;
          bank.push({
            mode: mode, subj: CH[mode].subj, chapter: CH[mode].label,
            secId: secEl ? secEl.id : "",
            secTitle: secH ? norm(secH.textContent).replace(/^[①-⑩]\s*/, "") : "",
            pri: pri, priLabel: priLabel, qtype: qtype,
            groups: [typeGroup(qtype)],
            srcs: srcOf(qText),
            rec: rec,
            qText: qText, domIdx: domIdx,
            mcq: parseMcq(qEl, qText, aText) || parseJudge(qtype, aText)
          });
        });
        if ($("qbTotal")) $("qbTotal").textContent = bank.length;
        if ($("drillEntryCount")) $("drillEntryCount").textContent = bank.length;

        /* ---------- 筛选状态 ---------- */
        var F = { subj: "all", chapters: {}, pri: "high", src: "all",
          type: "all", order: "random", count: 20 };
        function match(q, f) {
          if (f.subj !== "all" && q.subj !== f.subj) return false;
          var chs = Object.keys(f.chapters).filter(function (k) { return f.chapters[k]; });
          if (chs.length && chs.indexOf(q.mode) < 0) return false;
          if (f.pri === "high") { if (q.pri !== "must" && q.pri !== "maybe") return false; }
          else if (f.pri !== "all" && q.pri !== f.pri) return false;
          if (f.src !== "all" && q.srcs.indexOf(f.src) < 0) return false;
          if (f.type !== "all" && q.groups.indexOf(f.type) < 0) return false;
          return true;
        }
        function pool(f) { return bank.filter(function (q) { return match(q, f || F); }); }
        /* 计数口径统一：每个维度单独数同一题库（全部=全站总数，分项相加=总数）；
           组合后实际多少题看下方「符合筛选共 N 题」。 */
        function countWith(patch) {
          var f = { subj: "all", chapters: {}, pri: "all", src: "all", type: "all" };
          Object.keys(patch).forEach(function (k) { f[k] = patch[k]; });
          return pool(f).length;
        }
        function shuffle(a) {
          for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
          }
          return a;
        }

        function chipRow(el, items, cur, onPick, counts) {
          el.innerHTML = "";
          items.forEach(function (it) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "qb-chip";
            b.setAttribute("aria-pressed", it[0] === cur ? "true" : "false");
            b.innerHTML = esc(it[1]) + (counts && counts[it[0]] !== undefined
              ? "<small>" + counts[it[0]] + "</small>" : "");
            if (counts && counts[it[0]] === 0 && it[0] !== cur) b.disabled = true;
            b.addEventListener("click", function () { onPick(it[0]); });
            el.appendChild(b);
          });
        }
        function renderFilters() {
          var subjCounts = {}, priCounts = {}, srcCounts = {}, typeCounts = {};
          SUBJS.forEach(function (s) { subjCounts[s[0]] = countWith({ subj: s[0], chapters: {} }); });
          PRIS.forEach(function (p) { priCounts[p[0]] = countWith({ pri: p[0] }); });
          SRCS.forEach(function (s) { srcCounts[s[0]] = countWith({ src: s[0] }); });
          TYPES.forEach(function (t) { typeCounts[t[0]] = countWith({ type: t[0] }); });
          chipRow($("qbSubj"), SUBJS, F.subj, function (v) {
            F.subj = v;
            Object.keys(F.chapters).forEach(function (k) {
              if (v !== "all" && CH[k].subj !== v) delete F.chapters[k];
            });
            renderFilters();
          }, subjCounts);
          chipRow($("qbPri"), PRIS, F.pri, function (v) { F.pri = v; renderFilters(); }, priCounts);
          chipRow($("qbSrc"), SRCS, F.src, function (v) { F.src = v; renderFilters(); }, srcCounts);
          chipRow($("qbType"), TYPES, F.type, function (v) { F.type = v; renderFilters(); }, typeCounts);
          chipRow($("qbOrder"),
            [["random", "随机刷"], ["pri", "优先级高→低"], ["seq", "按章节顺序"]],
            F.order, function (v) { F.order = v; renderFilters(); });
          chipRow($("qbCount"),
            [[10, "10 题"], [20, "20 题"], [30, "30 题"], [0, "全部"]],
            F.count, function (v) { F.count = v; renderFilters(); });

          var chBox = $("qbChapters"); chBox.innerHTML = "";
          ["jizu", "os", "algo"].forEach(function (subj) {
            if (F.subj !== "all" && F.subj !== subj) return;
            var g = document.createElement("div"); g.className = "qb-ch-group";
            var k = document.createElement("span"); k.className = "qb-ch-k";
            k.textContent = SUBJ_NAME[subj]; g.appendChild(k);
            var row = document.createElement("div"); row.className = "qb-chips";
            CHAPTERS.filter(function (c) { return c[1] === subj; }).forEach(function (c) {
              var n = countWith({ chapters: (function () {
                var o = {}; o[c[0]] = true; return o; })() });
              var b = document.createElement("button");
              b.type = "button"; b.className = "qb-chip";
              b.setAttribute("aria-pressed", F.chapters[c[0]] ? "true" : "false");
              b.innerHTML = esc(c[2].replace(/^(计组|OS|算法)/, "").replace(" · ", " "))
                + "<small>" + n + "</small>";
              b.title = c[2];
              if (n === 0 && !F.chapters[c[0]]) b.disabled = true;
              b.addEventListener("click", function () {
                if (F.chapters[c[0]]) delete F.chapters[c[0]];
                else F.chapters[c[0]] = true;
                renderFilters();
              });
              row.appendChild(b);
            });
            g.appendChild(row); chBox.appendChild(g);
          });

          var total = pool().length;
          var round = F.count === 0 ? total : Math.min(F.count, total);
          $("qbStart").disabled = total === 0;
          $("qbStart").textContent = total === 0 ? "没有符合的题"
            : "开始刷题 · 本轮 " + round + " 题";
          $("qbMatch").innerHTML = total === 0
            ? "这个组合下没有题，放宽一个筛选试试（比如优先级选「全部」）。"
            : "符合筛选共 <b>" + total + "</b> 题" +
              (round < total ? "，本轮先刷 " + round + " 题，刷完再来一轮换一批。" : "，一轮刷完。");
        }

        /* ---------- 一键预设 ---------- */
        var PRESETS = [
          ["高优先混合刷", "三科 ★ 必做 + 可能考，随机 20 题，先保住大头分",
            { subj: "all", chapters: {}, pri: "high", src: "all", type: "all", order: "random", count: 20 }],
          ["计组三大题章", "第 2 / 6 / 7 章必做 + 可能考，补码、芯片连接、IO 屏蔽字",
            { subj: "jizu", chapters: { ch2: true, ch6: true, ch7: true }, pri: "high", src: "all", type: "all", order: "pri", count: 20 }],
          ["OS 五大题章", "调度、PV、银行家、地址转换、页面置换的必做 + 可能考",
            { subj: "os", chapters: { os4: true, os5: true, os6: true, os7: true, os8: true }, pri: "high", src: "all", type: "all", order: "pri", count: 20 }],
          ["算法填空编程", "程序填空 + 编程 + 伪代码的必做 + 可能考，骨架先背熟",
            { subj: "algo", chapters: {}, pri: "high", src: "all", type: "code", order: "pri", count: 20 }],
          ["只刷作业原题", "三科作业题全刷，老师布置过的最可能换个数字再考",
            { subj: "all", chapters: {}, pri: "all", src: "hw", type: "all", order: "seq", count: 0 }],
          ["只刷小测原题", "三科小测题全刷，出题风格和期末最像",
            { subj: "all", chapters: {}, pri: "all", src: "quiz", type: "all", order: "seq", count: 0 }]
        ];
        PRESETS.forEach(function (p) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "qb-preset";
          b.innerHTML = "<b>" + esc(p[0]) + "</b><small>" + esc(p[1]) + "</small>";
          b.addEventListener("click", function () {
            F = JSON.parse(JSON.stringify(p[2]));
            renderFilters();
            startSession();
          });
          $("qbPresets").appendChild(b);
        });

        /* ---------- 一轮刷题 ---------- */
        var S = null; /* {list:[{q,status,picked,revealed}], idx, streak, maxStreak} */
        function orderPool(list) {
          if (F.order === "random") return shuffle(list.slice());
          if (F.order === "pri") return shuffle(list.slice()).sort(function (a, b) {
            return PRI_RANK[a.pri] - PRI_RANK[b.pri];
          });
          return list.slice().sort(function (a, b) {
            return CH_IDX[a.mode] - CH_IDX[b.mode] || a.domIdx - b.domIdx;
          });
        }
        function startSession(customList) {
          var list = customList || orderPool(pool());
          if (!customList && F.count > 0) list = list.slice(0, F.count);
          if (!list.length) return;
          S = { list: list.map(function (q) {
              return { q: q, status: null, picked: -1, revealed: false };
            }), idx: 0, streak: 0, maxStreak: 0 };
          showOnly("qbRun");
          renderQ();
          wrap.scrollIntoView({ block: "start" });
        }
        function showOnly(id) {
          ["qbSetup", "qbRun", "qbEnd"].forEach(function (x) { $(x).hidden = x !== id; });
        }
        function stats() {
          var r = 0, w = 0, s = 0;
          S.list.forEach(function (it) {
            if (it.status === "right") r++;
            else if (it.status === "wrong") w++;
            else s++;
          });
          return { right: r, wrong: w, skip: s, total: S.list.length };
        }
        function mark(it, status) {
          if (it.status) return;
          it.status = status;
          if (status === "right") {
            S.streak++; S.maxStreak = Math.max(S.maxStreak, S.streak);
          } else S.streak = 0;
        }
        function renderQ() {
          var it = S.list[S.idx], q = it.q, st = stats();
          $("qbPos").textContent = "第 " + (S.idx + 1) + " / " + st.total + " 题";
          $("qbOk").textContent = "对 " + st.right;
          $("qbNo").textContent = "错 " + st.wrong;
          $("qbStreak").textContent = S.streak >= 3 ? "连对 " + S.streak + " 题" : "";
          $("qbBarFill").style.width =
            Math.round((st.right + st.wrong) / st.total * 100) + "%";

          var srcLabel = SRC_NAME[q.srcs[0]];
          $("qbMeta").innerHTML =
            "<span>" + esc(q.chapter) + "</span>" +
            '<span class="' + (q.pri === "must" || q.pri === "maybe" ? "qb-pri-hi" : "qb-pri-lo") +
              '">' + esc(q.priLabel) + "</span>" +
            (q.qtype ? "<span>" + esc(q.qtype) + "</span>" : "") +
            (srcLabel ? "<span>" + esc(srcLabel) + "</span>" : "") +
            (q.secTitle ? "<span>相关考点：" + esc(q.secTitle) + "</span>" : "");

          var card = $("qbCard");
          card.classList.remove("qb-pop"); void card.offsetWidth; card.classList.add("qb-pop");

          if (q.mcq && !q.mcq.judge) {
            var figNow = cleanClone(q.rec.qEl).querySelector("figure");
            $("qbQuestion").innerHTML = esc(q.mcq.stem) + (figNow ? figNow.outerHTML : "");
          } else {
            $("qbQuestion").innerHTML = cleanClone(q.rec.qEl).innerHTML;
          }

          var optsBox = $("qbOptions"); optsBox.innerHTML = "";
          if (q.mcq) {
            var oneCol = q.mcq.opts.some(function (o) { return o.length > 42; });
            optsBox.style.gridTemplateColumns = oneCol ? "minmax(0,1fr)" : "";
            q.mcq.opts.forEach(function (text, i) {
              var b = document.createElement("button");
              b.type = "button"; b.className = "qb-opt";
              var letter = q.mcq.judge ? (i === 0 ? "对" : "错") : "ABCD"[i];
              b.innerHTML = '<span class="qb-letter">' + letter + "</span><span>" +
                esc(text) + "</span>";
              if (it.status) {
                b.disabled = true;
                if (i === q.mcq.ans) b.classList.add("right");
                else if (i === it.picked) b.classList.add("wrong");
              } else {
                b.addEventListener("click", function () {
                  it.picked = i; it.revealed = true;
                  if (i !== q.mcq.ans) it.miniOpen = true;
                  mark(it, i === q.mcq.ans ? "right" : "wrong");
                  renderQ();
                });
              }
              optsBox.appendChild(b);
            });
          }

          var miniBox = $("qbMini");
          var miniId = (window.__miniExamples && window.__miniExamples[q.secId]) ? q.secId
            : (window.__miniFallback || {})[q.secId];
          var mini = miniId && window.__miniExamples ? window.__miniExamples[miniId] : null;
          if (mini) {
            miniBox.innerHTML = '<button type="button" class="qb-mini-btn" aria-expanded="' +
              (it.miniOpen ? "true" : "false") + '">' +
              (it.miniOpen ? "收起同考点小例题 ▴" : "不会？先看同考点小例题（不算错）▾") +
              "</button>" + (it.miniOpen
                ? '<div class="mini-ex">' + window.__miniHTML(mini) + "</div>" : "");
            miniBox.querySelector(".qb-mini-btn").addEventListener("click", function () {
              it.miniOpen = !it.miniOpen; renderQ();
            });
          } else miniBox.innerHTML = "";

          var fb = $("qbFeedback");
          if (it.status === "right") {
            fb.className = "qb-feedback show ok";
            fb.textContent = q.mcq ? "答对了。看一眼讲解，把判据记牢再下一题。"
              : "会了。讲解扫一眼确认没漏关键行。";
          } else if (it.status === "wrong") {
            fb.className = "qb-feedback show no";
            fb.textContent = q.mcq
              ? "答错了，正确是 " + (q.mcq.judge ? q.mcq.opts[q.mcq.ans] : "ABCD"[q.mcq.ans]) +
                "。看讲解弄清错在哪，这题会进错题再刷。"
              : "没会没关系，看讲解把这题弄懂，它会进错题再刷。";
          } else { fb.className = "qb-feedback"; fb.textContent = ""; }

          var ans = $("qbAnswer");
          if (it.revealed) {
            ans.className = "qb-answer show";
            ans.innerHTML = '<span class="qb-answer-k">答案与讲解</span>' +
              cleanClone(q.rec.aEl).innerHTML;
          } else { ans.className = "qb-answer"; ans.innerHTML = ""; }

          var act = $("qbActions"); act.innerHTML = "";
          function btn(label, cls, fn, disabled) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "qb-btn" + (cls ? " " + cls : "");
            b.textContent = label; b.disabled = !!disabled;
            b.addEventListener("click", fn);
            act.appendChild(b); return b;
          }
          btn("← 上一题", "", function () { S.idx--; renderQ(); }, S.idx === 0);
          if (!q.mcq && !it.revealed) {
            btn("想好了，看答案", "primary", function () {
              it.revealed = true; renderQ();
            });
          }
          if (!q.mcq && it.revealed && !it.status) {
            btn("没会 ✗", "bad", function () { it.miniOpen = true; mark(it, "wrong"); renderQ(); });
            btn("会了 ✓", "good", function () { mark(it, "right"); renderQ(); });
          }
          var last = S.idx === S.list.length - 1;
          btn(last ? "看结算" : it.status ? "下一题 →" : "跳过 →",
            it.status || last ? "primary" : "",
            function () { if (last) renderEnd(); else { S.idx++; renderQ(); } });
        }

        function renderEnd() {
          var st = stats();
          var done = st.right + st.wrong;
          var acc = done ? Math.round(st.right / done * 100) : null;
          $("qbGrade").textContent = acc === null ? "—" : acc + "%";
          var wrongCh = {};
          S.list.forEach(function (it) {
            if (it.status === "wrong")
              wrongCh[it.q.chapter] = (wrongCh[it.q.chapter] || 0) + 1;
          });
          var topWrong = Object.keys(wrongCh).sort(function (a, b) {
            return wrongCh[b] - wrongCh[a];
          })[0];
          $("qbResult").textContent =
            (acc === null ? "这一轮还没答题，先刷几道再看结算。"
              : acc >= 90 ? "稳了，这个范围基本拿下，换一章继续。"
              : acc >= 75 ? "不错，错题再刷一轮就更稳。"
              : acc >= 60 ? "还差点火候，错题弄懂再刷一轮。"
              : "先别贪多：把错题讲解看懂，再刷一轮错题。") +
            (topWrong ? "错得最多的是「" + topWrong + "」（" + wrongCh[topWrong] + " 道）。" : "") +
            (S.maxStreak >= 3 ? "最高连对 " + S.maxStreak + " 题。" : "");
          $("qbStatRight").textContent = st.right;
          $("qbStatWrong").textContent = st.wrong;
          $("qbStatSkip").textContent = st.skip;
          $("qbStatAcc").textContent = acc === null ? "—" : acc + "%";

          var byCh = {}, order = [];
          S.list.forEach(function (it) {
            if (!byCh[it.q.chapter]) {
              byCh[it.q.chapter] = { r: 0, w: 0, t: 0 }; order.push(it.q.chapter);
            }
            var c = byCh[it.q.chapter]; c.t++;
            if (it.status === "right") c.r++;
            else if (it.status === "wrong") c.w++;
          });
          $("qbBreakLabel").hidden = order.length < 2;
          $("qbBreak").innerHTML = order.length < 2 ? "" : order.map(function (name) {
            var c = byCh[name];
            return '<div class="qb-break-row"><span>' + esc(name) + "</span><b>对 " +
              c.r + " · 错 " + c.w + " / 共 " + c.t + "</b></div>";
          }).join("");

          var wrongIdx = S.list.map(function (it, i) { return [it, i]; })
            .filter(function (p) { return p[0].status === "wrong"; });
          $("qbWrongLabel").hidden = !wrongIdx.length;
          var wl = $("qbWrongList"); wl.innerHTML = "";
          wrongIdx.forEach(function (p) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "qb-wrong-item";
            var text = p[0].q.qText.replace(/^【[^】]*】\s*/, "");
            if (text.length > 72) text = text.slice(0, 72) + "…";
            b.innerHTML = "<span>" + esc(p[0].q.chapter + " · " + text) +
              "</span><em>重看 ›</em>";
            b.addEventListener("click", function () {
              S.idx = p[1]; showOnly("qbRun"); renderQ();
              wrap.scrollIntoView({ block: "start" });
            });
            wl.appendChild(b);
          });
          $("qbRedoWrong").disabled = !wrongIdx.length;
          $("qbRedoWrong").textContent = wrongIdx.length
            ? "错题再刷一轮（" + wrongIdx.length + " 题）" : "没有错题";
          showOnly("qbEnd");
          wrap.scrollIntoView({ block: "start" });
        }

        $("qbStart").addEventListener("click", function () { startSession(); });
        $("qbQuit").addEventListener("click", renderEnd);
        $("qbRedoWrong").addEventListener("click", function () {
          var list = S.list.filter(function (it) { return it.status === "wrong"; })
            .map(function (it) { return it.q; });
          startSession(shuffle(list));
        });
        $("qbAgain").addEventListener("click", function () { startSession(); });
        $("qbReselect").addEventListener("click", function () {
          showOnly("qbSetup"); renderFilters();
          wrap.scrollIntoView({ block: "start" });
        });
        $("qbHome").addEventListener("click", function () {
          if (window.__goTo) window.__goTo("home");
        });
        document.addEventListener("keydown", function (e) {
          if (wrap.hidden || $("qbRun").hidden || !S) return;
          if (/INPUT|TEXTAREA/.test(e.target.tagName || "")) return;
          var it = S.list[S.idx];
          if (e.key === "ArrowRight") {
            if (S.idx < S.list.length - 1) { S.idx++; renderQ(); }
          } else if (e.key === "ArrowLeft") {
            if (S.idx > 0) { S.idx--; renderQ(); }
          } else if (it.q.mcq && !it.status && /^[a-dA-D1-4]$/.test(e.key)) {
            var i = /[1-4]/.test(e.key) ? +e.key - 1
              : e.key.toUpperCase().charCodeAt(0) - 65;
            if (i < it.q.mcq.opts.length) {
              it.picked = i; it.revealed = true;
              mark(it, i === it.q.mcq.ans ? "right" : "wrong");
              renderQ();
            }
          }
        });

        renderFilters();
      })();
;
/* ===== v94 解压浮窗：十四个玩具《》翻选、一次只玩一个，切鱼打头；
         陀螺连点叠加速，破坏/卡通动物玩具（蚊子、地鼠、西瓜、气球、撕纸）居多；
         圆钮与标题栏可拖，松手停到左/右边，也可点「放右边」换边；
         可收起、可完全隐藏（同侧边签叫回来），音效可关。只在本页内，不存。 ===== */
      (function () {
        var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        function buzz(ms) { if (navigator.vibrate) navigator.vibrate(ms || 8); }
        /* 轻音效：WebAudio 现合成，不用音频文件；点玩具时才建上下文 */
        var AC = null, soundOn = true;
        function ctx() {
          AC = AC || new (window.AudioContext || window.webkitAudioContext)();
          if (AC.state === "suspended") AC.resume();
          return AC;
        }
        function tone(f0, f1, dur, type, vol, delay) {
          if (!soundOn) return;
          try {
            var ac = ctx(), t = ac.currentTime + (delay || 0);
            var o = ac.createOscillator(), g = ac.createGain();
            o.type = type || "sine";
            o.frequency.setValueAtTime(f0, t);
            o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
            g.gain.setValueAtTime(vol || 0.1, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g); g.connect(ac.destination);
            o.start(t); o.stop(t + dur + 0.03);
          } catch (e) {}
        }
        function noise(dur, freq, type, vol, delay) {
          if (!soundOn) return;
          try {
            var ac = ctx(), t = ac.currentTime + (delay || 0);
            var len = Math.max(1, Math.floor(ac.sampleRate * dur));
            var buf = ac.createBuffer(1, len, ac.sampleRate);
            var ch = buf.getChannelData(0);
            for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
            var src = ac.createBufferSource(); src.buffer = buf;
            var f = ac.createBiquadFilter(); f.type = type || "bandpass"; f.frequency.value = freq;
            var g = ac.createGain();
            g.gain.setValueAtTime(vol || 0.12, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(f); f.connect(g); g.connect(ac.destination);
            src.start(t);
          } catch (e) {}
        }
        var PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
        function toy(label) {
          var d = document.createElement("div"); d.className = "rx-toy";
          d.innerHTML = '<div class="rx-stage"></div><span class="rx-label">' + label + "</span>";
          return d;
        }
        function stage(d) { return d.querySelector(".rx-stage"); }
        function lab(d) { return d.querySelector(".rx-label"); }
        function btn(cls, label) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "rx-btn " + cls;
          b.setAttribute("aria-label", label);
          return b;
        }
        /* 统一拖动手势：down/move/up 回调，info 带位移与时长 */
        function gesture(el, h) {
          el.addEventListener("pointerdown", function (e) {
            if (e.button !== undefined && e.button > 0) return;
            try { el.setPointerCapture(e.pointerId); } catch (err) {}
            var info = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY,
                         dx: 0, dy: 0, t0: performance.now(), moved: 0, e: e };
            if (h.down) h.down(info);
            function mv(ev) {
              info.x = ev.clientX; info.y = ev.clientY;
              info.dx = ev.clientX - info.x0; info.dy = ev.clientY - info.y0;
              info.moved = Math.max(info.moved, Math.hypot(info.dx, info.dy));
              info.e = ev;
              if (h.move) h.move(info);
            }
            function up(ev) {
              el.removeEventListener("pointermove", mv);
              el.removeEventListener("pointerup", up);
              el.removeEventListener("pointercancel", up);
              info.x = ev.clientX; info.y = ev.clientY;
              info.dx = ev.clientX - info.x0; info.dy = ev.clientY - info.y0;
              info.dt = performance.now() - info.t0; info.e = ev;
              if (h.up) h.up(info);
            }
            el.addEventListener("pointermove", mv);
            el.addEventListener("pointerup", up);
            el.addEventListener("pointercancel", up);
          });
        }
        function underPoint(e, sel) {
          var t = document.elementFromPoint(e.clientX, e.clientY);
          return t && t.closest ? t.closest(sel) : null;
        }


        /* 碎片飞溅：破坏玩具共用，parent 需 position:relative，x/y 为像素坐标 */
        function burst(parent, x, y, colors, count, size) {
          if (reduced || !parent) return;
          for (var i = 0; i < count; i++) {
            var p = document.createElement("span");
            p.className = "rx-particle"; p.setAttribute("aria-hidden", "true");
            var sz = (size || 8) * (0.55 + Math.random() * 0.9);
            p.style.width = p.style.height = sz + "px";
            p.style.left = (x - sz / 2) + "px"; p.style.top = (y - sz / 2) + "px";
            p.style.background = colors[Math.floor(Math.random() * colors.length)];
            if (Math.random() < 0.5) p.style.borderRadius = "50%";
            parent.appendChild(p);
            var a = Math.random() * Math.PI * 2, dist = 26 + Math.random() * 58;
            p.animate([
              { transform: "translate(0,0) rotate(0)", opacity: 1 },
              { transform: "translate(" + (Math.cos(a) * dist) + "px," +
                  (Math.sin(a) * dist + 34) + "px) rotate(" +
                  (Math.random() * 420 - 210) + "deg)", opacity: 0 }
            ], { duration: 520 + Math.random() * 380, easing: "cubic-bezier(.2,.8,.4,1)" });
            (function (el) { setTimeout(function () { el.remove(); }, 950); })(p);
          }
        }
        function wordPop(parent, x, y, text) {
          if (reduced || !parent) return;
          var w = document.createElement("span");
          w.className = "rx-word"; w.textContent = text;
          w.style.left = x + "px"; w.style.top = y + "px";
          w.setAttribute("aria-hidden", "true");
          parent.appendChild(w);
          setTimeout(function () { w.remove(); }, 730);
        }
        function segDist(px, py, x1, y1, x2, y2) {
          var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
          var t = l2 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)) : 0;
          return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
        }

        /* 划泡泡 Pop It：划过一排连着捏，全捏完翻面换一板颜色 */
        function makePop() {
          var d = toy("划泡泡 · 手指划过去"), left = 16, round = 0;
          var box = document.createElement("div"); box.className = "rx-pop";
          box.setAttribute("role", "group"); box.setAttribute("aria-label", "泡泡板，划过或点按捏泡泡");
          stage(d).appendChild(box);
          var rows = ["#e88ca0", "#f2b880", "#a8c686", "#8fb8d8"];
          var cells = [];
          for (var i = 0; i < 16; i++) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "rx-bubble";
            b.setAttribute("aria-label", "捏一个泡泡");
            b.style.background = "radial-gradient(circle at 35% 30%,#fff 0 24%," +
              rows[Math.floor(i / 4)] + " 68%)";
            b.dataset.row = Math.floor(i / 4);
            box.appendChild(b); cells.push(b);
          }
          var flipping = false;
          function pop(b) {
            if (!b || flipping || b.classList.contains("popped")) return;
            b.classList.add("popped"); buzz(5);
            var f = PENTA[3 - (+b.dataset.row)] * (1 + round * 0.06);
            tone(f * 1.6, f, 0.09, "sine", 0.1);
            noise(0.03, 2400, "bandpass", 0.05);
            left--;
            if (left > 0) { lab(d).textContent = "划泡泡 · 还剩 " + left; return; }
            flipping = true; buzz([10, 40, 14]);
            lab(d).textContent = "全捏完！翻面…";
            tone(659, 659, 0.12, "sine", 0.07, 0.05);
            tone(880, 880, 0.16, "sine", 0.07, 0.17);
            setTimeout(function () {
              round++;
              if (!reduced) { box.classList.add("flip"); }
              cells.forEach(function (c, k) {
                setTimeout(function () { c.classList.remove("popped"); }, reduced ? 0 : k * 26);
              });
              box.style.filter = "hue-rotate(" + (round * 47 % 360) + "deg)";
              left = 16;
              lab(d).textContent = "新的一板 · 第 " + (round + 1) + " 板";
              setTimeout(function () { box.classList.remove("flip"); flipping = false; }, 540);
            }, reduced ? 80 : 480);
          }
          gesture(box, {
            down: function (info) { pop(underPoint(info.e, ".rx-bubble")); },
            move: function (info) { pop(underPoint(info.e, ".rx-bubble")); }
          });
          box.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
              var b = cells.filter(function (c) { return !c.classList.contains("popped"); })[0];
              if (b) { e.preventDefault(); pop(b); }
            }
          });
          return d;
        }

        /* 甩陀螺：连点越转越快（每点一下在当前转速上再叠一截，连点越密叠得越多），
           也能绕中心划圈甩出；显示转速和最高纪录 */
        function makeSpin() {
          var d = toy("指尖陀螺 · 连点越转越快");
          var b = btn("rx-spin", "指尖陀螺，连点越转越快，也可以绕着中心划一圈甩出去");
          b.innerHTML = '<span class="rx-spin-ring" aria-hidden="true"></span>' +
            '<span class="rx-rotor" aria-hidden="true"><i></i><i></i><i></i></span>';
          stage(d).appendChild(b);
          var rotor = b.querySelector(".rx-rotor");
          var ang = 0, vel = 0, raf = 0, last = 0, best = 0, dragging = false;
          var ring = b.querySelector(".rx-spin-ring");
          var combo = 0, lastTap = 0, velBefore = 0;
          function draw() { rotor.style.transform = "rotate(" + ang + "deg)"; }
          function rpm() { return Math.round(Math.abs(vel) * 166.67); }
          function frame(t) {
            var dt = Math.min(32, t - last); last = t;
            if (!dragging) {
              ang = (ang + vel * dt) % 360; draw();
              vel *= Math.pow(0.52, dt / 1000); /* 摩擦慢慢耗，连点叠得上去 */
              var r = rpm(), sp = Math.abs(vel);
              if (r > best) best = r;
              ring.style.opacity = Math.min(0.9, sp / 6.5);
              ring.style.transform = "rotate(" + (-ang * 0.35) + "deg) scale(" +
                (1 + Math.min(0.16, sp * 0.014)) + ")";
              rotor.style.filter = sp > 3 ? "blur(" + Math.min(1.7, sp * 0.13) + "px)" : "";
              lab(d).textContent = r > 12 ?
                "转速 " + r + " 转/分" + (combo >= 3 && t - lastTap < 1300 ?
                  " · 连点 " + combo + " 下" :
                  r > 1100 ? " · 起飞了" : r > 620 ? " · 快到模糊" : "") :
                (best ? "停了 · 最高 " + best + " 转/分，再连点" :
                        "指尖陀螺 · 连点越转越快");
              if (sp < 0.004) {
                vel = 0; combo = 0; raf = 0;
                ring.style.opacity = 0; rotor.style.filter = "";
                return;
              }
            }
            raf = requestAnimationFrame(frame);
          }
          function ensure() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
          /* 点一下：在当前转速上再叠一截；点得越密，每下叠得越多 */
          function boost() {
            var now = performance.now();
            combo = (now - lastTap < 800) ? combo + 1 : 1;
            lastTap = now;
            var sign = vel < 0 ? -1 : 1;
            vel = sign * Math.min(12, Math.abs(vel) + 1.05 + Math.min(combo, 22) * 0.08);
            buzz(Math.min(22, 7 + combo));
            var f = 300 + Math.min(combo, 24) * 34 + Math.abs(vel) * 46;
            tone(f, f * 1.7, 0.16, "sine", 0.045);
            noise(0.14, 700 + Math.abs(vel) * 260, "bandpass", 0.028);
            lab(d).textContent = "转速 " + rpm() + " 转/分" +
              (combo >= 2 ? " · 连点 " + combo + " 下" : " · 再点更快");
            ensure();
          }
          var prevA = 0, prevT = 0, center = null;
          function angleOf(info) {
            return Math.atan2(info.y - center.y, info.x - center.x) * 180 / Math.PI;
          }
          gesture(b, {
            down: function (info) {
              var r = b.getBoundingClientRect();
              center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
              prevA = angleOf(info); prevT = performance.now();
              dragging = true; velBefore = vel; ensure(); /* 先记下转速，点按不刹车 */
            },
            move: function (info) {
              var a = angleOf(info), da = a - prevA;
              if (da > 180) da -= 360; if (da < -180) da += 360;
              var now = performance.now(), dt = Math.max(1, now - prevT);
              ang = (ang + da) % 360; draw();
              vel = vel * 0.55 + (da / dt) * 0.45;
              prevA = a; prevT = now;
              if (rpm() > 12) lab(d).textContent = "转速 " + rpm() + " 转/分";
            },
            up: function (info) {
              dragging = false;
              if (info.moved < 6) { /* 点一下：恢复原转速再叠一截，越点越快 */
                vel = velBefore; boost();
              } else {
                combo = 0;
                vel = Math.max(-11, Math.min(11, vel));
                if (Math.abs(vel) > 0.25) { buzz(10); noise(0.3, 900, "bandpass", 0.03); }
              }
              ensure();
            }
          });
          b.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault(); boost();
            }
          });
          return d;
        }

        /* 3 敲键盘：划过去连敲，电脑上真键盘 QWE/ASD 也能敲（面板开着时） */
        var keyPressers = [];
        function makeKeys() {
          var d = toy("敲键盘 · 划过去连敲");
          var box = document.createElement("div"); box.className = "rx-keys";
          box.setAttribute("role", "group"); box.setAttribute("aria-label", "小键盘，点按或划过键帽");
          stage(d).appendChild(box);
          var letters = ["Q", "W", "E", "A", "S", "D"], keys = {}, n = 0, streak = 0, lastT = 0;
          letters.forEach(function (L, i) {
            var k = document.createElement("button");
            k.type = "button"; k.className = "rx-key"; k.textContent = L;
            k.setAttribute("aria-label", "键帽 " + L);
            box.appendChild(k); keys[L] = k;
            k.dataset.i = i;
          });
          function press(k) {
            if (!k || k.classList.contains("down")) return;
            k.classList.add("down");
            setTimeout(function () { k.classList.remove("down"); }, 110);
            var i = +k.dataset.i, now = performance.now();
            streak = (now - lastT < 380) ? streak + 1 : 1; lastT = now; n++;
            buzz(6);
            noise(0.035, 1500 + i * 160, "bandpass", 0.09);
            tone(210 + i * 26, 120 + i * 14, 0.07, "triangle", 0.09);
            lab(d).textContent = streak >= 8 ? "连敲 " + streak + " 下 · 手速拉满" :
              streak >= 4 ? "哒哒哒 · 连敲 " + streak : "敲键盘 · 已敲 " + n + " 下";
          }
          gesture(box, {
            down: function (info) { press(underPoint(info.e, ".rx-key")); },
            move: function (info) { press(underPoint(info.e, ".rx-key")); }
          });
          keyPressers.push(function (L) { if (keys[L]) press(keys[L]); });
          return d;
        }

        /* 4 捏麻薯：按住压扁、左右拖晃，松手果冻弹回来 */
        function makeMochi() {
          var d = toy("捏麻薯 · 按住别松");
          var b = btn("rx-mochi", "麻薯，按住压扁，左右拖，松手弹回来");
          b.innerHTML = '<span class="rx-face" aria-hidden="true">•‿•</span>';
          stage(d).appendChild(b);
          var face = b.querySelector(".rx-face"), n = 0;
          var words = ["软乎乎", "压力捏没了", "再捏两下", "手感一级棒", "脑子放空"];
          gesture(b, {
            down: function () {
              face.textContent = ">_<"; buzz(12);
              tone(300, 140, 0.22, "sine", 0.07);
              if (!reduced) b.animate(
                [{ transform: "scale(1,1)" }, { transform: "scale(1.22,.62)" }],
                { duration: 320, easing: "cubic-bezier(.2,1.2,.36,1)", fill: "forwards" });
              else b.style.transform = "scale(1.22,.62)";
            },
            move: function (info) {
              var sway = Math.max(-16, Math.min(16, info.dx * 0.35));
              b.style.transform = "translateX(" + sway + "px) scale(1.22,.62) skewX(" + (-sway * 0.35) + "deg)";
            },
            up: function (info) {
              n++; face.textContent = "•‿•"; b.style.transform = "";
              var held = Math.min(1, info.dt / 900);
              tone(180 + held * 160, 520 + held * 320, 0.28, "sine", 0.08);
              buzz(8);
              if (!reduced) b.animate([
                { transform: "scale(1.22,.62)" },
                { transform: "scale(.88,1.18)", offset: 0.32 },
                { transform: "scale(1.08,.92)", offset: 0.55 },
                { transform: "scale(.97,1.04)", offset: 0.75 },
                { transform: "scale(1,1)" }
              ], { duration: 620, easing: "cubic-bezier(.2,1.3,.36,1)" });
              lab(d).textContent = info.dt > 800 ? "捏了好久 · " + words[(n - 1) % words.length] :
                "捏麻薯 · " + words[(n - 1) % words.length];
            }
          });
          return d;
        }

        /* 5 敲木鱼：连敲音调往上爬 */
        function makeFish() {
          var d = toy("敲木鱼 · 功德 0"), n = 0, combo = 0, lastT = 0;
          var b = btn("rx-fish", "敲木鱼，功德加一");
          stage(d).appendChild(b);
          b.addEventListener("click", function () {
            n++;
            var now = performance.now();
            combo = (now - lastT < 650) ? Math.min(combo + 1, 14) : 0; lastT = now;
            buzz(10);
            var f = 620 * Math.pow(1.059, combo);
            tone(f, f * 0.36, 0.16, "sine", 0.15);
            tone(f * 2.1, f * 1.3, 0.05, "triangle", 0.045);
            var p = document.createElement("span");
            p.className = "rx-plus"; p.textContent = "功德 +1";
            p.style.left = (38 + Math.random() * 24) + "%";
            p.setAttribute("aria-hidden", "true");
            d.appendChild(p);
            setTimeout(function () { p.remove(); }, 950);
            lab(d).textContent = n === 108 ? "圆满了 · 功德 108" :
              combo >= 9 ? "连敲上头 · 功德 " + n :
              n === 20 ? "心如止水 · 功德 20" :
              n === 50 ? "考场不慌 · 功德 50" : "敲木鱼 · 功德 " + n;
          });
          return d;
        }

        /* 切鱼：鱼在塘里游，手指划过去（或点一下）切开一条变两条，
           越切越多、越切越小，满 64 条鱼塘爆满，点一下重开 */
        function makeCutFish() {
          var d = toy("切鱼 · 划一下，越切越多");
          var pond = btn("rx-pond", "鱼塘，划一下或点一下切鱼，切开一条会变成两条");
          pond.innerHTML = '<svg class="rx-slash" aria-hidden="true"></svg>';
          stage(d).appendChild(pond);
          var slash = pond.querySelector(".rx-slash");
          var NS = "http://www.w3.org/2000/svg";
          for (var bi = 0; bi < 7; bi++) {
            var bub = document.createElement("span");
            bub.className = "rx-bub"; bub.setAttribute("aria-hidden", "true");
            var bs = 4 + Math.random() * 7;
            bub.style.width = bub.style.height = bs + "px";
            bub.style.left = (6 + Math.random() * 88) + "%";
            bub.style.animationDuration = (3.2 + Math.random() * 3.5) + "s";
            bub.style.animationDelay = (-Math.random() * 5) + "s";
            pond.appendChild(bub);
          }
          var COLORS = [["#f59e4c", "#e07b2a"], ["#f28bb4", "#d95f92"],
            ["#4fc3b8", "#2a9d8f"], ["#5b9bd5", "#3a7ca5"],
            ["#a78bda", "#8563c4"], ["#f2c94c", "#d9a62e"],
            ["#7fb069", "#5c8a4a"], ["#ef6f6f", "#d64545"]];
          var MAXF = 64;
          var W = 198, H = 148, fishes = [], raf = 0, lastT = 0;
          var combo = 0, lastCutT = 0, capped = false, visible = false;
          function measure() {
            var r = pond.getBoundingClientRect();
            if (r.width > 40) {
              W = r.width; H = r.height;
              slash.setAttribute("viewBox", "0 0 " + W + " " + H);
            }
          }
          function clampX(x, size) { return Math.min(Math.max(x, size / 2), Math.max(size / 2, W - size / 2)); }
          function clampY(y, size) { return Math.min(Math.max(y, size * 0.3 + 3), Math.max(size * 0.3 + 3, H - size * 0.3 - 2)); }
          function fishSVG(c) {
            return '<svg viewBox="0 0 60 36" aria-hidden="true">' +
              '<polygon points="16,18 3,5 3,31" fill="' + c[1] + '"/>' +
              '<path d="M13,18 Q28,2 46,9 Q58,18 46,27 Q28,34 13,18 Z" fill="' + c[0] + '"/>' +
              '<ellipse cx="30" cy="23" rx="7" ry="4" fill="' + c[1] + '" opacity=".75" transform="rotate(-18 30 23)"/>' +
              '<circle cx="46" cy="15" r="3.4" fill="#fff"/><circle cx="47" cy="15" r="1.8" fill="#22303c"/></svg>';
          }
          function draw(f) {
            f.el.style.transform = "translate(" + (f.x - f.size / 2) + "px," +
              (f.y - f.size * 0.3 + Math.sin(f.phase) * 3) + "px) scaleX(" +
              (f.vx >= 0 ? 1 : -1) + ")";
          }
          function spawn(x, y, size, gen, vx, vy) {
            var el = document.createElement("span");
            el.className = "rx-swim"; el.setAttribute("aria-hidden", "true");
            el.style.width = size + "px";
            el.innerHTML = fishSVG(COLORS[Math.floor(Math.random() * COLORS.length)]);
            var svg = el.querySelector("svg");
            svg.setAttribute("width", size);
            svg.setAttribute("height", Math.round(size * 0.6));
            svg.style.animationDuration = (0.22 + Math.random() * 0.18) + "s";
            pond.appendChild(el);
            var f = { el: el, x: clampX(x, size), y: clampY(y, size), size: size,
                      gen: gen, vx: vx, vy: vy, phase: Math.random() * 6.28,
                      immune: performance.now() + 320 };
            fishes.push(f); draw(f);
            if (!reduced) el.animate(
              [{ scale: "0.4" }, { scale: "1.15", offset: 0.6 }, { scale: "1" }],
              { duration: 300, easing: "cubic-bezier(.2,1.4,.36,1)" });
            return f;
          }
          function label() {
            var n = fishes.length;
            lab(d).textContent = capped ? "鱼塘爆满 " + n + " 条！点一下重开" :
              n >= 32 ? "满塘都是鱼 · " + n + " 条" :
              n >= 16 ? "越切越多 · " + n + " 条" :
              n >= 8 ? "翻倍翻倍 · " + n + " 条" :
              n > 1 ? "切鱼 · " + n + " 条，再切" : "切鱼 · 划一下，越切越多";
          }
          function reset() {
            fishes.forEach(function (f) { f.el.remove(); });
            fishes = []; capped = false; combo = 0;
            spawn(W / 2, H / 2, 62, 0, 42, 17);
            label();
          }
          function ripple(x, y) {
            if (reduced) return;
            var r = document.createElement("span");
            r.className = "rx-ripple"; r.setAttribute("aria-hidden", "true");
            r.style.left = x + "px"; r.style.top = y + "px";
            pond.appendChild(r);
            setTimeout(function () { r.remove(); }, 580);
          }
          function cutFish(f, ang) {
            var idx = fishes.indexOf(f);
            if (idx < 0) return;
            fishes.splice(idx, 1); f.el.remove();
            var now = performance.now();
            combo = (now - lastCutT < 700) ? combo + 1 : 0; lastCutT = now;
            buzz(12);
            noise(0.12, 2600, "bandpass", 0.1);
            var base = 520 * Math.pow(1.059, Math.min(combo, 12));
            tone(base * 1.5, base, 0.12, "sine", 0.09);
            tone(base * 2, base * 2.4, 0.09, "sine", 0.05, 0.03);
            ripple(f.x, f.y);
            var size = Math.max(19, f.size * 0.82);
            var px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
            var sp = 95 + Math.random() * 45;
            spawn(f.x + px * 9, f.y + py * 9, size, f.gen + 1,
                  f.vx * 0.4 + px * sp, f.vy * 0.4 + py * sp);
            spawn(f.x - px * 9, f.y - py * 9, size, f.gen + 1,
                  f.vx * 0.4 - px * sp, f.vy * 0.4 - py * sp);
            if (fishes.length >= MAXF) capped = true;
            label();
          }
          function distSeg(px, py, x1, y1, x2, y2) {
            var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
            var t = l2 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)) : 0;
            return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
          }
          function tryCut(x1, y1, x2, y2) {
            if (capped) return;
            var now = performance.now();
            var ang = Math.atan2(y2 - y1, x2 - x1);
            fishes.slice().forEach(function (f) {
              if (f.immune > now || fishes.indexOf(f) < 0) return;
              if (fishes.length >= MAXF) { capped = true; label(); return; }
              if (distSeg(f.x, f.y, x1, y1, x2, y2) < f.size * 0.55 + 9) cutFish(f, ang);
            });
          }
          function slashLine(x1, y1, x2, y2) {
            if (reduced) return;
            var ln = document.createElementNS(NS, "line");
            ln.setAttribute("x1", x1); ln.setAttribute("y1", y1);
            ln.setAttribute("x2", x2); ln.setAttribute("y2", y2);
            ln.setAttribute("stroke", "rgba(255,255,255,.95)");
            ln.setAttribute("stroke-width", "3");
            ln.setAttribute("stroke-linecap", "round");
            slash.appendChild(ln);
            ln.animate([{ opacity: 0.95 }, { opacity: 0 }],
              { duration: 260, easing: "ease-out" });
            setTimeout(function () { ln.remove(); }, 280);
          }
          function frame(t) {
            raf = 0;
            if (!visible) return;
            var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
            fishes.forEach(function (f) {
              f.phase += dt * 3;
              f.x += f.vx * dt;
              f.y += f.vy * dt;
              if (f.x < f.size / 2) { f.x = f.size / 2; f.vx = Math.abs(f.vx); }
              if (f.x > W - f.size / 2) { f.x = W - f.size / 2; f.vx = -Math.abs(f.vx); }
              /* 撞壁保底反弹，别让鱼贴着塘顶/塘底卡住 */
              if (f.y < f.size * 0.3 + 4) { f.y = f.size * 0.3 + 4; f.vy = Math.max(15, Math.abs(f.vy)); }
              if (f.y > H - f.size * 0.3 - 2) { f.y = H - f.size * 0.3 - 2; f.vy = -Math.max(15, Math.abs(f.vy)); }
              var sp = Math.hypot(f.vx, f.vy), cruise = 34 + f.gen * 7;
              if (sp > 0.1) {
                var target = sp + (cruise - sp) * dt * 0.7;
                f.vx *= target / sp; f.vy *= target / sp;
              }
              draw(f);
            });
            raf = requestAnimationFrame(frame);
          }
          function start() {
            measure();
            fishes.forEach(function (f) {
              f.x = clampX(f.x, f.size); f.y = clampY(f.y, f.size); draw(f);
            });
            if (!raf && visible) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
          }
          if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (es) {
              visible = es[0].isIntersecting;
              if (visible) start();
            }, { threshold: 0.05 }).observe(pond);
          } else { visible = true; start(); }
          window.addEventListener("resize", function () { if (visible) start(); });
          var lastP = null;
          function toLocal(info) {
            var r = pond.getBoundingClientRect();
            return { x: info.x - r.left, y: info.y - r.top };
          }
          gesture(pond, {
            down: function (info) {
              measure();
              if (capped) {
                reset(); buzz(10); tone(392, 784, 0.18, "sine", 0.07);
                lastP = null; return;
              }
              var p = toLocal(info); lastP = p;
              ripple(p.x, p.y);
              tryCut(p.x, p.y, p.x, p.y);
            },
            move: function (info) {
              if (!lastP || capped) return;
              var p = toLocal(info);
              slashLine(lastP.x, lastP.y, p.x, p.y);
              tryCut(lastP.x, lastP.y, p.x, p.y);
              lastP = p;
            },
            up: function () { lastP = null; }
          });
          function cutOne() {
            if (capped) { reset(); return; }
            var f = fishes.filter(function (x) { return x.immune <= performance.now(); })[0];
            if (f) cutFish(f, 0.6);
          }
          pond.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cutOne(); }
          });
          /* 键盘回车/空格激活按钮的 click（detail=0）也切一条，兜底 */
          pond.addEventListener("click", function (e) { if (e.detail === 0) cutOne(); });
          reset();
          return d;
        }

        /* 7 拨摇杆：拨到边咔哒，松手弹回中心 */
        function makeStick() {
          var d = toy("拨摇杆 · 拨到边");
          var b = btn("rx-stick", "摇杆，拖着拨到边，松手弹回来");
          b.innerHTML = '<span class="rx-knob2" aria-hidden="true"></span>';
          stage(d).appendChild(b);
          var knob = b.querySelector(".rx-knob2"), atEdge = false, n = 0;
          var dirs = ["右", "右下", "下", "左下", "左", "左上", "上", "右上"];
          gesture(b, {
            move: function (info) {
              var dx = info.dx, dy = info.dy, dist = Math.hypot(dx, dy), max = Math.round(b.clientWidth * 0.27) || 17;
              if (dist > max) { dx *= max / dist; dy *= max / dist; dist = max; }
              knob.style.transform = "translate(" + dx + "px," + dy + "px)";
              var edge = dist >= max - 0.5;
              if (edge && !atEdge) {
                atEdge = true; n++; buzz(10);
                noise(0.03, 1800, "bandpass", 0.08);
                tone(900, 600, 0.04, "square", 0.03);
                var idx = Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8;
                lab(d).textContent = "拨到" + dirs[idx] + "了 · 咔哒 " + n;
              } else if (!edge) atEdge = false;
            },
            up: function (info) {
              atEdge = false;
              var from = knob.style.transform || "translate(0,0)";
              knob.style.transform = "";
              if (!reduced && info.moved > 4) knob.animate([
                { transform: from },
                { transform: "translate(" + (-info.dx * 0.14) + "px," + (-info.dy * 0.14) + "px)", offset: 0.45 },
                { transform: "translate(0,0)" }
              ], { duration: 460, easing: "cubic-bezier(.2,1.5,.36,1)" });
              if (info.moved > 4) tone(240, 520, 0.18, "sine", 0.05);
              else lab(d).textContent = "拨摇杆 · 拖着拨到边";
            }
          });
          return d;
        }

        /* 8 转旋钮：拖着转，一格一格咔哒；点一下转一格 */
        function makeDial() {
          var d = toy("转旋钮 · 一格一咔哒");
          var b = btn("rx-dial", "旋钮，拖着转，一格一格咔哒，或点一下转一格");
          b.innerHTML = '<span class="rx-dial-ring" aria-hidden="true"></span>' +
            '<span class="rx-dial-knob" aria-hidden="true"></span>';
          stage(d).appendChild(b);
          var knob = b.querySelector(".rx-dial-knob");
          var ang = 0, detent = 0, ticks = 0, prevA = 0, center = null;
          function set(a) {
            ang = a; knob.style.transform = "rotate(" + ang + "deg)";
            var nd = Math.round(ang / 30);
            if (nd !== detent) {
              detent = nd; ticks++; buzz(6);
              noise(0.025, 2100, "bandpass", 0.07);
              lab(d).textContent = "咔哒咔哒 · " + ticks + " 格";
            }
          }
          gesture(b, {
            down: function (info) {
              var r = b.getBoundingClientRect();
              center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
              prevA = Math.atan2(info.y - center.y, info.x - center.x) * 180 / Math.PI;
            },
            move: function (info) {
              var a = Math.atan2(info.y - center.y, info.x - center.x) * 180 / Math.PI;
              var da = a - prevA;
              if (da > 180) da -= 360; if (da < -180) da += 360;
              prevA = a; set(ang + da);
            },
            up: function (info) {
              if (info.moved < 6) set((Math.round(ang / 30) + 1) * 30);
              else set(Math.round(ang / 30) * 30); /* 松手吸到最近一格 */
            }
          });
          return d;
        }

        /* 9 砸玻璃：点哪裂哪，砸满六下整块碎掉，压力清零 */
        function makeSmash() {
          var d = toy("砸玻璃 · 点哪裂哪"), hits = 0, panes = 0, busy = false;
          var b = btn("rx-smash", "玻璃，点一下裂一处，砸满六下碎掉");
          b.innerHTML = '<svg viewBox="0 0 64 58" aria-hidden="true"></svg>';
          stage(d).appendChild(b);
          var svg = b.querySelector("svg");
          var NS = "http://www.w3.org/2000/svg";
          function crack(x, y) {
            var g = document.createElementNS(NS, "g");
            g.setAttribute("stroke", "rgba(255,255,255,.92)");
            g.setAttribute("stroke-width", "1.4");
            g.setAttribute("fill", "none");
            g.setAttribute("stroke-linecap", "round");
            var spokes = 6 + Math.floor(Math.random() * 3);
            for (var i = 0; i < spokes; i++) {
              var a = (i / spokes) * Math.PI * 2 + Math.random() * 0.5;
              var len = 9 + Math.random() * 15, px = x, py = y, pts = x + "," + y;
              for (var s = 0; s < 3; s++) {
                px += Math.cos(a + (Math.random() - 0.5) * 0.7) * (len / 3);
                py += Math.sin(a + (Math.random() - 0.5) * 0.7) * (len / 3);
                pts += " " + px.toFixed(1) + "," + py.toFixed(1);
              }
              var pl = document.createElementNS(NS, "polyline");
              pl.setAttribute("points", pts); g.appendChild(pl);
            }
            var ring = document.createElementNS(NS, "circle");
            ring.setAttribute("cx", x); ring.setAttribute("cy", y);
            ring.setAttribute("r", 4 + Math.random() * 4);
            ring.setAttribute("stroke-dasharray", "3 2.4");
            g.appendChild(ring);
            svg.appendChild(g);
          }
          b.addEventListener("click", function (e) {
            if (busy) return;
            var r = b.getBoundingClientRect();
            var x = e.clientX ? (e.clientX - r.left) / r.width * 64 : 32;
            var y = e.clientY ? (e.clientY - r.top) / r.height * 58 : 29;
            hits++; buzz(14);
            noise(0.09, 4200, "highpass", 0.13);
            noise(0.05, 2600, "bandpass", 0.08, 0.02);
            crack(x, y);
            if (!reduced) {
              b.classList.remove("shaking"); void b.offsetWidth;
              b.classList.add("shaking");
            }
            if (hits < 6) {
              lab(d).textContent = hits === 5 ? "再来一下就碎了" :
                "砸玻璃 · 裂了 " + hits + " 处";
              return;
            }
            busy = true; panes++; buzz([18, 40, 22]);
            noise(0.4, 3800, "highpass", 0.16);
            noise(0.3, 1800, "bandpass", 0.1, 0.05);
            lab(d).textContent = "砸碎了！压力清零 · 第 " + panes + " 块";
            if (!reduced) {
              var sr = b.getBoundingClientRect(), dr = d.getBoundingClientRect();
              for (var i = 0; i < 12; i++) {
                var sh = document.createElement("span");
                sh.className = "rx-shard";
                sh.style.left = (sr.left - dr.left + 10 + Math.random() * (sr.width - 28)) + "px";
                sh.style.top = (sr.top - dr.top + 8 + Math.random() * (sr.height - 26)) + "px";
                d.appendChild(sh);
                sh.animate([
                  { transform: "translate(0,0) rotate(0)", opacity: 1 },
                  { transform: "translate(" + (Math.random() * 70 - 35) + "px," +
                      (34 + Math.random() * 30) + "px) rotate(" +
                      (Math.random() * 320 - 160) + "deg)", opacity: 0 }
                ], { duration: 650 + Math.random() * 300, easing: "cubic-bezier(.2,.8,.4,1)" });
                (function (el) { setTimeout(function () { el.remove(); }, 1000); })(sh);
              }
            }
            setTimeout(function () {
              svg.innerHTML = ""; hits = 0; busy = false;
              lab(d).textContent = "换了块新的 · 继续砸";
            }, reduced ? 500 : 1250);
          });
          return d;
        }


        /* 拍蚊子：蚊子满屋乱飞，点一下或划过去拍扁，越拍飞得越快、越多 */
        function makeMosquito() {
          var d = toy("拍蚊子 · 拍扁它");
          var room = btn("rx-room", "屋子，点一下或划过去拍蚊子");
          stage(d).appendChild(room);
          var W = 198, H = 148, flies = [], raf = 0, lastT = 0, visible = false;
          var kills = 0, combo = 0, lastKill = 0;
          var MOSQ = '<svg viewBox="0 0 52 36" width="44" height="31" aria-hidden="true">' +
            '<ellipse cx="19" cy="9" rx="14" ry="5.5" fill="rgba(255,255,255,.8)" transform="rotate(-28 19 9)"/>' +
            '<ellipse cx="31" cy="8" rx="12" ry="5" fill="rgba(255,255,255,.55)" transform="rotate(-12 31 8)"/>' +
            '<path d="M18 26 L12 34 M26 27 L24 35 M33 26 L37 34" stroke="#3a3a44" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
            '<ellipse cx="24" cy="21" rx="16" ry="6.5" fill="#4a4a58" transform="rotate(-7 24 21)"/>' +
            '<path d="M15 16 L16 26 M22 15 L23 27 M29 15 L30 26" stroke="rgba(255,255,255,.5)" stroke-width="2.4"/>' +
            '<circle cx="40" cy="17" r="5.5" fill="#3a3a44"/>' +
            '<circle cx="42" cy="15" r="2.2" fill="#d64545"/>' +
            '<path d="M45 20 L52 26" stroke="#3a3a44" stroke-width="1.8" stroke-linecap="round"/></svg>';
          var SPLAT = '<svg viewBox="0 0 46 46" aria-hidden="true">' +
            '<polygon fill="#8a7f92" points="23,2 27,13 39,7 33,18 45,20 35,27 43,37 31,34 30,45 23,36 15,45 14,33 3,38 10,28 1,21 12,18 6,7 17,13"/>' +
            '<path d="M17 19 l5 5 M22 19 l-5 5 M27 19 l5 5 M32 19 l-5 5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
          function measure() {
            var r = room.getBoundingClientRect();
            if (r.width > 40) { W = r.width; H = r.height; }
          }
          function target() { return Math.min(5, 3 + Math.floor(kills / 12)); }
          function spawn() {
            measure();
            var el = document.createElement("span");
            el.className = "rx-mosq"; el.setAttribute("aria-hidden", "true");
            el.innerHTML = MOSQ;
            room.appendChild(el);
            var f = { el: el, x: 30 + Math.random() * (W - 60),
                      y: 26 + Math.random() * (H - 52),
                      a: Math.random() * Math.PI * 2, phase: Math.random() * 6.28 };
            flies.push(f); draw(f);
          }
          function draw(f) {
            f.el.style.transform = "translate(" + (f.x - 22) + "px," + (f.y - 16) +
              "px) scaleX(" + (Math.cos(f.a) >= 0 ? 1 : -1) + ")";
          }
          function label() {
            lab(d).textContent = kills === 0 ? "拍蚊子 · 拍扁它" :
              combo >= 4 ? "连拍 " + combo + " 只 · 已拍 " + kills :
              kills >= 30 ? "蚊子克星 · 已拍 " + kills :
              kills >= 15 ? "越拍越多 · 已拍 " + kills : "拍蚊子 · 已拍 " + kills + " 只";
          }
          function kill(f) {
            var i = flies.indexOf(f);
            if (i < 0) return;
            flies.splice(i, 1); f.el.remove();
            kills++;
            var now = performance.now();
            combo = (now - lastKill < 900) ? combo + 1 : 1; lastKill = now;
            buzz(16);
            noise(0.09, 650, "lowpass", 0.2);
            noise(0.05, 2400, "bandpass", 0.08, 0.01);
            tone(190, 70, 0.1, "triangle", 0.12);
            var sp = document.createElement("span");
            sp.className = "rx-splat"; sp.innerHTML = SPLAT;
            sp.style.left = f.x + "px"; sp.style.top = f.y + "px";
            sp.setAttribute("aria-hidden", "true");
            room.appendChild(sp);
            setTimeout(function () { sp.remove(); }, 780);
            wordPop(room, f.x, f.y - 16, combo >= 3 ? "啪！×" + combo : "啪！");
            label();
            setTimeout(function () { if (flies.length < target()) spawn(); }, 420);
          }
          function swat(x1, y1, x2, y2) {
            flies.slice().forEach(function (f) {
              if (segDist(f.x, f.y, x1, y1, x2, y2) < 32) kill(f);
            });
          }
          function frame(t) {
            raf = 0;
            if (!visible) return;
            var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
            var speed = Math.min(150, 62 + kills * 2.4);
            flies.forEach(function (f) {
              f.a += (Math.random() - 0.5) * 0.16 + Math.sin(t / 210 + f.phase) * 0.03;
              f.x += Math.cos(f.a) * speed * dt;
              f.y += Math.sin(f.a) * speed * dt + Math.sin(t / 95 + f.phase) * 22 * dt;
              if (f.x < 26) { f.x = 26; f.a = Math.PI - f.a; }
              if (f.x > W - 26) { f.x = W - 26; f.a = Math.PI - f.a; }
              if (f.y < 22) { f.y = 22; f.a = -f.a; }
              if (f.y > H - 22) { f.y = H - 22; f.a = -f.a; }
              draw(f);
            });
            raf = requestAnimationFrame(frame);
          }
          function start() {
            measure();
            if (!raf && visible) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
          }
          if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (es) {
              visible = es[0].isIntersecting;
              if (visible) start();
            }, { threshold: 0.05 }).observe(room);
          } else { visible = true; start(); }
          var lastP = null;
          function toLocal(info) {
            var r = room.getBoundingClientRect();
            return { x: info.x - r.left, y: info.y - r.top };
          }
          gesture(room, {
            down: function (info) {
              measure();
              var p = toLocal(info); lastP = p;
              swat(p.x, p.y, p.x, p.y);
            },
            move: function (info) {
              if (!lastP) return;
              var p = toLocal(info);
              swat(lastP.x, lastP.y, p.x, p.y);
              lastP = p;
            },
            up: function () { lastP = null; }
          });
          function swatOne() { if (flies[0]) kill(flies[0]); }
          room.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); swatOne(); }
          });
          room.addEventListener("click", function (e) { if (e.detail === 0) swatOne(); });
          spawn(); spawn(); spawn();
          return d;
        }

        /* 打地鼠：冒头就敲，敲得越多冒得越快，金地鼠加五分 */
        function makeMole() {
          var d = toy("打地鼠 · 冒头就敲");
          var grid = document.createElement("div");
          grid.className = "rx-moles"; grid.setAttribute("role", "group");
          grid.setAttribute("aria-label", "打地鼠，九个洞，地鼠冒头就敲它");
          stage(d).appendChild(grid);
          function moleSVG(dizzy) {
            var eyes = dizzy ?
              '<path d="M16 17 l5 5 M21 17 l-5 5 M27 17 l5 5 M32 17 l-5 5" stroke="#33241a" stroke-width="2" stroke-linecap="round"/>' :
              '<circle cx="18.5" cy="19" r="2.4" fill="#33241a"/><circle cx="29.5" cy="19" r="2.4" fill="#33241a"/>';
            return '<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">' +
              '<circle cx="10" cy="13" r="6" fill="#8a5a3b"/><circle cx="38" cy="13" r="6" fill="#8a5a3b"/>' +
              '<circle cx="10" cy="13" r="3" fill="#e8b4a0"/><circle cx="38" cy="13" r="3" fill="#e8b4a0"/>' +
              '<ellipse cx="24" cy="28" rx="17" ry="19" fill="#a06a42"/>' +
              eyes +
              '<ellipse cx="24" cy="31" rx="9" ry="7" fill="#ecd3ae"/>' +
              '<ellipse cx="24" cy="27.5" rx="4" ry="3" fill="#e58aa5"/>' +
              '<rect x="20.5" y="34" width="7" height="6" rx="1.5" fill="#fff" stroke="#d8c8b0"/>' +
              '<path d="M24 34 L24 40" stroke="#d8c8b0" stroke-width="1.2"/></svg>';
          }
          var holes = [], score = 0, combo = 0;
          for (var i = 0; i < 9; i++) {
            var hole = document.createElement("div");
            hole.className = "rx-hole";
            var m = document.createElement("button");
            m.type = "button"; m.className = "rx-mole";
            m.setAttribute("aria-label", "敲地鼠");
            m.innerHTML = moleSVG(false);
            hole.appendChild(m); grid.appendChild(hole);
            holes.push({ el: m, up: false, busy: false, golden: false, timer: 0 });
          }
          function label(extra) {
            lab(d).textContent = extra ||
              (score === 0 ? "打地鼠 · 冒头就敲" :
               combo >= 6 ? "连敲 " + combo + " 只 · " + score + " 分" :
               "打地鼠 · " + score + " 分");
          }
          function hide(h) {
            h.up = false; h.el.classList.remove("up", "golden");
          }
          function bonk(h) {
            if (!h.up || h.busy) return;
            h.up = false; h.busy = true;
            clearTimeout(h.timer);
            var pts = h.golden ? 5 : 1;
            score += pts; combo++;
            h.el.classList.remove("up");
            h.el.classList.add("bonked");
            h.el.innerHTML = moleSVG(true);
            buzz(14);
            noise(0.06, 900, "bandpass", 0.14);
            tone(h.golden ? 1180 : 820, h.golden ? 1760 : 1240, 0.12, "sine", 0.09);
            tone(200, 80, 0.09, "triangle", 0.11);
            label(h.golden ? "金地鼠！+5 · " + score + " 分" : null);
            setTimeout(function () {
              h.el.classList.remove("bonked", "golden");
              h.el.innerHTML = moleSVG(false);
              h.busy = false;
            }, 400);
          }
          holes.forEach(function (h) {
            h.el.addEventListener("pointerdown", function (e) {
              e.preventDefault(); bonk(h);
            });
            h.el.addEventListener("click", function (e) {
              if (e.detail === 0) bonk(h);
            });
          });
          function popOne() {
            var free = holes.filter(function (h) { return !h.up && !h.busy; });
            if (!free.length) return;
            var h = free[Math.floor(Math.random() * free.length)];
            h.up = true;
            h.golden = Math.random() < 0.12;
            h.el.classList.toggle("golden", h.golden);
            h.el.classList.add("up");
            tone(520, 880, 0.07, "sine", 0.025);
            var upTime = Math.max(540, 980 - score * 9);
            h.timer = setTimeout(function () {
              if (!h.up) return;
              hide(h); combo = 0;
              label("跑了… · " + score + " 分");
            }, upTime);
          }
          (function loop() {
            var delay = Math.max(430, 800 - score * 7);
            setTimeout(function () {
              if (d.classList.contains("on") && d.offsetParent !== null) popOne();
              loop();
            }, delay);
          })();
          return d;
        }

        /* 砸西瓜：点哪裂哪，砸几下爆开溅一地，换个新的继续砸 */
        function makeMelon() {
          var d = toy("砸西瓜 · 砸爆它");
          var wrap = document.createElement("div");
          wrap.className = "rx-melon-wrap";
          wrap.innerHTML = '<span class="rx-juice" aria-hidden="true"></span>';
          var b = btn("rx-melon", "西瓜，点一下砸一处，砸爆它");
          b.innerHTML =
            '<svg viewBox="0 0 100 100" aria-hidden="true">' +
            '<path d="M50 8 Q54 1 60 2" stroke="#2c7a3c" stroke-width="4" fill="none" stroke-linecap="round"/>' +
            '<circle cx="50" cy="54" r="44" fill="#3e9b4f"/>' +
            '<path d="M50 11 Q40 54 50 97 M50 11 Q60 54 50 97 M32 17 Q24 54 32 91 M68 17 Q76 54 68 91 M17 30 Q12 54 17 78 M83 30 Q88 54 83 78" stroke="#2c7a3c" stroke-width="5.5" fill="none" stroke-linecap="round"/>' +
            '<ellipse cx="35" cy="34" rx="13" ry="8" fill="rgba(255,255,255,.28)" transform="rotate(-28 35 34)"/></svg>' +
            '<svg class="rx-cracks" viewBox="0 0 100 100" aria-hidden="true"></svg>';
          wrap.appendChild(b);
          stage(d).appendChild(wrap);
          var juice = wrap.querySelector(".rx-juice");
          var cracks = b.querySelector(".rx-cracks");
          var NS = "http://www.w3.org/2000/svg";
          var hits = 0, need = 5, melons = 0, busy = false;
          function crack(x, y) {
            var g = document.createElementNS(NS, "g");
            g.setAttribute("stroke", "rgba(240,255,240,.95)");
            g.setAttribute("stroke-width", "1.7");
            g.setAttribute("fill", "none");
            g.setAttribute("stroke-linecap", "round");
            var spokes = 5 + Math.floor(Math.random() * 3);
            for (var i = 0; i < spokes; i++) {
              var a = (i / spokes) * Math.PI * 2 + Math.random() * 0.6;
              var len = 10 + Math.random() * 17, px = x, py = y, pts = x + "," + y;
              for (var s2 = 0; s2 < 3; s2++) {
                px += Math.cos(a + (Math.random() - 0.5) * 0.8) * (len / 3);
                py += Math.sin(a + (Math.random() - 0.5) * 0.8) * (len / 3);
                pts += " " + px.toFixed(1) + "," + py.toFixed(1);
              }
              var pl = document.createElementNS(NS, "polyline");
              pl.setAttribute("points", pts); g.appendChild(pl);
            }
            cracks.appendChild(g);
          }
          b.addEventListener("click", function (e) {
            if (busy) return;
            var r = b.getBoundingClientRect();
            var x = e.clientX ? (e.clientX - r.left) / r.width * 100 : 50;
            var y = e.clientY ? (e.clientY - r.top) / r.height * 100 : 54;
            hits++; buzz(13);
            tone(150, 62, 0.13, "sine", 0.16);
            noise(0.06, 1700, "bandpass", 0.1);
            crack(x, y);
            if (!reduced) b.animate([
              { transform: "scale(1.06,.9) rotate(" + (Math.random() * 6 - 3) + "deg)" },
              { transform: "scale(.97,1.04)" }, { transform: "scale(1,1)" }
            ], { duration: 300, easing: "cubic-bezier(.2,1.4,.36,1)" });
            if (hits < need) {
              lab(d).textContent = hits === need - 1 ? "快爆了，再来一下" :
                "砸西瓜 · 裂了 " + hits + " 处";
              return;
            }
            busy = true; melons++; buzz([20, 40, 26]);
            noise(0.32, 900, "lowpass", 0.22);
            noise(0.2, 2600, "bandpass", 0.12, 0.02);
            tone(220, 48, 0.3, "sine", 0.16);
            juice.classList.add("show");
            burst(wrap, 76, 76, ["#f45a6e", "#d6304a", "#3e9b4f", "#2c7a3c", "#33241a"], 30, 9);
            wordPop(wrap, 76, 34, "砰！");
            if (!reduced) b.animate([
              { transform: "scale(1.18,.82)", opacity: 1 },
              { transform: "scale(1.45,1.3)", opacity: 0 }
            ], { duration: 260, easing: "ease-out", fill: "forwards" });
            else b.style.visibility = "hidden";
            lab(d).textContent = "砸爆了！溅一地 · 第 " + melons + " 个";
            setTimeout(function () {
              cracks.innerHTML = ""; hits = 0;
              need = 4 + Math.floor(Math.random() * 3);
              juice.classList.remove("show");
              b.style.visibility = "";
              b.getAnimations().forEach(function (an) { an.cancel(); });
              busy = false;
              lab(d).textContent = "换了个新的 · 继续砸";
            }, reduced ? 550 : 1150);
          });
          return d;
        }

        /* 扎气球：气球往上飘，点爆它，连爆越爆音调越高 */
        function makeBalloon() {
          var d = toy("扎气球 · 点爆它");
          var sky = document.createElement("div");
          sky.className = "rx-sky"; sky.setAttribute("role", "group");
          sky.setAttribute("aria-label", "气球往上飘，点一下扎爆它");
          sky.innerHTML = '<span class="rx-cloud" style="left:16px;top:20px" aria-hidden="true"></span>' +
            '<span class="rx-cloud" style="right:22px;top:52px;transform:scale(.72)" aria-hidden="true"></span>';
          stage(d).appendChild(sky);
          var COLORS = [["#ef6f6f", "#d64545"], ["#f2b880", "#e08a3c"],
            ["#a8c686", "#7ba24f"], ["#8fb8d8", "#5b8fc0"],
            ["#c3a6e0", "#9a72c4"], ["#f28bb4", "#d95f92"]];
          var score = 0, combo = 0, lastPop = 0;
          function label() {
            lab(d).textContent = score === 0 ? "扎气球 · 点爆它" :
              combo >= 4 ? "连爆 " + combo + " 个 · 已爆 " + score :
              "扎气球 · 已爆 " + score + " 个";
          }
          function spawn() {
            var c = COLORS[Math.floor(Math.random() * COLORS.length)];
            var b = document.createElement("button");
            b.type = "button"; b.className = "rx-balloon";
            b.setAttribute("aria-label", "扎爆这个气球");
            b.style.left = (6 + Math.random() * 142) + "px";
            b.innerHTML = '<svg viewBox="0 0 46 66" width="46" height="66" aria-hidden="true">' +
              '<path d="M23 44 Q20 54 24 58 Q28 62 23 66" stroke="rgba(90,110,130,.7)" stroke-width="1.6" fill="none"/>' +
              '<ellipse cx="23" cy="22" rx="19" ry="22" fill="' + c[0] + '"/>' +
              '<polygon points="19,43 27,43 23,48" fill="' + c[1] + '"/>' +
              '<ellipse cx="15" cy="13" rx="6" ry="9" fill="rgba(255,255,255,.5)" transform="rotate(-18 15 13)"/></svg>';
            sky.appendChild(b);
            var sway = Math.random() * 26 - 13;
            var anim = null;
            if (!reduced) {
              anim = b.animate([
                { transform: "translate(0,0)" },
                { transform: "translate(" + sway + "px,-78px)", offset: 0.35 },
                { transform: "translate(" + (-sway) + "px,-152px)", offset: 0.7 },
                { transform: "translate(" + (sway * 0.5) + "px,-232px)" }
              ], { duration: 3300 + Math.random() * 1400, easing: "linear", fill: "forwards" });
              anim.onfinish = function () { b.remove(); };
            } else {
              b.style.bottom = (10 + Math.random() * 70) + "px";
            }
            var popped = false;
            function pop() {
              if (popped) return;
              popped = true;
              var r = b.getBoundingClientRect(), sr = sky.getBoundingClientRect();
              burst(sky, r.left - sr.left + r.width / 2,
                    r.top - sr.top + r.height * 0.34, [c[0], c[1], "#ffffff"], 16, 7);
              if (anim) anim.cancel();
              b.remove();
              score++;
              var now = performance.now();
              combo = (now - lastPop < 800) ? combo + 1 : 1; lastPop = now;
              buzz(12);
              noise(0.07, 3200, "highpass", 0.18);
              var f = 520 * Math.pow(1.059, Math.min(combo, 12));
              tone(f, f * 0.4, 0.1, "triangle", 0.1);
              label();
            }
            b.addEventListener("pointerdown", function (e) {
              e.preventDefault(); pop();
            });
            b.addEventListener("click", function (e) {
              if (e.detail === 0) pop();
            });
          }
          (function loop() {
            setTimeout(function () {
              if (d.classList.contains("on") && d.offsetParent !== null &&
                  sky.querySelectorAll(".rx-balloon").length < 6) spawn();
              loop();
            }, 680);
          })();
          return d;
        }

        /* 撕纸：手指划过去把一页纸撕成两半，撕完换新的一页 */
        function makeTear() {
          var d = toy("撕纸 · 划过去撕开");
          var b = btn("rx-paper", "一页纸，手指划过去把它撕成两半");
          b.innerHTML = '<span class="rx-half top" aria-hidden="true"></span>' +
            '<span class="rx-half bot" aria-hidden="true"></span>';
          stage(d).appendChild(b);
          var top = b.querySelector(".rx-half.top");
          var bot = b.querySelector(".rx-half.bot");
          var torn = 0, busy = false;
          function setHalves(dx, dy, dist) {
            var pull = Math.min(1, dist / 95);
            top.style.transform = "translate(" + (-dx * 0.32) + "px," +
              (-dy * 0.32 - pull * 13) + "px) rotate(" + (-pull * 6) + "deg)";
            bot.style.transform = "translate(" + (dx * 0.32) + "px," +
              (dy * 0.32 + pull * 13) + "px) rotate(" + (pull * 6) + "deg)";
            return pull;
          }
          function tear(dx, dy) {
            if (busy) return;
            busy = true; torn++;
            buzz([14, 30, 18]);
            noise(0.34, 1500, "bandpass", 0.16);
            noise(0.26, 2600, "bandpass", 0.1, 0.05);
            noise(0.18, 900, "bandpass", 0.08, 0.1);
            var sx = dx === 0 ? 34 : dx * 0.5, sy = dy === 0 ? 20 : dy * 0.5;
            if (!reduced) {
              top.animate([
                { transform: top.style.transform || "none", opacity: 1 },
                { transform: "translate(" + (-sx - 26) + "px," + (-sy - 34) +
                    "px) rotate(-24deg)", opacity: 0 }
              ], { duration: 620, easing: "cubic-bezier(.2,.8,.4,1)", fill: "forwards" });
              bot.animate([
                { transform: bot.style.transform || "none", opacity: 1 },
                { transform: "translate(" + (sx + 26) + "px," + (sy + 42) +
                    "px) rotate(21deg)", opacity: 0 }
              ], { duration: 660, easing: "cubic-bezier(.2,.8,.4,1)", fill: "forwards" });
            } else {
              top.style.visibility = bot.style.visibility = "hidden";
            }
            lab(d).textContent = torn >= 10 ? "撕上头了 · 已撕 " + torn + " 页" :
              "撕开了！· 已撕 " + torn + " 页";
            setTimeout(function () {
              [top, bot].forEach(function (h) {
                h.getAnimations().forEach(function (an) { an.cancel(); });
                h.style.transform = ""; h.style.visibility = "";
              });
              busy = false;
              lab(d).textContent = "新的一页 · 继续撕";
            }, reduced ? 450 : 820);
          }
          gesture(b, {
            move: function (info) {
              if (busy) return;
              var pull = setHalves(info.dx, info.dy, info.moved);
              if (pull > 0.25) {
                lab(d).textContent = pull >= 1 ? "松手就撕开了" : "撕纸 · 再使点劲";
                if (Math.random() < 0.3) noise(0.05, 2000, "bandpass", 0.03);
              }
            },
            up: function (info) {
              if (busy) return;
              if (info.moved > 85 || (info.moved > 45 && info.dt < 260)) {
                tear(info.dx, info.dy);
              } else {
                if (info.moved > 8) {
                  [top, bot].forEach(function (h) {
                    h.style.transition = "transform .38s cubic-bezier(.2,1.5,.36,1)";
                    h.style.transform = "";
                    setTimeout(function () { h.style.transition = ""; }, 400);
                  });
                  lab(d).textContent = "没撕开 · 划得再远一点";
                } else {
                  lab(d).textContent = "撕纸 · 划过去撕开";
                }
              }
            }
          });
          b.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault(); setHalves(70, 36, 95); tear(70, 36);
            }
          });
          return d;
        }

        var widget = document.getElementById("relaxWidget"),
            panel = document.getElementById("relaxPanel"),
            fab = document.getElementById("relaxFab"),
            head = document.getElementById("relaxHead"),
            grid = document.getElementById("relaxGrid"),
            tab = document.getElementById("relaxTab"),
            soundBtn = document.getElementById("relaxSound"),
            sideBtn = document.getElementById("relaxSide");
        if (!widget || !panel || !fab || !grid) return;
        var keysToy = makeKeys();
        var toys = [makeCutFish(), makeMosquito(), makeMole(), makeMelon(),
                    makeSmash(), makeBalloon(), makeTear(), makeSpin(),
                    makePop(), keysToy, makeMochi(), makeFish(),
                    makeStick(), makeDial()];
        var keysIdx = toys.indexOf(keysToy);
        toys.forEach(function (t) { grid.appendChild(t); });
        /* 《》翻选：一次只显示一个，圆点 + 计数标位置，首尾循环 */
        var cur = 0;
        var dotsBox = document.getElementById("relaxDots"),
            countEl = document.getElementById("relaxCount"), dots = [];
        if (dotsBox && countEl) {
          toys.forEach(function () {
            var sp = document.createElement("span");
            sp.className = "rx-dot2";
            dotsBox.insertBefore(sp, countEl); dots.push(sp);
          });
        }
        function showToy(i, dir) {
          cur = (i + toys.length) % toys.length;
          toys.forEach(function (t, k) { t.classList.toggle("on", k === cur); });
          dots.forEach(function (sp, k) { sp.classList.toggle("on", k === cur); });
          if (countEl) countEl.textContent = (cur + 1) + " / " + toys.length;
          if (dir && !reduced) toys[cur].animate([
            { opacity: 0, transform: "translateX(" + (dir * 28) + "px) scale(.96)" },
            { opacity: 1, transform: "none" }
          ], { duration: 340, easing: "cubic-bezier(.2,1.25,.36,1)" });
        }
        var prevBtn = document.getElementById("relaxPrev"),
            nextBtn = document.getElementById("relaxNext");
        if (prevBtn) prevBtn.addEventListener("click", function () {
          buzz(6); tone(587, 587, 0.05, "sine", 0.03); showToy(cur - 1, -1);
        });
        if (nextBtn) nextBtn.addEventListener("click", function () {
          buzz(6); tone(740, 740, 0.05, "sine", 0.03); showToy(cur + 1, 1);
        });
        panel.addEventListener("keydown", function (e) {
          var t = e.target;
          if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
          if (e.key === "ArrowLeft") { e.preventDefault(); showToy(cur - 1, -1); }
          if (e.key === "ArrowRight") { e.preventDefault(); showToy(cur + 1, 1); }
        });
        showToy(0, 0);
        if (soundBtn) soundBtn.addEventListener("click", function () {
          soundOn = !soundOn;
          soundBtn.textContent = soundOn ? "音效开" : "音效关";
          soundBtn.setAttribute("aria-pressed", String(soundOn));
          if (soundOn) tone(880, 880, 0.1, "sine", 0.06);
        });
        /* 面板开着时，电脑真键盘 QWE/ASD 直接敲小键盘（不在输入框里时） */
        document.addEventListener("keydown", function (e) {
          if (panel.hidden || cur !== keysIdx || e.metaKey || e.ctrlKey || e.altKey) return;
          var t = e.target;
          if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
          var L = (e.key || "").toUpperCase();
          if ("QWEASD".indexOf(L) >= 0 && L.length === 1) {
            keyPressers.forEach(function (fn) { fn(L); });
          }
        });

        /* ===== 停靠：拖到哪边停哪边，也可以点按钮换边 ===== */
        var side = "left";           /* 当前停靠边 */
        var positioned = false;      /* 是否已拖过/换过边（false = 默认左下角锚定） */
        var EDGE = 14;
        function edgeLeft() {
          return side === "left" ? EDGE :
            Math.max(6, window.innerWidth - widget.offsetWidth - EDGE);
        }
        function clampTop(y) {
          return Math.min(Math.max(6, y),
            Math.max(6, window.innerHeight - widget.offsetHeight - 10));
        }
        function applySideUI() {
          widget.classList.toggle("dock-right", side === "right");
          tab.classList.toggle("right", side === "right");
          if (sideBtn) sideBtn.textContent = side === "left" ? "放右边 ›" : "‹ 放左边";
          fab.setAttribute("aria-label",
            "解压浮窗，点开捏两下；按住拖动可放到" + (side === "left" ? "右边" : "左边"));
        }
        function snapToSide(animate) {
          var r = widget.getBoundingClientRect();
          positioned = true;
          widget.style.bottom = "auto";
          widget.style.right = "auto";
          if (animate && !reduced) {
            widget.classList.add("rx-snap");
            setTimeout(function () { widget.classList.remove("rx-snap"); }, 540);
          }
          widget.style.left = edgeLeft() + "px";
          widget.style.top = clampTop(r.top) + "px";
          applySideUI();
        }
        function setOpen(open) {
          if (!positioned) { /* 默认锚定：左下角，面板向上展开 */
            panel.hidden = !open;
            fab.setAttribute("aria-expanded", String(open));
            return;
          }
          var fabBefore = fab.getBoundingClientRect();
          panel.hidden = !open;
          fab.setAttribute("aria-expanded", String(open));
          /* 圆钮位置不动，面板朝停靠边的反方向展开 */
          widget.style.left = edgeLeft() + "px";
          var fabAfter = fab.getBoundingClientRect();
          var top = widget.getBoundingClientRect().top +
            (fabBefore.top - fabAfter.top);
          widget.style.top = clampTop(top) + "px";
          widget.style.left = edgeLeft() + "px";
        }
        var suppressClickUntil = 0;
        fab.addEventListener("click", function () {
          if (Date.now() < suppressClickUntil) return; /* 刚拖完，这一下不算点 */
          setOpen(panel.hidden);
        });
        document.getElementById("relaxCollapse").addEventListener("click", function () {
          setOpen(false); fab.focus();
        });
        document.getElementById("relaxHide").addEventListener("click", function () {
          var fabTop = fab.getBoundingClientRect().top;
          setOpen(false); widget.hidden = true; tab.hidden = false;
          tab.style.bottom = "auto";
          tab.style.top = Math.min(Math.max(6, fabTop),
            Math.max(6, window.innerHeight - 90)) + "px";
          applySideUI(); tab.focus();
        });
        tab.addEventListener("click", function () {
          tab.hidden = true; widget.hidden = false; fab.focus();
        });
        if (sideBtn) sideBtn.addEventListener("click", function () {
          side = side === "left" ? "right" : "left";
          buzz(8);
          snapToSide(true);
        });
        /* 拖动：圆钮或面板标题栏按住拖；挪动超过 6px 才算拖，
           松手按中心位置停到左/右边，高度留在原地 */
        function makeDraggable(el) {
          el.addEventListener("pointerdown", function (e) {
            if (e.button !== undefined && e.button > 0) return;
            if (e.target.closest("button") && e.target !== fab && !fab.contains(e.target)) return;
            var r = widget.getBoundingClientRect();
            var sx = e.clientX, sy = e.clientY, ox = r.left, oy = r.top, dragging = false;
            function move(ev) {
              var dx = ev.clientX - sx, dy = ev.clientY - sy;
              if (!dragging && Math.hypot(dx, dy) < 6) return;
              if (!dragging) {
                dragging = true; positioned = true;
                widget.classList.remove("rx-snap");
                widget.style.bottom = "auto"; widget.style.right = "auto";
              }
              widget.style.left = Math.min(Math.max(6, ox + dx),
                Math.max(6, window.innerWidth - widget.offsetWidth - 6)) + "px";
              widget.style.top = clampTop(oy + dy) + "px";
            }
            function up() {
              document.removeEventListener("pointermove", move);
              document.removeEventListener("pointerup", up);
              document.removeEventListener("pointercancel", up);
              if (!dragging) return;
              suppressClickUntil = Date.now() + 280;
              var r2 = widget.getBoundingClientRect();
              side = (r2.left + r2.width / 2) < window.innerWidth / 2 ? "left" : "right";
              buzz(6);
              snapToSide(true);
            }
            document.addEventListener("pointermove", move);
            document.addEventListener("pointerup", up);
            document.addEventListener("pointercancel", up);
          });
        }
        makeDraggable(fab);
        makeDraggable(head);
        window.addEventListener("resize", function () {
          if (positioned && !widget.hidden) snapToSide(false);
        });
        applySideUI();
      })();
;
/* v95 题目上提（2027-01-01 用户定：题别全堆最下面）：
         每节顺序改为 先说人话 → 小例题 → 考试怎么考 → 学完马上做 →
         ★可能考 → 细看/精讲/要背/深讲（题后回看）→ 变式/保险折叠（节末）。
         OS/算法章末「原题/可能考」卡提到「加练变式」卡之前，
         可能考先练、变式垫底。只搬节点：题数、答案、折叠状态全不变。 */
      (function () {
        document.querySelectorAll("section.card").forEach(function (sec) {
          var exam = sec.querySelector(":scope > .exam-box");
          if (!exam) return;
          var anchor = exam;
          [":scope > .drill", ":scope > .bank-open"].forEach(function (sel) {
            var box = sec.querySelector(sel);
            if (!box) return;
            anchor.after(box);
            anchor = box;
          });
        });
        document
          .querySelectorAll('section.card[id$="-source"]')
          .forEach(function (src) {
            var prev = src.previousElementSibling;
            while (
              prev &&
              !(prev.classList && prev.classList.contains("card"))
            ) {
              prev = prev.previousElementSibling;
            }
            var h = prev && prev.querySelector("h2");
            if (h && /加练/.test(h.textContent)) prev.before(src);
          });
      })();
;
/* v96 配套：把每个题目容器（.drill/.practice/.bank-open，含原题卡
         .source-drill）里的连续题目按顺序轮流分到独立列里；标题 h3 与
         低优先级折叠 details 仍占满整行、位置不变。只搬节点：题序、
         答案展开状态、折叠状态全不变。窗口跨过 1024/1800 断点时重分，
         手机宽度拆回原来的单列顺序。 */
      (function () {
        var boxes = [];
        document
          .querySelectorAll(".drill,.practice,.bank-open")
          .forEach(function (box) {
            var items = [];
            var seg = null;
            Array.prototype.slice.call(box.children).forEach(function (kid) {
              if (kid.classList && kid.classList.contains("ex")) {
                if (!seg) {
                  seg = { exs: [] };
                  items.push(seg);
                }
                seg.exs.push(kid);
              } else {
                seg = null;
                items.push({ node: kid });
              }
            });
            if (items.some(function (it) { return !!it.exs; })) {
              boxes.push({ box: box, items: items });
            }
          });
        function cols() {
          var w = window.innerWidth;
          return w >= 1800 ? 3 : w >= 1024 ? 2 : 1;
        }
        var cur = 0;
        function layout() {
          var n = cols();
          if (n === cur) return;
          cur = n;
          boxes.forEach(function (rec) {
            var frag = document.createDocumentFragment();
            rec.items.forEach(function (it) {
              if (it.node) {
                frag.appendChild(it.node);
                return;
              }
              if (n === 1) {
                it.exs.forEach(function (ex) { frag.appendChild(ex); });
                return;
              }
              var wrap = document.createElement("div");
              wrap.className = "qcols";
              var colEls = [];
              for (var i = 0; i < n; i++) {
                var c = document.createElement("div");
                c.className = "qcol";
                wrap.appendChild(c);
                colEls.push(c);
              }
              it.exs.forEach(function (ex, i) {
                colEls[i % n].appendChild(ex);
              });
              frag.appendChild(wrap);
            });
            rec.box.textContent = "";
            rec.box.appendChild(frag);
          });
        }
        layout();
        var t;
        window.addEventListener("resize", function () {
          clearTimeout(t);
          t = setTimeout(layout, 120);
        });
      })();
;
/* v100 非线性动画：答案、折叠、换页都走苹果式曲线——
         展开/收起高度滑行（快起步、长减速），按压由 CSS 弹簧回弹，
         换页淡入上浮带轻微过冲。只动动画，不动内容与状态逻辑。
         v103 修：展开起始高度曾误取全高（动画被跳过、内容瞬间顶出），
         弹层内答案曾被排除在动画外（收起瞬间消失、界面跳）——
         现页面与弹层统一滑行，弹层先钉顶边只向下长，标题不被顶走；
         展开区在视口上方时同步补偿滚动，下方阅读位置不动。 */
      (function () {
        var reduced = window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var GLIDE = "cubic-bezier(.32,.72,0,1)";
        var SPRING = "cubic-bezier(.3,1.28,.36,1)";

        /* v111 去掉帧：只滑高度(+margin)，不再叠 opacity——大块答案
           （含 SVG 图）每帧整块重绘合成是掉帧主因；滚动补偿改用动画
           自身的缓动进度推算，不再每帧读 getBoundingClientRect 强制
           同步布局；时长收进 270–350ms；动画期间给元素加 containment、
           给 html 加 acc-animating（CSS 关毛玻璃/弹层阴影），结束移除。
           中途反向仍从当前高度接着滑，不跳变。 */
        var accCount = 0;
        function animateHeight(el, from, to, done) {
          if (el._v100anim) {
            from = el.getBoundingClientRect().height;
            el._v100anim.cancel(); el._v100anim = null;
          }
          if (reduced || !el.animate || Math.abs(to - from) < 1) {
            /* 刚取消过旧动画又走直达：把旧动画留下的样式收干净 */
            if (el._accPrevOverflow != null) {
              el.style.overflow = el._accPrevOverflow;
              el.style.minHeight = el._accPrevMinH;
              el._accPrevOverflow = null;
              el._accPrevMinH = null;
              el.classList.remove("acc-anim");
            }
            if (done) done();
            return;
          }
          var dur = Math.min(350, Math.max(270, Math.abs(to - from) * 0.34));
          /* 中途反向时旧动画已把 overflow 改成 hidden：恢复值沿用
             第一段动画开始前存的那份，不把 hidden 永久留下来 */
          var prevOverflow = el._accPrevOverflow != null ?
            el._accPrevOverflow : el.style.overflow;
          var prevMinH = el._accPrevMinH != null ?
            el._accPrevMinH : el.style.minHeight;
          el._accPrevOverflow = prevOverflow;
          el._accPrevMinH = prevMinH;
          el.style.overflow = "hidden";
          el.style.minHeight = "0px"; /* flex 子项默认不肯缩到内容以下 */
          el.classList.add("acc-anim");
          accCount++;
          document.documentElement.classList.add("acc-animating");
          var opening = to > from;
          /* 答案块的 margin-top 一起滑到 0，免得播完 display:none 再 snap 一截 */
          var mt = 0;
          if (el.classList && (el.classList.contains("a") ||
              el.classList.contains("sheet-ex-a") ||
              el.classList.contains("qpop-low-panel"))) {
            mt = parseFloat(window.getComputedStyle(el).marginTop) || 0;
          }
          var mtFrom = opening ? 0 : mt, mtTo = opening ? mt : 0;
          /* 滚动锚定：展开区顶边已在视口（或弹层可视区）上方时，
             高度变化多少就补偿多少滚动，下方正在读的内容纹丝不动。
             进度取动画的缓动进度推算高度，全程不读布局。 */
          var sheet = el.closest ? el.closest(".part-sheet") : null;
          var anchorTop = el.getBoundingClientRect().top;
          var viewTop = sheet ? sheet.getBoundingClientRect().top : 0;
          var compensate = anchorTop < viewTop - 4;
          var lastH = from + mtFrom;
          var anim = el.animate([
            { height: from + "px", marginTop: mtFrom + "px" },
            { height: to + "px", marginTop: mtTo + "px" }
          ], { duration: dur, easing: GLIDE });
          el._v100anim = anim;
          if (compensate && window.requestAnimationFrame) {
            (function tick() {
              if (el._v100anim !== anim) return;
              var prog = null;
              if (anim.effect && anim.effect.getComputedTiming) {
                prog = anim.effect.getComputedTiming().progress;
              }
              if (prog == null) {
                prog = Math.min(1, (anim.currentTime || 0) / dur);
              }
              var h = from + (to - from) * prog +
                mtFrom + (mtTo - mtFrom) * prog;
              var d = h - lastH;
              lastH = h;
              if (Math.abs(d) > 0.1) {
                if (sheet) sheet.scrollTop += d;
                else window.scrollBy({ top: d, behavior: "instant" });
              }
              if (prog < 1) window.requestAnimationFrame(tick);
            })();
          }
          var settled = false;
          function settle(callDone) {
            if (settled) return;
            settled = true;
            /* 只有当前动画收尾才恢复样式/摘 containment：被反向
               取消的旧动画 oncancel 是异步的，不能摘新动画的类 */
            if (el._v100anim === anim) {
              el._v100anim = null;
              el.style.overflow = prevOverflow;
              el.style.minHeight = prevMinH;
              el._accPrevOverflow = null;
              el._accPrevMinH = null;
              el.classList.remove("acc-anim");
            }
            accCount--;
            if (accCount <= 0) {
              accCount = 0;
              document.documentElement.classList.remove("acc-animating");
            }
            if (callDone && done) done();
          }
          anim.onfinish = function () { settle(true); };
          anim.oncancel = function () { settle(false); };
        }

        /* 弹层内展开前钉顶边（与原 pinSheet 同逻辑）：只向下长高占满下方，
           概念/题目不被重新居中顶上去；收起不缩回，关掉重开才恢复居中 */
        function pinSheetLocal(sheet) {
          if (!sheet) return;
          if (window.__sheetExpandDown && window.__sheetExpandDown(sheet)) return;
          if (sheet.classList.contains("sheet-pinned")) return;
          var r = sheet.getBoundingClientRect();
          sheet.style.top = r.top + "px";
          sheet.style.height = r.height + "px";
          sheet.classList.add("sheet-pinned");
          void sheet.offsetHeight;
          sheet.style.height = "calc(100dvh - " + Math.round(r.top) +
            "px - max(12px, var(--bottom-padding, 0px)))";
        }
        function revealInSheetLocal(sheet, el) {
          if (!sheet || !el) return;
          /* 等高度动画播完再量再滚：固定延时会在动画尾巴上叠一层
             smooth 滚动，两边抢主线程就是一顿一顿的来源之一 */
          var tries = 0;
          (function wait() {
            if (sheet.hidden || el.hidden) return;
            if (el._v100anim && tries++ < 40 &&
                window.requestAnimationFrame) {
              window.requestAnimationFrame(wait);
              return;
            }
            var sr = sheet.getBoundingClientRect();
            var er = el.getBoundingClientRect();
            var visible = sr.bottom - er.top;
            if (visible >= 150) return;
            sheet.scrollBy({ top: 230 - visible,
              behavior: reduced ? "auto" : "smooth" });
          })();
        }

        /* 答案展开/收起：高度滑行，内容不瞬间跳出来 */
        document.addEventListener("click", function (e) {
          if (!e.target.closest) return;
          var btn = e.target.closest(".ex button.reveal");
          if (!btn) return;
          var ex = btn.closest(".ex");
          var a = ex && ex.querySelector(".a");
          if (!ex || !a) return;
          e.preventDefault();
          e.stopPropagation();
          var open = btn.getAttribute("aria-expanded") === "true";
          if (!open) {
            pinSheetLocal(btn.closest(".part-sheet"));
            ex.classList.add("open");
            btn.textContent = "收起答案＋为什么 ▴";
            btn.setAttribute("aria-expanded", "true");
            animateHeight(a, 0, a.offsetHeight);
            revealInSheetLocal(btn.closest(".part-sheet"), a);
          } else {
            btn.textContent = "做完点开答案＋为什么 ▾";
            btn.setAttribute("aria-expanded", "false");
            animateHeight(a, a.offsetHeight, 0, function () {
              ex.classList.remove("open");
            });
          }
        }, true);

        /* 低优先级/答案面板：页面与弹层内统一滑行展开/收起 */
        document.addEventListener("click", function (e) {
          if (!e.target.closest) return;
          var lb = e.target.closest(".qpop-low-btn");
          if (lb) {
            var panel = document.getElementById(lb.dataset.qlow);
            if (!panel) return;
            e.preventDefault();
            e.stopPropagation();
            var open = lb.getAttribute("aria-expanded") !== "true";
            if (open) {
              pinSheetLocal(lb.closest(".part-sheet"));
              panel.hidden = false;
              lb.setAttribute("aria-expanded", "true");
              lb.textContent = lb.textContent.replace("▾", "▴");
              animateHeight(panel, 0, panel.offsetHeight);
              revealInSheetLocal(lb.closest(".part-sheet"), panel);
            } else {
              lb.setAttribute("aria-expanded", "false");
              lb.textContent = lb.textContent.replace("▴", "▾");
              animateHeight(panel, panel.offsetHeight, 0, function () {
                panel.hidden = true;
              });
            }
            return;
          }
          var rb = e.target.closest(".sheet-ex-reveal");
          if (rb) {
            var host = rb.closest(".sheet-ex");
            var ans = host && host.querySelector(".sheet-ex-a");
            if (!ans) return;
            e.preventDefault();
            e.stopPropagation();
            var show = rb.getAttribute("aria-expanded") !== "true";
            if (show) {
              pinSheetLocal(rb.closest(".part-sheet"));
              ans.hidden = false;
              rb.setAttribute("aria-expanded", "true");
              rb.textContent = "收起答案＋为什么 ▴";
              animateHeight(ans, 0, ans.offsetHeight);
              revealInSheetLocal(rb.closest(".part-sheet"), ans);
            } else {
              rb.setAttribute("aria-expanded", "false");
              rb.textContent = "做完点开答案＋为什么 ▾";
              animateHeight(ans, ans.offsetHeight, 0, function () {
                ans.hidden = true;
              });
            }
          }
        }, true);

        /* 所有折叠（深讲/变式/题库/说明）：高度滑行开合 */
        document.addEventListener("click", function (e) {
          if (!e.target.closest) return;
          var sum = e.target.closest("summary");
          if (!sum) return;
          var d = sum.parentElement;
          if (!d || d.tagName !== "DETAILS") return;
          e.preventDefault();
          e.stopPropagation();
          if (!d.open || d.dataset.v100closing) {
            var closedH = d.open ? d.offsetHeight : d.offsetHeight;
            delete d.dataset.v100closing;
            d.open = true;
            animateHeight(d, closedH, d.offsetHeight);
          } else {
            d.dataset.v100closing = "1";
            var fullH = d.offsetHeight;
            var cs = window.getComputedStyle(d);
            var closed = sum.offsetHeight +
              parseFloat(cs.paddingTop || 0) + parseFloat(cs.paddingBottom || 0);
            animateHeight(d, fullH, closed, function () { delete d.dataset.v100closing; d.open = false; });
          }
        }, true);

        /* 换页：新界面淡入上浮、轻微过冲落定 */
        if (!reduced && window.MutationObserver) {
          var wraps = document.querySelectorAll('[id$="Wrap"]');
          var seen = false;
          var mo = new MutationObserver(function (records) {
            records.forEach(function (r) {
              var el = r.target;
              if (el.hidden) return;
              if (!seen) { seen = true; return; }
              if (el.animate) el.animate([
                { opacity: 0, transform: "translateY(16px) scale(.996)" },
                { opacity: 1, transform: "translateY(-2px) scale(1.001)", offset: 0.62 },
                { opacity: 1, transform: "none" }
              ], { duration: 540, easing: SPRING });
            });
          });
          wraps.forEach(function (w) {
            mo.observe(w, { attributes: true, attributeFilter: ["hidden"] });
          });
          setTimeout(function () { seen = true; }, 400);
        }
      })();
;
/* v101：题目名词自动可点（走 QBank 名词索引，同一来源）+
         侧边小人物：滚到每节漫画气泡报 point，可隐藏，手机不挡内容。 */
      (function () {
        "use strict";
        var reduce = window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        /* ---------- 名词可点：只包题目里第一次出现的名词，每题最多 3 个 ---------- */
        function wrapNouns() {
          if (!window.QBank) return;
          var names = Object.keys(QBank.nouns())
            .filter(function (n) { return n.length >= 2; })
            .sort(function (a, b) { return b.length - a.length; });
          var skipSel = "button,a,summary,mark,code,pre,.badge,figure,svg,table,.reveal";
          QBank.all().forEach(function (rec) {
            var full = rec.qText() + rec.aText();
            var todo = names.filter(function (n) { return full.indexOf(n) >= 0; })
              .slice(0, 12);
            var wrapped = 0;
            [rec.qEl, rec.aEl].forEach(function (root) {
              todo.forEach(function (name) {
                if (wrapped >= 3) return;
                if (root.querySelector('mark[data-noun="' + name + '"]')) return;
                var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
                var node;
                while ((node = walker.nextNode())) {
                  var p = node.parentElement;
                  if (!p || p.closest(skipSel)) continue;
                  var idx = node.nodeValue.indexOf(name);
                  if (idx < 0) continue;
                  if (/^[A-Za-z0-9\/]+$/.test(name)) {
                    var before = node.nodeValue.charAt(idx - 1);
                    var after = node.nodeValue.charAt(idx + name.length);
                    if (/[A-Za-z0-9]/.test(before) || /[A-Za-z0-9]/.test(after)) continue;
                  }
                  var mark = document.createElement("mark");
                  mark.className = "kw noun-kw";
                  mark.setAttribute("data-noun", name);
                  mark.setAttribute("tabindex", "0");
                  mark.setAttribute("role", "button");
                  mark.setAttribute("aria-haspopup", "dialog");
                  mark.textContent = name;
                  var tail = node.splitText(idx);
                  tail.nodeValue = tail.nodeValue.slice(name.length);
                  node.parentNode.insertBefore(mark, tail);
                  wrapped++;
                  break;
                }
              });
            });
          });
        }
        try { wrapNouns(); } catch (e) { /* 包名词失败不影响做题 */ }

        /* ---------- 小人物：默认右上角，可拖动；滚到哪报哪的 point；
           气泡里的名词点线可点/可悬停，走 QBank 同一份名词索引 ---------- */
        var wrap = document.createElement("div");
        wrap.id = "mascotWrap";
        wrap.innerHTML =
          '<div id="mascotBubble" role="status"><span class="mb-k"></span>' +
          '<span class="mb-t"></span>' +
          '<button type="button" class="mb-more" hidden>显示全部 ▾</button></div>' +
          '<button id="mascotBtn" type="button" aria-label="学习小助手，短按触发彩蛋，长按0.5秒隐藏或恢复对话框，按住拖到顶部中间隐藏小助手">' +
          '<svg viewBox="0 0 64 64" aria-hidden="true"><g class="mascot-bob">' +
          '<path d="M14 20 L20 8 L27 17 Z" fill="#dbeafe"/>' +
          '<path d="M50 20 L44 8 L37 17 Z" fill="#dbeafe"/>' +
          '<circle cx="32" cy="34" r="23" fill="#ffffff" stroke="#e5e5ea" stroke-width="2"/>' +
          '<ellipse cx="20" cy="40" rx="4.5" ry="3" fill="#dbeafe"/>' +
          '<ellipse cx="44" cy="40" rx="4.5" ry="3" fill="#dbeafe"/>' +
          '<circle class="mascot-eye" cx="24" cy="32" r="3" fill="#1d1d1f"/>' +
          '<circle class="mascot-eye" cx="40" cy="32" r="3" fill="#1d1d1f"/>' +
          '<path d="M27 41 Q32 45 37 41" fill="none" stroke="#1d1d1f" stroke-width="2.4" stroke-linecap="round"/>' +
          '<g class="mascot-arm"><path d="M52 42 Q60 38 59 30" fill="none" stroke="#0071e3" stroke-width="4.5" stroke-linecap="round"/></g>' +
          '</g></svg></button>';
        var tab = document.createElement("button");
        tab.id = "mascotTab";
        tab.type = "button";
        tab.textContent = "小助手";
        tab.setAttribute("aria-label", "显示学习小助手");
        document.body.appendChild(wrap);
        document.body.appendChild(tab);
        var dropZone = document.createElement("div");
        dropZone.id = "mascotDropZone";
        dropZone.setAttribute("aria-hidden", "true");
        dropZone.textContent = "拖到此处隐藏";
        document.body.appendChild(dropZone);

        var mascotBtn = wrap.querySelector("#mascotBtn");
        var bubbleEl = wrap.querySelector("#mascotBubble");
        var bubbleK = wrap.querySelector(".mb-k");
        var bubbleT = wrap.querySelector(".mb-t");
        var bubbleMore = wrap.querySelector(".mb-more");
        var bubbleFull = "", bubbleKicker = "", bubbleExpanded = false;
        var hideTimer = 0, pointTimer = 0, userHidden = false, bubbleOn = false;
        var hoverShown = false, restoreTimer = 0;
        var bubbleMutedUntil = 0; /* 长按收起后静默, 免得一滚又弹回来 */
        var hovering = false, dragging = false, suppressClick = false;
        var currentAnchor = null, currentPoint = null;

        function sheetOpen() {
          var p = document.getElementById("partSheet");
          var q = document.getElementById("qSheet");
          var f = document.querySelector(".fig-light");
          return (p && !p.hidden) || (q && !q.hidden) || (f && !f.hidden);
        }
        function escHtml(t) {
          return String(t).replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
          });
        }
        /* 气泡名词：只认 QBank 索引里有的名词，长词优先、不重叠，最多 8 个 */
        var nounNames = null;
        function wrapBubbleNouns(text) {
          if (!window.QBank) return escHtml(text);
          if (!nounNames) {
            nounNames = Object.keys(QBank.nouns())
              .filter(function (n) { return n.length >= 2; })
              .sort(function (a, b) { return b.length - a.length; });
          }
          var out = "", i = 0, wrapped = 0;
          while (i < text.length) {
            var hit = null;
            if (wrapped < 8) {
              for (var j = 0; j < nounNames.length; j++) {
                var n = nounNames[j];
                if (text.substr(i, n.length) !== n) continue;
                if (/^[A-Za-z0-9\/]+$/.test(n)) {
                  var before = text.charAt(i - 1), after = text.charAt(i + n.length);
                  if (/[A-Za-z0-9]/.test(before) || /[A-Za-z0-9]/.test(after)) continue;
                }
                hit = n; break;
              }
            }
            if (hit) {
              out += '<mark class="kw noun-kw" data-noun="' + escHtml(hit) +
                '" tabindex="0" role="button" aria-haspopup="dialog">' +
                escHtml(hit) + "</mark>";
              i += hit.length; wrapped++;
            } else {
              out += escHtml(text.charAt(i)); i++;
            }
          }
          return out;
        }
        function armHide(ms) {
          clearTimeout(hideTimer);
          hideTimer = setTimeout(function () {
            /* 正看着气泡/拖着时不收；弹层开着时等关掉后再给几秒看 */
            if (sheetOpen()) { armHide(4000); return; }
            if (hovering || dragging) { armHide(1400); return; }
            hush();
          }, ms);
        }
        function renderBubble() {
          var PREVIEW = 76;
          var long = bubbleFull.length > PREVIEW;
          bubbleT.innerHTML = wrapBubbleNouns(
            long && !bubbleExpanded ?
              bubbleFull.slice(0, PREVIEW) + "…" : bubbleFull);
          bubbleMore.hidden = !long;
          bubbleMore.textContent = bubbleExpanded ? "收起 ▴" : "显示全部 ▾";
          bubbleMore.setAttribute("aria-expanded",
            bubbleExpanded ? "true" : "false");
          bubbleEl.classList.toggle("expanded", bubbleExpanded && long);
          updateBubbleSide(); /* 展开/收起后按可用宽度重新限宽 */
        }
        bubbleMore.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          bubbleExpanded = !bubbleExpanded;
          renderBubble();
          if (bubbleEl.animate && !reduce) {
            bubbleEl.animate([
              { transform: "scale(.965)" },
              { transform: "scale(1.012)", offset: 0.62 },
              { transform: "scale(1)" }
            ], { duration: 460, easing: "cubic-bezier(.3,1.45,.36,1)" });
          }
          armHide(bubbleExpanded ? 20000 : 8000);
        });
        function say(kicker, text, holdMs, fromHover) {
          if (userHidden || sheetOpen()) return false;
          if (Date.now() < bubbleMutedUntil) return false;
          hoverShown = !!fromHover;
          bubbleKicker = String(kicker || "");
          bubbleK.innerHTML = wrapBubbleNouns(kicker);
          bubbleFull = String(text || "");
          bubbleExpanded = false;
          renderBubble();
          wrap.classList.remove("show-bubble");
          void wrap.offsetWidth; /* 重播漫画气泡弹簧弹出 */
          wrap.classList.add("show-bubble");
          bubbleOn = true;
          if (!reduce) {
            wrap.classList.remove("wave");
            void wrap.offsetWidth;
            wrap.classList.add("wave");
          }
          armHide(holdMs || 8000);
          return true;
        }
        function hush() {
          hoverShown = false;
          bubbleExpanded = false;
          bubbleEl.classList.remove("expanded");
          wrap.classList.remove("show-bubble");
          bubbleOn = false;
          clearTimeout(hideTimer);
        }
        function cleanText(el) {
          if (!el) return "";
          var c = el.cloneNode(true);
          c.querySelectorAll(".badge,.fig-hint,button,svg").forEach(function (n) { n.remove(); });
          return c.textContent.replace(/\s+/g, " ").trim();
        }
        function clip(t, n) {
          t = String(t || "").replace(/\s+/g, " ").trim();
          return t.length > n ? t.slice(0, n) + "…" : t;
        }
        function secTitle(sec) {
          var h2 = sec && sec.querySelector("h2");
          var t = h2 ? h2.textContent.replace(/\s+/g, " ").trim()
            .replace(/^[①-⑩]\s*/, "") : "本节";
          return clip(t, 20);
        }
        function secPoint(sec) {
          var trunk = sec.querySelector(".teach-trunk"), point = "";
          if (trunk) {
            var c = trunk.cloneNode(true), sp = c.querySelector("span");
            if (sp) sp.remove();
            point = c.textContent.replace(/\s+/g, " ").trim();
          }
          if (!point) {
            var one = sec.querySelector(".oneline");
            if (one) point = one.textContent.replace(/\s+/g, " ").trim();
          }
          return { title: secTitle(sec),
            text: clip(point || "先看一句话，再做可能考题。", 460) };
        }
        function trapText(sec) {
          var row = sec && sec.querySelector(".exam-row.trap p");
          return cleanText(row);
        }
        /* 名词概念：走 QBank 同一份索引取定义/部件讲解，不另编 */
        function conceptForNoun(name) {
          if (!window.QBank) return "";
          var entry = QBank.noun(name);
          if (!entry) return "";
          if (entry.type === "part" && entry.part) {
            var trap = "";
            (entry.part.exam || []).forEach(function (row) {
              if (/易错/.test(row[0])) trap = row[1];
            });
            return (entry.part.text || "") +
              (trap ? " 易错点：" + trap : "");
          }
          if (entry.type === "term" && entry.el) {
            return cleanText(entry.el.querySelector("p"));
          }
          if (entry.type === "section" && entry.secId) {
            var secEl = document.getElementById(entry.secId);
            if (secEl) {
              return trapText(secEl) ||
                cleanText(secEl.querySelector(".oneline"));
            }
          }
          return "";
        }
        /* 滚到题目时气泡不复读题目：弹这道题牵涉概念的明晰讲法，
           再带本节易错点；找不到概念就只弹易错点/判据 */
        function exPoint(el, sec, st) {
          var qText = cleanText(el.querySelector(".q"));
          if (!nounNames && window.QBank) {
            nounNames = Object.keys(QBank.nouns())
              .filter(function (n) { return n.length >= 2; })
              .sort(function (a, b) { return b.length - a.length; });
          }
          var cands = (nounNames || []).filter(function (n) {
            return qText.indexOf(n) >= 0;
          }).sort(function (a, b) {
            return b.length - a.length ||
              qText.indexOf(a) - qText.indexOf(b);
          });
          var trap = trapText(sec);
          for (var i = 0; i < Math.min(cands.length, 6); i++) {
            var concept = conceptForNoun(cands[i]);
            if (concept && concept.length >= 14) {
              var text = concept;
              if (trap && text.indexOf("易错") < 0 &&
                  text.indexOf(trap.slice(0, 18)) < 0) {
                text += " 易错点：" + trap;
              }
              return { kicker: (text.indexOf("易错") >= 0 ?
                  "易错点 · " : "概念 · ") + st,
                text: clip(text, 460) };
            }
          }
          if (trap) {
            return { kicker: "易错点 · " + st, text: clip(trap, 460) };
          }
          var judge = sec && sec.querySelector(".judge li");
          if (judge) {
            return { kicker: "判据 · " + st,
              text: clip(cleanText(judge), 460) };
          }
          var sp2 = secPoint(sec);
          return { kicker: "概念 · " + st, text: sp2.text };
        }
        /* 每个位置的 point 都从它自己那块内容里取，不另编一套 */
        function pointFor(el) {
          var sec = el.closest("section.card");
          var st = secTitle(sec);
          if (el === sec) {
            var sp = secPoint(sec);
            return { kicker: sp.title + " · point", text: sp.text };
          }
          if (el.matches(".ex")) {
            return exPoint(el, sec, st);
          }
          if (el.matches("figure.fig")) {
            var cap = cleanText(el.querySelector("figcaption"))
              .replace(/^看图记：/, "");
            return { kicker: "看图记 · " + st, text: clip(cap, 460) };
          }
          if (el.matches(".term")) {
            var th = el.querySelector("h3");
            return { kicker: "名词 · " + clip(th ? th.textContent : "", 18),
              text: clip(cleanText(el.querySelector("p")), 460) };
          }
          if (el.matches(".exam-box")) {
            var row = el.querySelector(".exam-row.trap p") ||
              el.querySelector(".exam-row p");
            var k = row && row.parentElement.querySelector(".exam-k");
            return { kicker: "考试怎么考 · " + st,
              text: clip((k ? k.textContent.trim() + "：" : "") +
                cleanText(row), 460) };
          }
          if (el.matches(".teach")) {
            var trunk = el.querySelector(".teach-trunk");
            var tt = trunk ? cleanText(trunk).replace(/^最后背主干\s*/, "") : "";
            if (!tt) tt = cleanText(el.querySelector(".teach-h"));
            return { kicker: "主干 · " + st, text: clip(tt, 460) };
          }
          if (el.matches(".must")) {
            return { kicker: "要背 · " + st, text: clip(cleanText(el), 460) };
          }
          if (el.matches(".mnemonic")) {
            return { kicker: "口诀 · " + st,
              text: clip(cleanText(el).replace(/^口诀：/, ""), 460) };
          }
          if (el.matches(".mem")) {
            return { kicker: "要背 · " + st, text: clip(cleanText(el), 460) };
          }
          if (el.matches(".intro-plain")) {
            return { kicker: "先说人话 · " + st,
              text: clip(cleanText(el).replace(/^先说人话\s*/, ""), 460) };
          }
          if (el.matches("details")) {
            var sum = el.querySelector("summary");
            var body = el.querySelector("p,li,.deep-a");
            return { kicker: "细看 · " + st,
              text: clip((sum ? sum.textContent.trim() : "") +
                (body ? "：" + cleanText(body) : "（点开看）"), 460) };
          }
          if (el.matches("h3")) {
            var sib = el.nextElementSibling, txt = "", hops = 0;
            while (sib && hops < 3 && !txt) {
              if (sib.matches("p,.must,.mnemonic,.intro-plain,li,ul,ol")) {
                txt = cleanText(sib);
              }
              sib = sib.nextElementSibling; hops++;
            }
            return { kicker: st,
              text: clip(el.textContent.trim() + (txt ? "：" + txt : ""), 460) };
          }
          return { kicker: st + " · point", text: clip(cleanText(el), 460) };
        }
        function sayCurrent(fromHover) {
          if (userHidden) return;
          if (sheetOpen()) {
            /* 弹层开着时先记下恢复请求，关掉后自动把对话框带回来，
               不再出现点了没反应、对话框再也不回来的情况 */
            clearTimeout(restoreTimer);
            restoreTimer = setTimeout(function () {
              restoreTimer = 0; sayCurrent(fromHover);
            }, 700);
            return;
          }
          if (currentPoint) {
            say(currentPoint.kicker, currentPoint.text, 9000, fromHover);
          } else {
            say("小助手",
              "滚到哪我报哪的易错点和概念，点显示全部看全；短按我随机彩蛋（会丢纸飞机），长按0.5秒收起对话框，收起后点我或再长按就恢复；按住拖到顶部中间隐藏我，点顶部「小助手」再显示。",
              9000, fromHover);
          }
        }
        /* 短按：对话框不在就先把对话框叫回来（顺带彩蛋），
           对话框在时短按才是纯彩蛋；收起状态点一下恢复 */
        function tapMascot() {
          if (Date.now() < bubbleMutedUntil) {
            bubbleMutedUntil = 0; sayCurrent();
          } else if (!bubbleOn) {
            sayCurrent();
            if (window.__mascotEgg) window.__mascotEgg();
          } else if (window.__mascotEgg) window.__mascotEgg();
        }
        /* 电脑悬停小助手：只显示对话框，不触发彩蛋；移开只收
           悬停打开的这一份，滚动报的 point 不受影响 */
        document.addEventListener("mascot-hover-show", function () {
          if (userHidden || bubbleOn ||
              Date.now() < bubbleMutedUntil) return;
          sayCurrent(true);
        });
        document.addEventListener("mascot-hover-hide", function () {
          if (hoverShown && !bubbleExpanded && !dragging) hush();
        });
        mascotBtn.addEventListener("click", function (e) {
          if (suppressClick) return; /* 拖完/长按/短按已处理的那一下不重复 */
          if (e.detail === 0 && e.isTrusted) tapMascot();
        });
        mascotBtn.addEventListener("contextmenu", function (e) {
          e.preventDefault(); /* 长按不弹系统菜单 */
        });
        /* 隐藏小助手：拖到顶部中间松手；恢复入口也在顶部中间 */
        function hideMascot() {
          userHidden = true;
          clearTimeout(restoreTimer); restoreTimer = 0;
          hush();
          dropZone.classList.remove("show", "hot");
          dropZone.textContent = "拖到此处隐藏";
          wrap.style.display = "none";
          tab.style.display = "block";
        }
        function inDropZone(left, top) {
          var w = wrap.offsetWidth || 48, h = wrap.offsetHeight || 48;
          var cx = left + w / 2, cy = top + h / 2;
          return cy < 96 &&
            Math.abs(cx - window.innerWidth / 2) < 110;
        }
        tab.addEventListener("click", function () {
          userHidden = false;
          bubbleMutedUntil = 0;
          tab.style.display = "none";
          wrap.style.display = "";
          updateBubbleSide();
          sayCurrent();
        });
        /* 鼠标停在气泡上读/点名词时不收气泡，也不换 point。
           只认真鼠标/笔：手机点按后浏览器补发的 mouse 事件会让
           hovering 永远卡住，气泡不收、point 也不再更新 */
        wrap.addEventListener("pointerenter", function (e) {
          if (e.pointerType === "touch") return;
          hovering = true;
          clearTimeout(hideTimer);
        });
        wrap.addEventListener("pointerleave", function (e) {
          if (e.pointerType === "touch") return;
          hovering = false;
          if (bubbleOn) armHide(bubbleExpanded ? 10000 : 3600);
          schedulePoint();
        });

        /* ---------- 拖动：按住移动，松手停在哪算哪（只记本页内） ---------- */
        function clampPos(left, top) {
          var w = wrap.offsetWidth || 48, h = wrap.offsetHeight || 48;
          return {
            left: Math.max(4, Math.min(left, window.innerWidth - w - 4)),
            top: Math.max(4, Math.min(top, window.innerHeight - h - 12))
          };
        }
        function setPos(left, top) {
          var p = clampPos(left, top);
          wrap.style.left = p.left + "px";
          wrap.style.top = p.top + "px";
          wrap.style.right = "auto";
          wrap.style.bottom = "auto";
          updateBubbleSide();
        }
        function updateBubbleSide() {
          var r = wrap.getBoundingClientRect();
          /* 气泡在小助手一侧 8px 外展开：两侧可用宽度都要算，
             拖到屏幕中间时按更宽的一侧开并限宽，不冲出屏幕 */
          var availLeft = r.left - 16;
          var availRight = window.innerWidth - r.right - 16;
          var flip = availLeft < 240 && availRight > availLeft;
          wrap.classList.toggle("bubble-flip-x", flip);
          wrap.classList.toggle("bubble-top",
            r.top < window.innerHeight * 0.45);
          var avail = flip ? availRight : availLeft;
          var cap = bubbleExpanded ? 348 : 300;
          bubbleEl.style.maxWidth =
            Math.max(140, Math.min(cap, avail)) + "px";
        }
        var drag0 = null;
        /* 长按切换对话框：收起立刻收（小药丸给反馈，不再先弹一句
           「已收起」占着对话框 1.8 秒）；恢复立刻报当前 point */
        function toggleBubble() {
          wrap.classList.add("press-long");
          if (Date.now() < bubbleMutedUntil) {
            bubbleMutedUntil = 0; /* 已收起: 再长按恢复对话框 */
            sayCurrent();
            document.dispatchEvent(new CustomEvent("mascot-longpress",
              { detail: { hidden: false } }));
          } else {
            clearTimeout(restoreTimer); restoreTimer = 0;
            bubbleMutedUntil = Infinity; /* 不自动弹回, 等点我/再长按 */
            hush();
            document.dispatchEvent(new CustomEvent("mascot-longpress",
              { detail: { hidden: true } }));
          }
          if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) {} }
        }
        mascotBtn.addEventListener("pointerdown", function (e) {
          if (e.button !== undefined && e.button > 0) return;
          if (drag0 || e.isPrimary === false) return; /* 第二根手指不抢 */
          var r = wrap.getBoundingClientRect();
          drag0 = { x: e.clientX, y: e.clientY, left: r.left, top: r.top,
            id: e.pointerId, moved: false, t0: performance.now(),
            longFired: false, longTimer: 0, raf: 0, px: 0, py: 0,
            prev: { muted: bubbleMutedUntil, on: bubbleOn,
              kicker: bubbleKicker, full: bubbleFull,
              expanded: bubbleExpanded } };
          try { mascotBtn.setPointerCapture(e.pointerId); } catch (err) {}
          wrap.classList.add("pressing");
          var d0 = drag0;
          d0.longTimer = setTimeout(function () {
            if (drag0 !== d0 || d0.moved) return;
            d0.longFired = true; /* 长按0.5秒: 切换对话框显隐 */
            toggleBubble();
          }, 500);
        });
        mascotBtn.addEventListener("pointermove", function (e) {
          if (!drag0 || e.pointerId !== drag0.id) return;
          var dx = e.clientX - drag0.x, dy = e.clientY - drag0.y;
          if (!drag0.moved && Math.hypot(dx, dy) < 9) return; /* 按住的自然抖动不算拖动，长按不被误取消；阈值小起拖不跳 */
          if (!drag0.moved) { /* 开始拖动: 取消长按/短按 */
            clearTimeout(drag0.longTimer);
            wrap.classList.remove("pressing", "press-long");
            if (drag0.longFired) {
              /* 按住想拖、停顿够了0.5秒先触发了长按：真正拖起来
                 就把对话框状态退回按住之前，拖动不顺带开关对话框 */
              var pv = drag0.prev;
              bubbleMutedUntil = pv.muted;
              if (pv.on && pv.full) {
                say(pv.kicker, pv.full, 8000);
                bubbleExpanded = pv.expanded;
                renderBubble();
                armHide(pv.expanded ? 20000 : 8000);
              } else hush();
              document.dispatchEvent(new CustomEvent("mascot-longpress",
                { detail: { hidden: pv.muted > Date.now(),
                  silent: true } }));
            }
          }
          drag0.moved = true;
          dragging = true;
          wrap.classList.add("dragging");
          dropZone.classList.add("show"); /* 滑动时顶部中间才出现隐藏区 */
          /* 一帧只落一次位置: 高刷屏/触控事件再密也不连环重排 */
          drag0.px = drag0.left + dx; drag0.py = drag0.top + dy;
          var cp = clampPos(drag0.px, drag0.py);
          var hot = inDropZone(cp.left, cp.top);
          dropZone.classList.toggle("hot", hot);
          dropZone.textContent = hot ? "松手隐藏" : "拖到此处隐藏";
          if (!drag0.raf) {
            var d0 = drag0;
            d0.raf = window.requestAnimationFrame(function () {
              d0.raf = 0;
              if (drag0 === d0 && d0.moved) setPos(d0.px, d0.py);
            });
          }
        });
        function endDrag(e) {
          if (!drag0 || e.pointerId !== drag0.id) return;
          var wasDrag = drag0.moved, longFired = drag0.longFired;
          var dt = performance.now() - drag0.t0;
          clearTimeout(drag0.longTimer);
          if (drag0.raf) cancelAnimationFrame(drag0.raf);
          var dropHide = false;
          if (wasDrag) {
            var cp2 = clampPos(drag0.px, drag0.py);
            dropHide = e.type === "pointerup" &&
              inDropZone(cp2.left, cp2.top);
            /* 拖进顶部中间松手隐藏，位置退回拖动前，恢复时回原处 */
            if (dropHide) setPos(drag0.left, drag0.top);
            else setPos(drag0.px, drag0.py); /* 落到最后一帧位置 */
          }
          drag0 = null;
          dragging = false;
          wrap.classList.remove("dragging", "pressing", "press-long");
          dropZone.classList.remove("show", "hot");
          dropZone.textContent = "拖到此处隐藏";
          if (wasDrag) {
            suppressClick = true;
            setTimeout(function () { suppressClick = false; }, 400);
            if (dropHide) hideMascot();
            else {
              updateBubbleSide();
              if (bubbleOn) armHide(6000);
            }
          } else if (e.type === "pointerup") {
            suppressClick = true;
            setTimeout(function () { suppressClick = false; }, 400);
            if (!longFired && dt < 500) tapMascot();
            else if (!longFired) toggleBubble();
            /* 主线程卡顿让长按定时器迟到、松手时还没触发：
               按住已够0.5秒就按长按算，不做死按 */
          }
        }
        mascotBtn.addEventListener("pointerup", endDrag);
        mascotBtn.addEventListener("pointercancel", endDrag);
        mascotBtn.addEventListener("click", function (e) {
          if (!suppressClick || e.detail === 0) return; /* 键盘回车不误吞 */
          suppressClick = false;
          e.preventDefault();
          e.stopPropagation();
        }, true);
        mascotBtn.addEventListener("keydown", function (e) {
          var step = 18, r = wrap.getBoundingClientRect(), used = true;
          if (e.key === "Delete" || e.key === "Backspace") hideMascot();
          else if (e.key === "ArrowLeft") setPos(r.left - step, r.top);
          else if (e.key === "ArrowRight") setPos(r.left + step, r.top);
          else if (e.key === "ArrowUp") setPos(r.left, r.top - step);
          else if (e.key === "ArrowDown") setPos(r.left, r.top + step);
          else used = false;
          if (used) e.preventDefault();
        });
        window.addEventListener("resize", function () {
          if (wrap.style.left) {
            var r = wrap.getBoundingClientRect();
            setPos(r.left, r.top);
          } else {
            updateBubbleSide();
          }
        });
        updateBubbleSide();

        /* ---------- 逐位置 point：节内每个块进阅读带就换对应 point ---------- */
        var anchorSel = "section.card[id], section.card h3, " +
          "section.card .teach, section.card .exam-box, " +
          "section.card .must, section.card .mnemonic, " +
          "section.card .term, section.card figure.fig, " +
          "section.card .ex, section.card details, " +
          "section.card .mem, section.card .intro-plain";
        var inBand = new Set();
        function depthOf(el) {
          var d = 0, n = el;
          while (n && n !== document.body) { d++; n = n.parentElement; }
          return d;
        }
        function pickAnchor() {
          var line = window.innerHeight * 0.37, best = null, bestScore = null;
          inBand.forEach(function (el) {
            if (!el.isConnected || el.closest("[hidden]")) return;
            var r = el.getBoundingClientRect();
            if (r.height === 0 || r.bottom < 0 ||
                r.top > window.innerHeight) return;
            var contains = r.top <= line && r.bottom >= line;
            var dist = contains ? 0 :
              Math.min(Math.abs(r.top - line), Math.abs(r.bottom - line));
            /* 阅读线上的优先；同在带里取更具体（更深、更小）的块 */
            var score = [contains ? 0 : 1, dist, -depthOf(el), r.height];
            if (!bestScore) { best = el; bestScore = score; return; }
            for (var i = 0; i < score.length; i++) {
              if (score[i] < bestScore[i]) { best = el; bestScore = score; break; }
              if (score[i] > bestScore[i]) break;
            }
          });
          return best;
        }
        function schedulePoint() {
          clearTimeout(pointTimer);
          pointTimer = setTimeout(function () {
            if (userHidden) return;
            if (hovering || dragging || sheetOpen() ||
                (bubbleOn && bubbleExpanded)) {
              schedulePointRetry(); /* 展开看全时不被新 point 顶掉 */
              return;
            }
            var el = pickAnchor();
            if (!el) return;
            if (el === currentAnchor) {
              if (bubbleOn) armHide(8000);
              return;
            }
            currentAnchor = el;
            currentPoint = pointFor(el);
            say(currentPoint.kicker, currentPoint.text, 8000);
          }, 300);
        }
        function schedulePointRetry() {
          clearTimeout(pointTimer);
          pointTimer = setTimeout(schedulePoint, 1000);
        }
        if ("IntersectionObserver" in window) {
          var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
              if (en.isIntersecting) inBand.add(en.target);
              else {
                inBand.delete(en.target);
                /* 当前块离开阅读带就忘掉它：滚回来时重新报，
                   不再因为「还是同一块」对话框永远不回来 */
                if (en.target === currentAnchor) currentAnchor = null;
              }
            });
            schedulePoint();
          }, { rootMargin: "-30% 0px -56% 0px", threshold: 0 });
          document.querySelectorAll(anchorSel).forEach(function (el) {
            if (el.closest("#partSheet,#qSheet,#mascotWrap")) return;
            io.observe(el);
          });
        }
      })();
;
/* v102 悬停预览（只认真鼠标/笔，手机保持点击）：
         名词 / 展开类按钮停留约 600ms 自动打开（图片不悬停放大，点开才放大），
         移开触发处和展开面约半秒自动关闭；点开的算钉住、不自动关。
         导航、做题选项、工具步进、发送/结束这类不自动触发，免误触。 */
      (function () {
        "use strict";
        if (!window.matchMedia ||
            !window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
          return;
        }
        var DWELL = 600;
        var pending = null;          /* {el,type,timer} */
        var sessions = [];           /* 悬停打开的预览，可嵌套 */
        var closing = [];            /* 自动收起动画中：鼠标回来可救回 */
        var suppressed = [];         /* 点过/关过后，离开前不再悬停重开 */
        var synthetic = false;
        var lastX = -9999, lastY = -9999, lastMoveAt = 0;
        var armOnMove = null;        /* 布局滑动到静止鼠标下时，等真移动 */
        var lastHoverClose = null;   /* 刚自动关闭的位置，防连环误触 */
        var scrollEndTimer = 0;

        function synthClick(el) {
          if (!el) return;
          synthetic = true;
          try { el.click(); } finally { synthetic = false; }
        }
        function inRect(x, y, r, pad) {
          return r && x >= r.left - pad && x <= r.right + pad &&
            y >= r.top - pad && y <= r.bottom + pad;
        }
        function rectOf(el) {
          return el && el.getBoundingClientRect ?
            el.getBoundingClientRect() : null;
        }
        function triggerFrom(node) {
          if (!node || !node.closest) return null;
          var el;
          if (node.closest("#mascotBtn")) {
            return { el: node.closest("#mascotBtn"), type: "mascot" };
          }
          /* 图片不搞停留放大（容易误触）：点图才放大；
             按钮/名词/小助手保留悬停 */
          if (node.closest(".fig-zoom")) return null;
          el = node.closest(".sheet-ex-reveal");
          if (el) return { el: el, type: "sheetEx" };
          el = node.closest(".qpop-low-btn");
          if (el) return { el: el, type: "low" };
          el = node.closest(".qpop-btn");
          if (el) return { el: el, type: "qpop" };
          el = node.closest(".ex button.reveal");
          if (el) return { el: el, type: "reveal" };
          el = node.closest("summary");
          if (el && el.parentElement &&
              el.parentElement.tagName === "DETAILS") {
            return { el: el, type: "summary" };
          }
          /* 名词/概念：与点击同一套排除规则（弹层内名词不重复弹） */
          if (node.closest("#partSheet,#qSheet,button,a,summary," +
              "input,textarea,select,.beat-ctrl")) return null;
          el = node.closest(".svg-node");
          if (el) return { el: el, type: "concept" };
          el = node.closest(".scene-st");
          if (el) return { el: el, type: "concept" };
          var term = node.closest(".term");
          if (term) {
            /* 名词卡只认标题停留，正文上休息不弹 */
            return node.closest("h3") ?
              { el: term, type: "concept" } : null;
          }
          el = node.closest("mark.kw");
          if (el) return { el: el, type: "concept" };
          return null;
        }
        function isOpen(t) {
          var el = t.el;
          switch (t.type) {
            case "reveal": {
              var ex = el.closest(".ex");
              return !!(ex && ex.classList.contains("open"));
            }
            case "sheetEx":
            case "low":
              return el.getAttribute("aria-expanded") === "true";
            case "summary": {
              var d = el.parentElement;
              return !!(d && d.open && !d.dataset.v100closing);
            }
            case "fig": {
              var light = document.querySelector(".fig-light");
              return !!(light && !light.hidden);
            }
            case "concept": {
              var sheet = document.getElementById("partSheet");
              return !!(sheet && !sheet.hidden);
            }
            case "qpop": {
              var q = document.getElementById("qSheet");
              return !!(q && !q.hidden);
            }
            case "mascot": {
              var w = document.getElementById("mascotWrap");
              return !!(w && w.classList.contains("show-bubble"));
            }
          }
          return false;
        }
        function surfaceFor(t) {
          var el = t.el;
          switch (t.type) {
            case "reveal":
              /* 整道题都算停留区：回头看题干不关答案 */
              return el.closest(".ex");
            case "sheetEx":
              return el.closest(".sheet-ex");
            case "low":
              return document.getElementById(el.dataset.qlow);
            case "summary":
              return el.parentElement;
            case "fig":
              return document.querySelector(".fig-light-card");
            case "concept":
              return document.getElementById("partSheet");
            case "qpop":
              return document.getElementById("qSheet");
            case "mascot":
              return document.getElementById("mascotBubble");
          }
          return null;
        }
        function leaveDelay(type) {
          /* v103：宽限加长——鼠标只是路过/挪开一下不再立刻收起跳界面，
             回到展开区内计时自动取消；真离开了才滑行收起 */
          return (type === "concept" || type === "qpop" ||
            type === "fig") ? 950 : 1150;
        }
        function isClosing(t) {
          var el = t.el;
          if (t.type === "reveal") {
            var ex = el.closest(".ex");
            return !!(ex && ex.classList.contains("open") &&
              el.getAttribute("aria-expanded") !== "true");
          }
          if (t.type === "sheetEx") {
            var host = el.closest(".sheet-ex");
            var ans = host && host.querySelector(".sheet-ex-a");
            return !!(ans && !ans.hidden &&
              el.getAttribute("aria-expanded") !== "true");
          }
          if (t.type === "low") {
            var panel = document.getElementById(el.dataset.qlow);
            return !!(panel && !panel.hidden &&
              el.getAttribute("aria-expanded") !== "true");
          }
          if (t.type === "summary") {
            var d = el.parentElement;
            return !!(d && d.open && d.dataset.v100closing);
          }
          return false;
        }
        /* 自动收起滑行中鼠标又回来：原地反向滑开，不等它关完再重开闪一下 */
        function rescueClosing() {
          var now = Date.now();
          for (var i = closing.length - 1; i >= 0; i--) {
            var c = closing[i];
            if (now - c.at > 1000 || !isClosing(c)) {
              closing.splice(i, 1);
              continue;
            }
            if (inRect(lastX, lastY, rectOf(c.el), 12) ||
                inRect(lastX, lastY, rectOf(c.surface), 16)) {
              closing.splice(i, 1);
              var si = suppressed.indexOf(c.el);
              if (si >= 0) suppressed.splice(si, 1);
              synthClick(c.el);
              if (isOpen(c) && !sessionFor(c.el)) {
                sessions.push({ el: c.el, type: c.type,
                  surface: surfaceFor(c), closeTimer: 0 });
              }
            }
          }
        }
        function sessionFor(el) {
          for (var i = 0; i < sessions.length; i++) {
            if (sessions[i].el === el) return sessions[i];
          }
          return null;
        }
        function dropSession(sess) {
          clearTimeout(sess.closeTimer);
          var i = sessions.indexOf(sess);
          if (i >= 0) sessions.splice(i, 1);
        }
        function suppress(el) {
          if (suppressed.indexOf(el) < 0) suppressed.push(el);
        }
        function closeSession(sess) {
          dropSession(sess);
          lastHoverClose = { at: Date.now(), x: lastX, y: lastY };
          if (!isOpen(sess)) return;
          switch (sess.type) {
            case "fig":
              synthClick(document.querySelector(".fig-light-close"));
              break;
            case "concept":
              synthClick(document.getElementById("partSheetClose"));
              break;
            case "qpop":
              synthClick(document.getElementById("qSheetClose"));
              break;
            case "mascot":
              document.dispatchEvent(new CustomEvent("mascot-hover-hide"));
              break;
            default:
              closing.push({ el: sess.el, type: sess.type,
                surface: sess.surface, at: Date.now() });
              synthClick(sess.el);
          }
          suppress(sess.el);
        }
        function pointerInSession(sess, idx) {
          if (inRect(lastX, lastY, rectOf(sess.el), 12)) return true;
          if (inRect(lastX, lastY, rectOf(sess.surface), 16)) return true;
          /* 后打开的嵌套预览里停着，外层不关 */
          for (var i = idx + 1; i < sessions.length; i++) {
            if (pointerInSession(sessions[i], i)) return true;
          }
          return false;
        }
        function checkSessions() {
          sessions.slice().forEach(function (sess) {
            var idx = sessions.indexOf(sess);
            if (idx < 0) return;
            if (!isOpen(sess)) { dropSession(sess); return; }
            if (pointerInSession(sess, idx)) {
              clearTimeout(sess.closeTimer);
              sess.closeTimer = 0;
            } else if (!sess.closeTimer) {
              sess.closeTimer = setTimeout(function () {
                closeSession(sess);
              }, leaveDelay(sess.type));
            }
          });
        }
        function armPendingTimer() {
          if (!pending) return;
          clearTimeout(pending.timer);
          pending.timer = setTimeout(function () {
            var cur = pending;
            pending = null;
            if (!cur) return;
            cur.el.classList.remove("hover-dwell");
            if (suppressed.indexOf(cur.el) >= 0 || isOpen(cur)) return;
            if (!inRect(lastX, lastY, rectOf(cur.el), 8)) return;
            /* 小助手悬停只亮对话框：合成 click 会被当键盘短按放彩蛋 */
            if (cur.type === "mascot") {
              document.dispatchEvent(
                new CustomEvent("mascot-hover-show"));
            } else synthClick(cur.el);
            if (!isOpen(cur)) return;
            sessions.push({ el: cur.el, type: cur.type,
              surface: surfaceFor(cur), closeTimer: 0 });
            checkSessions();
          }, DWELL);
        }
        function cancelPending() {
          if (!pending) return;
          clearTimeout(pending.timer);
          pending.el.classList.remove("hover-dwell");
          pending = null;
        }
        function startPending(t) {
          if (pending && pending.el === t.el) return;
          cancelPending();
          if (sessionFor(t.el) || suppressed.indexOf(t.el) >= 0) return;
          if (isOpen(t)) return;
          t.el.classList.add("hover-dwell");
          pending = { el: t.el, type: t.type, timer: 0 };
          armPendingTimer();
        }
        function isMouse(e) {
          return !e.pointerType || e.pointerType === "mouse" ||
            e.pointerType === "pen";
        }
        document.addEventListener("pointerover", function (e) {
          if (!isMouse(e)) return;
          var t = triggerFrom(e.target);
          if (!t) return;
          /* 刚自动关闭、布局把新触发处滑到静止鼠标下：等真移动，
             免得连环误开；正常滚动停稳后停留照常触发 */
          var fresh = Date.now() - lastMoveAt < 200 ||
            Math.hypot(e.clientX - lastX, e.clientY - lastY) > 3;
          lastX = e.clientX; lastY = e.clientY;
          if (!fresh && lastHoverClose &&
              Date.now() - lastHoverClose.at < 1000 &&
              Math.hypot(lastX - lastHoverClose.x,
                lastY - lastHoverClose.y) < 10) {
            armOnMove = t; return;
          }
          armOnMove = null;
          startPending(t);
        }, true);
        var moveRaf = 0, heavyX = -9999, heavyY = -9999;
        document.addEventListener("pointermove", function (e) {
          if (!isMouse(e)) return;
          lastX = e.clientX; lastY = e.clientY;
          lastMoveAt = Date.now();
          if (moveRaf) return; /* 一帧只量一次布局, 鼠标再快也不卡动画 */
          moveRaf = window.requestAnimationFrame(function () {
            moveRaf = 0;
            var moved = Math.hypot(lastX - heavyX, lastY - heavyY);
            heavyX = lastX; heavyY = lastY;
            for (var i = suppressed.length - 1; i >= 0; i--) {
              if (!inRect(lastX, lastY, rectOf(suppressed[i]), 4)) {
                suppressed.splice(i, 1);
              }
            }
            if (pending &&
                !inRect(lastX, lastY, rectOf(pending.el), 8)) {
              cancelPending();
            }
            if (armOnMove && moved > 5) {
              var under = document.elementFromPoint(lastX, lastY);
              var t = triggerFrom(under);
              armOnMove = null;
              if (t) startPending(t);
            }
            rescueClosing();
            checkSessions();
          });
        }, true);
        document.addEventListener("pointerdown", function (e) {
          if (!isMouse(e)) return;
          lastX = e.clientX; lastY = e.clientY;
          cancelPending();
          armOnMove = null;
          var t = triggerFrom(e.target);
          if (t) suppress(t.el);
        }, true);
        document.addEventListener("click", function (e) {
          if (synthetic) return;
          /* 手动关弹层/点背景：预览会话结束，离开前不重开 */
          var closer = e.target.closest && (e.target.closest(
            "#partSheetClose,#partSheetBackdrop," +
            "#qSheetClose,#qSheetBackdrop,.fig-light-close") ||
            (e.target.classList &&
             e.target.classList.contains("fig-light")));
          if (closer) {
            sessions.slice().forEach(function (sess) {
              if (sess.type === "concept" || sess.type === "qpop" ||
                  sess.type === "fig") {
                dropSession(sess);
                suppress(sess.el);
              }
            });
            return;
          }
          var t = triggerFrom(e.target);
          if (!t) return;
          var sess = sessionFor(t.el);
          if (!sess) return;
          /* 悬停预览上再点一下：弹层/图算钉住，开关类按原样切换关闭 */
          dropSession(sess);
          suppress(t.el);
        }, true);
        document.addEventListener("keydown", function (e) {
          if (e.key !== "Escape") return;
          sessions.slice().forEach(function (sess) {
            if (sess.type === "concept" || sess.type === "qpop" ||
                sess.type === "fig") {
              dropSession(sess);
              suppress(sess.el);
            }
          });
        }, true);
        var scrollRaf = 0;
        window.addEventListener("scroll", function () {
          if (!scrollRaf) {
            scrollRaf = window.requestAnimationFrame(function () {
              scrollRaf = 0;
              if (pending &&
                  !inRect(lastX, lastY, rectOf(pending.el), 8)) {
                cancelPending();
              } else if (pending) {
                armPendingTimer(); /* 还停在触发处：停稳后重新计停留 */
              }
              checkSessions();
            });
          }
          clearTimeout(scrollEndTimer);
          scrollEndTimer = setTimeout(function () {
            if (pending || lastX < 0) return;
            if (lastHoverClose &&
                Date.now() - lastHoverClose.at < 1000 &&
                Math.hypot(lastX - lastHoverClose.x,
                  lastY - lastHoverClose.y) < 10) return;
            var under = document.elementFromPoint(lastX, lastY);
            var t = triggerFrom(under);
            if (t) startPending(t);
          }, 380);
        }, { passive: true, capture: true });
        document.documentElement.addEventListener("pointerleave",
          function () {
          cancelPending();
          sessions.slice().forEach(function (sess) {
            if (!sess.closeTimer) {
              sess.closeTimer = setTimeout(function () {
                closeSession(sess);
              }, leaveDelay(sess.type));
            }
          });
          });
      })();
;
/* v104：小助手随机彩蛋（不要菜单、不要游戏）——
         短按随机来一个：小动作 / 丢纸飞机 / 烟花 / 泡泡 / 星星 / 打气话；
         不定时悄悄伸懒腰。长按收对话框在小助手本体脚本里。 */
      (function () {
        "use strict";
        var wrap = document.getElementById("mascotWrap");
        if (!wrap) return;
        var reduce = window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        var eggTip = document.createElement("div");
        eggTip.id = "mascotEggTip";
        eggTip.setAttribute("role", "status");
        wrap.appendChild(eggTip);
        document.addEventListener("mascot-longpress", function (e) {
          if (e.detail && e.detail.silent) {
            eggTip.classList.remove("show"); /* 拖动撤销长按，不再提示 */
          } else if (e.detail && e.detail.hidden) {
            showTip("对话框收起啦，点我或再长按恢复");
          } else {
            eggTip.classList.remove("show");
          }
        });

        /* ---------- 小助手动作 + 彩蛋星星 ---------- */
        var actTimer = 0;
        function glyphs(n) {
          if (reduce) return;
          var chars = ["✦", "♥", "✧", "★"];
          var colors = ["#0071e3", "#d9a441", "#e4573d", "#7a5fd0"];
          for (var i = 0; i < n; i++) {
            (function (i) {
              setTimeout(function () {
                var g = document.createElement("span");
                g.className = "egg-glyph";
                g.textContent = chars[Math.floor(Math.random() * chars.length)];
                g.style.color = colors[Math.floor(Math.random() * colors.length)];
                g.style.left = (6 + Math.random() * 62) + "%";
                g.style.top = (Math.random() * 30) + "%";
                g.style.fontSize = (12 + Math.random() * 9) + "px";
                wrap.appendChild(g);
                setTimeout(function () { g.remove(); }, 1600);
              }, i * 110);
            })(i);
          }
        }
        function mascotAct(name) {
          var cls = name === "wave" ? "wave" : "egg-" + name;
          wrap.classList.remove("wave", "egg-jump", "egg-spin",
            "egg-tilt", "egg-wink", "egg-stretch");
          void wrap.offsetWidth; /* 重播动画 */
          wrap.classList.add(cls);
          if (name === "wink") wrap.classList.add("egg-tilt");
          clearTimeout(actTimer);
          actTimer = setTimeout(function () {
            wrap.classList.remove("wave", "egg-jump", "egg-spin",
              "egg-tilt", "egg-wink", "egg-stretch");
          }, name === "stretch" ? 2000 : 1600);
        }
        var tipTimer = 0;
        function showTip(text) {
          /* 对话框正开着时不再叠小药丸，两层字会互相压住；
             长按收起的提示在对话框收掉后才发，不受影响 */
          if (wrap.classList.contains("show-bubble")) return;
          eggTip.textContent = text;
          eggTip.classList.add("show");
          clearTimeout(tipTimer);
          tipTimer = setTimeout(function () {
            eggTip.classList.remove("show");
          }, 3400);
        }
        var LUCKY = ["这一节拿下它", "先做可能考，稳住", "喝口水再继续",
          "你已经很棒了", "休息一下眼睛", "大题步骤写全就有分", "嘿嘿"];

        /* ---------- 丢纸飞机：从小助手手里飞出去，绕一圈飞回来 ---------- */
        var planesFlying = 0;
        function throwPaperPlane() {
          if (reduce || planesFlying >= 2 || !document.body.animate) {
            mascotAct("wave"); glyphs(5); return;
          }
          var r = wrap.getBoundingClientRect();
          var sx = r.left + r.width / 2, sy = r.top + r.height / 2;
          var vw = window.innerWidth, vh = window.innerHeight;
          var dir = sx < vw / 2 ? 1 : -1;
          var reach = Math.max(240, Math.min(vw * 0.62, 560));
          var farX = Math.max(48, Math.min(vw - 48, sx + dir * reach));
          var topY = Math.max(56, sy - vh * 0.34);
          /* 三次贝塞尔：冲出去 → 高处转弯 → 滑回小助手 */
          var P = [
            [sx, sy],
            [sx + dir * reach * 0.42, topY - 30],
            [farX, topY + vh * 0.16],
            [sx + dir * 14, sy - 6]
          ];
          function pos(t) {
            var u = 1 - t;
            return [
              u*u*u*P[0][0] + 3*u*u*t*P[1][0] + 3*u*t*t*P[2][0] + t*t*t*P[3][0],
              u*u*u*P[0][1] + 3*u*u*t*P[1][1] + 3*u*t*t*P[2][1] + t*t*t*P[3][1]
            ];
          }
          var el = document.createElement("div");
          el.className = "paper-plane";
          el.setAttribute("aria-hidden", "true");
          el.innerHTML =
            '<svg viewBox="0 0 48 48"><path d="M44 6 6 22l13 5 4 14 7-11 12 5z" ' +
            'fill="#ffffff" stroke="#c7d8ea" stroke-width="1.6" ' +
            'stroke-linejoin="round"/><path d="M44 6 19 27l4 14 3-10z" ' +
            'fill="#dbeafe"/><path d="M44 6 19 27l11 8z" fill="#eef4fc"/></svg>';
          document.body.appendChild(el);
          planesFlying++;
          mascotAct("wave");
          glyphs(3);
          var frames = [], N = 44, prev = pos(0);
          for (var i = 0; i <= N; i++) {
            var t = i / N, pt = pos(t), nx = pos(Math.min(1, t + 0.012));
            var ang = Math.atan2(nx[1] - pt[1], nx[0] - pt[0]) * 180 / Math.PI;
            var sc = 0.55 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.55;
            frames.push({
              transform: "translate(" + (pt[0] - 23) + "px," + (pt[1] - 23) +
                "px) rotate(" + (ang + 18) + "deg) scale(" + sc + ")",
              opacity: t < 0.06 ? t / 0.06 : (t > 0.93 ? (1 - t) / 0.07 : 1),
              offset: t
            });
            prev = pt;
          }
          var anim = el.animate(frames, {
            duration: 2700, easing: "cubic-bezier(.3,.65,.3,1)",
            fill: "forwards"
          });
          function land() {
            planesFlying--;
            el.remove();
            mascotAct("jump");
            glyphs(5);
          }
          if (anim && anim.finished && anim.finished.then) {
            anim.finished.then(land, land);
          } else {
            setTimeout(land, 2750);
          }
        }

        /* ---------- 全屏特效画布：烟花 / 泡泡，不挡点击 ---------- */
        var fx = null, fxCtx = null, sparks = [], bubbles = [], fxRaf = null;
        function ensureFx() {
          if (fx) return;
          fx = document.createElement("canvas");
          fx.className = "fx-canvas";
          fx.setAttribute("aria-hidden", "true");
          document.body.appendChild(fx);
          fxCtx = fx.getContext("2d");
          sizeFx();
          window.addEventListener("resize", sizeFx, { passive: true });
        }
        function sizeFx() {
          if (!fx) return;
          var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          fx.width = Math.round(window.innerWidth * dpr);
          fx.height = Math.round(window.innerHeight * dpr);
          fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        var FX_COLORS = ["#d9a441", "#f2c14e", "#e4573d", "#0071e3",
          "#5fd4de", "#7ee2a8", "#b9a7f5"];
        function burst(x, y, scale) {
          var n = Math.round((reduce ? 26 : (window.innerWidth < 640 ? 52 : 84)) * scale);
          var base = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
          for (var i = 0; i < n; i++) {
            var a = (Math.PI * 2 * i) / n + Math.random() * 0.14;
            var sp = (1.7 + Math.random() * 4.4) * scale *
              (0.55 + Math.random() * 0.7);
            sparks.push({ x: x, y: y, vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp - 0.7, life: 0,
              ttl: 52 + Math.random() * 52,
              r: 1.4 + Math.random() * 2,
              color: Math.random() < 0.62 ? base :
                FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
              trail: [] });
          }
          sparks.push({ x: x, y: y, vx: 0, vy: 0, life: 0, ttl: 13,
            r: 24 * scale, color: "#fff3d6", flash: true, trail: [] });
        }
        var fxLast = 0;
        function fxFrame(ts) {
          /* dt 归一: 60/120Hz 同速, 掉帧不跳步 */
          var dt = fxLast ? Math.min(2.5, (ts - fxLast) / 16.7) : 1;
          fxLast = ts;
          fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          sparks = sparks.filter(function (p) { return p.life < p.ttl; });
          bubbles = bubbles.filter(function (b) { return b.y > -50; });
          sparks.forEach(function (p) {
            p.life += dt;
            var k = 1 - p.life / p.ttl;
            if (p.flash) {
              fxCtx.globalAlpha = k * 0.7;
              fxCtx.fillStyle = p.color;
              fxCtx.beginPath();
              fxCtx.arc(p.x, p.y, p.r * (1.6 - k), 0, Math.PI * 2);
              fxCtx.fill();
              return;
            }
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 5) p.trail.shift();
            p.vx *= Math.pow(0.985, dt);
            p.vy = p.vy * Math.pow(0.99, dt) + 0.055 * dt;
            p.x += p.vx * dt; p.y += p.vy * dt;
            fxCtx.globalAlpha = Math.max(0, k) * 0.5;
            fxCtx.strokeStyle = p.color;
            fxCtx.lineWidth = p.r * 0.8;
            fxCtx.lineCap = "round";
            fxCtx.beginPath();
            p.trail.forEach(function (t, j) {
              if (j === 0) fxCtx.moveTo(t.x, t.y);
              else fxCtx.lineTo(t.x, t.y);
            });
            fxCtx.lineTo(p.x, p.y);
            fxCtx.stroke();
            fxCtx.globalAlpha = Math.max(0, k);
            fxCtx.fillStyle = p.color;
            fxCtx.beginPath();
            fxCtx.arc(p.x, p.y, p.r * (0.5 + k * 0.6), 0, Math.PI * 2);
            fxCtx.fill();
          });
          bubbles.forEach(function (b) {
            b.t += 0.016 * dt;
            b.y -= b.vy * dt;
            b.x += Math.sin(b.t * b.wob + b.ph) * 0.55 * dt;
            fxCtx.globalAlpha = 0.5;
            fxCtx.strokeStyle = "#7db8f0";
            fxCtx.lineWidth = 1.6;
            fxCtx.beginPath();
            fxCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            fxCtx.stroke();
            fxCtx.globalAlpha = 0.16;
            fxCtx.fillStyle = "#bcd9fb";
            fxCtx.fill();
            fxCtx.globalAlpha = 0.85;
            fxCtx.fillStyle = "#ffffff";
            fxCtx.beginPath();
            fxCtx.arc(b.x - b.r * 0.34, b.y - b.r * 0.36,
              Math.max(1.6, b.r * 0.2), 0, Math.PI * 2);
            fxCtx.fill();
          });
          fxCtx.globalAlpha = 1;
          if (sparks.length || bubbles.length) {
            fxRaf = window.requestAnimationFrame(fxFrame);
          } else {
            fxRaf = null; fxLast = 0;
            fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          }
        }
        function kickFx() {
          ensureFx();
          if (!fxRaf) { fxLast = 0; fxRaf = window.requestAnimationFrame(fxFrame); }
        }
        function launchFireworks() {
          kickFx();
          var r = wrap.getBoundingClientRect();
          burst(r.left + r.width / 2, Math.max(64, r.top), 1.05);
          mascotAct("jump");
          var shots = reduce ? 1 : 5;
          for (var i = 0; i < shots; i++) {
            (function (i) {
              setTimeout(function () {
                burst(window.innerWidth * (0.12 + Math.random() * 0.76),
                  64 + Math.random() * window.innerHeight * 0.4,
                  0.72 + Math.random() * 0.55);
                kickFx();
              }, 170 + i * 230 + Math.random() * 130);
            })(i);
          }
        }
        function launchBubbles() {
          kickFx();
          var n = reduce ? 10 : 28;
          for (var i = 0; i < n; i++) {
            bubbles.push({
              x: Math.random() * window.innerWidth,
              y: window.innerHeight + 24 + Math.random() * 190,
              r: 7 + Math.random() * 22,
              vy: 0.75 + Math.random() * 1.35,
              wob: 1.4 + Math.random() * 1.8,
              ph: Math.random() * 6.28, t: 0
            });
          }
          mascotAct("wave");
        }
        function launchStars() {
          kickFx();
          var r = wrap.getBoundingClientRect();
          burst(r.left + r.width / 2, Math.max(56, r.top - 10), 0.62);
          mascotAct("jump");
          glyphs(8);
        }

        /* ---------- 短按 = 随机彩蛋 ---------- */
        var lastEgg = "";
        window.__mascotEgg = function () {
          var bag = ["act", "act", "act", "plane", "plane",
            "fireworks", "bubbles", "stars", "lucky", "stretch"];
          var pick = bag[Math.floor(Math.random() * bag.length)];
          if (pick === lastEgg && pick !== "act") {
            pick = bag[Math.floor(Math.random() * bag.length)];
          }
          lastEgg = pick;
          if (pick === "plane") { throwPaperPlane(); return; }
          if (pick === "fireworks") { launchFireworks(); return; }
          if (pick === "bubbles") { launchBubbles(); return; }
          if (pick === "stars") { launchStars(); return; }
          if (pick === "stretch") {
            mascotAct("stretch"); glyphs(3);
            showTip("伸个懒腰，继续");
            return;
          }
          if (pick === "lucky") {
            mascotAct("wink"); glyphs(5);
            showTip(LUCKY[Math.floor(Math.random() * LUCKY.length)]);
            return;
          }
          var acts = ["jump", "spin", "wink", "wave", "tilt", "jump"];
          mascotAct(acts[Math.floor(Math.random() * acts.length)]);
          glyphs(5 + Math.floor(Math.random() * 3));
          if (Math.random() < 0.3) {
            showTip(LUCKY[Math.floor(Math.random() * LUCKY.length)]);
          }
        };

        /* ---------- 不定时小彩蛋：多半伸懒腰，不打扰学习 ---------- */
        function busyLearning() {
          if (document.hidden) return true;
          if (wrap.style.display === "none" ||
              wrap.classList.contains("dragging") ||
              wrap.classList.contains("pressing")) return true;
          var p = document.getElementById("partSheet");
          var q = document.getElementById("qSheet");
          var f = document.querySelector(".fig-light");
          if ((p && !p.hidden) || (q && !q.hidden) || (f && !f.hidden)) {
            return true;
          }
          var ae = document.activeElement;
          if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" ||
              ae.isContentEditable)) return true;
          return false;
        }
        var EGG_LINES = ["彩蛋：休息一下眼睛", "彩蛋：喝口水再继续",
          "彩蛋：你已经很棒了", "彩蛋：小助手陪你刷题",
          "彩蛋：这一节拿下它"];
        function fireEgg() {
          if (busyLearning()) { scheduleEgg(12000, 24000); return; }
          var bubbleOn = wrap.classList.contains("show-bubble");
          /* 气泡正报 point 时只悄悄活动身体 (伸懒腰/挥手/眨眼),
             不撒星星不弹提示, 不抢正在读的内容 */
          var acts = bubbleOn ?
            ["stretch", "stretch", "stretch", "wave", "wink", "tilt"] :
            ["stretch", "stretch", "stretch", "wave", "jump",
             "spin", "wink", "tilt"];
          mascotAct(acts[Math.floor(Math.random() * acts.length)]);
          if (!bubbleOn) {
            glyphs(4 + Math.floor(Math.random() * 3));
            if (Math.random() < 0.28) {
              showTip(EGG_LINES[Math.floor(Math.random() * EGG_LINES.length)]);
            }
          }
          scheduleEgg(38000, 78000);
        }
        function scheduleEgg(min, max) {
          if (reduce) return; /* 减少动态时不主动蹦 */
          setTimeout(fireEgg, min + Math.random() * (max - min));
        }
        scheduleEgg(18000, 36000);
      })();
;
(function(){
  /* 流畅: 离屏区块的无限动画暂停, 切后台全停; 不改任何交互 */
  function syncHidden(){document.body.classList.toggle("doc-hidden",document.hidden);}
  document.addEventListener("visibilitychange",syncHidden);syncHidden();
  if(!("IntersectionObserver" in window))return;
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){e.target.classList.toggle("anim-off",!e.isIntersecting);});
  },{rootMargin:"120px 0px"});
  document.querySelectorAll(".scene,figure.fig").forEach(function(el){io.observe(el);});
})();
;
(function () {
  /* 二级界面（概念讲解 / 原题弹层）滚动占满：
     up   = 往上滑的进度：顶边从原位缓慢移到屏幕顶，底边落到底；
     down = 展开答案/低优先级题的进度：顶边不动、只向下占满下方
            （概念和按钮不被顶走，老规矩不变）。
     滑回顶部 up 回 0；答案全收起且回到顶部时 down 也回 0，恢复原样。
     几何每帧只改弹层自身的 height/transform，内容宽度不变不重排内层；
     平滑跟随用指数趋近，滚动停下后自己缓缓落定，不跟手抖。 */
  var reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TOP_GAP = 10, BOT_GAP = 12;
  var sheets = [document.getElementById("partSheet"),
                document.getElementById("qSheet")].filter(Boolean);
  if (!sheets.length) return;

  function st(sheet) {
    if (!sheet._grow) sheet._grow = {
      up: 0, upT: 0, down: 0, downT: 0, raf: 0, last: 0,
      baseTop: 0, baseBottom: 0, baseH: 0, vh: 0,
      captured: false, applied: false, pendingRelease: false
    };
    return sheet._grow;
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function capture(sheet, s) {
    var h = sheet.offsetHeight;
    if (!h || sheet.hidden) return false;
    s.vh = window.innerHeight;
    s.baseH = h;
    if (sheet.classList.contains("sheet-pinned")) {
      s.baseTop = sheet.offsetTop;
    } else {
      /* top:50% + translateY(-50%)：布局顶边减半高才是看到的顶边 */
      s.baseTop = sheet.offsetTop - h / 2;
    }
    s.baseBottom = s.baseTop + h;
    s.captured = true;
    return true;
  }
  function clearGeo(sheet, s) {
    sheet.style.height = "";
    sheet.style.maxHeight = "";
    sheet.style.transform = "";
    sheet.style.removeProperty("--sheet-ty");
    sheet._sheetTy = null;
    s.applied = false;
  }
  function apply(sheet, s) {
    if (!s.captured) return;
    if (s.up === 0 && s.down === 0) { clearGeo(sheet, s); return; }
    var top = lerp(s.baseTop, TOP_GAP, s.up);
    var bottom = lerp(s.baseBottom, s.vh - BOT_GAP, Math.max(s.down, s.up));
    if (bottom - top < 220) bottom = top + 220;
    var ty = top - s.vh / 2;
    sheet.style.maxHeight = "none";
    sheet.style.height = (bottom - top) + "px";
    if (!sheet._sheetDragging) {
      sheet.style.transform = "translate(-50%," + ty + "px)";
    }
    /* CSS 变量只在关闭动画里用：变化超过 4px 才写，免得每帧
       写变量让弹层子树样式失效重算 */
    if (s._tyWritten == null || Math.abs(ty - s._tyWritten) > 4) {
      sheet.style.setProperty("--sheet-ty", ty + "px");
      s._tyWritten = ty;
    }
    sheet._sheetTy = ty;
    s.applied = true;
  }
  function tick(sheet, s, now) {
    s.raf = 0;
    if (sheet.hidden || sheet.classList.contains("sheet-leaving")) return;
    var dt = s.last ? Math.min(50, now - s.last) : 16;
    s.last = now;
    if (reduced) {
      s.up = s.upT; s.down = s.downT;
    } else {
      /* 时间常数：上滑占领约 170ms 缓慢跟随；展开向下 95ms 更快落定，
         不再在答案动画结束后还拖几百毫秒每帧改弹层高度重排。
         剩余距离不足 2px 直接吸附停帧，不空转 rAF。 */
      var kUp = 1 - Math.exp(-dt / 170);
      var kDown = 1 - Math.exp(-dt / 95);
      s.up += (s.upT - s.up) * kUp;
      s.down += (s.downT - s.down) * kDown;
      var remUp = Math.abs(s.upT - s.up) *
        Math.max(0, s.baseTop - TOP_GAP);
      var remDown = Math.abs(s.downT - s.down) *
        Math.max(0, (s.vh - BOT_GAP) - s.baseBottom);
      if (remUp < 2) s.up = s.upT;
      if (remDown < 2) s.down = s.downT;
    }
    apply(sheet, s);
    if (s.up !== s.upT || s.down !== s.downT) {
      s.raf = requestAnimationFrame(function (t) { tick(sheet, s, t); });
    } else {
      s.last = 0;
    }
  }
  function kick(sheet, s) {
    if (!s.raf) {
      s.last = 0;
      s.raf = requestAnimationFrame(function (t) { tick(sheet, s, t); });
    }
  }
  function expandedCount(sheet) {
    var n = 0;
    sheet.querySelectorAll(
      ".sheet-ex-reveal,.qpop-low-btn,.ex button.reveal").forEach(function (b) {
      if (b.getAttribute("aria-expanded") === "true") n++;
    });
    return n;
  }

  sheets.forEach(function (sheet) {
    var s = st(sheet);
    sheet.addEventListener("scroll", function () {
      if (sheet.hidden) return;
      if (!s.applied && !capture(sheet, s)) return;
      /* 滚动约 140–300px 占满：内容越短越早占满，长内容慢慢来。
         scrollHeight 150ms 内复用缓存，滚动事件里不每帧强制布局 */
      var nowMs = Date.now();
      if (!s._shAt || nowMs - s._shAt > 150) {
        s._sh = sheet.scrollHeight; s._shAt = nowMs;
      }
      var maxBase = s._sh - s.baseH;
      var range = Math.max(140, Math.min(300, maxBase * 0.8));
      s.upT = clamp01(sheet.scrollTop / range);
      if (sheet.scrollTop < 8 && s.pendingRelease && !expandedCount(sheet)) {
        s.pendingRelease = false;
        s.downT = 0;
      }
      kick(sheet, s);
    }, { passive: true });

    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (sheet.hidden) {
          if (s.raf) cancelAnimationFrame(s.raf);
          s.raf = 0; s.up = s.upT = s.down = s.downT = 0;
          s.pendingRelease = false; s.captured = false;
          clearGeo(sheet, s);
        } else {
          s.up = s.upT = s.down = s.downT = 0;
          s.pendingRelease = false; s.captured = false;
          clearGeo(sheet, s);
          requestAnimationFrame(function () { capture(sheet, s); });
        }
      }).observe(sheet, { attributes: true, attributeFilter: ["hidden"] });
    }
  });

  /* 展开答案/低优先级题：顶边不动，只向下占满（替代旧的钉顶边+高度过渡，
     旧法与内层高度动画同帧双重排版，是展开卡顿的一半来源） */
  window.__sheetExpandDown = function (sheet) {
    if (!sheet || sheets.indexOf(sheet) < 0) return false;
    var s = st(sheet);
    if (!s.applied && !capture(sheet, s)) return false;
    s.pendingRelease = false;
    s.downT = 1;
    kick(sheet, s);
    return true;
  };
  window.__sheetReset = function (sheet) {
    if (!sheet || sheets.indexOf(sheet) < 0) return;
    var s = st(sheet);
    if (s.raf) cancelAnimationFrame(s.raf);
    s.raf = 0; s.up = s.upT = s.down = s.downT = 0;
    s.pendingRelease = false; s.captured = false;
    clearGeo(sheet, s);
  };

  /* 收起最后一道展开题：已在顶部就直接回原样；在深处先记着，
     滑回顶部再一起收缩，不把正在读的内容一把拽走 */
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var btn = e.target.closest(
      ".sheet-ex-reveal,.qpop-low-btn,.ex button.reveal");
    if (!btn) return;
    var sheet = btn.closest(".part-sheet");
    if (!sheet || sheets.indexOf(sheet) < 0) return;
    /* 等展开/收起处理把 aria-expanded 切完再判断，不依赖监听先后 */
    requestAnimationFrame(function () {
      if (sheet.hidden || btn.getAttribute("aria-expanded") === "true") return;
      var s = st(sheet);
      if (expandedCount(sheet)) return;
      if (sheet.scrollTop < 60) {
        s.downT = 0;
        kick(sheet, s);
      } else {
        s.pendingRelease = true;
      }
    });
  }, true);

  var resizeT = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () {
      sheets.forEach(function (sheet) {
        if (sheet.hidden) return;
        var s = st(sheet);
        s.vh = window.innerHeight;
        if (!s.applied) { capture(sheet, s); return; }
        /* 基准按新屏高重新居中，当前进度不变，几何直接落到新位置 */
        s.baseH = Math.min(s.baseH, s.vh - TOP_GAP - BOT_GAP);
        s.baseTop = (s.vh - s.baseH) / 2;
        s.baseBottom = s.baseTop + s.baseH;
        apply(sheet, s);
      });
    }, 120);
  });
})();
/* v119 考前半天：答案默认隐藏，点「显示答案」展开/收起；顶部全部显示/隐藏 */
(function () {
  function syncAll(wrap) {
    var all = wrap.querySelector(".hd-all-btn");
    if (!all) return;
    var anyHidden = wrap.querySelector(".hd-ans[hidden]");
    all.textContent = anyHidden ? "全部显示" : "全部隐藏";
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var btn = e.target.closest(".hd-ans-btn");
    if (btn) {
      var box = btn.nextElementSibling;
      if (!box || !box.classList.contains("hd-ans")) return;
      var show = box.hidden;
      box.hidden = !show;
      btn.setAttribute("aria-expanded", show ? "true" : "false");
      btn.textContent = show ? "隐藏答案" : "显示答案";
      var wrap = btn.closest("#halfJizuWrap,#halfOsWrap");
      if (wrap) syncAll(wrap);
      return;
    }
    var all = e.target.closest(".hd-all-btn");
    if (all) {
      var w = all.closest("#halfJizuWrap,#halfOsWrap");
      if (!w) return;
      var showAll = !!w.querySelector(".hd-ans[hidden]");
      w.querySelectorAll(".hd-ans").forEach(function (b) { b.hidden = !showAll; });
      w.querySelectorAll(".hd-ans-btn").forEach(function (b) {
        b.setAttribute("aria-expanded", showAll ? "true" : "false");
        b.textContent = showAll ? "隐藏答案" : "显示答案";
      });
      all.textContent = showAll ? "全部隐藏" : "全部显示";
    }
  });
})();
