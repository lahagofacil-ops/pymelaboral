import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F4E79] text-sm font-bold text-white">
              PL
            </div>
            <span className="text-xl font-bold text-[#1F4E79]">
              PymeLaboral
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost">Iniciar Sesión</Button>
            </Link>
            <Link href="/registro">
              <Button className="bg-[#0F6E56] hover:bg-[#0F6E56]/90">
                Registrarse
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 py-20 text-center">
        <h1 className="mb-6 text-4xl font-bold tracking-tight text-[#1F4E79] sm:text-5xl">
          Tu PYME al día con la ley laboral
        </h1>
        <p className="mx-auto mb-10 max-w-2xl text-lg text-gray-600">
          Contratos, liquidaciones, cotizaciones previsionales y cumplimiento
          legal. Todo en un solo lugar, sin necesitar un departamento de RRHH.
        </p>
        <Link href="/registro">
          <Button
            size="lg"
            className="bg-[#0F6E56] px-8 text-lg hover:bg-[#0F6E56]/90"
          >
            Comenzar gratis
          </Button>
        </Link>
      </section>

      {/* Features */}
      <section className="border-t bg-gray-50 py-20">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold text-[#1F4E79]">
            Todo lo que necesitas
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                title: "Contratos al día",
                desc: "Genera contratos que cumplen con el Código del Trabajo. Alertas de vencimiento y escrituración.",
              },
              {
                title: "Liquidaciones exactas",
                desc: "Cálculo automático con doble verificación. AFP, salud, cesantía, impuestos. Todo correcto.",
              },
              {
                title: "Cumplimiento legal",
                desc: "Calendario de obligaciones, alertas de plazos, Ley Karin, y más. Nunca más una multa por descuido.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-lg border bg-white p-6 shadow-sm"
              >
                <h3 className="mb-3 text-lg font-semibold text-[#1F4E79]">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 text-center text-sm text-gray-500">
        <p>&copy; 2026 PymeLaboral. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
