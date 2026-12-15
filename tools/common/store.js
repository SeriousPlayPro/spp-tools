/*!
 * SeriousPlayPro Tools — tiny on-device store (IndexedDB, falls back to memory). MIT licence.
 * Photos are too big for localStorage, so tools that keep photos use this.
 */
window.SPPStore = window.SPPStore || (function () {
	'use strict';
	var DB = 'spp-tools', OS = 'kv', mem = {}, dbp = null;
	function open() {
		if (dbp) return dbp;
		dbp = new Promise(function (res) {
			try {
				var r = indexedDB.open(DB, 1);
				r.onupgradeneeded = function () { r.result.createObjectStore(OS); };
				r.onsuccess = function () { res(r.result); };
				r.onerror = function () { res(null); };
			} catch (e) { res(null); }
		});
		return dbp;
	}
	function get(key) {
		return open().then(function (db) {
			if (!db) return mem[key];
			return new Promise(function (res) {
				try {
					var q = db.transaction(OS).objectStore(OS).get(key);
					q.onsuccess = function () { res(q.result); };
					q.onerror = function () { res(mem[key]); };
				} catch (e) { res(mem[key]); }
			});
		});
	}
	function set(key, val) {
		mem[key] = val;
		return open().then(function (db) {
			if (!db) return false;
			return new Promise(function (res) {
				try {
					var tx = db.transaction(OS, 'readwrite');
					tx.objectStore(OS).put(val, key);
					tx.oncomplete = function () { res(true); };
					tx.onerror = function () { res(false); };
				} catch (e) { res(false); }
			});
		});
	}
	/** Shrink a photo to max `px` on the long edge and return a JPEG data URL. */
	function photo(file, px) {
		px = px || 1600;
		return new Promise(function (res, rej) {
			var url = URL.createObjectURL(file), img = new Image();
			img.onload = function () {
				var s = Math.min(1, px / Math.max(img.naturalWidth, img.naturalHeight));
				var c = document.createElement('canvas');
				c.width = Math.round(img.naturalWidth * s);
				c.height = Math.round(img.naturalHeight * s);
				c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
				URL.revokeObjectURL(url);
				res(c.toDataURL('image/jpeg', 0.82));
			};
			img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('not an image')); };
			img.src = url;
		});
	}
	function download(name, text, type) {
		var a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([text], { type: type }));
		a.download = name;
		document.body.appendChild(a);
		a.click();
		setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
	}
	function slug(s, fallback) {
		return (String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback);
	}
	function esc(s) {
		return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
	}
	/** Open a self-contained HTML document in a new tab (for printing / saving as PDF). */
	function openDoc(html) {
		var w = window.open('', '_blank');
		if (!w) return false;
		w.document.open();
		w.document.write(html);
		w.document.close();
		return true;
	}
	return { get: get, set: set, photo: photo, download: download, slug: slug, esc: esc, openDoc: openDoc };
})();
