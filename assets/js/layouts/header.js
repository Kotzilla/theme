/*
 * ATTENTION: The "eval" devtool has been used (maybe by default in mode: "development").
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
(function webpackUniversalModuleDefinition(root, factory) {
	if(typeof exports === 'object' && typeof module === 'object')
		module.exports = factory();
	else if(typeof define === 'function' && define.amd)
		define([], factory);
	else {
		var a = factory();
		for(var i in a) (typeof exports === 'object' ? exports : root)[i] = a[i];
	}
})(self, function() {
return /******/ (function() { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ "./src/app/layouts/header.js":
/*!***********************************!*\
  !*** ./src/app/layouts/header.js ***!
  \***********************************/
/***/ (function() {

eval("{// Header navigation: searchable Docs mega menu (filter + highlight) and scroll elevation.\n(function () {\n  'use strict';\n\n  // Subtle elevation once the page scrolls beneath the sticky header.\n  var header = document.querySelector('[data-header]');\n  if (header) {\n    var syncScroll = function syncScroll() {\n      header.classList.toggle('is-scrolled', window.scrollY > 8);\n    };\n    syncScroll();\n    window.addEventListener('scroll', syncScroll, {\n      passive: true\n    });\n  }\n\n  // Searchable mega menu: [data-megamenu] > [data-megamenu-toggle] + [data-megamenu-panel]\n  var menus = document.querySelectorAll('[data-megamenu]');\n  if (!menus.length) return;\n  function esc(s) {\n    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');\n  }\n  function highlight(text, q) {\n    var idx = text.toLowerCase().indexOf(q.toLowerCase());\n    if (!q || idx === -1) return esc(text);\n    return esc(text.slice(0, idx)) + '<mark class=\"menu-search-hit\">' + esc(text.slice(idx, idx + q.length)) + '</mark>' + esc(text.slice(idx + q.length));\n  }\n  Array.prototype.forEach.call(menus, function (root) {\n    var toggle = root.querySelector('[data-megamenu-toggle]');\n    var panel = root.querySelector('[data-megamenu-panel]');\n    if (!toggle || !panel) return;\n    var input = panel.querySelector('[data-megamenu-search]');\n    var clearBtn = panel.querySelector('[data-megamenu-clear]');\n    var grid = panel.querySelector('[data-megamenu-grid]');\n    var empty = panel.querySelector('[data-megamenu-empty]');\n    var cols = Array.prototype.map.call(panel.querySelectorAll('[data-megamenu-col]'), function (col) {\n      var items = Array.prototype.map.call(col.querySelectorAll('[data-megamenu-item]'), function (el) {\n        var titleEl = el.querySelector('[data-megamenu-title]');\n        var descEl = el.querySelector('[data-megamenu-desc]');\n        return {\n          el: el,\n          titleEl: titleEl,\n          descEl: descEl,\n          title: titleEl ? titleEl.textContent : '',\n          desc: descEl ? descEl.textContent : ''\n        };\n      });\n      return {\n        el: col,\n        items: items\n      };\n    });\n    function filter() {\n      if (!input) return;\n      var q = input.value.trim();\n      var lower = q.toLowerCase();\n      var total = 0;\n      cols.forEach(function (col) {\n        var shownInCol = 0;\n        col.items.forEach(function (item) {\n          var hit = q === '' || item.title.toLowerCase().indexOf(lower) !== -1 || item.desc.toLowerCase().indexOf(lower) !== -1;\n          item.el.classList.toggle('hidden', !hit);\n          if (item.titleEl) item.titleEl.innerHTML = highlight(item.title, q);\n          if (item.descEl) item.descEl.innerHTML = highlight(item.desc, q);\n          if (hit) shownInCol += 1;\n        });\n        col.el.classList.toggle('hidden', shownInCol === 0);\n        total += shownInCol;\n      });\n      if (clearBtn) clearBtn.classList.toggle('hidden', input.value === '');\n      if (grid) grid.classList.toggle('hidden', total === 0);\n      if (empty) empty.classList.toggle('hidden', total > 0);\n    }\n    function setOpen(open) {\n      root.classList.toggle('open', open);\n      panel.classList.toggle('hidden', !open);\n      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');\n      if (open) {\n        // The panel opens from the Docs button; shift it left when it would run off the right edge.\n        panel.style.left = '';\n        var r = panel.getBoundingClientRect();\n        var over = r.right - (document.documentElement.clientWidth - 16);\n        if (over > 0) panel.style.left = -Math.min(over, Math.max(0, r.left - 16)) + 'px';\n      }\n      if (open && input) {\n        setTimeout(function () {\n          input.focus();\n        }, 10);\n      } else if (!open && input && input.value !== '') {\n        input.value = '';\n        filter();\n      }\n    }\n    toggle.addEventListener('click', function (event) {\n      event.stopPropagation();\n      setOpen(!root.classList.contains('open'));\n    });\n\n    // Close when following a link inside the panel (e.g. same-page anchor jumps)\n    panel.addEventListener('click', function (event) {\n      if (event.target.closest && event.target.closest('[data-megamenu-link]')) {\n        setOpen(false);\n      }\n    });\n    if (input) {\n      input.addEventListener('input', filter);\n      input.addEventListener('keydown', function (event) {\n        if (event.key === 'Escape') {\n          if (input.value !== '') {\n            input.value = '';\n            filter();\n          } else {\n            setOpen(false);\n            toggle.focus();\n          }\n          event.stopPropagation();\n        }\n      });\n    }\n    if (clearBtn) {\n      clearBtn.addEventListener('click', function () {\n        if (!input) return;\n        input.value = '';\n        filter();\n        input.focus();\n      });\n    }\n    document.addEventListener('click', function (event) {\n      if (root.classList.contains('open') && !root.contains(event.target)) {\n        setOpen(false);\n      }\n    });\n    document.addEventListener('keydown', function (event) {\n      if (event.key === 'Escape' && root.classList.contains('open')) {\n        setOpen(false);\n        toggle.focus();\n      }\n    });\n  });\n})();\n\n//# sourceURL=webpack://theme-pro/./src/app/layouts/header.js?\n}");

/***/ })

/******/ 	});
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module can't be inlined because the eval devtool is used.
/******/ 	var __webpack_exports__ = {};
/******/ 	__webpack_modules__["./src/app/layouts/header.js"]();
/******/ 	
/******/ 	return __webpack_exports__;
/******/ })()
;
});