import { describe, expect, it } from "vitest";

import { estadoActual, hayConflicto, validarCita, type CitaHorario } from "@/lib/citas-reglas";

const base = {
  paciente_id: "p1",
  fecha: "2026-12-10",
  hora: "09:00",
  servicio_id: "s1",
  personal_id: "t1",
};
const existente: CitaHorario = {
  id: "c1",
  personal_id: "t1",
  fecha: "2026-12-10",
  hora: "09:00:00",
  estado: "agendado",
};

describe("validación de citas", () => {
  it("acepta una cita completa", () => {
    expect(validarCita(base, "2026-12-10")).toBeNull();
  });
  it("no permite agendar una cita antes de hoy", () => {
    expect(validarCita({ ...base, fecha: "2026-12-09" }, "2026-12-10")).toContain("hoy");
  });
  it("permite agendar una cita para hoy", () => {
    expect(validarCita({ ...base, fecha: "2026-12-10" }, "2026-12-10")).toBeNull();
  });
  it("no permite registrar una cita sin paciente", () => {
    expect(validarCita({ ...base, paciente_id: "" })).not.toBeNull();
  });
  it("no permite registrar una cita sin fecha u hora", () => {
    expect(validarCita({ ...base, fecha: "" })).not.toBeNull();
    expect(validarCita({ ...base, hora: "" })).not.toBeNull();
  });
  it("no permite registrar una cita sin servicio", () => {
    expect(validarCita({ ...base, servicio_id: "" })).not.toBeNull();
  });
  it("no permite registrar una cita sin personal asignado", () => {
    expect(validarCita({ ...base, personal_id: "" })).not.toBeNull();
  });
});

describe("estado de cita", () => {
  it("normaliza estados anteriores a las opciones vigentes", () => {
    expect(estadoActual("pendiente")).toBe("agendado");
    expect(estadoActual("cancelada")).toBe("cancelado");
    expect(estadoActual("atendida")).toBe("modificado");
  });
});

describe("horario del trabajador", () => {
  it("impide dos citas del mismo trabajador en la misma fecha y hora", () => {
    expect(
      hayConflicto([existente], { personal_id: "t1", fecha: "2026-12-10", hora: "09:00" }),
    ).toBe(true);
  });
  it("permite el mismo horario con otro trabajador, otra hora u otra fecha", () => {
    expect(
      hayConflicto([existente], { personal_id: "t2", fecha: "2026-12-10", hora: "09:00" }),
    ).toBe(false);
    expect(
      hayConflicto([existente], { personal_id: "t1", fecha: "2026-12-10", hora: "10:00" }),
    ).toBe(false);
    expect(
      hayConflicto([existente], { personal_id: "t1", fecha: "2026-12-11", hora: "09:00" }),
    ).toBe(false);
  });
  it("una cita cancelada no bloquea el horario", () => {
    expect(
      hayConflicto([{ ...existente, estado: "cancelado" }], {
        personal_id: "t1",
        fecha: "2026-12-10",
        hora: "09:00",
      }),
    ).toBe(false);
  });
  it("editar una cita no choca consigo misma", () => {
    expect(
      hayConflicto([existente], {
        id: "c1",
        personal_id: "t1",
        fecha: "2026-12-10",
        hora: "09:00",
      }),
    ).toBe(false);
  });
});
