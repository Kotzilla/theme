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

/***/ "./src/app/plugins/lightbox.js":
/*!*************************************!*\
  !*** ./src/app/plugins/lightbox.js ***!
  \*************************************/
/***/ (function() {

eval("{/**\n * Reusable zero-dependency Image Lightbox.\n * Declarative: <img data-lightbox=\"url\" data-lightbox-group=\"g1\" data-lightbox-title=\"Caption\">\n * Programmatic: window.ThemeLightbox.open([{ url, title }], startIndex)\n */\n(function () {\n  'use strict';\n\n  var modal = null;\n  var imgEl = null;\n  var titleEl = null;\n  var countEl = null;\n  var dlEl = null;\n  var prevBtn = null;\n  var nextBtn = null;\n  var items = [];\n  var idx = 0;\n  function ensureModal() {\n    if (modal) return;\n    modal = document.createElement('div');\n    modal.id = 'theme_lightbox';\n    modal.className = 'hidden fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-xs';\n    modal.setAttribute('role', 'dialog');\n    modal.setAttribute('aria-modal', 'true');\n    modal.setAttribute('aria-label', 'Image preview');\n    modal.innerHTML = '<div class=\"absolute top-4 inset-x-4 flex items-center justify-between gap-3 text-white\">' + '<div class=\"flex items-center gap-3 min-w-0\">' + '<span class=\"rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-mono\" data-lb-count>1 / 1</span>' + '<span class=\"truncate text-sm font-medium\" data-lb-title></span>' + '</div>' + '<div class=\"flex items-center gap-1.5 shrink-0\">' + '<a class=\"flex size-9 items-center justify-center rounded-full bg-white/12 text-white hover:bg-white/25 transition-colors\" data-lb-dl download title=\"Download\" aria-label=\"Download\"><i class=\"ti ti-download text-lg\"></i></a>' + '<button type=\"button\" class=\"flex size-9 items-center justify-center rounded-full bg-white/12 text-white hover:bg-white/25 transition-colors cursor-pointer\" data-lb-close title=\"Close (Esc)\" aria-label=\"Close\"><i class=\"ti ti-x text-lg\"></i></button>' + '</div>' + '</div>' + '<button type=\"button\" class=\"hidden absolute left-4 top-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 transition-colors cursor-pointer\" data-lb-prev aria-label=\"Previous\"><i class=\"ti ti-chevron-left text-2xl\"></i></button>' + '<img data-lb-img alt=\"\" class=\"max-h-[82vh] max-w-[90vw] rounded-xl object-contain shadow-2xl select-none\">' + '<button type=\"button\" class=\"hidden absolute right-4 top-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 transition-colors cursor-pointer\" data-lb-next aria-label=\"Next\"><i class=\"ti ti-chevron-right text-2xl\"></i></button>';\n    document.body.appendChild(modal);\n    imgEl = modal.querySelector('[data-lb-img]');\n    titleEl = modal.querySelector('[data-lb-title]');\n    countEl = modal.querySelector('[data-lb-count]');\n    dlEl = modal.querySelector('[data-lb-dl]');\n    prevBtn = modal.querySelector('[data-lb-prev]');\n    nextBtn = modal.querySelector('[data-lb-next]');\n    modal.addEventListener('click', function (e) {\n      if (e.target === modal || e.target.closest('[data-lb-close]')) close();else if (e.target.closest('[data-lb-prev]')) step(-1);else if (e.target.closest('[data-lb-next]')) step(1);\n    });\n  }\n  function render() {\n    var cur = items[idx];\n    if (!cur) return;\n    imgEl.src = cur.url;\n    imgEl.alt = cur.title || '';\n    titleEl.textContent = cur.title || '';\n    countEl.textContent = idx + 1 + ' / ' + items.length;\n    dlEl.href = cur.url;\n    var multi = items.length > 1;\n    prevBtn.classList.toggle('hidden', !multi);\n    nextBtn.classList.toggle('hidden', !multi);\n  }\n  function open(list, startIndex) {\n    if (!list || !list.length) return;\n    ensureModal();\n    items = list;\n    idx = Math.max(0, Math.min(list.length - 1, startIndex || 0));\n    render();\n    modal.classList.remove('hidden');\n    document.body.style.overflow = 'hidden';\n  }\n  function close() {\n    if (!modal) return;\n    modal.classList.add('hidden');\n    document.body.style.overflow = '';\n  }\n  function step(delta) {\n    if (items.length < 2) return;\n    idx = (idx + delta + items.length) % items.length;\n    render();\n  }\n  document.addEventListener('click', function (event) {\n    var trigger = event.target.closest && event.target.closest('[data-lightbox]');\n    if (!trigger) return;\n    event.preventDefault();\n    var group = trigger.getAttribute('data-lightbox-group');\n    var nodes = group ? Array.prototype.slice.call(document.querySelectorAll('[data-lightbox-group=\"' + group + '\"]')) : [trigger];\n    var list = nodes.map(function (el) {\n      return {\n        url: el.getAttribute('data-lightbox') || el.getAttribute('src') || '',\n        title: el.getAttribute('data-lightbox-title') || el.getAttribute('alt') || ''\n      };\n    });\n    open(list, Math.max(0, nodes.indexOf(trigger)));\n  });\n  document.addEventListener('keydown', function (event) {\n    if (!modal || modal.classList.contains('hidden')) return;\n    if (event.key === 'Escape') close();else if (event.key === 'ArrowLeft') step(-1);else if (event.key === 'ArrowRight') step(1);\n  });\n  window.ThemeLightbox = {\n    open: open,\n    close: close\n  };\n})();\n\n//# sourceURL=webpack://theme-pro/./src/app/plugins/lightbox.js?\n}");

/***/ })

/******/ 	});
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module can't be inlined because the eval devtool is used.
/******/ 	var __webpack_exports__ = {};
/******/ 	__webpack_modules__["./src/app/plugins/lightbox.js"]();
/******/ 	
/******/ 	return __webpack_exports__;
/******/ })()
;
});