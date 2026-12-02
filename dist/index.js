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
function H(e) {
	return !e || e.stack.length === 0 ? null : e.stack[Math.min(Math.max(e.currentIndex, 0), e.stack.length - 1)];
}
var U = (e) => V(e).target.weight.some((e) => e > 0), be = (e) => x(JSON.stringify([
	e.mean,
	e.sd,
	e.weight
])) % (2 ** 24 - 1) + 1, xe = (e) => se(e.target, e.clusters) && (e.matchKey < 0 || e.matchKey === e.targetKey), Se = (e) => se(e.source, e.clusters), Ce = (e) => Math.fround(e / 100) > Math.fround(.001), we = (e) => e.on && Ce(e.equalization) && Se(e) && xe(e) ? w.develop.passes.bilateralGridDraws(50, 8) : 0, Te = (e, t) => Array.from({ length: t }, (t, n) => n < e.length ? e[n] : 0);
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
	return n[R(O)] = we(e), n;
}
function G(e, t, n) {
	let r = be(n), i = {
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
		[R(O)]: we(i)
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
	let t = we(V(e)), n = e[R(O)];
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
				message: `${D} couldn't analyze the photo.`,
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
	i.setTarget(e, n.hist, be(n.clusters)), w.develop.putPhotoData(I, ce(n.hist), r ? void 0 : e);
	let a = i.rememberSource(t.hist);
	r && await Promise.all([w.prepareStageTextureVariant(E, P, a).catch(() => void 0), w.prepareStageTextureVariant(E, F, e).catch(() => void 0)]);
}
async function Qe(e, t, n) {
	let r = await Ye(e, "target");
	if (!r) return;
	let i = await q(r, t.n);
	J().photoId === e && (await Ze(e, t, i, !0), J().photoId === e && (J().setDynParams(G(V(J().paramBag), t, i.clusters)), await J().commitEdit(n)));
}
function $e() {
	return Y("match", async () => {
		let e = K().getState().source, t = J().photoId;
		e && t && await Qe(t, e, He);
	});
}
function et() {
	return Y("match", async () => {
		let e = K().getState().reference, t = J().photoId;
		if (!e || !t || e.photoId === t) return;
		let n = V(J().paramBag).clusters, { params: r, bag: i } = await tt(e.photoId), a = await w.develop.renderPhotoFloatFrame(e.photoId, r, {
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
async function tt(e) {
	let t = H(await w.catalog.getEditState(e));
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
async function nt(e, t) {
	let { params: n, bag: r } = J().photoId === e ? {
		params: J().params,
		bag: J().paramBag
	} : await tt(e), i = await w.develop.renderPhotoFloatFrame(e, n, {
		...ze,
		paramBag: {
			...r,
			...Re
		}
	});
	if (!i) return !1;
	let a = await q(i, t.n), o = J().photoId === e;
	return await Ze(e, t, a, o), o && J().photoId === e ? (J().setDynParams(G(V(J().paramBag), t, a.clusters)), await J().commitEdit(He)) : await w.catalog.applyBagPatch(e, G(V(r), t, a.clusters), He), !0;
}
var X = (e) => e === 1 ? "1 photo" : `${e} photos`;
function rt(e) {
	return Y("batch", async () => {
		let t = K().getState().source;
		if (!t || e.length === 0) return;
		let n = w.ui.notify({
			message: `Matching ${X(e.length)} to ${t.name}`,
			progress: 0
		}), r = 0;
		for (let [i, a] of e.entries()) {
			n.update({ message: `Matching ${i + 1} of ${e.length} to ${t.name}` });
			try {
				await nt(a, t) || r++;
			} catch (e) {
				console.warn(`[colour-mapping] ${a}:`, e), r++;
			}
			n.update({ progress: (i + 1) / e.length });
		}
		let i = e.length - r;
		n.update({
			message: r === 0 ? `Matched ${X(i)} to ${t.name}` : `Matched ${X(i)}; ${X(r)} couldn't be read`,
			tone: r === 0 ? "success" : "warning",
			progress: null
		});
	});
}
//#endregion
//#region src/Panel.tsx
var it = {
	on: "Switch the colour transfer on or off",
	clusters: "Number of clusters to find in the photo. Changing it resets all clusters",
	dominance: "How clusters are paired. Low values: by colour proximity, high values: by colour dominance",
	equalization: "Level of histogram equalization: how far the photo's tones move toward the source's"
}, at = {
	flex: "1 1 0px",
	minWidth: "max-content",
	whiteSpace: "nowrap"
}, ot = "The colour source's clusters: each block is one cluster, its average colour in the centre and its spread around it", st = "This photo's clusters, as the last match found them", ct = oe(), lt = 53.390011;
function ut({ clusters: e, n: t, title: n }) {
	let { tokens: r } = w.ui, i = [];
	for (let n = 0; n < t; n++) {
		let t = [];
		for (let r = -1; r <= 1; r++) for (let i = -1; i <= 1; i++) {
			let a = e.mean[2 * n] + i * e.sd[2 * n], o = e.mean[2 * n + 1] + r * e.sd[2 * n + 1];
			t.push(/* @__PURE__ */ C.createElement("div", {
				key: `${i},${r}`,
				"data-swatch": "",
				style: { background: p([
					lt,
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
var Z = () => w.stores.useDevelopStore.getState();
function dt(e, t) {
	Z().setDynParams(Ee(e, t));
}
var ft = (e) => void Z().commitEdit(`${D}: ${e}`);
function pt() {
	let { Slider: e } = w.components, { Button: t, Field: n, Row: r, Stack: i, Toggle: a } = w.ui, o = w.stores.useDevelopStore((e) => e.paramBag), s = w.stores.useDevelopStore((e) => e.photoId), c = K()((e) => e.source), l = K()((e) => e.busy), u = K()((e) => e.reference), d = V(o), f = d.source.weight.some((e) => e > 0), p = (t, n) => {
		let r = g[t];
		return /* @__PURE__ */ C.createElement(e, {
			key: t,
			label: L[t],
			title: it[t],
			value: _(t, d[t]),
			min: r.min,
			max: r.max,
			step: r.step,
			defaultValue: h[t],
			onChange: n,
			onCommit: () => ft(L[t].toLowerCase())
		});
	}, m = (e) => (t) => {
		dt({
			...V(Z().paramBag),
			[e]: _(e, t),
			on: !0
		}, [e, "on"]);
	}, v = (e) => {
		let t = _("clusters", e);
		t !== V(Z().paramBag).clusters && Z().setDynParams(Oe(t));
	}, y = c ? `Analyze this photo and match its colours to ${c.name}` : "Use a photo as the colour source first";
	return /* @__PURE__ */ C.createElement(i, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ C.createElement(a, {
		checked: d.on,
		label: L.on,
		title: it.on,
		onChange: (e) => {
			dt({
				...V(Z().paramBag),
				on: e
			}, ["on"]), ft(e ? "on" : "off");
		}
	}), /* @__PURE__ */ C.createElement(n, { label: "Source Clusters" }, /* @__PURE__ */ C.createElement(ut, {
		clusters: f || !c ? d.source : c.clusters,
		n: f || !c ? d.clusters : c.n,
		title: ot
	})), /* @__PURE__ */ C.createElement(n, { label: "Target Clusters" }, /* @__PURE__ */ C.createElement(ut, {
		clusters: xe(d) ? d.target : ct,
		n: d.clusters,
		title: st
	})), /* @__PURE__ */ C.createElement(r, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ C.createElement(t, {
		size: "sm",
		style: at,
		disabled: !s || l !== null,
		title: "Analyze this photo as the colour source",
		onClick: () => void Xe()
	}, l === "source" ? "Analyzing…" : "Use as source"), /* @__PURE__ */ C.createElement(t, {
		size: "sm",
		style: at,
		disabled: !s || !c || l !== null,
		title: y,
		onClick: () => void $e()
	}, l === "match" ? "Analyzing…" : "Match to source")), u && s && u.photoId !== s && /* @__PURE__ */ C.createElement(t, {
		size: "sm",
		full: !0,
		disabled: l !== null,
		title: `Use ${u.name} as the colour source and match this photo to it`,
		onClick: () => void et()
	}, "Match to reference"), /* @__PURE__ */ C.createElement(i, { gap: 2 }, p("clusters", v), p("dominance", m("dominance")), p("equalization", m("equalization"))));
}
function mt() {
	Z().setDynParams(ke()), ft("reset");
}
//#endregion
//#region src/glsl.ts
function ht(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t.replace(/0+$/, "").replace(/\.$/, ".0") : `${t}.0`;
}
var Q = ht, gt = (e) => `mat3(${[
	0,
	1,
	2
].flatMap((t) => [
	0,
	1,
	2
].map((n) => Q(e[n][t]))).join(", ")})`, _t = `vec3(${a.map(Q).join(", ")})`, vt = `
float cmCbrt(float v) {
  float r = exp2(log2(v) / 3.0);
  return r - (r * r * r - v) / (3.0 * r * r);
}
float cmLabF(float t) {
  return t > ${Q(i)} ? cmCbrt(t) : (${Q(r)} * t + 16.0) / 116.0;
}
`, yt = `${vt}
float cmLightness(vec3 rgb) {
  return 116.0 * cmLabF(dot(vec3(${e[1].map(Q).join(", ")}), rgb)) - 16.0;
}
`, bt = `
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
`, xt = `${vt}${bt}
float cmLabFInv(float f) {
  return f > ${Q(6 / 29)} ? f * f * f : (116.0 * f - 16.0) / ${Q(r)};
}
vec3 cmToLab(vec3 rgb) {
  vec3 xyz = ${gt(e)} * rgb / ${_t};
  vec3 f = vec3(cmLabF(xyz.x), cmLabF(xyz.y), cmLabF(xyz.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 cmFromLab(vec3 lab) {
  float fy = (lab.x + 16.0) / 116.0;
  vec3 f = vec3(fy + lab.y / 500.0, fy, fy - lab.z / 200.0);
  vec3 xyz = vec3(cmLabFInv(f.x), cmLabFInv(f.y), cmLabFInv(f.z)) * ${_t};
  return ${gt(n)} * xyz;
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
`, St = "\nif (on) {\n  c.rgb = cmTransfer(c.rgb, blDraws > 0, blDraws > 0 ? stageResult.x + stageResult.y : 0.0);\n}\n", Ct = `${yt}${bt}
vec4 cmResult(float delta) {
  float hi = slGridQuantize(delta);
  return vec4(hi, slGridHalf(delta - hi), 0.0, 1.0);
}
`, wt = "\n  float D = cmShift(cmLightness(fetchInput(texel)));\n  return D < 0.0 ? 50.0 : D;\n", Tt = "\n  return cmResult(sigmas.z * 0.04 * (100.0 / (sigmas.x * sigmas.x)) * d);\n", Et = 1024, Dt = {
	key: "equalization",
	glslType: "float",
	default: h.equalization,
	range: { ...g.equalization },
	label: L.equalization
}, Ot = (e, t, n) => [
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
], kt = [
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
	Dt,
	{
		key: O,
		glslType: "int",
		default: 0
	},
	{
		key: k,
		glslType: "float",
		default: -1
	},
	...Ot(j, "Source", !1),
	...Ot(M, "Target", !0),
	{
		key: A,
		glslType: "float",
		default: -1,
		computed: !0
	}
], At = [{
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
function jt() {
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
		glsl: St,
		helpers: xt,
		uniforms: kt,
		textures: At,
		passes: [w.develop.passes.bilateralGrid({
			value: wt,
			sigmaSpatial: 50,
			sigmaRange: 8,
			slice: Tt,
			helpers: Ct,
			iterations: {
				key: O,
				max: Et
			},
			uniforms: [Dt]
		})],
		dormantWhen: { on: !1 },
		dataKeys: [..._e]
	};
}
//#endregion
//#region src/textures.ts
var Mt = class {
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
		if (!this.made.has(e) || !U(t)) return;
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
		if (U(t)) return V(t).targetKey;
		let n = this.host.stores.useDevelopStore.getState();
		return n.photoId === e && U(n.paramBag) ? V(n.paramBag).targetKey : null;
	}
	async read(e, t) {
		let n = await this.host.develop.getPhotoData(I, e);
		if (n) return le(n);
		for (let n of this.sameFile(e)) {
			let r = await this.standingBag(n);
			if (!U(r) || V(r).targetKey !== t) continue;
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
		return t.photoId === e ? t.paramBag : H(await this.host.catalog.getEditState(e))?.paramBag ?? {};
	}
}, Nt = null, $ = null, Pt = [];
function Ft(e) {
	fe(e), Le(), Nt = e, $ = new Mt(e), Ke($), e.registerProcessingStage(jt()), $.register(), e.registerPanel({
		id: pe,
		title: D,
		component: pt,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: mt,
		ownsBag: [`${E}.`]
	}), e.registerGridMenuItem({
		id: me,
		label: (e) => e.length > 1 ? `Match to colour source (${e.length})` : "Match to colour source",
		enabled: () => K().getState().source !== null && K().getState().busy === null,
		onClick: (e) => void rt(e)
	}), Pt = [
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
				let e = H(t)?.paramBag;
				e && $?.noteBag(t.photoId, e);
			}
		})
	];
}
function It() {
	let e = Nt;
	if (e) {
		Nt = null;
		try {
			for (let e of Pt) e();
			Pt = [], $?.unregister(), $ = null, e.unregisterProcessingStage(E);
		} catch (e) {
			console.warn("[colour-mapping] deactivate failed:", e);
		}
	}
}
//#endregion
export { T as EXT_ID, pe as PANEL_ID, Ft as activate, It as deactivate };

//# sourceMappingURL=index.js.map