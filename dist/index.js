//#region src/lab.ts
var e = [
	[
		.4360747,
		.3850649,
		.1430804
	],
	[
		.2225045,
		.7168786,
		.0606169
	],
	[
		.0139322,
		.0971045,
		.7141733
	]
];
function t(e) {
	let [t, n, r] = e, i = t[0] * (n[1] * r[2] - n[2] * r[1]) - t[1] * (n[0] * r[2] - n[2] * r[0]) + t[2] * (n[0] * r[1] - n[1] * r[0]);
	return [
		[
			(n[1] * r[2] - n[2] * r[1]) / i,
			(t[2] * r[1] - t[1] * r[2]) / i,
			(t[1] * n[2] - t[2] * n[1]) / i
		],
		[
			(n[2] * r[0] - n[0] * r[2]) / i,
			(t[0] * r[2] - t[2] * r[0]) / i,
			(t[2] * n[0] - t[0] * n[2]) / i
		],
		[
			(n[0] * r[1] - n[1] * r[0]) / i,
			(t[1] * r[0] - t[0] * r[1]) / i,
			(t[0] * n[1] - t[1] * n[0]) / i
		]
	];
}
var n = t(e), r = 24389 / 27, i = 216 / 24389, a = [
	.9642,
	1,
	.8249
], o = (e) => e > .008856451679035631 ? Math.cbrt(e) : (r * e + 16) / 116, s = (e) => e > 6 / 29 ? e * e * e : (116 * e - 16) / r, c = (e, t) => [
	e[0][0] * t[0] + e[0][1] * t[1] + e[0][2] * t[2],
	e[1][0] * t[0] + e[1][1] * t[1] + e[1][2] * t[2],
	e[2][0] * t[0] + e[2][1] * t[1] + e[2][2] * t[2]
];
function l(t) {
	let n = c(e, t), r = o(n[0] / a[0]), i = o(n[1]), s = o(n[2] / a[2]);
	return [
		116 * i - 16,
		500 * (r - i),
		200 * (i - s)
	];
}
function u(e) {
	let t = (e[0] + 16) / 116, r = t + e[1] / 500, i = t - e[2] / 200;
	return c(n, [
		s(r) * a[0],
		s(t),
		s(i) * a[2]
	]);
}
function d(e) {
	let t = new Float32Array(e.length);
	for (let n = 0; n < e.length; n += 4) {
		let [r, i, a] = l([
			e[n],
			e[n + 1],
			e[n + 2]
		]);
		t[n] = r, t[n + 1] = i, t[n + 2] = a, t[n + 3] = 1;
	}
	return t;
}
var f = (e) => {
	let t = Math.min(Math.max(e, 0), 1);
	return t <= .0031308 ? 12.92 * t : 1.055 * t ** (1 / 2.4) - .055;
};
function p(e) {
	return `rgb(${u(e).map((e) => Math.round(255 * f(e))).join(", ")})`;
}
//#endregion
//#region src/model.ts
var m = 2048, h = {
	on: !1,
	clusters: 3,
	dominance: 100,
	equalization: 50
}, g = {
	clusters: {
		min: 1,
		max: 5,
		step: 1
	},
	dominance: {
		min: 0,
		max: 100,
		step: 1
	},
	equalization: {
		min: 0,
		max: 100,
		step: 1
	}
};
function _(e, t) {
	let n = g[e], r = Math.min(Math.max(t, n.min), n.max);
	return Math.round((r - n.min) / n.step) * n.step + n.min;
}
var v = Math.fround, y = 34028234663852886e22, ee = (e, t, n) => e > n ? n : e < t ? t : e, te = 625341585;
function ne() {
	let e = te;
	return () => {
		e = e + 1831565813 >>> 0;
		let t = Math.imul(e ^ e >>> 15, e | 1) >>> 0;
		return t = (t ^ t + Math.imul(t ^ t >>> 7, t | 61)) >>> 0, t = (t ^ t >>> 14) >>> 0, (t >>> 8) * 2 ** -24;
	};
}
function re(e, t, n = 4) {
	let r = new Int32Array(m);
	for (let i = 0; i < t; i++) {
		let t = Math.trunc(ee(m * v(e[i * n]) / 100, 0, 2047));
		r[t]++;
	}
	for (let e = 1; e < m; e++) r[e] += r[e - 1];
	let i = v(m / v(r[2047]));
	for (let e = 0; e < m; e++) r[e] = Math.trunc(ee(v(v(r[e]) * i), 0, 2047));
	return r;
}
function ie(e) {
	let t = new Int32Array(m), n = 31;
	for (let e = 0; e <= n; e++) t[e] = e;
	for (let r = n + 1; r < m; r++) for (let i = n; i < m; i++) if (e[i] >= r) {
		n = i, t[r] = i;
		break;
	}
	return t;
}
function* ae(e, t, n, r = 4) {
	let i = new Float32Array(2 * n), a = new Float32Array(2 * n), o = new Float32Array(n), s = new Float32Array(2 * n), c = new Float32Array(2 * n), l = new Int32Array(n), u = y, d = y, f = -34028234663852886e22, p = -34028234663852886e22;
	for (let n = 0; n < t; n++) {
		let t = e[n * r + 1], i = e[n * r + 2];
		t < u && (u = t), t > f && (f = t), i < d && (d = i), i > p && (p = i);
	}
	let m = ne();
	for (let e = 0; e < n; e++) i[2 * e] = v(v(.9) * v(u + v(v(f - u) * m()))), i[2 * e + 1] = v(v(.9) * v(d + v(v(p - d) * m())));
	for (let u = 0; u < 40; u++) {
		s.fill(0), c.fill(0), l.fill(0);
		for (let a = 0; a < t; a++) {
			let t = e[a * r + 1], o = e[a * r + 2], u = y, d = 0;
			for (let e = 0; e < n; e++) {
				let n = v(t - i[2 * e]), r = v(o - i[2 * e + 1]), a = v(v(n * n) + v(r * r));
				a < u && (u = a, d = e);
			}
			l[d]++, c[2 * d] = v(c[2 * d] + v(t * t)), c[2 * d + 1] = v(c[2 * d + 1] + v(o * o)), s[2 * d] = v(s[2 * d] + t), s[2 * d + 1] = v(s[2 * d + 1] + o);
		}
		for (let e = 0; e < n; e++) if (l[e] !== 0) for (let t = 0; t < 2; t++) {
			let n = v(s[2 * e + t] / l[e]);
			i[2 * e + t] = n, a[2 * e + t] = v(v(c[2 * e + t] / l[e]) - v(n * n));
		}
		let u = 0;
		for (let e = 0; e < n; e++) u += l[e];
		for (let e = 0; e < n; e++) o[e] = u > 0 ? v(l[e] / u) : 0;
		yield;
	}
	let h = [];
	for (let e = 0; e < n; e++) {
		let t = [i[2 * e], i[2 * e + 1]], n = [a[2 * e], a[2 * e + 1]], r = o[e];
		(n[0] === 0 || n[1] === 0) && (t = [0, 0], n = [0, 0], r = 0);
		let s = n.map((e) => v(Math.sqrt(e > 0 ? e : 0)));
		h.push({
			mean: t,
			sd: s,
			weight: r
		});
	}
	for (let e = 0; e < n - 1; e++) for (let t = 0; t < n - 1 - e; t++) h[t].weight > h[t + 1].weight && ([h[t], h[t + 1]] = [h[t + 1], h[t]]);
	return {
		mean: h.flatMap((e) => e.mean),
		sd: h.flatMap((e) => e.sd),
		weight: h.map((e) => e.weight)
	};
}
var oe = () => ({
	mean: Array(10).fill(0),
	sd: Array(10).fill(0),
	weight: [
		,
		,
		,
		,
		,
	].fill(0)
}), se = (e, t) => e.weight[t - 1] > 0 && e.weight.every((e, n) => n < t || e === 0);
//#endregion
//#region src/encoding.ts
function ce(e) {
	if (e.length !== 2048) throw Error(`a table has ${m} entries, not ${e.length}`);
	let t = [], n = 0;
	for (let r = 0; r < m; r++) {
		let i = e[r];
		if (!Number.isInteger(i) || i < n || i >= 2048) throw Error(`entry ${r} (${i}) is out of order or range`);
		let a = i - n;
		for (n = i; a >= 128;) t.push(a & 127 | 128), a >>>= 7;
		t.push(a);
	}
	return Uint8Array.from(t);
}
function le(e) {
	let t = new Int32Array(m), n = 0, r = 0;
	for (let i = 0; i < m; i++) {
		let a = 0, o = 0;
		for (;;) {
			if (n >= e.length || o > 14) return null;
			let t = e[n++];
			if (a |= (t & 127) << o, o += 7, t < 128) break;
		}
		if (r += a, r >= 2048) return null;
		t[i] = r;
	}
	return n === e.length ? t : null;
}
function ue(e) {
	let t = "";
	for (let n of ce(e)) t += String.fromCharCode(n);
	return btoa(t);
}
function b(e) {
	if (typeof e != "string" || e.length === 0) return null;
	let t;
	try {
		t = atob(e);
	} catch {
		return null;
	}
	return le(Uint8Array.from(t, (e) => e.charCodeAt(0)));
}
function x(e, t = 2166136261) {
	let n = t;
	for (let t = 0; t < e.length; t++) n = Math.imul(n ^ e.charCodeAt(t), 16777619) >>> 0;
	return n;
}
function S(e) {
	let t = (e) => e.toString(16).padStart(8, "0");
	return `s${t(x(e, 2166136261))}${t(x(e, 84696351))}`;
}
function de(e, t) {
	let n = new Float32Array(m);
	for (let t = 0; t < m; t++) n[t] = (e[t] + 1) / m;
	return {
		data: n,
		width: m,
		height: 1,
		format: "r16f",
		version: t
	};
}
//#endregion
//#region src/rt.ts
var C, w;
function fe(e) {
	w = e, C = e.react;
}
//#endregion
//#region src/params.ts
var T = "colour-mapping", E = `${T}.lab`, pe = `${T}.panel`, me = `${T}.match`, D = "Colour Mapping", he = [
	"on",
	"clusters",
	"dominance",
	"equalization"
], ge = [
	"clusters",
	"dominance",
	"equalization"
], O = "blDraws", k = "matchKey", A = "tKey", j = {
	mean: "sMean",
	sd: "sVar",
	weight: "sWeight"
}, M = {
	mean: "tMean",
	sd: "tVar",
	weight: "tWeight"
}, N = "sourceHist", P = "sihist", F = "thist", _e = [N, P], I = "thist", ve = "analysis", L = {
	on: "Enabled",
	clusters: "Clusters",
	dominance: "Dominance",
	equalization: "Equalization"
}, R = (e) => `${E}.${e}`, z = (e) => typeof e == "number" && Number.isFinite(e);
function B(e, t) {
	let n = Array(t).fill(0);
	if (!Array.isArray(e)) return n;
	for (let r = 0; r < t && r < e.length; r++) {
		let t = e[r];
		z(t) && (n[r] = t);
	}
	return n;
}
var ye = (e, t) => ({
	mean: B(e[R(t.mean)], 10),
	sd: B(e[R(t.sd)], 10),
	weight: B(e[R(t.weight)], 5)
});
function V(e) {
	let t = { ...h }, n = e[R("on")];
	typeof n == "boolean" ? t.on = n : z(n) && (t.on = n >= .5);
	for (let n of ge) {
		let r = e[R(n)];
		z(r) && (t[n] = n === "clusters" ? _(n, r) : Math.min(Math.max(r, g[n].min), g[n].max));
	}
	let r = e[R(N)], i = (t) => {
		let n = e[R(t)];
		return z(n) ? n : -1;
	};
	return {
		...t,
		source: ye(e, j),
		target: ye(e, M),
		sourceHist: typeof r == "string" ? r : "",
		matchKey: i(k),
		targetKey: i(A)
	};
}
function be(e) {
	return !e || e.stack.length === 0 ? null : e.stack[Math.min(Math.max(e.currentIndex, 0), e.stack.length - 1)];
}
var H = (e) => V(e).target.weight.some((e) => e > 0), xe = (e) => x(JSON.stringify([
	e.mean,
	e.sd,
	e.weight
])) % (2 ** 24 - 1) + 1, Se = (e) => se(e.target, e.clusters) && (e.matchKey < 0 || e.matchKey === e.targetKey), Ce = (e) => se(e.source, e.clusters), we = (e) => Math.fround(e / 100) > Math.fround(.001), U = (e) => e.on && we(e.equalization) && Ce(e) && Se(e) ? w.develop.passes.bilateralGridDraws(50, 8) : 0, Te = (e, t) => Array.from({ length: t }, (t, n) => n < e.length ? e[n] : 0);
function W(e, t) {
	return {
		[R(t.mean)]: Te(e.mean, 10),
		[R(t.sd)]: Te(e.sd, 10),
		[R(t.weight)]: Te(e.weight, 5)
	};
}
function Ee(e, t) {
	let n = {};
	for (let r of t) n[R(r)] = e[r];
	return n[R(O)] = U(e), n;
}
function G(e, t, n) {
	let r = xe(n), i = {
		...e,
		on: !0,
		clusters: t.n,
		source: t.clusters,
		target: n,
		sourceHist: t.hist,
		matchKey: r,
		targetKey: r
	};
	return {
		[R("on")]: !0,
		[R("clusters")]: t.n,
		...W(t.clusters, j),
		[R(N)]: t.hist,
		[R(P)]: S(t.hist),
		...W(n, M),
		[R(k)]: r,
		[R(A)]: r,
		[R(O)]: U(i)
	};
}
var De = {
	mean: [],
	sd: [],
	weight: []
};
function Oe(e) {
	return {
		[R("clusters")]: e,
		[R("on")]: !1,
		...W(De, j),
		...W(De, M),
		[R(N)]: "",
		[R(P)]: "",
		[R(k)]: -1,
		[R(A)]: -1,
		[R(O)]: 0
	};
}
var ke = () => ({
	...Oe(h.clusters),
	[R("dominance")]: h.dominance,
	[R("equalization")]: h.equalization
}), Ae = [
	...he,
	O,
	k,
	A,
	...Object.values(j),
	...Object.values(M)
];
function je(e) {
	if (!Ae.some((t) => R(t) in e)) return null;
	let t = U(V(e)), n = e[R(O)];
	return (z(n) ? n : 0) === t ? null : { [R(O)]: t };
}
//#endregion
//#region src/store.ts
var Me = "source", Ne = (e, t) => Array.isArray(e) && e.length === t && e.every((e) => typeof e == "number" && Number.isFinite(e));
function Pe(e) {
	if (typeof e != "object" || !e) return null;
	let t = e, n = t.n;
	if (typeof n != "number" || !Number.isInteger(n) || n < 1 || n > 5 || typeof t.photoId != "string" || typeof t.name != "string" || typeof t.hist != "string" || b(t.hist) === null) return null;
	let r = t.clusters;
	if (typeof r != "object" || !r) return null;
	let { mean: i, sd: a, weight: o } = r;
	return !Ne(i, 2 * n) || !Ne(a, 2 * n) || !Ne(o, n) ? null : {
		photoId: t.photoId,
		name: t.name,
		n,
		hist: t.hist,
		clusters: {
			mean: i,
			sd: a,
			weight: o
		}
	};
}
function Fe(e) {
	if (typeof e != "object" || !e) return null;
	let { photoId: t, name: n } = e;
	return typeof t == "string" && typeof n == "string" ? {
		photoId: t,
		name: n
	} : null;
}
var Ie = null;
function Le() {
	Ie = w.stores.create()((e) => ({
		source: Pe(w.settings.get(Me, null)),
		busy: null,
		reference: null,
		setSource: (t) => e({ source: t }),
		setReference: (t) => e({ reference: t }),
		setBusy: (t) => e({ busy: t })
	}));
}
function K() {
	if (!Ie) throw Error("Colour Mapping's store is used before activate()");
	return Ie;
}
//#endregion
//#region src/analysis.ts
var Re = {
	[R("on")]: !1,
	[R(P)]: ve,
	[R(F)]: ve
}, ze = {
	point: "pre-output",
	space: {
		encoding: "linear",
		primaries: "rec709"
	}
}, Be = () => new Promise((e) => setTimeout(e, 0));
async function q(e, t) {
	let n = e.width * e.height, r = d(e.data), i = re(r, n), a = ae(r, n, t);
	for (;;) {
		let e = a.next();
		if (e.done) return {
			hist: i,
			clusters: e.value
		};
		await Be();
	}
}
var Ve = (e, t) => ({
	n: e,
	clusters: t.clusters,
	hist: ue(ie(t.hist))
}), He = `${D}: match to source`, Ue = `${D}: match to reference`, We = "reference.photo", Ge = null;
function Ke(e) {
	Ge = e;
	let t = K().getState().source;
	t && e.rememberSource(t.hist);
}
function qe() {
	if (!Ge) throw Error("Colour Mapping's workflow is used before activate()");
	return Ge;
}
var J = () => w.stores.useDevelopStore.getState(), Je = (e) => w.stores.useCatalogStore.getState().photos.find((t) => t.id === e)?.filename ?? "the source photo";
async function Ye(e, t) {
	let n = await w.develop.captureFloatFrame(J().params, {
		...ze,
		...t === "target" ? { paramBag: { ...Re } } : {},
		maxEdge: 640
	});
	return n && J().photoId === e ? n : null;
}
async function Y(e, t) {
	if (!K().getState().busy) {
		K().getState().setBusy(e);
		try {
			return await t();
		} catch (e) {
			console.warn("[colour-mapping]", e), w.ui.notify({
				message: w.i18n.t("Colour Mapping couldn't analyze the photo."),
				tone: "error"
			});
			return;
		} finally {
			K().getState().setBusy(null);
		}
	}
}
function Xe() {
	return Y("source", async () => {
		let e = J().photoId;
		if (!e) return;
		let t = V(J().paramBag).clusters, n = await Ye(e, "source");
		if (!n) return;
		let r = {
			...Ve(t, await q(n, t)),
			photoId: e,
			name: Je(e)
		};
		qe().rememberSource(r.hist), w.settings.set(Me, r), K().getState().setSource(r);
	});
}
async function Ze(e, t, n, r) {
	let i = qe();
	i.setTarget(e, n.hist, xe(n.clusters)), w.develop.putPhotoData(I, ce(n.hist), r ? void 0 : e);
	let a = i.rememberSource(t.hist);
	r && await Promise.all([w.prepareStageTextureVariant(E, P, a).catch(() => void 0), w.prepareStageTextureVariant(E, F, e).catch(() => void 0)]);
}
async function Qe(e, t, n) {
	let r = await Ye(e, "target");
	if (!r) return;
	let i = await q(r, t.n);
	J().photoId === e && (await Ze(e, t, i, !0), J().photoId === e && (J().setDynParams(G(V(J().paramBag), t, i.clusters)), await J().commitEdit(n, { detail: $e(t) })));
}
var $e = (e) => `${e.name} · ${e.n} clusters`;
function et() {
	return Y("match", async () => {
		let e = K().getState().source, t = J().photoId;
		e && t && await Qe(t, e, He);
	});
}
function tt() {
	return Y("match", async () => {
		let e = K().getState().reference, t = J().photoId;
		if (!e || !t || e.photoId === t) return;
		let n = V(J().paramBag).clusters, { params: r, bag: i } = await nt(e.photoId), a = await w.develop.renderPhotoFloatFrame(e.photoId, r, {
			...ze,
			paramBag: { ...i }
		});
		if (!a || J().photoId !== t) return;
		let o = {
			...Ve(n, await q(a, n)),
			photoId: e.photoId,
			name: e.name
		};
		qe().rememberSource(o.hist), w.settings.set(Me, o), K().getState().setSource(o), await Qe(t, o, Ue);
	});
}
async function nt(e) {
	let t = be(await w.catalog.getEditState(e));
	if (t) return {
		params: t.params,
		bag: t.paramBag ?? {}
	};
	let n = w.stores.useCatalogStore.getState().photos.find((t) => t.id === e);
	return {
		params: w.develop.normalizeParams({ temperature: n?.exif.colorTemperature }),
		bag: {}
	};
}
async function rt(e, t) {
	let { params: n, bag: r } = J().photoId === e ? {
		params: J().params,
		bag: J().paramBag
	} : await nt(e), i = await w.develop.renderPhotoFloatFrame(e, n, {
		...ze,
		paramBag: {
			...r,
			...Re
		}
	});
	if (!i) return !1;
	let a = await q(i, t.n), o = J().photoId === e;
	return await Ze(e, t, a, o), o && J().photoId === e ? (J().setDynParams(G(V(J().paramBag), t, a.clusters)), await J().commitEdit(He, { detail: $e(t) })) : await w.catalog.applyBagPatch(e, G(V(r), t, a.clusters), He), !0;
}
function it(e) {
	return Y("batch", async () => {
		let t = K().getState().source;
		if (!t || e.length === 0) return;
		let { t: n } = w.i18n, r = w.ui.notify({
			message: n("Matching {count} photos to {name}", {
				count: e.length,
				name: t.name
			}),
			progress: 0
		}), i = 0;
		for (let [a, o] of e.entries()) {
			r.update({ message: n("Matching {index} of {total} to {name}", {
				index: a + 1,
				total: e.length,
				name: t.name
			}) });
			try {
				await rt(o, t) || i++;
			} catch (e) {
				console.warn(`[colour-mapping] ${o}:`, e), i++;
			}
			r.update({ progress: (a + 1) / e.length });
		}
		let a = e.length - i;
		r.update({
			message: i === 0 ? n("Matched {count} photos to {name}", {
				count: a,
				name: t.name
			}) : a === 1 ? n("Matched 1 photo; {count} photos couldn't be read", { count: i }) : n("Matched {matched} photos; {count} photos couldn't be read", {
				matched: a,
				count: i
			}),
			tone: i === 0 ? "success" : "warning",
			progress: null
		});
	});
}
//#endregion
//#region src/Panel.tsx
var at = {
	clusters: "Number of clusters to find in the photo. Changing it resets all clusters",
	dominance: "How clusters are paired. Low values: by colour proximity, high values: by colour dominance",
	equalization: "Level of histogram equalization: how far the photo's tones move toward the source's"
}, ot = {
	flex: "1 1 0px",
	minWidth: "max-content",
	whiteSpace: "nowrap"
}, st = "The colour source's clusters: each block is one cluster, its average colour in the centre and its spread around it", ct = "This photo's clusters, as the last match found them", lt = oe(), ut = 53.390011;
function dt({ clusters: e, n: t, title: n }) {
	let { tokens: r } = w.ui, i = [];
	for (let n = 0; n < t; n++) {
		let t = [];
		for (let r = -1; r <= 1; r++) for (let i = -1; i <= 1; i++) {
			let a = e.mean[2 * n] + i * e.sd[2 * n], o = e.mean[2 * n + 1] + r * e.sd[2 * n + 1];
			t.push(/* @__PURE__ */ C.createElement("div", {
				key: `${i},${r}`,
				"data-swatch": "",
				style: { background: p([
					ut,
					a,
					o
				]) }
			}));
		}
		i.push(/* @__PURE__ */ C.createElement("div", {
			key: n,
			style: {
				flex: 1,
				display: "grid",
				gridTemplateColumns: "repeat(3, 1fr)",
				gridTemplateRows: "repeat(3, 1fr)",
				gap: 1
			}
		}, t));
	}
	return /* @__PURE__ */ C.createElement("div", {
		title: n,
		style: {
			display: "flex",
			gap: 2,
			padding: 4,
			aspectRatio: "3 / 1",
			background: r.surface2,
			borderRadius: 4
		}
	}, i);
}
var X = () => w.stores.useDevelopStore.getState();
function ft(e, t) {
	X().setDynParams(Ee(e, t));
}
var Z = (e, t) => void X().commitEdit(`${D}: ${e}`, t === void 0 ? void 0 : { detail: t });
function pt() {
	let { Button: e, Row: t } = w.ui, n = w.stores.useDevelopStore((e) => e.photoId), r = K()((e) => e.source), i = K()((e) => e.busy), a = K()((e) => e.reference), o = w.i18n.useT(), s = r ? o("Analyze this photo and match its colours to {name}", { name: r.name }) : o("Use a photo as the colour source first");
	return /* @__PURE__ */ C.createElement(C.Fragment, null, /* @__PURE__ */ C.createElement(t, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ C.createElement(e, {
		size: "sm",
		style: ot,
		disabled: !n || i !== null,
		title: o("Analyze this photo as the colour source"),
		onClick: () => void Xe()
	}, o(i === "source" ? "Analyzing…" : "Use as source")), /* @__PURE__ */ C.createElement(e, {
		size: "sm",
		style: ot,
		disabled: !n || !r || i !== null,
		title: s,
		onClick: () => void et()
	}, o(i === "match" ? "Analyzing…" : "Match to source"))), a && n && a.photoId !== n && /* @__PURE__ */ C.createElement(e, {
		size: "sm",
		full: !0,
		disabled: i !== null,
		title: o("Use {name} as the colour source and match this photo to it", { name: a.name }),
		onClick: () => void tt()
	}, o("Match to reference")));
}
function mt() {
	let { Stack: e } = w.ui;
	return /* @__PURE__ */ C.createElement(e, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ C.createElement(pt, null));
}
function ht() {
	let { Slider: e } = w.components, { Field: t, Stack: n } = w.ui, r = w.stores.useDevelopStore((e) => e.paramBag), i = K()((e) => e.source), a = w.i18n.useT(), [o, s] = C.useState(null), c = V(r), l = c.source.weight.some((e) => e > 0), u = C.useRef(!1), d = (t, n, r = () => Z(L[t].toLowerCase())) => {
		let i = g[t];
		return /* @__PURE__ */ C.createElement(e, {
			key: t,
			label: a(L[t]),
			title: a(at[t]),
			value: t === "clusters" && o !== null ? o : _(t, c[t]),
			min: i.min,
			max: i.max,
			step: i.step,
			defaultValue: h[t],
			onChange: n,
			onCommit: r
		});
	}, f = (e) => (t) => {
		let n = V(X().paramBag);
		n.on || (u.current = !0), ft({
			...n,
			[e]: _(e, t),
			on: !0
		}, [e, "on"]);
	};
	return /* @__PURE__ */ C.createElement(n, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ C.createElement(t, { label: a("Source Clusters") }, /* @__PURE__ */ C.createElement(dt, {
		clusters: l || !i ? c.source : i.clusters,
		n: l || !i ? c.clusters : i.n,
		title: a(st)
	})), /* @__PURE__ */ C.createElement(t, { label: a("Target Clusters") }, /* @__PURE__ */ C.createElement(dt, {
		clusters: Se(c) ? c.target : lt,
		n: c.clusters,
		title: a(ct)
	})), /* @__PURE__ */ C.createElement(pt, null), /* @__PURE__ */ C.createElement(n, { gap: 2 }, d("clusters", (e) => s(_("clusters", e)), () => {
		let e = o;
		s(null), e !== null && e !== V(X().paramBag).clusters && (X().setDynParams(Oe(e)), Z(L.clusters.toLowerCase(), `${L.clusters} ${e} · transfer off`));
	}), ["dominance", "equalization"].map((e) => d(e, f(e), () => {
		let t = u.current;
		u.current = !1, Z(L[e].toLowerCase(), t ? `${L[e]} ${V(X().paramBag)[e]} · transfer on` : void 0);
	}))));
}
function gt() {
	X().setDynParams(ke());
	let { clusters: e, dominance: t, equalization: n } = h;
	Z("reset", `${L.clusters} ${e} · ${L.dominance} ${t} · ${L.equalization} ${n} · transfer off`);
}
//#endregion
//#region src/glsl.ts
function _t(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t.replace(/0+$/, "").replace(/\.$/, ".0") : `${t}.0`;
}
var Q = _t, vt = (e) => `mat3(${[
	0,
	1,
	2
].flatMap((t) => [
	0,
	1,
	2
].map((n) => Q(e[n][t]))).join(", ")})`, yt = `vec3(${a.map(Q).join(", ")})`, bt = `
float cmCbrt(float v) {
  float r = exp2(log2(v) / 3.0);
  return r - (r * r * r - v) / (3.0 * r * r);
}
float cmLabF(float t) {
  return t > ${Q(i)} ? cmCbrt(t) : (${Q(r)} * t + 16.0) / 116.0;
}
`, xt = `${bt}
float cmLightness(vec3 rgb) {
  return 116.0 * cmLabF(dot(vec3(${e[1].map(Q).join(", ")}), rgb)) - 16.0;
}
`, St = `
float cmBin(float L) {
  float q = floor(L * ${Q(m / 100)});
  if (L < q * ${Q(100 / m)}) q -= 1.0;
  else if (L >= (q + 1.0) * ${Q(100 / m)}) q += 1.0;
  return min(max(q, 0.0), ${Q(m - 1)});
}
float cmShift(float L) {
  float t = texelFetch(${F}, ivec2(int(cmBin(L)), 0), 0).r * ${Q(m)} - 1.0;
  if (t < 0.0) return -1.0;
  float k = texelFetch(${P}, ivec2(int(t), 0), 0).r * ${Q(m)} - 1.0;
  if (k < 0.0) return -1.0;
  float e = equalization / 100.0;
  float ih = k * 100.0 / ${Q(m)};
  return min(max(0.5 * ((L * (1.0 - e) + ih * e) - L) + 50.0, 0.0), 100.0);
}
`, Ct = `${bt}${St}
float cmLabFInv(float f) {
  return f > ${Q(6 / 29)} ? f * f * f : (116.0 * f - 16.0) / ${Q(r)};
}
vec3 cmToLab(vec3 rgb) {
  vec3 xyz = ${vt(e)} * rgb / ${yt};
  vec3 f = vec3(cmLabF(xyz.x), cmLabF(xyz.y), cmLabF(xyz.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 cmFromLab(vec3 lab) {
  float fy = (lab.x + 16.0) / 116.0;
  vec3 f = vec3(fy + lab.y / 500.0, fy, fy - lab.z / 200.0);
  vec3 xyz = vec3(cmLabFInv(f.x), cmLabFInv(f.y), cmLabFInv(f.z)) * ${yt};
  return ${vt(n)} * xyz;
}
// get_clusters(): the pixel's share of target cluster c, unnormalized, by
// inverse squared distance; a cluster it sits on takes it whole.
float cmShare(vec2 ab, int c, bool hit) {
  vec2 t = ab - tMean[c];
  float d2 = dot(t, t);
  if (hit) return d2 > 1.0e-6 ? 0.0 : 1.0;
  return d2 > 1.0e-6 ? 1.0 / d2 : -1.0;
}
// The pixel through the mapping: L* by the histograms, smoothed by the pass's
// shift when it ran, a* and b* by each target cluster's paired source cluster
// (get_cluster_mapping), weighted by the pixel's share of it. Passes the pixel
// through until both sides were analysed at n clusters (kmeans orders them by
// weight: the largest in slot n - 1, nothing past it), the target by this
// edit's match (a pasted edit's matchKey names another photo's), and both
// tables are there.
vec3 cmTransfer(vec3 rgb, bool smoothed, float delta) {
  if (matchKey >= 0.0 && matchKey != tKey) return rgb;
  int n = clamp(clusters, 1, 5);
  float sourceTop = 0.0;
  float targetTop = 0.0;
  float beyond = 0.0;
  for (int k = 0; k < 5; k++) {
    if (k == n - 1) {
      sourceTop = sWeight[k];
      targetTop = tWeight[k];
    } else if (k >= n) {
      beyond += abs(sWeight[k]) + abs(tWeight[k]);
    }
  }
  if (!(sourceTop > 0.0) || !(targetTop > 0.0) || beyond > 0.0) return rgb;
  vec3 lab = cmToLab(rgb);
  float D = cmShift(lab.x);
  if (D < 0.0) return rgb;
  if (smoothed) D = max(0.0, D + delta);
  float L = min(max(2.0 * (D - 50.0) + lab.x, 0.0), 100.0);

  float nearest = 3.4e38;
  for (int k = 0; k < 5; k++) {
    if (k < n) {
      vec2 t = lab.yz - tMean[k];
      nearest = min(nearest, dot(t, t));
    }
  }
  bool hit = nearest < 1.0e-6;
  float total = 0.0;
  for (int k = 0; k < 5; k++) {
    if (k < n) total += cmShare(lab.yz, k, hit);
  }

  float d = dominance / 100.0;
  vec2 ab = vec2(0.0);
  for (int c = 0; c < 5; c++) {
    if (c < n) {
      float w = cmShare(lab.yz, c, hit);
      if (total > 0.0) w /= total;
      float best = 3.4e38;
      vec2 pairedMean = sMean[0];
      vec2 pairedSd = sVar[0];
      for (int k = 0; k < 5; k++) {
        if (k < n) {
          vec2 dm = sMean[k] - tMean[c];
          float dw = sWeight[k] - tWeight[c];
          float dist = dot(dm, dm) * (1.0 - d) + 10000.0 * dw * dw * d;
          if (dist < best) {
            best = dist;
            pairedMean = sMean[k];
            pairedSd = sVar[k];
          }
        }
      }
      vec2 sd = tVar[c];
      vec2 ratio = vec2(sd.x > 0.0 ? pairedSd.x / sd.x : 0.0, sd.y > 0.0 ? pairedSd.y / sd.y : 0.0);
      ab += w * ((lab.yz - tMean[c]) * ratio + pairedMean);
    }
  }
  return cmFromLab(vec3(L, ab));
}
`, wt = "\nif (on) {\n  c.rgb = cmTransfer(c.rgb, blDraws > 0, blDraws > 0 ? stageResult.x + stageResult.y : 0.0);\n}\n", Tt = `${xt}${St}
vec4 cmResult(float delta) {
  float hi = slGridQuantize(delta);
  return vec4(hi, slGridHalf(delta - hi), 0.0, 1.0);
}
`, Et = "\n  float D = cmShift(cmLightness(fetchInput(texel)));\n  return D < 0.0 ? 50.0 : D;\n", Dt = "\n  return cmResult(sigmas.z * 0.04 * (100.0 / (sigmas.x * sigmas.x)) * d);\n", Ot = 1024, kt = {
	key: "equalization",
	glslType: "float",
	default: h.equalization,
	range: { ...g.equalization },
	label: L.equalization
}, At = (e, t, n) => [
	{
		key: e.mean,
		glslType: "vec2",
		length: 5,
		default: Array(10).fill(0),
		label: `${t} cluster colours`,
		computed: n
	},
	{
		key: e.sd,
		glslType: "vec2",
		length: 5,
		default: Array(10).fill(0),
		label: `${t} cluster spreads`,
		computed: n
	},
	{
		key: e.weight,
		glslType: "float",
		length: 5,
		default: [
			,
			,
			,
			,
			,
		].fill(0),
		label: `${t} cluster sizes`,
		computed: n
	}
], jt = [
	{
		key: "on",
		glslType: "bool",
		default: h.on,
		label: L.on
	},
	{
		key: "clusters",
		glslType: "int",
		default: h.clusters,
		range: { ...g.clusters },
		label: L.clusters
	},
	{
		key: "dominance",
		glslType: "float",
		default: h.dominance,
		range: { ...g.dominance },
		label: L.dominance
	},
	kt,
	{
		key: O,
		glslType: "int",
		default: 0,
		computed: !0
	},
	{
		key: k,
		glslType: "float",
		default: -1
	},
	...At(j, "Source", !1),
	...At(M, "Target", !0),
	{
		key: A,
		glslType: "float",
		default: -1,
		computed: !0
	}
], Mt = [{
	key: P,
	kind: "lut",
	width: m,
	height: 1,
	format: "r16f"
}, {
	key: F,
	kind: "lut",
	width: m,
	height: 1,
	format: "r16f",
	perPhoto: !0
}];
function Nt() {
	return {
		id: E,
		name: "Colour Mapping",
		phase: "display-adjust",
		priority: 85,
		reads: "current",
		space: {
			encoding: "linear",
			primaries: "rec709"
		},
		glsl: wt,
		helpers: Ct,
		uniforms: jt,
		textures: Mt,
		passes: [w.develop.passes.bilateralGrid({
			value: Et,
			sigmaSpatial: 50,
			sigmaRange: 8,
			slice: Dt,
			helpers: Tt,
			iterations: {
				key: O,
				max: Ot
			},
			uniforms: [kt]
		})],
		dormantWhen: { on: !1 },
		dataKeys: [..._e],
		computeUniforms: ({ paramBag: e }) => ({ [O]: U(V(e)) })
	};
}
//#endregion
//#region src/textures.ts
var Pt = class {
	host;
	sources = /* @__PURE__ */ new Map();
	targets = /* @__PURE__ */ new Map();
	made = /* @__PURE__ */ new Map();
	version = 1;
	constructor(e) {
		this.host = e;
	}
	register() {
		this.host.setStageTextureProvider(E, P, (e, t, n) => this.source(e, n)), this.host.setStageTextureProvider(E, F, (e, t, n) => this.target(e, n));
	}
	unregister() {
		this.host.setStageTextureProvider(E, P, null), this.host.setStageTextureProvider(E, F, null);
	}
	rememberSource(e) {
		let t = S(e), n = b(e);
		return n && this.sources.set(t, n), t;
	}
	setTarget(e, t, n) {
		this.targets.set(e, {
			key: n,
			table: t
		}), this.made.delete(e), this.host.dropStageTextureVariants(E, F, e);
	}
	texture(e) {
		return de(e, this.version++);
	}
	noteBag(e, t) {
		if (!this.made.has(e) || !H(t)) return;
		let n = V(t).targetKey;
		this.made.get(e) !== n && (this.made.delete(e), this.targets.get(e)?.key !== n && this.targets.delete(e), this.host.dropStageTextureVariants(E, F, e));
	}
	async source(e, t) {
		if (e === "analysis") return null;
		let n = this.sources.get(e);
		if (!n) {
			let r = t?.[R(N)];
			if (typeof r != "string" || S(r) !== e || (n = b(r) ?? void 0, !n)) return null;
			this.sources.set(e, n);
		}
		return this.texture(n);
	}
	async target(e, t) {
		if (e === "analysis") return null;
		let n = this.wantedKey(e, t), r = this.targets.get(e);
		if (r && (n === null || r.key === n)) return this.made.set(e, r.key), this.texture(r.table);
		if (n === null) return this.made.set(e, null), null;
		let i = await this.read(e, n), a = this.targets.get(e), o = a && a !== r ? a : i && {
			key: n,
			table: i
		};
		return this.made.set(e, o ? o.key : n), o ? (this.targets.set(e, o), this.texture(o.table)) : null;
	}
	wantedKey(e, t) {
		if (H(t)) return V(t).targetKey;
		let n = this.host.stores.useDevelopStore.getState();
		return n.photoId === e && H(n.paramBag) ? V(n.paramBag).targetKey : null;
	}
	async read(e, t) {
		let n = await this.host.develop.getPhotoData(I, e);
		if (n) return le(n);
		for (let n of this.sameFile(e)) {
			let r = await this.standingBag(n);
			if (!H(r) || V(r).targetKey !== t) continue;
			let i = await this.host.develop.getPhotoData(I, n), a = i && le(i);
			if (i && a) return this.host.develop.putPhotoData(I, i, e), a;
		}
		return null;
	}
	sameFile(e) {
		let t = this.host.stores.useCatalogStore.getState().photos, n = t.find((t) => t.id === e)?.copyOf;
		return n ? [n, ...t.filter((t) => t.copyOf === n && t.id !== e).map((e) => e.id)] : [];
	}
	async standingBag(e) {
		let t = this.host.stores.useDevelopStore.getState();
		return t.photoId === e ? t.paramBag : be(await this.host.catalog.getEditState(e))?.paramBag ?? {};
	}
}, Ft = null, $ = null, It = [];
function Lt(e) {
	fe(e), Le(), Ft = e, $ = new Pt(e), Ke($), e.registerProcessingStage(Nt()), $.register(), e.registerPanel({
		id: pe,
		title: D,
		component: ht,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: gt,
		ownsBag: [`${E}.`],
		switch: {
			param: R("on"),
			patch: (e, t) => Ee(V(t), []),
			offBody: mt
		}
	}), e.registerGridMenuItem({
		id: me,
		label: (t) => t.length > 1 ? e.i18n.t("Match to colour source ({count})", { count: t.length }) : e.i18n.t("Match to colour source"),
		enabled: () => K().getState().source !== null && K().getState().busy === null,
		onClick: (e) => void it(e)
	}), It = [
		e.settings.onChange((e, t) => {
			e === "source" && K().getState().setSource(Pe(t));
		}),
		e.variables.subscribe(We, (e) => K().getState().setReference(Fe(e.value))),
		e.stores.useDevelopStore.subscribe((e, t) => {
			if (e.paramBag === t.paramBag) return;
			e.photoId && $?.noteBag(e.photoId, e.paramBag);
			let n = je(e.paramBag);
			n && e.setDynParams(n);
		}),
		e.events.onBroadcast((e) => {
			if (e.type === "catalog-records") for (let t of e.payload.edits) {
				let e = be(t)?.paramBag;
				e && $?.noteBag(t.photoId, e);
			}
		})
	];
}
function Rt() {
	let e = Ft;
	if (e) {
		Ft = null;
		try {
			for (let e of It) e();
			It = [], $?.unregister(), $ = null, e.unregisterProcessingStage(E);
		} catch (e) {
			console.warn("[colour-mapping] deactivate failed:", e);
		}
	}
}
//#endregion
export { T as EXT_ID, pe as PANEL_ID, Lt as activate, Rt as deactivate };

//# sourceMappingURL=index.js.map