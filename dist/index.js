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
var v = Math.fround, ee = 34028234663852886e22, te = (e, t, n) => e > n ? n : e < t ? t : e, ne = 625341585;
function re() {
	let e = ne;
	return () => {
		e = e + 1831565813 >>> 0;
		let t = Math.imul(e ^ e >>> 15, e | 1) >>> 0;
		return t = (t ^ t + Math.imul(t ^ t >>> 7, t | 61)) >>> 0, t = (t ^ t >>> 14) >>> 0, (t >>> 8) * 2 ** -24;
	};
}
function ie(e, t, n = 4) {
	let r = new Int32Array(m);
	for (let i = 0; i < t; i++) {
		let t = Math.trunc(te(m * v(e[i * n]) / 100, 0, 2047));
		r[t]++;
	}
	for (let e = 1; e < m; e++) r[e] += r[e - 1];
	let i = v(m / v(r[2047]));
	for (let e = 0; e < m; e++) r[e] = Math.trunc(te(v(v(r[e]) * i), 0, 2047));
	return r;
}
function ae(e) {
	let t = new Int32Array(m), n = 31;
	for (let e = 0; e <= n; e++) t[e] = e;
	for (let r = n + 1; r < m; r++) for (let i = n; i < m; i++) if (e[i] >= r) {
		n = i, t[r] = i;
		break;
	}
	return t;
}
function* oe(e, t, n, r = 4) {
	let i = new Float32Array(2 * n), a = new Float32Array(2 * n), o = new Float32Array(n), s = new Float32Array(2 * n), c = new Float32Array(2 * n), l = new Int32Array(n), u = ee, d = ee, f = -34028234663852886e22, p = -34028234663852886e22;
	for (let n = 0; n < t; n++) {
		let t = e[n * r + 1], i = e[n * r + 2];
		t < u && (u = t), t > f && (f = t), i < d && (d = i), i > p && (p = i);
	}
	let m = re();
	for (let e = 0; e < n; e++) i[2 * e] = v(v(.9) * v(u + v(v(f - u) * m()))), i[2 * e + 1] = v(v(.9) * v(d + v(v(p - d) * m())));
	for (let u = 0; u < 40; u++) {
		s.fill(0), c.fill(0), l.fill(0);
		for (let a = 0; a < t; a++) {
			let t = e[a * r + 1], o = e[a * r + 2], u = ee, d = 0;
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
var se = () => ({
	mean: Array(10).fill(0),
	sd: Array(10).fill(0),
	weight: [
		,
		,
		,
		,
		,
	].fill(0)
}), ce = (e, t) => e.weight[t - 1] > 0 && e.weight.every((e, n) => n < t || e === 0);
//#endregion
//#region src/encoding.ts
function le(e) {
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
function ue(e) {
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
function de(e) {
	let t = "";
	for (let n of le(e)) t += String.fromCharCode(n);
	return btoa(t);
}
function y(e) {
	if (typeof e != "string" || e.length === 0) return null;
	let t;
	try {
		t = atob(e);
	} catch {
		return null;
	}
	return ue(Uint8Array.from(t, (e) => e.charCodeAt(0)));
}
function b(e, t = 2166136261) {
	let n = t;
	for (let t = 0; t < e.length; t++) n = Math.imul(n ^ e.charCodeAt(t), 16777619) >>> 0;
	return n;
}
function x(e) {
	let t = (e) => e.toString(16).padStart(8, "0");
	return `s${t(b(e, 2166136261))}${t(b(e, 84696351))}`;
}
function fe(e, t) {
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
var S, C;
function pe(e) {
	C = e, S = e.react;
}
//#endregion
//#region src/params.ts
var w = "colour-mapping", T = `${w}.lab`, me = `${w}.panel`, he = `${w}.match`, E = "Colour Mapping", ge = [
	"on",
	"clusters",
	"dominance",
	"equalization"
], _e = [
	"clusters",
	"dominance",
	"equalization"
], D = "blDraws", O = "matchKey", k = "tKey", A = {
	mean: "sMean",
	sd: "sVar",
	weight: "sWeight"
}, j = {
	mean: "tMean",
	sd: "tVar",
	weight: "tWeight"
}, M = "sourceHist", N = "sihist", P = "thist", ve = [M, N], F = "thist", ye = "analysis", I = {
	on: "Enabled",
	clusters: "Clusters",
	dominance: "Dominance",
	equalization: "Equalization"
}, L = (e) => `${T}.${e}`, R = (e) => typeof e == "number" && Number.isFinite(e);
function be(e, t) {
	let n = Array(t).fill(0);
	if (!Array.isArray(e)) return n;
	for (let r = 0; r < t && r < e.length; r++) {
		let t = e[r];
		R(t) && (n[r] = t);
	}
	return n;
}
var xe = (e, t) => ({
	mean: be(e[L(t.mean)], 10),
	sd: be(e[L(t.sd)], 10),
	weight: be(e[L(t.weight)], 5)
});
function z(e) {
	let t = { ...h }, n = e[L("on")];
	typeof n == "boolean" ? t.on = n : R(n) && (t.on = n >= .5);
	for (let n of _e) {
		let r = e[L(n)];
		R(r) && (t[n] = n === "clusters" ? _(n, r) : Math.min(Math.max(r, g[n].min), g[n].max));
	}
	let r = e[L(M)], i = (t) => {
		let n = e[L(t)];
		return R(n) ? n : -1;
	};
	return {
		...t,
		source: xe(e, A),
		target: xe(e, j),
		sourceHist: typeof r == "string" ? r : "",
		matchKey: i(O),
		targetKey: i(k)
	};
}
function Se(e) {
	return !e || e.stack.length === 0 ? null : e.stack[Math.min(Math.max(e.currentIndex, 0), e.stack.length - 1)];
}
var B = (e) => z(e).target.weight.some((e) => e > 0), Ce = (e) => b(JSON.stringify([
	e.mean,
	e.sd,
	e.weight
])) % (2 ** 24 - 1) + 1, we = (e) => ce(e.target, e.clusters) && (e.matchKey < 0 || e.matchKey === e.targetKey), Te = (e) => ce(e.source, e.clusters), Ee = (e) => Math.fround(e / 100) > Math.fround(.001), V = (e) => e.on && Ee(e.equalization) && Te(e) && we(e) ? C.develop.passes.bilateralGridDraws(50, 8) : 0, De = (e, t) => Array.from({ length: t }, (t, n) => n < e.length ? e[n] : 0);
function H(e, t) {
	return {
		[L(t.mean)]: De(e.mean, 10),
		[L(t.sd)]: De(e.sd, 10),
		[L(t.weight)]: De(e.weight, 5)
	};
}
function Oe(e, t) {
	let n = {};
	for (let r of t) n[L(r)] = e[r];
	return n[L(D)] = V(e), n;
}
function U(e, t, n) {
	let r = Ce(n), i = {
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
		[L("on")]: !0,
		[L("clusters")]: t.n,
		...H(t.clusters, A),
		[L(M)]: t.hist,
		[L(N)]: x(t.hist),
		...H(n, j),
		[L(O)]: r,
		[L(k)]: r,
		[L(D)]: V(i)
	};
}
var ke = {
	mean: [],
	sd: [],
	weight: []
};
function Ae(e) {
	return {
		[L("clusters")]: e,
		[L("on")]: !1,
		...H(ke, A),
		...H(ke, j),
		[L(M)]: "",
		[L(N)]: "",
		[L(O)]: -1,
		[L(k)]: -1,
		[L(D)]: 0
	};
}
var je = () => ({
	...Ae(h.clusters),
	[L("dominance")]: h.dominance,
	[L("equalization")]: h.equalization
}), Me = [
	...ge,
	D,
	O,
	k,
	...Object.values(A),
	...Object.values(j)
];
function Ne(e) {
	if (!Me.some((t) => L(t) in e)) return null;
	let t = V(z(e)), n = e[L(D)];
	return (R(n) ? n : 0) === t ? null : { [L(D)]: t };
}
//#endregion
//#region src/store.ts
var Pe = "source", Fe = (e, t) => Array.isArray(e) && e.length === t && e.every((e) => typeof e == "number" && Number.isFinite(e));
function Ie(e) {
	if (typeof e != "object" || !e) return null;
	let t = e, n = t.n;
	if (typeof n != "number" || !Number.isInteger(n) || n < 1 || n > 5 || typeof t.photoId != "string" || typeof t.name != "string" || typeof t.hist != "string" || y(t.hist) === null) return null;
	let r = t.clusters;
	if (typeof r != "object" || !r) return null;
	let { mean: i, sd: a, weight: o } = r;
	return !Fe(i, 2 * n) || !Fe(a, 2 * n) || !Fe(o, n) ? null : {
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
function Le(e) {
	if (typeof e != "object" || !e) return null;
	let { photoId: t, name: n } = e;
	return typeof t == "string" && typeof n == "string" ? {
		photoId: t,
		name: n
	} : null;
}
var Re = null;
function ze() {
	Re = C.stores.create()((e) => ({
		source: Ie(C.settings.get(Pe, null)),
		busy: null,
		reference: null,
		setSource: (t) => e({ source: t }),
		setReference: (t) => e({ reference: t }),
		setBusy: (t) => e({ busy: t })
	}));
}
function W() {
	if (!Re) throw Error("Colour Mapping's store is used before activate()");
	return Re;
}
//#endregion
//#region src/analysis.ts
var Be = {
	[L("on")]: !1,
	[L(N)]: ye,
	[L(P)]: ye
}, Ve = {
	point: "pre-output",
	space: {
		encoding: "linear",
		primaries: "rec709"
	}
}, He = () => new Promise((e) => setTimeout(e, 0));
async function G(e, t) {
	let n = e.width * e.height, r = d(e.data), i = ie(r, n), a = oe(r, n, t);
	for (;;) {
		let e = a.next();
		if (e.done) return {
			hist: i,
			clusters: e.value
		};
		await He();
	}
}
var Ue = (e, t) => ({
	n: e,
	clusters: t.clusters,
	hist: de(ae(t.hist))
}), We = `${E}: match to source`, Ge = `${E}: match to reference`, Ke = "reference.photo", qe = null;
function Je(e) {
	qe = e;
	let t = W().getState().source;
	t && e.rememberSource(t.hist);
}
function Ye() {
	if (!qe) throw Error("Colour Mapping's workflow is used before activate()");
	return qe;
}
var K = () => C.stores.useDevelopStore.getState(), Xe = (e) => C.stores.useCatalogStore.getState().photos.find((t) => t.id === e)?.filename ?? "the source photo";
async function Ze(e, t) {
	let n = await C.develop.captureFloatFrame(K().params, {
		...Ve,
		...t === "target" ? { paramBag: { ...Be } } : {},
		maxEdge: 640
	});
	return n && K().photoId === e ? n : null;
}
async function q(e, t) {
	if (!W().getState().busy) {
		W().getState().setBusy(e);
		try {
			return await t();
		} catch (e) {
			console.warn("[colour-mapping]", e), C.ui.notify({
				message: `${E} couldn't analyze the photo.`,
				tone: "error"
			});
			return;
		} finally {
			W().getState().setBusy(null);
		}
	}
}
function Qe() {
	return q("source", async () => {
		let e = K().photoId;
		if (!e) return;
		let t = z(K().paramBag).clusters, n = await Ze(e, "source");
		if (!n) return;
		let r = {
			...Ue(t, await G(n, t)),
			photoId: e,
			name: Xe(e)
		};
		Ye().rememberSource(r.hist), C.settings.set(Pe, r), W().getState().setSource(r);
	});
}
async function $e(e, t, n, r) {
	let i = Ye();
	i.setTarget(e, n.hist, Ce(n.clusters)), C.develop.putPhotoData(F, le(n.hist), r ? void 0 : e);
	let a = i.rememberSource(t.hist);
	r && await Promise.all([C.prepareStageTextureVariant(T, N, a).catch(() => void 0), C.prepareStageTextureVariant(T, P, e).catch(() => void 0)]);
}
async function et(e, t, n) {
	let r = await Ze(e, "target");
	if (!r) return;
	let i = await G(r, t.n);
	K().photoId === e && (await $e(e, t, i, !0), K().photoId === e && (K().setDynParams(U(z(K().paramBag), t, i.clusters)), await K().commitEdit(n, { detail: tt(t) })));
}
var tt = (e) => `${e.name} · ${e.n} clusters`;
function nt() {
	return q("match", async () => {
		let e = W().getState().source, t = K().photoId;
		e && t && await et(t, e, We);
	});
}
function rt() {
	return q("match", async () => {
		let e = W().getState().reference, t = K().photoId;
		if (!e || !t || e.photoId === t) return;
		let n = z(K().paramBag).clusters, { params: r, bag: i } = await it(e.photoId), a = await C.develop.renderPhotoFloatFrame(e.photoId, r, {
			...Ve,
			paramBag: { ...i }
		});
		if (!a || K().photoId !== t) return;
		let o = {
			...Ue(n, await G(a, n)),
			photoId: e.photoId,
			name: e.name
		};
		Ye().rememberSource(o.hist), C.settings.set(Pe, o), W().getState().setSource(o), await et(t, o, Ge);
	});
}
async function it(e) {
	let t = Se(await C.catalog.getEditState(e));
	if (t) return {
		params: t.params,
		bag: t.paramBag ?? {}
	};
	let n = C.stores.useCatalogStore.getState().photos.find((t) => t.id === e);
	return {
		params: C.develop.normalizeParams({ temperature: n?.exif.colorTemperature }),
		bag: {}
	};
}
async function at(e, t) {
	let { params: n, bag: r } = K().photoId === e ? {
		params: K().params,
		bag: K().paramBag
	} : await it(e), i = await C.develop.renderPhotoFloatFrame(e, n, {
		...Ve,
		paramBag: {
			...r,
			...Be
		}
	});
	if (!i) return !1;
	let a = await G(i, t.n), o = K().photoId === e;
	return await $e(e, t, a, o), o && K().photoId === e ? (K().setDynParams(U(z(K().paramBag), t, a.clusters)), await K().commitEdit(We, { detail: tt(t) })) : await C.catalog.applyBagPatch(e, U(z(r), t, a.clusters), We), !0;
}
var J = (e) => e === 1 ? "1 photo" : `${e} photos`;
function ot(e) {
	return q("batch", async () => {
		let t = W().getState().source;
		if (!t || e.length === 0) return;
		let n = C.ui.notify({
			message: `Matching ${J(e.length)} to ${t.name}`,
			progress: 0
		}), r = 0;
		for (let [i, a] of e.entries()) {
			n.update({ message: `Matching ${i + 1} of ${e.length} to ${t.name}` });
			try {
				await at(a, t) || r++;
			} catch (e) {
				console.warn(`[colour-mapping] ${a}:`, e), r++;
			}
			n.update({ progress: (i + 1) / e.length });
		}
		let i = e.length - r;
		n.update({
			message: r === 0 ? `Matched ${J(i)} to ${t.name}` : `Matched ${J(i)}; ${J(r)} couldn't be read`,
			tone: r === 0 ? "success" : "warning",
			progress: null
		});
	});
}
//#endregion
//#region src/Panel.tsx
var st = {
	clusters: "Number of clusters to find in the photo. Changing it resets all clusters",
	dominance: "How clusters are paired. Low values: by colour proximity, high values: by colour dominance",
	equalization: "Level of histogram equalization: how far the photo's tones move toward the source's"
}, ct = {
	flex: "1 1 0px",
	minWidth: "max-content",
	whiteSpace: "nowrap"
}, lt = "The colour source's clusters: each block is one cluster, its average colour in the centre and its spread around it", ut = "This photo's clusters, as the last match found them", dt = se(), ft = 53.390011;
function pt({ clusters: e, n: t, title: n }) {
	let { tokens: r } = C.ui, i = [];
	for (let n = 0; n < t; n++) {
		let t = [];
		for (let r = -1; r <= 1; r++) for (let i = -1; i <= 1; i++) {
			let a = e.mean[2 * n] + i * e.sd[2 * n], o = e.mean[2 * n + 1] + r * e.sd[2 * n + 1];
			t.push(/* @__PURE__ */ S.createElement("div", {
				key: `${i},${r}`,
				"data-swatch": "",
				style: { background: p([
					ft,
					a,
					o
				]) }
			}));
		}
		i.push(/* @__PURE__ */ S.createElement("div", {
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
	return /* @__PURE__ */ S.createElement("div", {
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
var Y = () => C.stores.useDevelopStore.getState();
function mt(e, t) {
	Y().setDynParams(Oe(e, t));
}
var X = (e, t) => void Y().commitEdit(`${E}: ${e}`, t === void 0 ? void 0 : { detail: t });
function ht() {
	let { Button: e, Row: t } = C.ui, n = C.stores.useDevelopStore((e) => e.photoId), r = W()((e) => e.source), i = W()((e) => e.busy), a = W()((e) => e.reference), o = r ? `Analyze this photo and match its colours to ${r.name}` : "Use a photo as the colour source first";
	return /* @__PURE__ */ S.createElement(S.Fragment, null, /* @__PURE__ */ S.createElement(t, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ S.createElement(e, {
		size: "sm",
		style: ct,
		disabled: !n || i !== null,
		title: "Analyze this photo as the colour source",
		onClick: () => void Qe()
	}, i === "source" ? "Analyzing…" : "Use as source"), /* @__PURE__ */ S.createElement(e, {
		size: "sm",
		style: ct,
		disabled: !n || !r || i !== null,
		title: o,
		onClick: () => void nt()
	}, i === "match" ? "Analyzing…" : "Match to source")), a && n && a.photoId !== n && /* @__PURE__ */ S.createElement(e, {
		size: "sm",
		full: !0,
		disabled: i !== null,
		title: `Use ${a.name} as the colour source and match this photo to it`,
		onClick: () => void rt()
	}, "Match to reference"));
}
function gt() {
	let { Stack: e } = C.ui;
	return /* @__PURE__ */ S.createElement(e, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ S.createElement(ht, null));
}
function _t() {
	let { Slider: e } = C.components, { Field: t, Stack: n } = C.ui, r = C.stores.useDevelopStore((e) => e.paramBag), i = W()((e) => e.source), [a, o] = S.useState(null), s = z(r), c = s.source.weight.some((e) => e > 0), l = S.useRef(!1), u = (t, n, r = () => X(I[t].toLowerCase())) => {
		let i = g[t];
		return /* @__PURE__ */ S.createElement(e, {
			key: t,
			label: I[t],
			title: st[t],
			value: t === "clusters" && a !== null ? a : _(t, s[t]),
			min: i.min,
			max: i.max,
			step: i.step,
			defaultValue: h[t],
			onChange: n,
			onCommit: r
		});
	}, d = (e) => (t) => {
		let n = z(Y().paramBag);
		n.on || (l.current = !0), mt({
			...n,
			[e]: _(e, t),
			on: !0
		}, [e, "on"]);
	};
	return /* @__PURE__ */ S.createElement(n, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ S.createElement(t, { label: "Source Clusters" }, /* @__PURE__ */ S.createElement(pt, {
		clusters: c || !i ? s.source : i.clusters,
		n: c || !i ? s.clusters : i.n,
		title: lt
	})), /* @__PURE__ */ S.createElement(t, { label: "Target Clusters" }, /* @__PURE__ */ S.createElement(pt, {
		clusters: we(s) ? s.target : dt,
		n: s.clusters,
		title: ut
	})), /* @__PURE__ */ S.createElement(ht, null), /* @__PURE__ */ S.createElement(n, { gap: 2 }, u("clusters", (e) => o(_("clusters", e)), () => {
		let e = a;
		o(null), e !== null && e !== z(Y().paramBag).clusters && (Y().setDynParams(Ae(e)), X(I.clusters.toLowerCase(), `${I.clusters} ${e} · transfer off`));
	}), ["dominance", "equalization"].map((e) => u(e, d(e), () => {
		let t = l.current;
		l.current = !1, X(I[e].toLowerCase(), t ? `${I[e]} ${z(Y().paramBag)[e]} · transfer on` : void 0);
	}))));
}
function vt() {
	Y().setDynParams(je());
	let { clusters: e, dominance: t, equalization: n } = h;
	X("reset", `${I.clusters} ${e} · ${I.dominance} ${t} · ${I.equalization} ${n} · transfer off`);
}
//#endregion
//#region src/glsl.ts
function yt(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t.replace(/0+$/, "").replace(/\.$/, ".0") : `${t}.0`;
}
var Z = yt, bt = (e) => `mat3(${[
	0,
	1,
	2
].flatMap((t) => [
	0,
	1,
	2
].map((n) => Z(e[n][t]))).join(", ")})`, xt = `vec3(${a.map(Z).join(", ")})`, St = `
float cmCbrt(float v) {
  float r = exp2(log2(v) / 3.0);
  return r - (r * r * r - v) / (3.0 * r * r);
}
float cmLabF(float t) {
  return t > ${Z(i)} ? cmCbrt(t) : (${Z(r)} * t + 16.0) / 116.0;
}
`, Ct = `${St}
float cmLightness(vec3 rgb) {
  return 116.0 * cmLabF(dot(vec3(${e[1].map(Z).join(", ")}), rgb)) - 16.0;
}
`, wt = `
float cmBin(float L) {
  float q = floor(L * ${Z(m / 100)});
  if (L < q * ${Z(100 / m)}) q -= 1.0;
  else if (L >= (q + 1.0) * ${Z(100 / m)}) q += 1.0;
  return min(max(q, 0.0), ${Z(m - 1)});
}
float cmShift(float L) {
  float t = texelFetch(${P}, ivec2(int(cmBin(L)), 0), 0).r * ${Z(m)} - 1.0;
  if (t < 0.0) return -1.0;
  float k = texelFetch(${N}, ivec2(int(t), 0), 0).r * ${Z(m)} - 1.0;
  if (k < 0.0) return -1.0;
  float e = equalization / 100.0;
  float ih = k * 100.0 / ${Z(m)};
  return min(max(0.5 * ((L * (1.0 - e) + ih * e) - L) + 50.0, 0.0), 100.0);
}
`, Tt = `${St}${wt}
float cmLabFInv(float f) {
  return f > ${Z(6 / 29)} ? f * f * f : (116.0 * f - 16.0) / ${Z(r)};
}
vec3 cmToLab(vec3 rgb) {
  vec3 xyz = ${bt(e)} * rgb / ${xt};
  vec3 f = vec3(cmLabF(xyz.x), cmLabF(xyz.y), cmLabF(xyz.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 cmFromLab(vec3 lab) {
  float fy = (lab.x + 16.0) / 116.0;
  vec3 f = vec3(fy + lab.y / 500.0, fy, fy - lab.z / 200.0);
  vec3 xyz = vec3(cmLabFInv(f.x), cmLabFInv(f.y), cmLabFInv(f.z)) * ${xt};
  return ${bt(n)} * xyz;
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
`, Et = "\nif (on) {\n  c.rgb = cmTransfer(c.rgb, blDraws > 0, blDraws > 0 ? stageResult.x + stageResult.y : 0.0);\n}\n", Dt = `${Ct}${wt}
vec4 cmResult(float delta) {
  float hi = slGridQuantize(delta);
  return vec4(hi, slGridHalf(delta - hi), 0.0, 1.0);
}
`, Ot = "\n  float D = cmShift(cmLightness(fetchInput(texel)));\n  return D < 0.0 ? 50.0 : D;\n", kt = "\n  return cmResult(sigmas.z * 0.04 * (100.0 / (sigmas.x * sigmas.x)) * d);\n", At = 1024, jt = {
	key: "equalization",
	glslType: "float",
	default: h.equalization,
	range: { ...g.equalization },
	label: I.equalization
}, Mt = (e, t, n) => [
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
], Nt = [
	{
		key: "on",
		glslType: "bool",
		default: h.on,
		label: I.on
	},
	{
		key: "clusters",
		glslType: "int",
		default: h.clusters,
		range: { ...g.clusters },
		label: I.clusters
	},
	{
		key: "dominance",
		glslType: "float",
		default: h.dominance,
		range: { ...g.dominance },
		label: I.dominance
	},
	jt,
	{
		key: D,
		glslType: "int",
		default: 0,
		computed: !0
	},
	{
		key: O,
		glslType: "float",
		default: -1
	},
	...Mt(A, "Source", !1),
	...Mt(j, "Target", !0),
	{
		key: k,
		glslType: "float",
		default: -1,
		computed: !0
	}
], Pt = [{
	key: N,
	kind: "lut",
	width: m,
	height: 1,
	format: "r16f"
}, {
	key: P,
	kind: "lut",
	width: m,
	height: 1,
	format: "r16f",
	perPhoto: !0
}];
function Ft() {
	return {
		id: T,
		name: "Colour Mapping",
		phase: "display-adjust",
		priority: 85,
		reads: "current",
		space: {
			encoding: "linear",
			primaries: "rec709"
		},
		glsl: Et,
		helpers: Tt,
		uniforms: Nt,
		textures: Pt,
		passes: [C.develop.passes.bilateralGrid({
			value: Ot,
			sigmaSpatial: 50,
			sigmaRange: 8,
			slice: kt,
			helpers: Dt,
			iterations: {
				key: D,
				max: At
			},
			uniforms: [jt]
		})],
		dormantWhen: { on: !1 },
		dataKeys: [...ve],
		computeUniforms: ({ paramBag: e }) => ({ [D]: V(z(e)) })
	};
}
//#endregion
//#region src/textures.ts
var It = class {
	host;
	sources = /* @__PURE__ */ new Map();
	targets = /* @__PURE__ */ new Map();
	made = /* @__PURE__ */ new Map();
	version = 1;
	constructor(e) {
		this.host = e;
	}
	register() {
		this.host.setStageTextureProvider(T, N, (e, t, n) => this.source(e, n)), this.host.setStageTextureProvider(T, P, (e, t, n) => this.target(e, n));
	}
	unregister() {
		this.host.setStageTextureProvider(T, N, null), this.host.setStageTextureProvider(T, P, null);
	}
	rememberSource(e) {
		let t = x(e), n = y(e);
		return n && this.sources.set(t, n), t;
	}
	setTarget(e, t, n) {
		this.targets.set(e, {
			key: n,
			table: t
		}), this.made.delete(e), this.host.dropStageTextureVariants(T, P, e);
	}
	texture(e) {
		return fe(e, this.version++);
	}
	noteBag(e, t) {
		if (!this.made.has(e) || !B(t)) return;
		let n = z(t).targetKey;
		this.made.get(e) !== n && (this.made.delete(e), this.targets.get(e)?.key !== n && this.targets.delete(e), this.host.dropStageTextureVariants(T, P, e));
	}
	async source(e, t) {
		if (e === "analysis") return null;
		let n = this.sources.get(e);
		if (!n) {
			let r = t?.[L(M)];
			if (typeof r != "string" || x(r) !== e || (n = y(r) ?? void 0, !n)) return null;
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
		if (B(t)) return z(t).targetKey;
		let n = this.host.stores.useDevelopStore.getState();
		return n.photoId === e && B(n.paramBag) ? z(n.paramBag).targetKey : null;
	}
	async read(e, t) {
		let n = await this.host.develop.getPhotoData(F, e);
		if (n) return ue(n);
		for (let n of this.sameFile(e)) {
			let r = await this.standingBag(n);
			if (!B(r) || z(r).targetKey !== t) continue;
			let i = await this.host.develop.getPhotoData(F, n), a = i && ue(i);
			if (i && a) return this.host.develop.putPhotoData(F, i, e), a;
		}
		return null;
	}
	sameFile(e) {
		let t = this.host.stores.useCatalogStore.getState().photos, n = t.find((t) => t.id === e)?.copyOf;
		return n ? [n, ...t.filter((t) => t.copyOf === n && t.id !== e).map((e) => e.id)] : [];
	}
	async standingBag(e) {
		let t = this.host.stores.useDevelopStore.getState();
		return t.photoId === e ? t.paramBag : Se(await this.host.catalog.getEditState(e))?.paramBag ?? {};
	}
}, Lt = null, Q = null, $ = [];
function Rt(e) {
	pe(e), ze(), Lt = e, Q = new It(e), Je(Q), e.registerProcessingStage(Ft()), Q.register(), e.registerPanel({
		id: me,
		title: E,
		component: _t,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: vt,
		ownsBag: [`${T}.`],
		switch: {
			param: L("on"),
			patch: (e, t) => Oe(z(t), []),
			offBody: gt
		}
	}), e.registerGridMenuItem({
		id: he,
		label: (e) => e.length > 1 ? `Match to colour source (${e.length})` : "Match to colour source",
		enabled: () => W().getState().source !== null && W().getState().busy === null,
		onClick: (e) => void ot(e)
	}), $ = [
		e.settings.onChange((e, t) => {
			e === "source" && W().getState().setSource(Ie(t));
		}),
		e.variables.subscribe(Ke, (e) => W().getState().setReference(Le(e.value))),
		e.stores.useDevelopStore.subscribe((e, t) => {
			if (e.paramBag === t.paramBag) return;
			e.photoId && Q?.noteBag(e.photoId, e.paramBag);
			let n = Ne(e.paramBag);
			n && e.setDynParams(n);
		}),
		e.events.onBroadcast((e) => {
			if (e.type === "catalog-records") for (let t of e.payload.edits) {
				let e = Se(t)?.paramBag;
				e && Q?.noteBag(t.photoId, e);
			}
		})
	];
}
function zt() {
	let e = Lt;
	if (e) {
		Lt = null;
		try {
			for (let e of $) e();
			$ = [], Q?.unregister(), Q = null, e.unregisterProcessingStage(T);
		} catch (e) {
			console.warn("[colour-mapping] deactivate failed:", e);
		}
	}
}
//#endregion
export { w as EXT_ID, me as PANEL_ID, Rt as activate, zt as deactivate };

//# sourceMappingURL=index.js.map