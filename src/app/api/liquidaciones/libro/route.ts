import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { formatRut } from "@/lib/utils/format";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo");
    const formatoCSV = searchParams.get("formato") === "csv";

    if (!periodo) {
      return NextResponse.json(
        { success: false, error: "Período es requerido" },
        { status: 400 }
      );
    }

    const liquidaciones = await prisma.liquidacion.findMany({
      where: {
        empresaId: session.user.empresaId,
        periodo,
      },
      include: {
        trabajador: {
          select: {
            rut: true,
            nombre: true,
            apellidoPaterno: true,
            apellidoMaterno: true,
          },
        },
      },
      orderBy: { trabajador: { apellidoPaterno: "asc" } },
    });

    if (formatoCSV) {
      const headers = [
        "RUT",
        "Nombre",
        "Sueldo Base",
        "Gratificación",
        "Hrs Extra",
        "Bonos",
        "Otros Haberes",
        "Total Haberes",
        "AFP",
        "Comisión AFP",
        "Salud",
        "Cesantía Trab.",
        "Impuesto",
        "Total Desc.",
        "Líquido",
        "SIS",
        "Cesantía Emp.",
        "Mutual",
        "Reforma",
        "Total Costo Emp.",
      ];

      const rows = liquidaciones.map((l) => [
        formatRut(l.trabajador.rut),
        `${l.trabajador.nombre} ${l.trabajador.apellidoPaterno} ${l.trabajador.apellidoMaterno || ""}`.trim(),
        Number(l.sueldoBase),
        Number(l.gratificacion),
        Number(l.horasExtra),
        Number(l.bonos),
        Number(l.otrosHaberes),
        Number(l.totalHaberes),
        Number(l.afp),
        Number(l.comisionAfp),
        Number(l.salud),
        Number(l.cesantiaTrab),
        Number(l.impuestoRenta),
        Number(l.totalDescuentos),
        Number(l.liquido),
        Number(l.sis),
        Number(l.cesantiaEmp),
        Number(l.mutual),
        Number(l.aporteReforma),
        Number(l.totalCostoEmp),
      ]);

      // Totales
      const totales = headers.map((_, i) => {
        if (i < 2) return i === 0 ? "" : "TOTALES";
        return rows.reduce((sum, row) => sum + (Number(row[i]) || 0), 0);
      });

      const csvContent = [
        headers.join(";"),
        ...rows.map((r) => r.join(";")),
        totales.join(";"),
      ].join("\n");

      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="libro_remuneraciones_${periodo}.csv"`,
        },
      });
    }

    // JSON response
    const data = liquidaciones.map((l) => ({
      id: l.id,
      rut: l.trabajador.rut,
      nombre: `${l.trabajador.nombre} ${l.trabajador.apellidoPaterno} ${l.trabajador.apellidoMaterno || ""}`.trim(),
      sueldoBase: Number(l.sueldoBase),
      gratificacion: Number(l.gratificacion),
      horasExtra: Number(l.horasExtra),
      bonos: Number(l.bonos),
      otrosHaberes: Number(l.otrosHaberes),
      totalHaberes: Number(l.totalHaberes),
      afp: Number(l.afp),
      comisionAfp: Number(l.comisionAfp),
      salud: Number(l.salud),
      cesantiaTrab: Number(l.cesantiaTrab),
      impuestoRenta: Number(l.impuestoRenta),
      totalDescuentos: Number(l.totalDescuentos),
      liquido: Number(l.liquido),
      sis: Number(l.sis),
      cesantiaEmp: Number(l.cesantiaEmp),
      mutual: Number(l.mutual),
      aporteReforma: Number(l.aporteReforma),
      totalCostoEmp: Number(l.totalCostoEmp),
      estado: l.estado,
    }));

    // Totales
    const totales = {
      sueldoBase: data.reduce((s, d) => s + d.sueldoBase, 0),
      gratificacion: data.reduce((s, d) => s + d.gratificacion, 0),
      horasExtra: data.reduce((s, d) => s + d.horasExtra, 0),
      totalHaberes: data.reduce((s, d) => s + d.totalHaberes, 0),
      afp: data.reduce((s, d) => s + d.afp, 0),
      comisionAfp: data.reduce((s, d) => s + d.comisionAfp, 0),
      salud: data.reduce((s, d) => s + d.salud, 0),
      cesantiaTrab: data.reduce((s, d) => s + d.cesantiaTrab, 0),
      impuestoRenta: data.reduce((s, d) => s + d.impuestoRenta, 0),
      totalDescuentos: data.reduce((s, d) => s + d.totalDescuentos, 0),
      liquido: data.reduce((s, d) => s + d.liquido, 0),
      sis: data.reduce((s, d) => s + d.sis, 0),
      cesantiaEmp: data.reduce((s, d) => s + d.cesantiaEmp, 0),
      mutual: data.reduce((s, d) => s + d.mutual, 0),
      aporteReforma: data.reduce((s, d) => s + d.aporteReforma, 0),
      totalCostoEmp: data.reduce((s, d) => s + d.totalCostoEmp, 0),
    };

    return NextResponse.json({
      success: true,
      data: { liquidaciones: data, totales, periodo },
    });
  } catch (error) {
    console.error("Error al obtener libro de remuneraciones:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
