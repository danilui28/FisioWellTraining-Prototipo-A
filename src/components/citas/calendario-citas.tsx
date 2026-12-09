import type { EventContentArg } from "@fullcalendar/core";
import esLocale from "@fullcalendar/core/locales/es";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { format } from "date-fns";

import type { CitaDetallada } from "@/lib/datos";

function Evento({ arg }: { arg: EventContentArg }) {
  const cita = arg.event.extendedProps["cita"] as CitaDetallada;
  const detallado = arg.view.type !== "dayGridMonth";
  return (
    <div className="overflow-hidden text-xs leading-tight">
      <p className="truncate">
        <span className="tabular-nums">{arg.timeText}</span> {cita.paciente?.nombre}{" "}
        {cita.paciente?.apellido}
      </p>
      <p className="truncate font-normal opacity-80">{cita.servicio?.nombre}</p>
      {detallado ? (
        <p className="truncate font-normal opacity-80">
          {cita.personal?.nombre} {cita.personal?.apellido}
        </p>
      ) : null}
    </div>
  );
}

export default function CalendarioCitas({
  citas,
  onRango,
  onCita,
}: {
  citas: CitaDetallada[];
  onRango: (desde: string, hasta: string) => void;
  onCita: (cita: CitaDetallada) => void;
}) {
  return (
    <FullCalendar
      plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
      locale={esLocale}
      initialView="dayGridMonth"
      headerToolbar={{
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek,timeGridDay",
      }}
      height="auto"
      navLinks
      nowIndicator
      allDaySlot={false}
      dayMaxEvents={3}
      eventDisplay="block"
      slotMinTime="06:00:00"
      slotMaxTime="21:00:00"
      defaultTimedEventDuration="01:00"
      eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
      events={citas.map((c) => ({
        id: c.id,
        start: `${c.fecha}T${c.hora}`,
        classNames: [
          `evento-${c.estado === "agendado" ? "pendiente" : c.estado === "modificado" ? "atendida" : "cancelada"}`,
        ],
        extendedProps: { cita: c },
      }))}
      eventContent={(arg) => <Evento arg={arg} />}
      eventClick={(info) => onCita(info.event.extendedProps["cita"] as CitaDetallada)}
      datesSet={(arg) => onRango(format(arg.start, "yyyy-MM-dd"), format(arg.end, "yyyy-MM-dd"))}
    />
  );
}
