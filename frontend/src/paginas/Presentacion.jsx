import EnVivo from "./presentacion/EnVivo.jsx";
import Pruebas from "./presentacion/Pruebas.jsx";

const SECCIONES = [
  { id: "en-vivo", nombre: "En vivo", Pagina: EnVivo },
  { id: "pruebas", nombre: "Pruebas", Pagina: Pruebas },
];

// Apartado de la exposición: solo existe con el modo presentación encendido
export default function Presentacion({ seccion }) {
  const actual = SECCIONES.find((s) => s.id === seccion) ?? SECCIONES[0];
  const { Pagina } = actual;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-acento">Modo presentación</p>
          <h1 className="text-2xl font-semibold tracking-tight">Arquitectura del sistema</h1>
        </div>
        <nav aria-label="Secciones de la presentación" className="flex gap-1 rounded-lg border border-linea bg-superficie p-1">
          {SECCIONES.map((s) => {
            const activa = s.id === actual.id;
            return (
              <a
                key={s.id}
                href={`#/presentacion/${s.id}`}
                aria-current={activa ? "page" : undefined}
                className={`rounded-md px-4 py-2 text-sm font-medium ${activa ? "bg-acento-suave text-acento" : "text-tenue hover:text-tinta"}`}
              >
                {s.nombre}
              </a>
            );
          })}
        </nav>
      </div>

      <Pagina />
    </div>
  );
}
