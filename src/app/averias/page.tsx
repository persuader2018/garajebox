"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Hammer,
  Paperclip,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useGarage } from "@/lib/store";
import {
  calculateVehicleMetrics,
  formatEur,
  formatNumberEs,
  formatShortDate,
} from "@/lib/calculations";
import { readFileAsAttached } from "@/lib/files";
import type {
  AttachedFile,
  DamageSeverity,
  DamageZone,
  MaintenanceExecutor,
} from "@/types/garage";

const DAMAGE_ZONES: Array<{ id: DamageZone; label: string }> = [
  { id: "frontal", label: "Frontal / Capó" },
  { id: "trasera", label: "Trasera / Maletero" },
  { id: "lateral_izquierdo", label: "Lateral izquierdo" },
  { id: "lateral_derecho", label: "Lateral derecho" },
  { id: "techo", label: "Techo" },
  { id: "cristales", label: "Cristales / Lunas" },
  { id: "llantas_ruedas", label: "Llantas y neumáticos" },
  { id: "interior", label: "Interior / Habitáculo" },
];

export default function AveriasPage() {
  const {
    state,
    activeVehicle,
    upsertDamage,
    deleteDamage,
    upsertBreakdown,
    deleteBreakdown,
  } = useGarage();

  // Formulario nuevo daño
  const [dmgTitle, setDmgTitle] = useState("");
  const [dmgZone, setDmgZone] = useState<DamageZone>("lateral_derecho");
  const [dmgSeverity, setDmgSeverity] = useState<DamageSeverity>("leve");
  const [dmgDate, setDmgDate] = useState(new Date().toISOString().slice(0, 10));
  const [dmgDesc, setDmgDesc] = useState("");
  const [dmgPhotos, setDmgPhotos] = useState<AttachedFile[]>([]);

  // Formulario nueva avería
  const [brkTitle, setBrkTitle] = useState("");
  const [brkSymptoms, setBrkSymptoms] = useState("");
  const [brkDate, setBrkDate] = useState(new Date().toISOString().slice(0, 10));
  const [brkKm, setBrkKm] = useState("");
  const [brkStatus, setBrkStatus] = useState<"abierta" | "reparada">("abierta");
  const [brkExecutor, setBrkExecutor] = useState<MaintenanceExecutor>("taller");
  const [brkWorkshop, setBrkWorkshop] = useState("");
  const [brkCost, setBrkCost] = useState("");
  const [brkParts, setBrkParts] = useState("");
  const [brkAttachments, setBrkAttachments] = useState<AttachedFile[]>([]);

  const [activeSection, setActiveSection] = useState<"danos" | "averias">(
    "danos"
  );
  const [showAddForm, setShowAddForm] = useState(false);

  const vehicleDamages = useMemo(
    () =>
      activeVehicle
        ? state.damages
            .filter((d) => d.vehicleId === activeVehicle.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [activeVehicle, state.damages]
  );

  const vehicleBreakdowns = useMemo(
    () =>
      activeVehicle
        ? state.breakdowns
            .filter((b) => b.vehicleId === activeVehicle.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [activeVehicle, state.breakdowns]
  );

  const damageExpenses = useMemo(
    () =>
      activeVehicle
        ? state.expenses
            .filter((e) => e.vehicleId === activeVehicle.id && e.category === "danos")
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [activeVehicle, state.expenses]
  );

  const breakdownExpenses = useMemo(
    () =>
      activeVehicle
        ? state.expenses
            .filter((e) => e.vehicleId === activeVehicle.id && e.category === "averias")
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [activeVehicle, state.expenses]
  );

  const metrics = useMemo(
    () => (activeVehicle ? calculateVehicleMetrics(activeVehicle, state) : null),
    [activeVehicle, state]
  );

  return (
    <AppShell title="Daños y desperfectos">
      {!activeVehicle || !metrics ? (
        <div className="card-organic p-8 text-center">
          <p className="text-sm text-on-surface-variant">
            Añade primero un vehículo en el Garaje.
          </p>
        </div>
      ) : (
        <>
          {/* Resumen económico de daños y averías */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <article className="card-organic p-4">
              <p className="text-xs text-on-surface-variant font-medium">
                Gasto en daños y golpes
              </p>
              <p className="font-mono text-xl font-bold text-warning tabular-nums mt-1">
                {formatEur(metrics.damageRepairCost)}
              </p>
            </article>
            <article className="card-organic p-4">
              <p className="text-xs text-on-surface-variant font-medium">
                Gasto en averías
              </p>
              <p className="font-mono text-xl font-bold text-primary tabular-nums mt-1">
                {formatEur(metrics.breakdownCost)}
              </p>
            </article>
            <article className="card-organic p-4">
              <p className="text-xs text-on-surface-variant font-medium">
                Total daños y averías
              </p>
              <p className="font-mono text-xl font-bold text-on-surface tabular-nums mt-1">
                {formatEur(metrics.totalDamagesAndBreakdownsCost)}
              </p>
            </article>
          </section>

          {/* Selector limpio entre Daños y Averías */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container">
              <button
                type="button"
                onClick={() => {
                  setActiveSection("danos");
                  setShowAddForm(false);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                  activeSection === "danos"
                    ? "bg-surface-container-lowest text-on-surface shadow-xs"
                    : "text-on-surface-variant"
                }`}
              >
                Daños y desperfectos ({vehicleDamages.length + damageExpenses.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSection("averias");
                  setShowAddForm(false);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                  activeSection === "averias"
                    ? "bg-surface-container-lowest text-on-surface shadow-xs"
                    : "text-on-surface-variant"
                }`}
              >
                Averías ({vehicleBreakdowns.length + breakdownExpenses.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold"
            >
              {showAddForm
                ? "Ocultar formulario"
                : activeSection === "danos"
                ? "+ Añadir daño"
                : "+ Registrar avería"}
            </button>
          </div>

          {/* SECCIÓN 1: DAÑOS Y DESPERFECTOS */}
          {activeSection === "danos" && (
          <section className="flex flex-col gap-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {showAddForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!dmgTitle.trim()) return;
                  upsertDamage({
                    id: `dmg-${Date.now()}`,
                    vehicleId: activeVehicle.id,
                    title: dmgTitle.trim(),
                    zone: dmgZone,
                    severity: dmgSeverity,
                    date: dmgDate,
                    description: dmgDesc.trim(),
                    repaired: false,
                    photos: dmgPhotos,
                  });
                  setDmgTitle("");
                  setDmgDesc("");
                  setDmgPhotos([]);
                }}
                className="lg:col-span-5 card-organic p-5 flex flex-col gap-3 h-fit"
              >
                <h2 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                  <Camera className="w-5 h-5 text-primary" />
                  <span>Añadir daño o desperfecto</span>
                </h2>

                <div>
                  <span className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                    Selecciona la zona afectada
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DAMAGE_ZONES.map((z) => (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => setDmgZone(z.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold text-left truncate border transition-colors ${
                          dmgZone === z.id
                            ? "bg-primary text-on-primary border-primary"
                            : "bg-surface-container-low text-on-surface border-outline-variant"
                        }`}
                      >
                        {z.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={dmgTitle}
                  onChange={(e) => setDmgTitle(e.target.value)}
                  placeholder="Ej. Chinazo en parabrisas, arañazo puerta..."
                  className="rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                  required
                />

                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={dmgSeverity}
                    onChange={(e) =>
                      setDmgSeverity(e.target.value as DamageSeverity)
                    }
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  >
                    <option value="leve">Leve</option>
                    <option value="moderado">Moderado</option>
                    <option value="grave">Grave</option>
                  </select>
                  <input
                    type="date"
                    value={dmgDate}
                    onChange={(e) => setDmgDate(e.target.value)}
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                  />
                </div>

                <textarea
                  rows={2}
                  value={dmgDesc}
                  onChange={(e) => setDmgDesc(e.target.value)}
                  placeholder="Describe el desperfecto..."
                  className="rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                />

                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container text-xs font-semibold w-fit">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {dmgPhotos.length > 0
                      ? `${dmgPhotos.length} foto(s) lista(s)`
                      : "Subir fotos del desperfecto"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      const loaded = await Promise.all(
                        files.map((f) => readFileAsAttached(f))
                      );
                      setDmgPhotos((prev) => [...prev, ...loaded]);
                    }}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold"
                >
                  Guardar daño
                </button>
              </form>
              )}

              <div className={`${showAddForm ? "lg:col-span-7" : "lg:col-span-12"} grid grid-cols-1 sm:grid-cols-2 gap-4`}>
                {vehicleDamages.length === 0 ? (
                  <div className="sm:col-span-2 card-organic p-8 text-center text-sm text-on-surface-variant">
                    Sin daños registrados. ¡Tu vehículo está impecable!
                  </div>
                ) : (
                  vehicleDamages.map((dmg) => (
                    <article
                      key={dmg.id}
                      className="card-organic overflow-hidden flex flex-col justify-between"
                    >
                      {dmg.photos[0] && (
                        <div className="h-40 w-full overflow-hidden bg-surface-container photo-zoom-wrap">
                          <img
                            src={dmg.photos[0].url}
                            alt={dmg.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-4 flex flex-col gap-2 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              dmg.repaired
                                ? "bg-success text-on-success"
                                : dmg.severity === "grave"
                                ? "bg-primary text-on-primary"
                                : "bg-warning text-on-warning"
                            }`}
                          >
                            {dmg.repaired ? "Reparado" : dmg.severity}
                          </span>
                          <span className="text-[11px] font-mono text-on-surface-variant">
                            {formatShortDate(dmg.date)}
                          </span>
                        </div>
                        <h3 className="font-headline text-base font-bold text-on-surface">
                          {dmg.title}
                        </h3>
                        <p className="text-xs text-on-surface-variant">
                          Zona:{" "}
                          {DAMAGE_ZONES.find((z) => z.id === dmg.zone)?.label ||
                            dmg.zone}
                        </p>
                        {dmg.description && (
                          <p className="text-xs text-on-surface">
                            {dmg.description}
                          </p>
                        )}
                      </div>
                      <div className="px-4 pb-4 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (dmg.repaired) {
                              upsertDamage({ ...dmg, repaired: false });
                              return;
                            }
                            const c = window.prompt(
                              "Coste de reparación en euros (0 si no hubo gasto):",
                              String(dmg.repairCost || 0)
                            );
                            if (c === null) return;
                            upsertDamage({
                              ...dmg,
                              repaired: true,
                              repairCost: Number(c) || 0,
                            });
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-surface-container text-xs font-semibold text-on-surface"
                        >
                          {dmg.repaired
                            ? `Reparado${dmg.repairCost ? ` (${formatEur(dmg.repairCost)})` : ""}`
                            : "Marcar reparado"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDamage(dmg.id)}
                          className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </article>
                  ))
                )}

                {damageExpenses.map((exp) => (
                  <article
                    key={exp.id}
                    className="card-organic p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-warning/15 text-warning text-[11px] font-semibold">
                        Gasto de daño
                      </span>
                      <h3 className="font-headline text-base font-bold text-on-surface mt-1">
                        {exp.title}
                      </h3>
                      <p className="text-xs font-mono text-on-surface-variant">
                        {formatShortDate(exp.date)}
                        {exp.provider ? ` · ${exp.provider}` : ""}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-on-surface tabular-nums">
                      {formatEur(exp.amount)}
                    </span>
                  </article>
                ))}
              </div>
            </div>
          </section>
          )}

          {/* SECCIÓN 2: HISTÓRICO DE AVERÍAS Y GASTOS */}
          {activeSection === "averias" && (
          <section className="flex flex-col gap-4">
            <div className="pro-surface-premium rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Histórico de averías y facturas asociadas
                </h2>
                <p className="text-xs text-white/75 mt-0.5">
                  Si tienes un fallo ahora y quieres diagnosticar la causa paso a paso, abre el asistente guiado en IA.
                </p>
              </div>
              <Link
                href="/guia-ia?mode=diagnostico"
                className="pro-btn-premium inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Diagnóstico guiado IA</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {showAddForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!brkTitle.trim() || !brkSymptoms.trim()) return;
                  upsertBreakdown({
                    id: `brk-${Date.now()}`,
                    vehicleId: activeVehicle.id,
                    title: brkTitle.trim(),
                    symptoms: brkSymptoms.trim(),
                    date: brkDate,
                    km: Number(brkKm) || activeVehicle.currentKm,
                    status: brkStatus,
                    executor: brkStatus === "reparada" ? brkExecutor : undefined,
                    workshopName:
                      brkStatus === "reparada" && brkExecutor === "taller"
                        ? brkWorkshop.trim() || "Taller"
                        : undefined,
                    repairCost:
                      brkStatus === "reparada"
                        ? Number(brkCost) || 0
                        : undefined,
                    partsUsed:
                      brkStatus === "reparada"
                        ? brkParts.trim() || undefined
                        : undefined,
                    repairDate:
                      brkStatus === "reparada"
                        ? new Date().toISOString().slice(0, 10)
                        : undefined,
                    attachments: brkAttachments,
                  });
                  setBrkTitle("");
                  setBrkSymptoms("");
                  setBrkCost("");
                  setBrkParts("");
                  setBrkWorkshop("");
                  setBrkAttachments([]);
                }}
                className="lg:col-span-5 card-organic p-5 flex flex-col gap-3 h-fit"
              >
                <h3 className="font-headline text-lg font-bold text-on-surface flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-warning" />
                  <span>Registrar avería</span>
                </h3>
                <input
                  type="text"
                  value={brkTitle}
                  onChange={(e) => setBrkTitle(e.target.value)}
                  placeholder="Ej. Testigo fallo motor, ruido al girar, no arranca..."
                  className="rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                  required
                />
                <textarea
                  rows={3}
                  value={brkSymptoms}
                  onChange={(e) => setBrkSymptoms(e.target.value)}
                  placeholder="Describe exactamente qué notas (en frío, al frenar, vibración, código OBD...)"
                  className="rounded-2xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-sm"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={brkDate}
                    onChange={(e) => setBrkDate(e.target.value)}
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                  />
                  <input
                    type="number"
                    value={brkKm}
                    onChange={(e) => setBrkKm(e.target.value)}
                    placeholder={`Km (${activeVehicle.currentKm})`}
                    className="rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-surface-container">
                  <button
                    type="button"
                    onClick={() => setBrkStatus("abierta")}
                    className={`py-1.5 rounded-full text-xs font-semibold ${
                      brkStatus === "abierta"
                        ? "bg-warning text-on-warning"
                        : "text-on-surface-variant"
                    }`}
                  >
                    Pendiente / Abierta
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrkStatus("reparada")}
                    className={`py-1.5 rounded-full text-xs font-semibold ${
                      brkStatus === "reparada"
                        ? "bg-success text-on-success"
                        : "text-on-surface-variant"
                    }`}
                  >
                    Ya reparada
                  </button>
                </div>

                {brkStatus === "reparada" && (
                  <div className="rounded-2xl bg-surface-container-low p-3 flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setBrkExecutor("taller")}
                        className={`py-1.5 rounded-xl text-xs font-semibold border ${
                          brkExecutor === "taller"
                            ? "bg-primary text-on-primary border-primary"
                            : "bg-surface-container-lowest border-outline-variant"
                        }`}
                      >
                        Taller
                      </button>
                      <button
                        type="button"
                        onClick={() => setBrkExecutor("diy")}
                        className={`py-1.5 rounded-xl text-xs font-semibold border ${
                          brkExecutor === "diy"
                            ? "bg-secondary text-on-secondary border-secondary"
                            : "bg-surface-container-lowest border-outline-variant"
                        }`}
                      >
                        Por mi cuenta
                      </button>
                    </div>
                    {brkExecutor === "taller" && (
                      <input
                        type="text"
                        value={brkWorkshop}
                        onChange={(e) => setBrkWorkshop(e.target.value)}
                        placeholder="Taller"
                        className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs"
                      />
                    )}
                    <input
                      type="number"
                      step="0.01"
                      value={brkCost}
                      onChange={(e) => setBrkCost(e.target.value)}
                      placeholder="Coste reparación (€)"
                      className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs font-mono"
                    />
                    <input
                      type="text"
                      value={brkParts}
                      onChange={(e) => setBrkParts(e.target.value)}
                      placeholder="Piezas sustituidas"
                      className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs"
                    />
                  </div>
                )}

                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container text-xs font-semibold w-fit">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {brkAttachments.length > 0
                      ? `${brkAttachments.length} adjunto(s)`
                      : "Adjuntar foto testigo / factura"}
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      const loaded = await Promise.all(
                        files.map((f) => readFileAsAttached(f))
                      );
                      setBrkAttachments((prev) => [...prev, ...loaded]);
                    }}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Guardar avería</span>
                </button>
              </form>
              )}

              <div className={`${showAddForm ? "lg:col-span-7" : "lg:col-span-12"} flex flex-col gap-4`}>
                {vehicleBreakdowns.map((br) => (
                  <article
                    key={br.id}
                    className="card-organic p-5 flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold mb-1.5 ${
                            br.status === "reparada"
                              ? "bg-success text-on-success"
                              : "bg-warning text-on-warning"
                          }`}
                        >
                          {br.status === "reparada" ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          <span>
                            {br.status === "reparada"
                              ? `Reparada (${br.executor || "taller"})`
                              : "Avería abierta"}
                          </span>
                        </span>
                        <h3 className="font-headline text-lg font-bold text-on-surface">
                          {br.title}
                        </h3>
                        <p className="font-mono text-xs text-on-surface-variant">
                          {formatShortDate(br.date)} · {formatNumberEs(br.km)} km
                          {typeof br.repairCost === "number"
                            ? ` · ${formatEur(br.repairCost)}`
                            : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteBreakdown(br.id)}
                        className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-error"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-sm text-on-surface">{br.symptoms}</p>

                    {br.partsUsed && (
                      <p className="text-xs text-on-surface-variant">
                        <strong>Solución / piezas:</strong> {br.partsUsed}
                      </p>
                    )}

                    {br.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {br.attachments.map((att) => (
                          <a
                            key={att.id}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-xs font-semibold text-secondary"
                          >
                            <Paperclip className="w-3 h-3" />
                            <span>{att.name}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Link
                        href="/guia-ia?mode=diagnostico"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary/15 text-secondary text-xs font-semibold"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Diagnosticar en IA</span>
                      </Link>

                      {br.status === "abierta" && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const c = window.prompt(
                                "Coste de la reparación en euros (0 si fue sin coste):",
                                "0"
                              );
                              if (c === null) return;
                              upsertBreakdown({
                                ...br,
                                status: "reparada",
                                executor: "diy",
                                repairCost: Number(c) || 0,
                                repairDate: new Date().toISOString().slice(0, 10),
                              });
                            }}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-surface-container text-xs font-semibold text-on-surface"
                          >
                            <Hammer className="w-3.5 h-3.5" />
                            <span>Reparada por mí</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const c = window.prompt(
                                "Importe de la factura del taller (€):",
                                "120"
                              );
                              if (c === null) return;
                              upsertBreakdown({
                                ...br,
                                status: "reparada",
                                executor: "taller",
                                repairCost: Number(c) || 0,
                                repairDate: new Date().toISOString().slice(0, 10),
                              });
                            }}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-surface-container text-xs font-semibold text-on-surface"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            <span>Reparada en taller</span>
                          </button>
                        </>
                      )}
                    </div>

                    {br.aiDiagnosis && (
                      <div className="rounded-2xl bg-surface-container-low border border-secondary/30 p-4 flex flex-col gap-3 text-xs">
                        <div>
                          <p className="font-bold text-on-surface mb-1.5">
                            Causas probables:
                          </p>
                          <div className="flex flex-col gap-1.5">
                            {br.aiDiagnosis.possibleCauses.map((c, i) => (
                              <div
                                key={i}
                                className="rounded-xl bg-surface-container-lowest p-2.5 border border-outline-variant"
                              >
                                <span className="font-bold text-secondary uppercase text-[10px]">
                                  Probabilidad {c.probability}
                                </span>
                                <p className="font-semibold text-on-surface">
                                  {c.cause}
                                </p>
                                <p className="text-on-surface-variant">
                                  {c.explanation}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="font-bold text-on-surface mb-1">
                            Pasos de comprobación DIY:
                          </p>
                          <ol className="list-decimal pl-4 space-y-1 text-on-surface">
                            {br.aiDiagnosis.diySteps.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ol>
                        </div>

                        <p className="text-warning font-semibold">
                          Cuándo acudir al taller:{" "}
                          {br.aiDiagnosis.whenToVisitWorkshop}
                        </p>
                        <p className="font-mono text-on-surface-variant">
                          Coste orientativo: {br.aiDiagnosis.estimatedCostRange}
                        </p>
                      </div>
                    )}
                  </article>
                ))}

                {breakdownExpenses.map((exp) => (
                  <article
                    key={exp.id}
                    className="card-organic p-5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-semibold">
                        Gasto de avería
                      </span>
                      <h3 className="font-headline text-base font-bold text-on-surface mt-1">
                        {exp.title}
                      </h3>
                      <p className="font-mono text-xs text-on-surface-variant">
                        {formatShortDate(exp.date)}
                        {exp.provider ? ` · ${exp.provider}` : ""}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-on-surface tabular-nums">
                      {formatEur(exp.amount)}
                    </span>
                  </article>
                ))}
              </div>
            </div>
          </section>
          )}
        </>
      )}
    </AppShell>
  );
}
